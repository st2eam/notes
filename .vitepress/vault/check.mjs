import { pathToFileURL } from "node:url";
import { readVault } from "./build.mjs";

export function noteLinkIssues(vault) {
  return [...vault.issues, ...vault.links.filter((link) => link.kind === "note" && link.reason)]
    .map(({ source, reference, reason }) => ({ source, reference, reason }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const vault = readVault(process.cwd());
    const issues = noteLinkIssues(vault);
    for (const { source, reference, reason } of issues) console.error(`${source}: ${reference} (${reason})`);
    if (issues.length) process.exitCode = 1;
    else console.log(`Checked ${vault.notes.length} notes and ${vault.links.length} relations.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
