import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { clioSource, clioYearSupported, loadClioWorld } from "../.vitepress/vault/clio-world.mjs";

const read = (url) => readFileSync(new URL("../public" + url, import.meta.url));
const json = (url) => JSON.parse(read(url));
const base = "/geo/clio-world/";
const manifest = json(base + "manifest.json");

test("Cliopatria only requests a manifest and the selected period, never an adjacent year or another atlas", async () => {
  assert.match(clioSource.url, /\/releases\/tag\/v0\.2\.2$/);
  assert.equal(clioSource.license, "CC BY 4.0");
  assert.match(read(base + "LICENSE.txt").toString(), /creativecommons.org\/licenses\/by\/4.0/);
  assert.match(read(clioSource.documentation).toString(), /Seshat Global History Databank/);
  for (const value of [-3401, 0, 2025, 0.5, "-400", null, undefined, NaN]) {
    assert.equal(clioYearSupported(value), false);
    assert.deepEqual((await loadClioWorld(value, assert.fail)).features, []);
  }
  const urls = [];
  const world = await loadClioWorld(-400, async (url) => {
    urls.push(url);
    return json(url);
  });
  assert.deepEqual(urls, [base + "manifest.json", base + "world-00.json"]);
  assert.equal(world.sourceId, "clio-world");
  assert.equal(world.type, "FeatureCollection");
  assert.equal(world.year, -400);
  assert.equal(world.features.length, 32);
  const polities = new Map(world.features.map((feature) => [feature.properties.title, feature]));
  for (const name of "秦楚齐燕赵魏韩") assert.ok(polities.has(name));
  assert.equal(polities.get("秦").properties.originalName, "Qin");
  assert.ok(world.features.every((f) => !/Maurya|Seleucid/.test(f.properties.originalName)));
  const persia = polities.get("波斯（阿契美尼德）").geometry;
  const longitudes = persia.coordinates.flat(persia.type === "Polygon" ? 1 : 2).map(([x]) => x);
  assert.ok(Math.min(...longitudes) < 20 && Math.max(...longitudes) > 72);
  const later = (await loadClioWorld(-350, json)).features.find((f) => f.properties.title === "秦");
  assert.equal(later.id, polities.get("秦").id);
  assert.equal(later.properties.from, -350);
  assert.equal(polities.get("秦").properties.to, -351);
});

test("Cliopatria handles the BCE/CE change as two adjacent years", async () => {
  const rome = async (year) => (await loadClioWorld(year, json)).features.find((f) => f.properties.originalName === "Roman Empire");
  const before = await rome(-1);
  const after = await rome(1);
  assert.equal(before.properties.to, -1);
  assert.equal(after.properties.from, 1);
  assert.equal(before.id, after.id);
});

test("Cliopatria rejects inconsistent manifests, malformed rings and missing data", async () => {
  await assert.rejects(loadClioWorld(-400, () => ({ version: "0.2.1", shards: [] })), /Cliopatria/);
  const first = manifest.shards[0];
  await assert.rejects(loadClioWorld(-400, () => ({ ...manifest, shards: [{ ...first, file: "../other.json" }] })), /Cliopatria/);
  const pack = json(base + first.file);
  const load = (url) => url.endsWith("manifest.json") ? manifest : pack;
  pack.rings.fill("!");
  await assert.rejects(loadClioWorld(-400, load), /Cliopatria/);
  pack.rows.length = 0;
  await assert.rejects(loadClioWorld(-400, load), /Cliopatria/);
});

function inside([x, y], ring) {
  let result = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1];
    const [c, d] = ring[i];
    if ((b > y) !== (d > y) && x < a + ((y - b) * (c - a)) / (d - b)) result = !result;
  }
  return result;
}

