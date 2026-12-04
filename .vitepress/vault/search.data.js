import { vaultSnapshot } from "./build.mjs";
export default {
  load() {
    return vaultSnapshot(process.cwd()).search;
  },
};
