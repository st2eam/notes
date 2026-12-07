import { createHash } from "node:crypto";
import { noteGeoTime } from "./geo.mjs";
import { detailBucket } from "./detail-path.mjs";

const snapshots = new WeakMap();
const fingerprint = (json) => createHash("sha256").update(json).digest("hex").slice(0, 12);

export function browserData(vault) {
  if (snapshots.has(vault)) return snapshots.get(vault);
  const details = new Map(vault.notes.map(({ id, excerpt }) => [id, { excerpt, incoming: [], outgoing: [] }]));
  for (const link of vault.links) {
    if (link.source === link.target) continue;
    details.get(link.source)?.outgoing.push(link);
    details.get(link.target)?.incoming.push(link);
  }

  const buckets = Array.from({ length: 64 }, () => ({}));
  const notes = vault.notes.map((note) => {
    const { id, geo, geoReferences, headings, excerpt, categories, ...summary } = note;
    const detail = details.get(id);
    buckets[detailBucket(id)][id] = { ...detail, categories };
    return {
      id, ...summary,
      categories: categories.map(({ path }) => ({ path })),
      backlinkCount: new Set(detail.incoming.map((link) =>
        [link.source, link.relationType || "citation", link.label || "", link.anchor].join("\0"),
      )).size,
      hasMap: Boolean(geo?.place || geo?.locationNote || geoReferences?.length || note.tags.includes("地点") || noteGeoTime(note)),
    };
  });
  const detailFiles = new Map(buckets.map((bucket, index) => {
    const json = JSON.stringify(bucket);
    return [`vault-details/${index}-${fingerprint(json)}.json`, json];
  }));
  const search = JSON.stringify(vault.search);
  const searchPath = `vault-search-${fingerprint(search)}.json`;
  const result = {
    summary: { notes, categories: vault.categories, detailPaths: [...detailFiles.keys()], searchPath },
    files: new Map([...detailFiles, [searchPath, search]]),
  };
  snapshots.set(vault, result);
  return result;
}
