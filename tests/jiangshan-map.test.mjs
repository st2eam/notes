import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { containsSite } from "../.vitepress/vault/territory-geometry.mjs";
import { applyRepair, decodeRing, closedRing, permittedSubset, staticConstant, buildPeriods, buildMapOutputs, extractSubset } from "../scripts/history/jiangshan-map.mjs";
import { parseUpstreamData } from "../scripts/history/jiangshan.mjs";
import { defaultMapPlace, selectJiangshanPhase, settlementsAt, describeJiangshanPlace, visibleAt } from "../.vitepress/vault/jiangshan-map.mjs";
import { jiangshanPeriods, jiangshanSettlements, jiangshanSource } from "../.vitepress/vault/jiangshan-catalog.mjs";

const atlasRoot = "public/history/sources/jiangshan/atlas-v2";
const digest = data => createHash("sha256").update(data).digest("hex");
const snapshot = year => JSON.parse(fs.readFileSync("public" + selectJiangshanPhase(year).geometry, "utf8")).features;

test("static extraction and VLQ decoding do not execute upstream code", () => {
  assert.deepEqual(staticConstant('(function(){const D={"r":[]}; throw new Error("never executed")})();', "D"), { r: [] });
  assert.throws(() => staticConstant('(function(){const D=(()=>{throw 1})()})();', "D"));
  assert.deepEqual(decodeRing("AACC"), [[0, 0], [0.01, 0.01]]);
  assert.throws(() => decodeRing("g"), /Truncated/);
  assert.throws(() => decodeRing("?A"), /character/);
  const outer = closedRing([[0, 0], [0, 1], [1, 0]], true);
  assert.deepEqual(outer[0], outer.at(-1));
  const area = r => r.slice(0, -1).reduce((n, p, i) => n + p[0] * r[i + 1][1] - r[i + 1][0] * p[1], 0);
  assert.ok(area(outer) > 0);
  assert.ok(area(closedRing(outer, false)) < 0);
  assert.throws(() => closedRing([[0, 0], [0, 0], [1, 1]], true));
});

test("safe topology subset resolves regions and drops every restricted feature", () => {
  const feature = title => ({ title, shape: { _p: [0] } });
  const raw = { r: ["AACC"], f: [feature("context"), feature("region"), feature("polity"), feature("restricted")],
    d: { neighbors: [0], old: { regions: [1] }, shown: { regionRef: "old", polities: [2], prefectures: [3] }, s_prc: { polities: [3] } } };
  const subset = permittedSubset(raw, [{ phases: [{ id: "shown" }] }]);
  assert.deepEqual(subset.f.map(f => f.title), ["context", "polity", "region"]);
  assert.deepEqual(Object.keys(subset.d), ["neighbors", "shown"]);
  assert.ok(!JSON.stringify(subset).includes("prefectures"));
  raw.d.old = { regionRef: "shown" };
  assert.throws(() => permittedSubset(raw, [{ phases: [{ id: "shown" }] }]), /Cyclic/);
});

test("global exclusions beat shared feature IDs and inherited regions, without cutting a permitted polygon", () => {
  const raw = { r: ["shared", "excluded", "outer"], f: [
    { title: "府", shape: { _p: [0] } }, { title: "同编号", shape: { _p: [1] } },
    { title: "郡", shape: { _p: [2] } }, { title: "秦", role: "main", shape: { _m: [[2], [0]] } },
  ], d: { old: { regions: [1, 2] }, shown: { regionRef: "old", polities: [3], prefectures: [0] },
    other: { prefectures: [1] }, s_prc: { regions: [1] } } };
  const subset = permittedSubset(raw, [{ phases: [{ id: "shown" }] }]);
  assert.deepEqual(subset.f.map(f => f.id), ["jiangshan:3", "jiangshan:2"]);
  assert.deepEqual(subset.d.shown.regions, [1]);
  assert.deepEqual(subset.f[0].shape, { _m: [[0], [1]] });
  assert.deepEqual(subset.r, ["outer", "shared"]);
  assert.deepEqual(subset.review, { excludedFeatureCount: 2, sharedFeaturesExcluded: 1, reusedSourceRingIds: [0] });
  assert.throws(() => permittedSubset(raw, [{ phases: [{ id: "s_prc" }] }]), /Excluded/);
  raw.d.shown.regionRef = "s_prc";
  assert.throws(() => permittedSubset(raw, [{ phases: [{ id: "shown" }] }]), /Excluded/);
});

