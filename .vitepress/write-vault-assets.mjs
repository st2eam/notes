import fs from "node:fs";
import path from "node:path";

export function writeVaultAssets(root, outDir, attachments) {
  for (const { id } of attachments) {
    if (id.startsWith("public/")) continue;
    const target = path.join(outDir, "vault-assets", id);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, id), target);
  }
}
