// Dedicated world reference. No fallback to other atlases, nearest years or present-day boundaries.
const base = "/geo/clio-world/";
const version = "0.2.2";
const source = {
  title: "Cliopatria v0.2.2 · Seshat Global History Databank and contributors",
  url: "https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2",
};

export const clioSource = {
  id: "clio-world",
  ...source, source, version,
  from: -3400, to: 2024,
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  documentation: base + "SOURCES.md",
  accuracy: "世界政权分期示意。按来源的起止年份筛选，边界和年代均有不确定性。空白表示缺少数据。仅供跨区域参照。",
};

export function clioYearSupported(year) {
  return Number.isInteger(year) && year !== 0 && year >= clioSource.from && year <= clioSource.to;
}

function check(ok) {
  if (!ok) throw new Error("Invalid Cliopatria v" + version + " data");
}

// Encoded polyline, 5 decimal places. The builder omits the closing vertex.
function decodeRing(line) {
  check(typeof line === "string");
  let index = 0, x = 0, y = 0;
  function delta() {
    let value = 0, shift = 0;
    while (shift < 30) {
      const digit = line.charCodeAt(index++) - 63;
      check(digit >= 0 && digit <= 63);
      value |= (digit & 31) << shift;
      if (digit < 32) return (value >>> 1) ^ -(value & 1);
      shift += 5;
    }
    throw new Error("Malformed Cliopatria coordinate");
  }
  const points = [];
  while (index < line.length) {
    y += delta();
    x += delta();
    check(Math.abs(x) <= 18000000 && Math.abs(y) <= 9000000);
    points.push([x / 100000, y / 100000]);
  }
  check(points.length >= 3);
  points.push([...points[0]]);
  return points;
}

// Data objects are immutable. Decoded rings can be reclaimed when the caller evicts a shard.
const decoded = new WeakMap();
function geometryFor(shard, refs) {
  let cache = decoded.get(shard);
  if (!cache) {
    cache = new Map();
    decoded.set(shard, cache);
  }
  const polygon = (indices) => {
    check(Array.isArray(indices) && indices.length);
    return indices.map((key) => {
      check(Number.isInteger(key) && key >= 0 && key < shard.rings.length);
      if (!cache.has(key)) cache.set(key, decodeRing(shard.rings[key]));
      return cache.get(key);
    });
  };
  return Array.isArray(refs[0])
    ? { type: "MultiPolygon", coordinates: refs.map(polygon) }
    : { type: "Polygon", coordinates: polygon(refs) };
}

/** loadJson accepts a site-relative path and returns parsed JSON. Cache and cancellation belong to the caller. */
export async function loadClioWorld(year, loadJson) {
  const collection = { type: "FeatureCollection", sourceId: clioSource.id, year, features: [] };
  if (!clioYearSupported(year)) return collection;
  const manifest = await loadJson(base + "manifest.json");
  check(manifest?.version === version && Array.isArray(manifest.shards));
  const entry = manifest.shards.find(({ first, last }) => first <= year && year <= last);
  check(entry && /^world-\d+\.json$/.test(entry.file));
  const shard = await loadJson(base + entry.file);
  check(shard?.version === version && shard.first === entry.first && shard.last === entry.last &&
    Array.isArray(shard.entities) && Array.isArray(shard.rows) && Array.isArray(shard.rings));

  for (const [key, from, to, sourceIndex, anchor, shape] of shard.rows) {
    if (year < from || year > to) continue;
    const [id, originalName, translation, wikidata] = shard.entities[key];
    collection.features.push({
      type: "Feature", id,
      properties: {
        id, layer: "polity", title: translation || originalName, originalName, anchor,
        from, to, sourceIndex, sourceId: clioSource.id, wikidata,
      },
      geometry: geometryFor(shard, shape),
    });
  }
  check(collection.features.length);
  return collection;
}