function checkGeometry({ geometry, properties: { anchor, originalName } }) {
  const polygons = geometry.type === "MultiPolygon" ? geometry.coordinates : [geometry.coordinates];
  assert.ok(polygons.some(([outer, ...holes]) => inside(anchor, outer) && !holes.some((hole) => inside(anchor, hole))), originalName);
  for (const rings of polygons) {
    for (const [index, ring] of rings.entries()) {
      assert.ok(ring.length >= 4);
      assert.deepEqual(ring[0], ring.at(-1));
      let area = 0;
      for (let i = 1; i < ring.length; i++) {
        const [x, y] = ring[i - 1];
        const [u, v] = ring[i];
        assert.ok(Math.abs(x) <= 180 && Math.abs(y) <= 90 && Math.abs(x - u) <= 180);
        area += x * v - u * y;
      }
      assert.ok(index === 0 ? area > 0 : area < 0);
    }
  }
}

test("Only the seven E5 repair targets use topology-aware rounding and decode without edge crossings", async () => {
  // Check the actual browser decoder on the affected periods. Use integer grid
  // coordinates so a shared endpoint is not mistaken for a proper crossing.
  const cases = [
    [1857, 523, 43, 2], [3134, 870, 6, 3], [4607, 1111, 1, 0],
    [7174, 1475, 2, 0], [7344, 1497, 2, 0], [7937, 1564, 2, 0], [9412, 1741, 18, 5],
  ];
  assert.deepEqual(manifest.precisionRepairs, cases.map(([index]) => index));
  const side = ([a,b], [c,d], [x,y]) => Math.sign((c - a) * (y - b) - (d - b) * (x - a));
  for (const [index, year, parts, holes] of cases) {
    const world = await loadClioWorld(year, json);
    const { geometry } = world.features.find((feature) => feature.properties.sourceIndex === index);
    const polygons = geometry.type === "MultiPolygon" ? geometry.coordinates : [geometry.coordinates];
    assert.equal(polygons.length, parts);
    assert.equal(polygons.flat().length - parts, holes);
    const edges = [];
    for (const ring of polygons.flat()) {
      const points = ring.map((point) => point.map((value) => Math.round(value * 100000)));
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        for (const [c, d] of edges) {
          if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0)
            assert.fail(`Crossing in Cliopatria geometry ${index}`);
        }
        edges.push([a, b]);
      }
    }
  }
});

test("All 5,424 years and all 11,504 source records decode to dated polygons with interior anchors", async () => {
  const checked = new Set();
  const names = json(base + "names.zh.json");
  let previous = clioSource.from - 1, years = 0;
  assert.equal(manifest.version, clioSource.version);
  for (const shard of manifest.shards) {
    assert.equal(shard.first, previous === -1 ? 1 : previous + 1);
    const payload = read(base + shard.file);
    assert.equal(createHash("sha256").update(payload).digest("hex"), shard.sha256);
    assert.equal(payload.length, shard.bytes);
    const pack = JSON.parse(payload);
    const load = (url) => url === base + "manifest.json" ? manifest : url === base + shard.file ? pack : assert.fail(url);
    for (let year = shard.first; year <= shard.last; year++) {
      if (year === 0) continue;
      years++;
      assert.ok(clioYearSupported(year));
      const { features } = await loadClioWorld(year, load);
      const ids = new Set();
      for (const feature of features) {
        const p = feature.properties;
        assert.ok(p.from <= year && year <= p.to);
        ids.add(feature.id);
        if (checked.has(p.sourceIndex)) continue;
        checked.add(p.sourceIndex);
        assert.equal(feature.id, p.id);
        assert.equal(p.layer, "polity");
        assert.equal(p.sourceId, clioSource.id);
        assert.ok(p.originalName && !p.originalName.startsWith("("));
        assert.equal(p.title, names[p.originalName] || p.originalName);
        checkGeometry(feature);
      }
      assert.equal(ids.size, features.length);
    }
    previous = shard.last;
  }
  assert.equal(previous, clioSource.to);
  assert.equal(years, 5424);
  assert.equal(checked.size, 11504);
});
