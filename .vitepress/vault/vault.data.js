import { vaultSnapshot } from "./build.mjs";
export default {
  load() {
    const { search, ...index } = vaultSnapshot(process.cwd());
    return index;
  },
};
