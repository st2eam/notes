import { vaultSnapshot } from "./build.mjs";

export default {
  load() {
    const { links, attachments } = vaultSnapshot(process.cwd());
    return {
      links: links.map(({ source, target, kind, relationType, label, status, directed }) =>
        ({ source, target, kind, relationType, label, status, directed })),
      attachments,
    };
  },
};
