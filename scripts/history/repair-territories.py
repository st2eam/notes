#!/usr/bin/env python3
"""Build or verify Jiangshan polygon repair recipes offline, without editing source rings."""
import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess

import numpy as np
import shapely as geo


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RECIPES = HERE / "territory-repairs.json"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def rings_of(raw):
    return [raw["coordinates"]] if raw["type"] == "Polygon" else raw["coordinates"]


def in_ring(x, y, vertices):
    # Match the ray crossing test in territory-geometry.mjs. Use the original
    # ring, including repeated segments, not the deduplicated line network.
    a, b = vertices[:-1].T
    c, d = vertices[1:].T
    crosses = (b > y) != (d > y)
    left = x < a + (y - b) * (c - a) / np.where(d == b, 1, d - b)
    return (crosses & left).sum(axis=1) % 2 == 1


def repair(raw):
    # Restore the native 1/100 degree integers *before* noding. Otherwise
    # e.g. the touching vertex on the Qi coast creates a microscopic sliver.
    rings = []
    for polygon in rings_of(raw):
        scaled = [np.asarray(ring) * 100 for ring in polygon]
        check(all(np.all(np.abs(r - np.rint(r)) < 1e-8) for r in scaled), "Unexpected coordinate precision")
        rings.append([np.rint(r).astype(np.int64) for r in scaled])
    mesh = geo.node(geo.MultiLineString([r for poly in rings for r in poly]))
    faces = geo.get_parts(geo.polygonize(geo.get_parts(mesh)))
    check(len(faces), "Polygon has no bounded faces")
    x, y = geo.get_coordinates(geo.point_on_surface(faces)).T[:, :, None]
    keep = np.zeros(len(faces), dtype=bool)
    for shell, *holes in rings:
        inside = in_ring(x, y, shell)
        for hole in holes:
            inside &= ~in_ring(x, y, hole)
        # The source models separate Polygon shells as a union. A nested
        # shell is redundant, not a hole. Never merge different features.
        keep |= inside
    check(keep.any(), "Repair would remove the entire feature")
    selected = geo.union_all(faces[keep])
    check(selected.geom_type in ("Polygon", "MultiPolygon") and selected.is_valid, "Invalid polygonization")
    # Keep intersections at high precision. Rounding them to the source grid
    # can collapse small faces back into a self-intersection.
    normalized = geo.orient_polygons(geo.normalize(selected))
    result = geo.transform(normalized, lambda xy: np.round(xy / 100, 12))
    check(result.is_valid and not result.is_empty, geo.is_valid_reason(result))
    check(np.array_equal(geo.contains_xy(result, x[:, 0]/100, y[:, 0]/100), keep), "Changed face membership")
    check(geo.symmetric_difference(result, geo.transform(selected, lambda xy: xy/100)).area < 1e-9,
          "Rounding changed polygon coverage")
    return result


def encode_ring(ring, lookup):
    # Reference original vertices by index, using inclusive runs (in either
    # direction). Only new intersections need to store explicit coordinates.
    recipe = []
    indices = [lookup.get(pt, list(pt)) for pt in ring.coords[:-1]]
    i = 0
    while i < len(indices):
        start = indices[i]
        end = i
        if isinstance(start, int) and i+1 < len(indices) and isinstance(indices[i+1], int):
            step = indices[i+1] - start
            if abs(step) == 1:
                while end+1 < len(indices) and indices[end+1] == indices[end] + step:
                    end += 1
        recipe.append(start if end == i else f"{start}:{indices[end]}")
        i = end + 1
    return recipe


def recipe_for(raw):
    shape = geo.geometry.shape(raw)
    if shape.is_valid:
        return None
    lookup = {tuple(point): i for i, point in enumerate(geo.get_coordinates(shape).tolist())}
    return [[encode_ring(ring, lookup) for ring in [poly.exterior, *poly.interiors]]
            for poly in geo.get_parts(repair(raw))]


def build():
    source = subprocess.check_output(["node", "scripts/history/jiangshan-map.mjs", "--raw-geometries"], cwd=ROOT)
    inputs = json.loads(source)
    recipes = {}
    counts = Counter()
    for key, raw in sorted(inputs.items()):
        recipe = recipe_for(raw)
        if recipe:
            recipes[key] = recipe
            counts[geo.is_valid_reason(geo.geometry.shape(raw)).split("[")[0]] += 1
    print("Checked", len(inputs), "distinct polygons,", len(recipes), "repairs", dict(counts))
    return "{\n" + ",\n".join(f'  "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in recipes.items()) + "\n}\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Regenerate recipes only")
    args = parser.parse_args()
    data = build()
    if args.write:
        RECIPES.write_text(data, encoding="utf-8")
    else:
        check(RECIPES.read_text(encoding="utf-8") == data, "Stale repair recipes")
