#!/usr/bin/env python3
"""Audit the published historical atlas offline. Never mutate map inputs."""
import argparse
from collections import Counter, defaultdict
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

import numpy as np
import shapely as geo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BASE = Path("public/history/jiangshan")
CATALOG = Path(".vitepress/vault/jiangshan-catalog.mjs")
PROVENANCE = Path("public/history/sources/jiangshan/atlas-v2/manifest.json")
RULES = HERE / "territory-rules.json"
BASELINE = HERE / "territory-baseline.json"
SUMMARY = HERE / "territory-summary.json"


def read(path):
    return json.loads(path.read_bytes())


def encode(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf8")


def digest(data):
    return sha256(data).hexdigest()


def check(condition, message):
    if not condition:
        raise ValueError(message)


def source_check(root, source, rules, phase_ids):
    manifest = read(root / BASE / "manifest.json")
    upstream = read(root / PROVENANCE)
    commit = rules["sourceCommit"]
    for doc in (manifest, source, upstream):
        check(doc["commit"] == commit and doc["license"] == rules["license"], "来源版本或许可不一致")
    check(manifest["sourceManifest"] == str(PROVENANCE), "源清单路径错误")
    license_file = (root / BASE / manifest["licenseFile"]).resolve()
    check(license_file == (root / PROVENANCE.parent / upstream["licenseFile"]).resolve()
          and license_file.is_relative_to(root) and "GNU GENERAL PUBLIC LICENSE" in license_file.read_text(),
          "缺少 GPL 许可")
    subset = upstream["subset"]
    check(subset["path"] == str(BASE / "source-subset.json") and
          manifest["subsetHash"] == subset["sha256"] == digest((root / subset["path"]).read_bytes()),
          "来源子集校验失败")
    check({"CHGIS/Hartwell prefectures", "DataV modern provinces"} <= set(subset["excluded"])
          and subset["excluded"] == manifest["excluded"], "排除项声明不完整")
    archive = read(root / subset["path"])
    check(archive["commit"] == commit and archive["license"] == rules["license"] and
          archive["upstreamHashes"] == manifest["upstreamHashes"], "来源子集版本错误")
    index = archive["atlas"]["d"]
    check(set(index) == phase_ids | {"neighbors"} and all(
        set(index[pid]) == {"caption", "regions", "polities"} for pid in phase_ids
    ), "存在未授权的阶段或图层")
    check({entry["url"] for entry in upstream["files"]} == set(manifest["sourceFiles"].values())
          and len(upstream["files"]) == 3, "原始来源清单不完整")
    for entry in upstream["files"]:
        url = entry["url"]
        check(url == f"https://raw.githubusercontent.com/DeanChensj/jiangshan-map/{commit}/" + entry["upstreamPath"],
              "原始来源 URL 不匹配")
        key = next((k for k, u in manifest["sourceFiles"].items() if u == url), None)
        check(key and entry["sha256"] == manifest["upstreamHashes"][key], "来源摘要不一致")
        if key == "settlements":
            check(entry["path"] == "map_data.js.txt" and
                  digest((root / PROVENANCE.parent / entry["path"]).read_bytes()) == entry["sha256"], "聚落来源校验失败")
        else:
            check(entry["archived"] is False and "path" not in entry, "混合许可源文件不得整包发布")
    recipes = root / "scripts/history/territory-repairs.json"
    check(manifest["topology"] == {"recipes": str(recipes.relative_to(root)), "sha256": digest(recipes.read_bytes()),
                                   "repairedShapes": len(read(recipes))}, "修复清单或摘要不符")
    required = {BASE / "snapshots" / (pid + ".geojson") for pid in phase_ids}
    actual = {p.relative_to(root) for p in (root / BASE / "snapshots").glob("*.geojson")}
    files = {Path(f["path"]): f["sha256"] for f in manifest["files"]}
    check(required == actual and required | {CATALOG, BASE / "settlements.json"} <= files.keys()
          and len(required) == manifest["counts"]["snapshots"], "阶段、快照文件或清单不匹配")
    for path, expected in files.items():
        check((root / path).resolve().is_relative_to(root) and digest((root / path).read_bytes()) == expected,
              f"发布文件校验失败 {path}")
    return archive["atlas"]


def catalog(root, rules):
    # Read JSON literals only. Never execute generated or downloaded JavaScript.
    text = (root / CATALOG).read_text(encoding="utf8")
    constants = {name: json.loads(value) for name, value in
                 re.findall(r"^export const (jiangshan\w+) = (.+);$", text, re.M)}
    periods = constants["jiangshanPeriods"]
    towns = constants["jiangshanSettlements"]
    phases = []
    expected, end = rules["coverage"]
    for period in periods:
        check(period["from"] == expected and period["phases"], "朝代范围不连续")
        for phase in period["phases"]:
            pid = phase["id"]
            check(phase["from"] == expected and phase["to"] >= expected and expected and phase["to"], f"阶段缺年或交叠 {pid}")
            check(re.fullmatch(r"s_[a-zA-Z0-9_]+", pid) and
                  phase["geometry"] == f"/history/jiangshan/snapshots/{pid}.geojson", f"阶段路径错误 {pid}")
            expected = phase["to"] + 1 or 1
            phases.append(dict(phase, dynasty=period["key"]))
        check(period["to"] == phases[-1]["to"], "朝代结束年份错误")
    ids = {p["id"] for p in phases}
    check(len(ids) == len(phases) and phases[-1]["to"] == end, "重复阶段或时间覆盖不全")
    atlas = source_check(root, constants["jiangshanSource"], rules, ids)
    check(towns == read(root / BASE / "settlements.json"), "聚落表与目录不一致")
    for c in towns:
        check(c["from"] <= c["to"] and len(c["coord"]) == 2 and
              np.all(np.abs(c["coord"]) <= [180, 90]), "聚落坐标或日期无效")
    return phases, towns, atlas


@dataclass
class Area:
    title: str
    layer: str
    key: str
    shape: object
    role: str = ""


def inspect_geometry(raw, min_clip):
    # GEOS auto-closes rings, so check raw endpoints first.
    kind = raw["type"]
    check(kind in ("Polygon", "MultiPolygon"), "仅允许面")
    polygons = [raw["coordinates"]] if kind == "Polygon" else raw["coordinates"]
    clips = []
    for polygon in polygons:
        check(polygon, "空面")
        for i, ring in enumerate(polygon):
            check(len(ring) >= 4 and ring[0] == ring[-1], "环未闭合或点数不足")
            xy = np.asarray(ring, dtype=float)
            check(xy.shape == (len(ring), 2) and np.all(np.abs(xy) <= [180, 90]), "经纬度无效")
            if i == 0:
                delta = np.abs(np.diff(xy, axis=0))
                for k in np.flatnonzero((delta.max(axis=1) >= min_clip) & (delta.min(axis=1) < 1e-8)):
                    clips.append([ring[k], ring[k + 1]])
    shape = geo.geometry.shape(raw)
    reason = None
    if not shape.is_valid:
        reason = geo.is_valid_reason(shape)
        # Continue diagnosis on a copy after recording the blocking defect.
        shape = geo.make_valid(shape, method="structure", keep_collapsed=False)
    check(not shape.is_empty and shape.is_valid and shape.area > 0, "无可分析的有效面积")
    return shape, reason, clips


def active_seat(city, lo, hi):
    first = max(lo, city["from"], city.get("appear", lo))
    last = min(hi, city["to"], city.get("vanish", hi + 1) - 1)
    windows = city.get("capitalPeriods")
    return bool(city.get("isCapital") and first <= last and
                (not windows or any(a <= last and b >= first for a, b in windows)))


def visible(city, lo, hi):
    return max(lo, city["from"], city.get("appear", lo)) <= min(hi, city["to"], city.get("vanish", hi + 1) - 1)


class Audit:
    def __init__(self, rules):
        self.rules = rules
        self.limits = rules["thresholds"]
        self.cache = {}
        self.overlaps = {}
        self.reused = {}
        self.renamed = set()
        self.findings = []
        self.stats = Counter()
        self.focus = []
        self.phase = {}

    def issue(self, code, subjects, *, block=False, identity=None, **evidence):
        # Match the specific subjects and their geometry, not just a total count.
        key = digest(encode([code, subjects, identity if identity is not None else evidence]).encode())[:24]
        self.findings.append(dict(phase=self.phase["id"], code=code, subjects=subjects,
                                  level="block" if block else "review", key=key, evidence=evidence))

    def areas(self, fc, atlas=None):
        check(fc["type"] == "FeatureCollection" and fc["license"] == self.rules["license"]
              and "DeanChensj/jiangshan-map" in fc["attribution"], "快照许可或署名缺失")
        layers = {"polity": [], "region": []}
        if atlas:
            refs = atlas["d"][self.phase["id"]]
            expected = Counter((layer, atlas["f"][index]["id"], atlas["f"][index]["title"])
                               for layer, name in (("region", "regions"), ("polity", "polities"))
                               for index in refs[name])
            actual = Counter((p["layer"], p["id"], p["title"])
                             for p in (f["properties"] for f in fc["features"]))
            check(expected == actual, "公开要素与来源子集不一致")
        for item in fc["features"]:
            p = item["properties"]
            label = p["title"]
            layer = p["layer"]
            check(layer in layers, f"不可发布的图层 {layer}")
            if layer == "polity":
                check(p.get("role") in {"main", "rival", "neighbor", "protectorate"}, f"未知角色 {label}")
            raw = item["geometry"]
            key = digest(encode(raw).encode())[:24]
            if key not in self.cache:
                self.cache[key] = inspect_geometry(raw, self.limits["minClipDegrees"])
            shape, reason, clips = self.cache[key]
            area = Area(label, layer, key, shape, p.get("role", ""))
            layers[layer].append(area)
            self.stats[layer] += 1
            if reason:
                self.stats["invalid:" + reason.split("[")[0]] += 1
                self.issue("invalidGeometry", [label], block=True, identity=[layer, key], layer=layer, reason=reason)
            if clips:
                self.issue("axisClip", [label], layer=layer, edges=clips)
            # A static political border alone is not a defect. Check the same
            # outline reappearing under another title, even across dynasties.
            if layer == "polity":
                canonical = digest(geo.normalize(shape).wkb)
                first = self.reused.setdefault(canonical, (label, self.phase["id"]))
                if first[0] != label and first[1] != self.phase["id"] and (canonical, label) not in self.renamed:
                    self.renamed.add((canonical, label))
                    self.issue("renamedOutline", [first[0], label], firstPhase=first[1], geometry=key)
        check(layers["polity"], "缺少政权图层")
        return layers

    def topology(self, areas):
        if not areas:
            return
        shapes = [a.shape for a in areas]
        layer = areas[0].layer
        tree = geo.STRtree(shapes)
        for i, j in tree.query(shapes).T:
            if i >= j:
                continue
            pair = sorted((areas[i], areas[j]), key=lambda a: (a.title, a.key))
            keys = tuple(a.key for a in pair)
            if keys not in self.overlaps:
                shared = shapes[i].intersection(shapes[j])
                self.overlaps[keys] = (shared.area, list(shared.bounds)) if shared.area else (0, [])
            size, box = self.overlaps[keys]
            if size >= self.limits["minOverlapDeg2"]:
                self.issue("overlap", [a.title for a in pair], identity=[layer, keys],
                           context=any(a.role in {"neighbor", "protectorate"} for a in pair),
                           layer=layer, deg2=round(size, 5), bounds=[round(v, 5) for v in box])
        # Only enclosed holes adjacent to two or more area boundaries.
        # Open coasts, isolated islands and single-polygon interior lakes are excluded.
        for poly in geo.get_parts(geo.union_all(shapes)):
            for ring in poly.interiors:
                gap = geo.Polygon(ring)
                if gap.area < self.limits["minGapDeg2"]:
                    continue
                adjacent = [areas[i] for i in tree.query(gap)
                            if shapes[i].boundary.intersection(ring).length > 1e-7]
                if len(adjacent) >= 2:
                    self.issue("enclosedGap", sorted(a.title for a in adjacent), layer=layer,
                               context=any(a.role in {"neighbor", "protectorate"} for a in adjacent),
                               bounds=[round(v, 5) for v in gap.bounds], deg2=round(gap.area, 5))
        return tree

    def dates(self, names):
        if self.phase["dynasty"] != "zhanguo":
            return
        for rule in self.rules["lifetimes"]:
            for name in sorted(names.intersection(rule["names"])):
                start = rule.get("since", -100000)
                end = rule.get("through", 100000)
                lo, hi = self.phase["from"], self.phase["to"]
                if lo < start or hi > end:
                    outside = hi < start or lo > end
                    self.issue("outsideLifetime" if outside else "partialLifetime", [name],
                               block=outside, phaseYears=[lo, hi], rule=rule)

    def cities(self, cities, polities, tree):
        lo, hi = self.phase["from"], self.phase["to"]
        active = [c for c in cities if visible(c, lo, hi)]
        owners = defaultdict(list)
        if active:
            for i, j in tree.query(geo.points([c["coord"] for c in active]), predicate="covered_by").T:
                owners[i].append(polities[j].title)
        for i, city in enumerate(active):
            found = sorted(owners[i])
            capital = active_seat(city, lo, hi)
            self.stats["cityPhasePairs"] += 1
            self.stats["seatPhasePairs"] += int(capital)
            if len(found) != 1:
                self.stats["uncoveredCities" if not found else "ambiguousCities"] += 1
                self.issue("seatCoverage" if capital else "cityCoverage", [city["ancient"]],
                           coord=city["coord"], covering=found)
        titles = {p.title for p in polities}
        for rule in self.rules["referenceDates"]:
            if self.phase["dynasty"] != rule["dynasty"] or not lo <= rule["noteYear"] <= hi:
                continue
            starts = [a for c in cities if c["ancient"] == rule["town"] for a, _ in c.get("capitalPeriods", [])]
            if rule["noteYear"] not in starts:
                self.issue("seatChronology", [rule["town"]], capitalStarts=starts, rule=rule)
        for cp in self.rules["checkpoints"]:
            year = cp["year"]
            if not lo <= year <= hi:
                continue
            missing = sorted(set(cp["polities"]) - titles)
            if missing:
                self.issue("missingPolity", missing, block=True, year=year, source="zhanguo")
            result = {}
            for name in list(cp["seats"]) + cp["notSeats"]:
                rows = [(i, c) for i, c in enumerate(active) if c["ancient"] == name and visible(c, year, year)]
                seat = any(active_seat(c, year, year) for _, c in rows)
                covered = sorted({o for i, _ in rows for o in owners[i]})
                expected = cp["seats"].get(name)
                result[name] = dict(visible=bool(rows), capital=seat, covering=covered)
                if seat != bool(expected):
                    self.issue("seatDate", [name], year=year, expected=expected, **result[name])
                if expected and covered != [expected]:
                    self.issue("seatOwner", [name], year=year, expected=expected, **result[name])
            self.focus.append(dict(year=year, phase=self.phase["id"], phaseYears=[lo, hi],
                                   polities=sorted(titles), seats=result))

    def check_context(self, root):
        for file in ("hydro", "neighbors"):
            items = read(root / BASE / (file + ".geojson"))["features"]
            check(items, "地理参照缺少要素")
            for item in items:
                shape = geo.geometry.shape(item["geometry"])
                kind = item["properties"].get("kind")
                expected = ("MultiLineString",) if kind == "river" else ("Polygon", "MultiPolygon")
                check(not shape.is_empty and shape.geom_type in expected and shape.is_valid,
                      f"{file} 无效几何 {item['properties']} {geo.is_valid_reason(shape)}")
            self.stats[file] = len(items)

    def run(self, root):
        phases, towns, atlas = catalog(root, self.rules)
        self.stats.update(phases=len(phases), settlements=len(towns))
        self.check_context(root)
        for phase in phases:
            self.phase = phase
            layers = self.areas(read(root / BASE / "snapshots" / (phase["id"] + ".geojson")), atlas)
            tree = self.topology(layers["polity"])
            self.topology(layers["region"])
            self.dates({a.title for a in layers["polity"]})
            self.cities([c for c in towns if c["dynasty"] == phase["dynasty"]], layers["polity"], tree)
        check(len(self.focus) == len(self.rules["checkpoints"]), "检查年份未全部覆盖")
        self.stats["distinctShapes"] = len(self.cache)

    def baseline(self):
        grouped = defaultdict(list)
        for f in self.findings:
            if f["level"] == "review":
                grouped[f["key"]].append(f["phase"])
        return dict(version=1, entries={k: sorted(v) for k, v in sorted(grouped.items())})

    def compare(self, baseline):
        check(baseline["version"] == 1, "未知基线格式")
        known = Counter((k, phase) for k, ids in baseline["entries"].items() for phase in ids)
        for f in self.findings:
            key = (f["key"], f["phase"])
            f["new"] = f["level"] == "review" and known[key] <= 0
            if f["level"] == "review":
                known[key] -= 1
        return sum(max(n, 0) for n in known.values())

    def summary(self):
        counts = Counter(f["code"] for f in self.findings)
        distinct = Counter(code for code, _ in {(f["code"], f["key"]) for f in self.findings})
        context = Counter(f["code"] for f in self.findings if f["evidence"].get("context"))
        focus_counts = {pid: dict(sorted(Counter(f["code"] for f in self.findings if f["phase"] == pid).items()))
                        for pid in sorted({cp["phase"] for cp in self.focus})}
        return dict(sourceCommit=self.rules["sourceCommit"], counts=dict(self.stats),
                    blocking=sum(f["level"] == "block" for f in self.findings),
                    review=sum(f["level"] == "review" for f in self.findings),
                    byRule=dict(sorted(counts.items())), distinctByRule=dict(sorted(distinct.items())),
                    involvingContext=dict(context), checkpointCounts=focus_counts, checkpoints=self.focus,
                    examples={code: next({k: v for k, v in f.items() if k != "new"} for f in self.findings
                                         if f["code"] == code) for code in sorted(counts)})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, help="完整 JSON 报告输出路径")
    parser.add_argument("--update-baseline", action="store_true", help="人工确认后重建基线和摘要")
    args = parser.parse_args()
    try:
        audit = Audit(read(RULES))
        audit.run(ROOT)
        summary = audit.summary()
        baseline = read(BASELINE) if BASELINE.exists() else {"version": 1, "entries": {}}
        resolved = audit.compare(baseline)
        new = [f for f in audit.findings if f["new"]]
        print(encode(dict(summary["counts"], blocking=summary["blocking"], review=summary["review"],
                          newReview=len(new), resolved=resolved, byRule=summary["byRule"])))
        if args.report:
            write(args.report, dict(summary=summary, newReview=len(new), resolved=resolved,
                                    evidence=audit.rules["evidence"], findings=audit.findings))
        if not summary["blocking"] and args.update_baseline:
            # Keep one logical finding per line so that diffs are readable.
            current = audit.baseline()
            lines = [f'    "{k}": {encode(v)}' for k, v in current["entries"].items()]
            BASELINE.write_text('{\n  "version": 1,\n  "entries": {\n' + ',\n'.join(lines) + '\n  }\n}\n', encoding="utf8")
            write(SUMMARY, summary)
            return 0
        blockers = [f for f in audit.findings if f["level"] == "block"]
        for f in (blockers + new)[:8]:
            print(encode(f), file=sys.stderr)
        return int(bool(blockers or new))
    except (KeyError, ValueError, TypeError, OSError, geo.errors.GEOSException) as error:
        print(f"疆域审核失败 {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
