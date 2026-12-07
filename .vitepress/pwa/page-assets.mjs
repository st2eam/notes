// VitePress writes the entry, transitive imports, styles and fonts into the head.
export function pageAssets(html, base, origin) {
  const head = html.split("</head>", 1)[0];
  const assets = new Set();
  for (const [tag] of head.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const ref = tag.match(/\b(?:href|src)="([^"]+)"/i)?.[1];
    if (!ref?.startsWith(base + "assets/")) continue;
    const url = new URL(ref, origin);
    if (url.origin !== origin || !url.pathname.startsWith(base + "assets/") || url.search || url.hash) continue;
    assets.add(url.pathname);
    if (url.pathname.endsWith(".lean.js")) assets.add(url.pathname.replace(/\.lean\.js$/, ".js"));
  }
  return [...assets];
}
