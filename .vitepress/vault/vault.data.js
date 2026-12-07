import { vaultSnapshot } from "./build.mjs";
import { browserData } from "./browser-data.mjs";

export default {
  load() {
    return browserData(vaultSnapshot(process.cwd())).summary;
  },
};
