// The Jiangshan subset has four known crop lines. An isolated point on one
// of them is not an edge. Never generalise this rule to arbitrary straight
// segments, interior rings, or other maps projected into the same viewport.
const frame = [[0, 58, "west"], [0, 152, "east"], [1, 62, "north"], [1, 2, "south"]];
const polygons = geometry => geometry.type === "Polygon" ? [geometry.coordinates] :
  geometry.type === "MultiPolygon" ? geometry.coordinates : [];

export function territoryOutline(feature) {
  const clipped = new Set();
  const coordinates = [];
  const atlas = feature.properties?.id?.startsWith?.("jiangshan:");
  for (const polygon of polygons(feature.geometry)) {
    for (const [index, ring] of polygon.entries()) {
      let run = [];
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1], b = ring[i];
        if (a[0] === b[0] && a[1] === b[1]) continue;
        const side = atlas && !index && frame.find(([axis, value]) => a[axis] === value && b[axis] === value);
        if (side) {
          clipped.add(side[2]);
          run = [];
        } else {
          if (!run.length) { run.push(a); coordinates.push(run); }
          run.push(b);
        }
      }
    }
  }
  return { clipped: [...clipped], geometry: { type: "MultiLineString", coordinates } };
}

export function isCore(feature) {
  return ["main", "rival"].includes(feature.properties?.role);
}

export function territoryKind(p) {
  if (p.sourceTitle) return "地理参照";
  if (p.layer === "region") return "一级区划";
  if (p.role === "protectorate") return "间接管辖";
  if (p.role === "neighbor") return "周边示意";
  return "政权";
}

// Even-odd test, matching Leaflet's polygon fill. This describes what a map
// depicts at a coordinate, never a historical claim of sovereignty.
function inRing([x, y], ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1], [c, d] = ring[i];
    if ((b > y) !== (d > y) && x < a + (y - b) * (c - a) / (d - b)) inside = !inside;
  }
  return inside;
}
export function containsSite(feature, site) {
  return polygons(feature.geometry).some(([shell, ...holes]) =>
    inRing(site, shell) && !holes.some(hole => inRing(site, hole)));
}

export function siteCoverage(features, coord) {
  return [...new Set(features.filter(f => f.properties.layer === "polity" && containsSite(f, coord))
    .map(f => f.properties.title))].join("、") || "未覆盖";
}

// Preserve editorial anchors when valid. For a displaced anchor, use the
// widest filled interval on a horizontal scanline, respecting islands/holes.
export function territoryAnchor(feature) {
  const preferred = feature.properties.anchor;
  if (preferred && containsSite(feature, preferred)) return preferred;
  let best = null, width = 0;
  for (const poly of polygons(feature.geometry)) {
    let min = Infinity, max = -Infinity;
    for (const [, y] of poly[0]) { min = Math.min(min, y); max = Math.max(max, y); }
    for (let j = 1; j < 10; j++) {
      const y = min + (max - min) * j / 10;
      const xs = [];
      for (const ring of poly) for (let i = 1; i < ring.length; i++) {
        const [a, b] = ring[i - 1], [c, d] = ring[i];
        if ((b > y) !== (d > y)) xs.push(a + (y - b) * (c - a) / (d - b));
      }
      xs.sort((a, b) => a - b);
      for (let k = 1; k < xs.length; k += 2) {
        const span = xs[k] - xs[k - 1];
        if (span > width) { best = [(xs[k] + xs[k - 1]) / 2, y]; width = span; }
      }
    }
  }
  return best;
}

// Explicit review of a fixed source ID. The location is unambiguous, but the
// source's "北亚诸部" label contradicts the site. Do not assign a polity.
export function reviewedTerritory(feature) {
  const p = feature.properties;
  if (p.id !== "jiangshan:49" || p.title !== "北亚诸部" || p.role !== "neighbor" ||
      p.anchor?.[0] !== 77.82 || p.anchor?.[1] !== 10.95) return feature;
  return { ...feature, properties: { ...p, title: "南印度（待考）", sourceTitle: p.title } };
}