test("phase coverage assigns transition years to the later phase and stops at 1948", () => {
  assert.equal(selectJiangshanPhase(-404), null);
  assert.equal(selectJiangshanPhase(-403).dynasty, "zhanguo");
  assert.equal(selectJiangshanPhase(-221).dynasty, "qin");
  assert.equal(selectJiangshanPhase(618).dynasty, "tang");
  assert.equal(selectJiangshanPhase(1948).dynasty, "roc");
  assert.equal(selectJiangshanPhase(1949), null);
  assert.equal(selectJiangshanPhase(0), null);
  assert.equal(selectJiangshanPhase(650.1), null);
  for (const period of jiangshanPeriods) for (const phase of period.phases) {
    assert.equal(selectJiangshanPhase(phase.from).id, phase.id);
    assert.equal(selectJiangshanPhase(phase.to).id, phase.id);
    assert.ok(phase.from !== 0 && phase.to !== 0);
  }
  const periods = buildPeriods([{ key: "x", title: "X", fromYear: -2, toYear: 2,
    phases: [{ snap: "s_a", until: 1 }, { snap: "s_b", until: 2 }] }]);
  assert.equal(periods[0].phases[0].to, -1);
});

test("233 updated snapshots cover every year once and replace the legacy Warring States timeline", () => {
  const phases = jiangshanPeriods.flatMap(p => p.phases);
  assert.equal(phases.length, 233);
  assert.equal(new Set(phases.map(p => p.id)).size, 233);
  assert.deepEqual(phases.slice(0, 3).map(({ id, from, to }) => [id, from, to]), [
    ["s_zhanguo_a", -403, -376], ["s_zhanguo_a1", -375, -331], ["s_zhanguo_a2", -330, -317],
  ]);
  for (const [i, phase] of phases.entries()) {
    if (i) assert.equal(phase.from, phases[i - 1].to === -1 ? 1 : phases[i - 1].to + 1);
    assert.ok(phase.to >= phase.from);
  }
  assert.equal(selectJiangshanPhase(-222).id, "s_zhanguo_e6");
  assert.equal(selectJiangshanPhase(1948).id, "s_roc_1948");
  const early = snapshot(-400), next = snapshot(-375);
  const find = (features, name) => features.find(f => f.properties.title === name)?.properties;
  assert.equal(find(early, "秦").role, "main");
  assert.equal(find(early, "秦").id, find(next, "秦").id);
  assert.equal(find(early, "郑").role, "rival");
  assert.equal(find(next, "郑"), undefined);
  assert.equal(find(early, "孔雀帝国"), undefined);
  assert.equal(find(early, "塞琉古（条支）"), undefined);
  assert.equal(early.some(f => f.properties.layer === "region"), false);
  assert.equal(snapshot(641).filter(f => f.properties.layer === "region").length, 13);
  assert.equal(snapshot(1040).filter(f => f.properties.layer === "region").length, 25);
});

test("the updated settlement source switches capitals within a single phase", () => {
  const capitals = year => new Set(settlementsAt(year).filter(s => s.isCapital).map(s => s.ancient));
  assert.equal(settlementsAt(-400).some(s => s.ancient === "咸阳"), false);
  for (const [year, before, after] of [[-386, "晋阳", "邯郸"], [-383, "雍城", "栎阳"],
    [-375, "阳翟", "新郑"], [-364, "安邑", "大梁"], [-350, "栎阳", "咸阳"]]) {
    assert.ok(capitals(year - 1).has(before) && !capitals(year - 1).has(after));
    assert.ok(!capitals(year).has(before) && capitals(year).has(after));
  }
});

test("settlements respect lifetimes, changing names and disjoint capital periods", () => {
  const fixture = [{ dynasty: "x", from: 600, to: 900, ancient: "长安", modern: "西安", coord: [108.941, 34.341],
    appear: 610, vanish: 880, isCapital: true, capitalPeriods: [[618, 689], [705, 800]], eraNames: [{ from: 700, until: 750, zh: "京城" }] }];
  assert.equal(settlementsAt(609, fixture).length, 0);
  assert.equal(settlementsAt(880, fixture).length, 0);
  assert.equal(settlementsAt(690, fixture)[0].isCapital, false);
  assert.equal(settlementsAt(705, fixture)[0].isCapital, true);
  assert.equal(settlementsAt(700, fixture)[0].ancient, "京城");
  assert.equal(settlementsAt(750, fixture)[0].ancient, "长安");
  assert.equal(visibleAt({ appear: 11, vanish: 1048 }, 1048), false);
});

