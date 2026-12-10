import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { pageAssets } from "./page-assets.mjs";

export function buildPwa(directory, base = "/notes/") {
  const digest = createHash("sha256");
  const core = new Set(["index.html", "embeds/notes-home/index.html", "ui/notes-theme.css", "offline.html", "manifest.webmanifest", "hashmap.json", "favicon.png", "favicon.ico", "logo.svg"]);
  const assetType = /\.(?:js|mjs|css|woff2?)$/;
  const home = fs.readFileSync(path.join(directory, "index.html"), "utf8");
  for (const url of pageAssets(home, base, "https://notes.invalid")) {
    const file = decodeURIComponent(url.slice(base.length));
    if (assetType.test(file)) core.add(file);
  }
  const files = [];
  function walk(folder, prefix = "") {
    const entries = fs.readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const relative = prefix + entry.name;
      if (entry.isDirectory()) {
        walk(path.join(folder, entry.name), relative + "/");
      } else if (relative !== "sw.js") {
        const bytes = fs.readFileSync(path.join(folder, entry.name));
        digest.update(relative).update(bytes);
        const essential = core.has(relative) || relative.startsWith("pwa/") || /^vault-search-[a-f0-9]+\.json$/.test(relative);
        if (essential) files.push(base + relative.split("/").map(encodeURIComponent).join("/"));
      }
    }
  }
  walk(directory);
  const published = new Set(files.map((file) => decodeURIComponent(file.slice(base.length))));
  for (const file of [...core].filter((file) => file.startsWith("assets/"))) {
    if (!published.has(file)) throw new Error("Missing published PWA asset: " + file);
  }
  if (files.length >= 100) throw new Error("PWA precache must stay below 100 resources");
  const template = fs.readFileSync(fileURLToPath(new URL("./worker.js", import.meta.url)), "utf8");
  const reader = pageAssets.toString();
  digest.update(template).update(reader);
  const version = digest.digest("hex").slice(0, 16);
  const source = template.replace("__PWA_CONFIG__", () => JSON.stringify({ base, version, files }))
    .replace("__PWA_ASSET_READER__", () => reader);
  fs.writeFileSync(path.join(directory, "sw.js"), source);
  return { version, files };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = buildPwa(path.resolve("docs"));
  console.log(`PWA: ${result.files.length} offline resources, version ${result.version}`);
}
