import path from "node:path";
import { browserData } from "./browser-data.mjs";
import { redirectTarget } from "../redirects.mjs";
import { watchGitTimes } from "./note-times.mjs";
import { invalidateVaultSnapshot, isVaultNotePath, vaultSnapshot } from "./build.mjs";

export function vaultDevRefresh(root) {
  return {
    name: "vault-dev-refresh",
    configureServer(server) {
      let timer;
      const scheduleRefresh = () => {
        invalidateVaultSnapshot(root);
        clearTimeout(timer);
        timer = setTimeout(() => {
          try {
            vaultSnapshot(root);
            // Data loader exports and layout snapshots must be loaded together.
            server.moduleGraph.invalidateAll();
            server.ws.send({ type: "full-reload" });
          } catch (error) {
            server.config.logger.warn("Knowledge base refresh: " + error.message);
          }
        }, 300);
      };
      const changed = (file) => {
        const relative = path.relative(root, file).replaceAll("\\", "/");
        if (isVaultNotePath(relative)) scheduleRefresh();
      };
      const stopGitWatch = watchGitTimes(root, scheduleRefresh);
      server.watcher.on("add", changed).on("unlink", changed).on("change", changed);
      server.httpServer?.once("close", () => {
        stopGitWatch();
        clearTimeout(timer);
        for (const event of ["add", "unlink", "change"]) server.watcher.off(event, changed);
      });
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url || "/", "http://localhost");
        const prefix = server.config.base.replace(/\/$/, "") + "/";
        const file = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname.slice(1);
        if (file.startsWith("vault-details/") || file.startsWith("vault-search-")) {
          const json = browserData(vaultSnapshot(root)).files.get(file);
          res.statusCode = json ? 200 : 404;
          res.setHeader("Content-Type", "application/json; charset=UTF-8");
          return res.end(json || "{}");
        }
        if (!url.pathname.endsWith(".html") && !url.pathname.endsWith("/")) return next();
        const target = redirectTarget(url.pathname);
        if (!target) return next();
        const destination = server.config.base.replace(/\/$/, "") + target + ".html";
        if (decodeURIComponent(url.pathname) === destination) return next();
        res.statusCode = 302;
        res.setHeader("Location", encodeURI(destination) + url.search);
        res.end();
      });
    },
  };
}