test("place matching uses only upstream coordinates and current snapshot polygons", () => {
  const item = { title: "长安", key: "changan", location: { kind: "point", variants: [{ name: "隋唐长安城", coordinates: [1, 2] }] } };
  const found = describeJiangshanPlace(item, 641);
  assert.deepEqual(found.variant.coordinates, [108.941, 34.341]);
  assert.equal(describeJiangshanPlace(item, 1949).variant, null);
  assert.equal(describeJiangshanPlace({ ...item, title: "从未收录的城" }, 641).variant, null);
  const cities = [{ dynasty: "tang", from: 618, to: 907, ancient: "同名", modern: "甲", coord: [100, 30] },
    { dynasty: "tang", from: 618, to: 907, ancient: "同名", modern: "乙", coord: [110, 30] }];
  const ambiguous = describeJiangshanPlace({ title: "同名", location: { kind: "point" } }, 641, [], undefined, cities);
  assert.equal(ambiguous.variant, null);
  assert.equal(ambiguous.candidates.length, 2);
  assert.deepEqual(describeJiangshanPlace({ title: "同名", location: { kind: "point" } }, 641, [], ambiguous.candidates[1].id, cities).variant.coordinates, [110, 30]);
  const polygon = { type: "Feature", properties: { title: "吐蕃", layer: "polity" }, geometry: { type: "Polygon", coordinates: [] } };
  const region = { title: "吐蕃", location: { kind: "region", variants: [{ geometry: "/geo/old.geojson" }] } };
  assert.equal(describeJiangshanPlace(region, 641, [polygon]).variant.feature, polygon);
  assert.equal(describeJiangshanPlace(region, 641).variant, null);
});

test("event occurrence wins over earlier prose references without inventing a fallback", () => {
  const related = { key: "capital", variant: { coordinates: [116, 40] }, role: "related" };
  const occurrence = { key: "site", variant: { coordinates: [112, 30] }, role: "occurrence" };
  const event = { historyId: "event-example" };
  assert.equal(defaultMapPlace([related, occurrence], event), occurrence);
  assert.equal(defaultMapPlace([related, occurrence], event, "capital"), related);
  assert.equal(defaultMapPlace([related, { ...occurrence, variant: null }], event), undefined);
  assert.equal(defaultMapPlace([related], event), undefined);
});

test("documented event sites use the pinned Jiangshan source and honor their dates", () => {
  assert.equal(jiangshanSource.eventCommit, "897b9ad4e987fcface8728ffdfbe33e801a3dbae");
  assert.notEqual(jiangshanSource.commit, jiangshanSource.eventCommit);
  const url = "https://github.com/DeanChensj/jiangshan-map/blob/897b9ad4e987fcface8728ffdfbe33e801a3dbae/js/map_data.js#L1";
  const variant = { id: "event-site", name: "发生地", from: 700, to: 700, coordinates: [102, 35],
    source: { title: "江山地图", url }, accuracy: "上游事件代表点" };
  const item = { title: "上游聚落目录未列的事件地点", location: { kind: "point", variants: [variant] } };
  assert.deepEqual(describeJiangshanPlace(item, 700).variant.coordinates, [102, 35]);
  assert.equal(describeJiangshanPlace(item, 701).variant, null);
  assert.equal(describeJiangshanPlace(item, null).variant, null);
  assert.deepEqual(describeJiangshanPlace({ ...item, title: "长安" }, 641).variant.coordinates, [108.941, 34.341]);
  const modern = { ...item, location: { ...item.location, variants: [{ ...variant, from: 1949, to: 1949 }] } };
  assert.deepEqual(describeJiangshanPlace(modern, 1949).variant.coordinates, [102, 35]);
  assert.equal(describeJiangshanPlace({ ...item, location: { ...item.location, variants: [{ ...variant,
    source: { title: "旧来源", url: "https://www.geonames.org/1/" } }] } }, 700).variant, null);
});

