import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { reviewedTerritory, containsSite, isCore, siteCoverage, territoryAnchor, territoryKind, territoryOutline } from "../.vitepress/vault/territory-geometry.mjs";
import { historyMapContext, mapSettlementsAt, phaseExclusions } from "../.vitepress/vault/history-map.mjs";
import { describeJiangshanPlace, selectJiangshanPhase, settlementsAt } from "../.vitepress/vault/jiangshan-map.mjs";
import { loadClioWorld } from "../.vitepress/vault/clio-world.mjs";

const read = path => JSON.parse(fs.readFileSync("public" + path, "utf8"));
const shapes = year => read(selectJiangshanPhase(year).geometry).features;
const china = { id: "历史/中国史/index.md" };
const world = { id: "历史/世界史/index.md" };

test("closed hit areas and open stroke paths differ only at the known Jiangshan frame", () => {
  const ring = [[58, 4], [62, 4], [62, 62], [58, 62], [58, 38], [58, 4]];
  const hole = [[59, 6], [60, 6], [60, 8], [59, 8], [59, 6]];
  const island = [[151, 2], [152, 2], [152, 5], [151, 2]];
  const feature = {properties: {id: "jiangshan:123", anchor: [59.5, 7]}, geometry: {
    type: "MultiPolygon", coordinates: [[ring, hole], [island]] }};
  const original = structuredClone(feature);
  const {clipped, geometry} = territoryOutline(feature);
  assert.deepEqual(clipped.sort(), ["east", "north", "south", "west"]);
  assert.equal(geometry.type, "MultiLineString");
  assert.deepEqual(geometry.coordinates, [ring.slice(0,3), hole, island.slice(-2)]);
  assert.deepEqual(feature, original);
  assert.equal(containsSite(feature, [58.001, 6]), true);
  assert.equal(containsSite(feature, [59.5, 7]), false);
  assert.equal(containsSite(feature, territoryAnchor(feature)), true);
  feature.properties.id = "clio-example";
  assert.deepEqual(territoryOutline(feature).geometry.coordinates, [ring, hole, island]);
});

test("the 400 BCE view has 16 primary polities, open edges on the west and reliable anchors", () => {
  const features = shapes(-400);
  assert.equal(features.length, 38);
  assert.equal(features.filter(isCore).length, 16);
  assert.equal(features.filter(f => territoryKind(f.properties) === "周边示意").length, 22);
  assert.equal(territoryKind({role:"protectorate"}), "间接管辖");
  assert.equal(features.filter(f => territoryOutline(f).clipped.includes("west")).length, 4);
  for (const f of features) {
    assert.ok(containsSite(f, territoryAnchor(f)), f.properties.title);
    for (const line of territoryOutline(f).geometry.coordinates)
      assert.ok(!line.some(([x,y], i) => i && ((x === 58 && line[i-1][0] === 58) || (y === 62 && line[i-1][1] === 62))));
  }
  const wei = features.find(f => f.properties.title === "魏");
  const item = { name: "魏国", location: { kind: "polity" } };
  assert.equal(describeJiangshanPlace(item, -400, features).variant.id, wei.properties.id);
  assert.equal(describeJiangshanPlace(item, 240, features).variant, null);
});

test("source switching keeps independent references and separate load paths", async () => {
  const local = historyMapContext(china, -400, true);
  assert.equal(local.world, false);
  assert.equal(read(local.landPath).features[0].geometry.type, "MultiPolygon");
  assert.equal(historyMapContext(china, -400, true, false, {hydro: false}).paths.length, 2);
  for (const note of [china, world]) {
    const ref = historyMapContext(note, -400, true, false, {world:true});
    assert.equal(ref.historical, null);
    assert.equal(ref.reference, null);
    assert.deepEqual(ref.paths, [ref.landPath]);
  }
  assert.equal(historyMapContext(world, -400, true).world, true);
  assert.equal(historyMapContext(world, -4000, true).world, false);
  assert.equal(historyMapContext(china, -400, false, false, {world:true}).world, false);
  const clio = await loadClioWorld(-400, read);
  for (const [name, localName, worldName] of [["安邑","魏","韩"],["新郑","郑","楚"],["雍城","秦","未覆盖"]]) {
    const {coord} = settlementsAt(-400).find(c => c.ancient === name);
    assert.equal(siteCoverage(shapes(-400), coord), localName);
    assert.equal(siteCoverage(clio.features, coord), worldName);
  }
});

