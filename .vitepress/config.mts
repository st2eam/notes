import fs from "node:fs";
import path from "node:path";
import { browserData } from "./vault/browser-data.mjs";
import { defineConfig } from "vitepress";
import sidebar from "./sidebar";
import { invalidateVaultSnapshot, vaultSnapshot, wikiPlugin } from "./vault/build.mjs";
import { resolveLink, slugify } from "./vault/model.mjs";
import { vaultDevRefresh } from "./vault/dev-refresh.mjs";
import { writeVaultAssets } from "./write-vault-assets.mjs";

const root = process.cwd();
invalidateVaultSnapshot(root);

const base = "/notes/";

export default defineConfig({
  base,
  vite: {
    server: { watch: { usePolling: true, interval: 200 } },
    plugins: [vaultDevRefresh(root)],
  },
  title: "stream's Notes",
  outDir: "docs",
  buildEnd({ outDir }) {
    const snapshot = vaultSnapshot(root);
    writeVaultAssets(root, outDir, snapshot.attachments);
    fs.mkdirSync(path.join(outDir, "vault-details"), { recursive: true });
    for (const [file, json] of browserData(snapshot).files) {
      fs.writeFileSync(path.join(outDir, file), json);
    }
  },
  transformPageData(page) {
    const note = vaultSnapshot(root).notes.find(({ id }) => id === page.relativePath);
    return { vaultHeadings: note?.headings.filter(({ level }) => level > 1) || [] };
  },
  // Share the route map and site config instead of inlining them in every page.
  metaChunk: true,
  srcExclude: [
    "docs/**",
    "public/geo/**/*.md",
    "README.md",
    "AGENTS.md",
    "api-examples.md",
    "markdown-examples.md",
  ],
  description: "A personal knowledge base",
  ignoreDeadLinks: true,
  markdown: {
    math: true,
    anchor: { slugify },
    config(md) {
      md.use(wikiPlugin, (source, reference) =>
        resolveLink(vaultSnapshot(root).notes, source, reference, true),
      );
      md.core.ruler.push("vault-links", (state) => {
        for (const token of state.tokens)
          for (const child of token.children || []) {
            if (child.type !== "link_open") continue;
            const href = child.attrGet("href");
            if (!href || href.startsWith("?") || href.startsWith("#")) continue;
            const resolved = resolveLink(
              vaultSnapshot(root).notes,
              state.env.relativePath || "",
              href,
              false,
            );
            if (resolved?.target) {
              child.attrSet("href", resolved.href);
              child.attrJoin("class", "internal-link");
            }
          }
      });
    },
  },
  head: [
    ["meta", { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" }],
    ["link", { rel: "stylesheet", href: `${base}ui/notes-theme.css` }],
    ["link", { rel: "manifest", href: `${base}manifest.webmanifest` }],
    ["link", { rel: "apple-touch-icon", href: `${base}pwa/apple-touch-icon.png` }],
    ["meta", { name: "theme-color", content: "#fcfcfc" }],
    ["meta", { name: "apple-mobile-web-app-capable", content: "yes" }],
    ["meta", { name: "apple-mobile-web-app-title", content: "Notes" }],
    ["link", { rel: "icon", href: `${base}favicon.ico`, type: "image/x-icon" }],
    [
      "link",
      {
        rel: "icon",
        href: `${base}favicon.png`,
        type: "image/png",
        sizes: "128x128",
      },
    ],
    [
      "script",
      {},
      `(function(){try{var e=new URLSearchParams(window.location.search).get('embed')==='true';var f=window.self!==window.top;if(e||f){document.documentElement.classList.add('embed-mode')}}catch(x){}})()`,
    ],
  ],
  themeConfig: {
    nav: [
      { text: "首页", link: "/" },
      { text: "历史", link: "/历史/" },
    ],
    logo: "/logo.svg",
    sidebar,
    socialLinks: [{ icon: "github", link: "https://github.com/st2eam" }],
    outline: {
      label: "目录",
    },
    docFooter: {
      prev: "上一篇",
      next: "下一篇",
    },
    lastUpdated: {
      text: "最后更新",
    },
    returnToTopLabel: "返回顶部",
    sidebarMenuLabel: "菜单",
    darkModeSwitchLabel: "主题",
  },
});