test("published files are deterministic, checked, and contain no restricted layers", () => {
  const subset = JSON.parse(fs.readFileSync("public/history/jiangshan/source-subset.json", "utf8"));
  const source = JSON.parse(fs.readFileSync(`${atlasRoot}/manifest.json`, "utf8"));
  const raw = fs.readFileSync(`${atlasRoot}/map_data.js.txt`, "utf8");
  assert.equal(source.commit, "4f693d5cdf4255aac120d37587e167a90417b792");
  assert.equal(source.commit, jiangshanSource.commit);
  assert.equal(source.subset.sha256, digest(fs.readFileSync(source.subset.path)));
  assert.equal(source.files.length, 3);
  for (const file of source.files) {
    assert.equal(file.url, `https://raw.githubusercontent.com/DeanChensj/jiangshan-map/${source.commit}/${file.upstreamPath}`);
    if (file.upstreamPath === "js/map_data.js") assert.equal(file.sha256, digest(raw));
    else assert.equal(file.archived, false);
  }
  const dynasties = parseUpstreamData(raw, "DYNASTY_DATA");
  assert.throws(() => extractSubset("invalid", "invalid", dynasties), /checksum/);
  assert.throws(() => buildMapOutputs({ ...subset, atlas: {} }, dynasties), /checksum/);
  const outputs = buildMapOutputs(subset, dynasties);
  for (const [file, content] of outputs) assert.equal(fs.readFileSync(file, "utf8"), content, file);
  const manifest = JSON.parse(outputs.get("public/history/jiangshan/manifest.json"));
  for (const file of manifest.files) assert.equal(digest(fs.readFileSync(file.path)), file.sha256);
  assert.equal(manifest.counts.snapshots, 233);
  assert.equal(jiangshanSettlements.length, 1376);
  assert.ok(jiangshanSettlements.every(s => s.dynasty !== "prc" && s.to <= 1948));
  assert.deepEqual(manifest.review, { excludedFeatureCount: 1946, sharedFeaturesExcluded: 45,
    reusedSourceRingIds: [57, 221, 447, 920] });
  assert.equal(subset.atlas.f.length, new Set(subset.atlas.f.map(f => f.id)).size);
  const roles = new Set();
  for (const [name, content] of outputs) if (name.endsWith(".geojson")) {
    const data = JSON.parse(content);
    assert.ok(data.features.every(f => f.properties.layer !== "prefecture"));
    assert.ok(!name.includes("s_prc"));
    if (name.includes("/snapshots/")) {
      const ids = data.features.map(f => f.properties.id);
      assert.ok(ids.every(id => /^jiangshan:\d+$/.test(id)));
      assert.equal(ids.length, new Set(ids).size);
      for (const f of data.features) if (f.properties.layer === "polity") roles.add(f.properties.role);
    }
  }
  assert.deepEqual([...roles].sort(), ["main", "neighbor", "protectorate", "rival"]);
  const component = fs.readFileSync(".vitepress/theme/components/vault/VaultNoteMap.vue", "utf8");
  assert.ok(!/landMap|selectHistoricalMap|initialMapYear|describePlace\(/.test(component));
});

test("topology recipes retain source membership, features and event locations across all 233 stages", () => {
  const subset = JSON.parse(fs.readFileSync("public/history/jiangshan/source-subset.json", "utf8"));
  const dynasties = parseUpstreamData(fs.readFileSync(atlasRoot + "/map_data.js.txt", "utf8"), "DYNASTY_DATA");
  const source = buildMapOutputs(subset, dynasties, {});
  const distinct = new Set();
  let repaired = 0, unchanged = 0, observations = 0;
  for (const period of jiangshanPeriods) for (const phase of period.phases) {
    const cities = jiangshanSettlements.filter(c => c.dynasty === period.key &&
      Math.max(c.from, phase.from, c.appear ?? -Infinity) <= Math.min(c.to, phase.to, (c.vanish ?? Infinity) - 1));
    observations += cities.length;
    const file = "public" + phase.geometry;
    const before = JSON.parse(source.get(file)).features;
    const after = JSON.parse(fs.readFileSync(file, "utf8")).features;
    assert.equal(after.length, before.length);
    for (const [i, feature] of before.entries()) {
      const published = after[i];
      assert.deepEqual(published.properties, feature.properties);
      const key = JSON.stringify(feature.geometry);
      if (key === JSON.stringify(published.geometry)) { unchanged++; continue; }
      repaired++;
      distinct.add(key);
      const p = feature.properties;
      if (p.anchor) assert.equal(containsSite(published, p.anchor), containsSite(feature, p.anchor));
      for (const city of cities)
        assert.equal(containsSite(published, city.coord), containsSite(feature, city.coord),
          phase.id + " " + p.title + " " + city.ancient);
    }
  }
  assert.deepEqual([repaired, unchanged, distinct.size, observations], [1252, 9602, 303, 18862]);
  const hydro = "public/history/jiangshan/hydro.geojson";
  const lakes = data => JSON.parse(data).features.filter(f => f.properties.kind === "lake");
  const before = lakes(source.get(hydro));
  const after = lakes(fs.readFileSync(hydro, "utf8"));
  assert.equal(after.length, before.length);
  assert.equal(after.filter((f,i) => JSON.stringify(f.geometry) !== JSON.stringify(before[i].geometry)).length, 25);
});

test("400 BCE topology keeps all split islands, classifies holes and eliminates redundant nested boundaries", () => {
  const features = snapshot(-400);
  const shape = title => features.find(f => f.properties.title === title).geometry;
  const qi = shape("齐");
  assert.equal(qi.type, "Polygon");
  assert.equal(qi.coordinates.length, 2);
  assert.ok(qi.coordinates.every(ring => ring.some(([x,y]) => x === 121.49 && y === 36.79)));
  assert.equal(shape("月氏").coordinates.length, 3);
  assert.equal(shape("阿伊努").coordinates.length, 12);
  assert.equal(shape("岛夷诸部").type, "Polygon");
  assert.equal(shape("岛夷诸部").coordinates.length, 1);
  assert.ok(containsSite({geometry:shape("岛夷诸部")}, [120.315,22.54]));
  assert.throws(() => applyRepair(qi, [[["1:99999"]]]), /vertex/);
  assert.throws(() => applyRepair(qi, []), /Empty/);
});
