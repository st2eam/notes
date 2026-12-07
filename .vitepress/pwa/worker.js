const { base, version, files } = __PWA_CONFIG__;
const prefix = `notes-pwa:${base}:`;
const precache = `${prefix}${version}:static`;
const runtime = `${prefix}${version}:runtime`;
const reading = `${prefix}${version}:reading`;
const readingIndex = new URL(base + "__reading-index__", self.location.origin).href;
const pageAssets = __PWA_ASSET_READER__;
let readingQueue = Promise.resolve();
const core = new Set(files.map((file) => new URL(file, self.location.origin).href));

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(precache);
    try {
      // Limit concurrent requests on large knowledge bases.
      for (let offset = 0; offset < files.length; offset += 20) {
        await cache.addAll(files.slice(offset, offset + 20).map((url) => new Request(url, { cache: "reload" })));
      }
    } catch (error) {
      await caches.delete(precache);
      throw error;
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== precache && name !== runtime && name !== reading) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
  if (event.data?.type === "CACHE_NOTE" && typeof event.data.route === "string" && event.data.route.startsWith(base)) {
    const url = new URL(event.data.route, self.location.origin);
    if (url.origin === self.location.origin && url.pathname.startsWith(base)) {
      const key = keyFor(url, true);
      if (url.pathname.endsWith(".html") || url.pathname.endsWith("/")) {
        event.waitUntil(queueReading(key));
      }
    }
  }
});

function keyFor(url, navigation) {
  url.search = "";
  url.hash = "";
  if (navigation) {
    if (url.pathname.endsWith("/")) url.pathname += "index.html";
    else if (!/\.[^/]+$/.test(url.pathname)) url.pathname += ".html";
  }
  return url.href;
}

function queueReading(key, response) {
  if (core.has(key)) return Promise.resolve();
  readingQueue = readingQueue.then(() => cacheReading(key, response)).catch(() => {});
  return readingQueue;
}

async function cacheReading(key, response) {
  const cache = await caches.open(reading);
  const index = (await (await cache.match(readingIndex))?.json()) || [];
  const previous = index.find((record) => record[0] === key);
  if (previous) {
    if (index.at(-1) !== previous) {
      await cache.put(readingIndex, new Response(JSON.stringify([...index.filter((record) => record !== previous), previous])));
    }
    return;
  }
  const html = response || await fetch(new Request(key));
  if (!html.ok || html.redirected) return;
  const assets = pageAssets(await html.clone().text(), base, self.location.origin)
    .map((asset) => new URL(asset, self.location.origin).href);
  if (!assets.some((asset) => asset.endsWith(".lean.js"))) return;
  // An older worker can see the next release while an update is waiting.
  if (assets.some((asset) => /\/assets\/app\.[^/]+\.js$/.test(asset) && !core.has(asset))) return;
  const group = [key, ...assets.filter((asset) => !core.has(asset))];
  const missing = [];
  for (const asset of group.slice(1)) {
    if (!(await cache.match(asset))) missing.push(asset);
  }
  const responses = await Promise.all(missing.map(async (asset) => {
    const request = new Request(asset);
    const data = await fetch(request);
    if (!data.ok) throw new Error("Incomplete offline note");
    return [asset, data];
  }));
  const next = [...index, [key, group]].slice(-60);
  try {
    for (const [asset, data] of responses) await cache.put(asset, data);
    await cache.put(key, html);
    await cache.put(readingIndex, new Response(JSON.stringify(next)));
  } catch (error) {
    await Promise.all([key, ...missing].map((asset) => cache.delete(asset)));
    throw error;
  }
  const retained = new Set(next.flatMap(([, files]) => files));
  const evicted = index.slice(0, Math.max(0, index.length + 1 - next.length));
  for (const [, files] of evicted) {
    for (const asset of files) {
      if (!retained.has(asset)) await cache.delete(asset);
    }
  }
}

async function remember(key, response) {
  if (!response.ok || response.type === "opaque" || response.headers.has("content-range")) return;
  // Large media stays online; keep the bounded reading cache within a practical size.
  if (Number(response.headers.get("content-length")) > 5 * 1024 * 1024) return;
  if ((await response.clone().blob()).size > 5 * 1024 * 1024) return;
  const cache = await caches.open(runtime);
  await cache.put(key, response);
  const keys = await cache.keys();
  for (const request of keys.slice(0, Math.max(0, keys.length - 200))) await cache.delete(request);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(base)
    || request.headers.has("range") || url.pathname === `${base}sw.js`) return;
  const navigation = request.mode === "navigate";
  const hasQuery = !!url.search;
  const key = keyFor(url, navigation || url.pathname.endsWith("/"));
  // Keep query-specific resources separate; embed/theme parameters only alter client rendering.
  if (!navigation && hasQuery) return;
  event.respondWith((async () => {
    const cached = await (await caches.open(precache)).match(key)
      || (key !== readingIndex && await (await caches.open(reading)).match(key))
      || await (await caches.open(runtime)).match(key);
    if (!navigation && cached) return cached;
    try {
      const response = await fetch(request);
      if (response.status >= 500 && cached) return cached;
      if (navigation && response.ok) {
        event.waitUntil(queueReading(key, response.clone()));
      } else if (!navigation && !core.has(key) && !/\.md\.[^/]+\.(?:lean\.)?js$/.test(url.pathname)) {
        event.waitUntil(remember(key, response.clone()).catch(() => {}));
      }
      return response;
    } catch {
      if (cached) return cached;
      if (navigation) return (await caches.open(precache)).match(`${base}offline.html`);
      return Response.error();
    }
  })());
});