test("the Zheng and Han capitals share a site while the raw catalogue retains its provenance", () => {
  const city = year => mapSettlementsAt(year).find(c => c.ancient === "新郑");
  assert.equal(settlementsAt(-400).find(c => c.ancient === "新郑").isCapital, false);
  for (const year of [-403,-400,-376,-375,-350]) {
    const item = city(year);
    assert.equal(item.seat, year < -375 ? "郑" : "韩");
    assert.equal(item.isCapital, true);
    assert.deepEqual(item.coord, city(-400).coord);
    assert.equal(siteCoverage(shapes(year),item.coord), item.seat);
  }
  assert.equal(selectJiangshanPhase(-341).id, selectJiangshanPhase(-340).id);
  const xianyang = year => Boolean(mapSettlementsAt(year).find(c => c.ancient === "咸阳")?.isCapital);
  assert.equal(xianyang(-351), false);
  assert.equal(xianyang(-350), true);
});

test("contextual polities do not appear before the reference dates within a phase", () => {
  const rules = JSON.parse(fs.readFileSync("scripts/history/territory-rules.json", "utf8"));
  for (const year of [-324,-313]) {
    const phase = selectJiangshanPhase(year);
    const names = phaseExclusions(phase, year);
    const rule = rules.lifetimes.find(r => r.since === year + 1);
    assert.deepEqual(names.toSorted(), rule.names.filter(n => shapes(year).some(f => f.properties.title === n)).toSorted());
    assert.deepEqual(phaseExclusions(phase,year + 1), []);
  }
});

test("the mismatched South India label is flagged without assigning a replacement polity", () => {
  const raw = shapes(-400).find(f => f.properties.id === "jiangshan:49");
  const display = reviewedTerritory(raw);
  assert.equal(raw.properties.title, "北亚诸部");
  assert.equal(display.properties.title, "南印度（待考）");
  assert.equal(territoryKind(display.properties), "地理参照");
  assert.equal(display.geometry, raw.geometry);
  const corrected = { ...raw, properties: { ...raw.properties, title: "已修订" } };
  assert.equal(reviewedTerritory(corrected), corrected);
});

test("rendered outlines and label anchors pass the full historical catalogue", async () => {
  const {jiangshanPeriods} = await import("../.vitepress/vault/jiangshan-catalog.mjs");
  const audited = {polities:0, west:0, reviewed:0};
  for (const phase of jiangshanPeriods.flatMap(period => period.phases)) {
    let hasWest = false;
    for (const feature of read(phase.geometry).features) {
      if (feature.properties.layer !== "polity") continue;
      const {geometry, clipped} = territoryOutline(feature);
      hasWest ||= clipped.includes("west");
      const display = reviewedTerritory(feature);
      if (display !== feature) audited.reviewed++;
      const anchor = territoryAnchor(display);
      assert.ok(anchor && containsSite(display, anchor), phase.id + " " + display.properties.title);
      for (const line of geometry.coordinates) {
        const hasFrameEdge = line.some(([x,y], i) => i && (
          (line[i-1][0] === x && (x === 58 || x === 152)) ||
          (line[i-1][1] === y && (y === 2 || y === 62))));
        assert.ok(!hasFrameEdge, phase.id + " " + display.properties.title);
      }
      audited.polities++;
    }
    if (hasWest) audited.west++;
  }
  assert.deepEqual(audited, {polities:6179, west:233, reviewed:21});
});
