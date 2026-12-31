"""Offline regression tests on synthetic geometries, independent of the current baseline."""
import copy
import importlib.util
from pathlib import Path
import sys
import unittest

import shapely as geo

path = Path(__file__).with_name("audit-territories.py")
spec = importlib.util.spec_from_file_location("territory_audit", path)
audit = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = audit
sys.dont_write_bytecode = True
spec.loader.exec_module(audit)
spec = importlib.util.spec_from_file_location("repair", path.with_name("repair-territories.py"))
repair = importlib.util.module_from_spec(spec)
spec.loader.exec_module(repair)


def rectangle(title, *bounds):
    return audit.Area(title, "polity", str(bounds), geo.box(*bounds), "main")


def collection(title="甲"):
    return {"type": "FeatureCollection", "license": "GPL-3.0-only",
            "attribution": "DeanChensj/jiangshan-map",
            "features": [{"properties": {"id": "jiangshan:1", "layer": "polity", "title": title, "role": "main"},
                          "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [0, 1], [2, 1], [2, 0], [0, 0]]]}}]}


class TestAudit(unittest.TestCase):
    def setUp(self):
        self.run_audit = audit.Audit(audit.read(audit.RULES))
        self.run_audit.phase = {"id": "sample", "dynasty": "zhanguo", "from": -403, "to": -376}

    def codes(self):
        return [x["code"] for x in self.run_audit.findings]

    def test_reject_open_and_nonfinite(self):
        for index, point in ((-1, [0, 1]), (1, [float("nan"), 1]), (2, [181, 40])):
            raw = collection()["features"][0]["geometry"]
            raw["coordinates"][0][index] = point
            with self.assertRaises(ValueError):
                audit.inspect_geometry(raw, 2.5)

    def test_self_intersection_without_source_mutation(self):
        fc = collection()
        fc["features"][0]["geometry"]["coordinates"] = [[[0, 0], [2, 2], [0, 2], [2, 0], [0, 0]]]
        before = copy.deepcopy(fc)
        areas = self.run_audit.areas(fc)
        self.assertTrue(areas["polity"][0].shape.is_valid)
        self.assertEqual(self.codes(), ["invalidGeometry"])
        self.assertEqual(self.run_audit.findings[0]["level"], "block")
        self.assertEqual(self.run_audit.baseline()["entries"], {})
        self.assertEqual(fc, before)

    def test_crossing_keeps_both_sides_and_does_not_snap(self):
        raw = {"type": "Polygon", "coordinates": [[[0, 0], [1, 1], [0, 1], [0.5, 0], [0, 0]]]}
        fixed = repair.repair(raw)
        self.assertTrue(fixed.is_valid)
        self.assertEqual(len(fixed.geoms), 2)
        self.assertAlmostEqual(fixed.area, 5/12)
        self.assertTrue(any(abs(x-1/3) < 1e-11 for x, y in geo.get_coordinates(fixed)))
        self.assertIsNone(repair.recipe_for(geo.geometry.mapping(fixed)))

    def test_nested_shell_is_redundant_but_holes_and_islands_survive(self):
        outer = list(geo.box(0, 0, 10, 10).exterior.coords)
        inner = list(geo.box(1, 1, 5, 5).exterior.coords)
        island = list(geo.box(2, 2, 3, 3).exterior.coords)
        self.assertEqual(repair.repair({"type":"MultiPolygon", "coordinates":[[outer], [inner]]}).area, 100)
        self.assertEqual(repair.repair({"type":"MultiPolygon", "coordinates":[[outer, inner], [island]]}).area, 85)

    def test_retracing_uses_original_line_multiplicity(self):
        raw = {"type": "Polygon", "coordinates": [[[0,0],[3,0],[3,3],[1,3],[1,5],[1,3],[0,3],[0,0]]]}
        self.assertTrue(repair.repair(raw).equals(geo.box(0, 0, 3, 3)))
        raw["coordinates"][0][1] = [3.001,0]
        with self.assertRaises(ValueError):
            repair.repair(raw)

    def test_axis_clip_not_diagonal(self):
        raw = {"type": "Polygon", "coordinates": [[[58, 20], [58, 40], [60, 24], [58, 20]]]}
        self.assertEqual(audit.inspect_geometry(raw, 2.5)[2], [[[58, 20], [58, 40]]])

    def test_overlap_not_shared_border(self):
        a = rectangle("甲", 0, 0, 1, 1)
        self.run_audit.topology([a, rectangle("乙", 1, 0, 2, 1)])
        self.assertFalse(self.codes())
        self.run_audit.topology([a, rectangle("乙", .75, 0, 2, 1)])
        self.assertEqual(self.codes(), ["overlap"])
        self.assertEqual(self.run_audit.findings[0]["evidence"]["deg2"], .25)

    def test_gap_not_isolated_hole(self):
        areas = [rectangle("北", 0, 2, 3, 3), rectangle("西", 0, 1, 1, 2),
                 rectangle("东", 2, 1, 3, 2), rectangle("南", 0, 0, 3, 1)]
        self.run_audit.topology(areas[:3])
        self.assertEqual(self.codes(), [])
        self.run_audit.topology(areas)
        self.assertEqual(self.codes(), ["enclosedGap"])
        self.run_audit.topology([audit.Area("湖", "polity", "湖", geo.union_all([a.shape for a in areas]))])
        self.assertEqual(self.codes(), ["enclosedGap"])

    def test_renamed_not_same_name(self):
        self.run_audit.areas(collection())
        self.run_audit.phase["id"] = "sample2"
        self.run_audit.areas(collection())
        self.run_audit.areas(collection("乙"))
        self.run_audit.phase["id"] = "sample3"
        self.run_audit.areas(collection("乙"))
        self.assertEqual(self.codes(), ["renamedOutline"])

    def test_outside_lifetime_and_transition(self):
        self.run_audit.dates({"郑", "孔雀帝国", "塞琉古（条支）", "大夏（巴克特里亚）"})
        self.assertEqual(self.codes(), ["outsideLifetime"] * 3)
        self.assertTrue(all(f["level"] == "block" for f in self.run_audit.findings))
        self.run_audit.phase.update({"from": -375, "to": -331})
        self.run_audit.dates({"郑"})
        self.assertEqual(self.codes()[-1], "outsideLifetime")
        self.run_audit.phase.update({"from": -330, "to": -317})
        self.run_audit.dates({"孔雀帝国"})
        self.assertEqual(self.codes()[-1], "partialLifetime")
        self.assertEqual(self.run_audit.findings[-1]["level"], "review")

    def test_capital_windows_and_vanish(self):
        city = {"from": -403, "to": -222, "vanish": -230, "isCapital": True, "capitalPeriods": [[-375, -230]]}
        self.assertFalse(audit.active_seat(city, -400, -376))
        self.assertTrue(audit.active_seat(city, -375, -375))
        self.assertFalse(audit.active_seat(city, -230, -230))
        self.assertTrue(audit.visible(city, -400, -400))

    def test_wrong_owner_and_missing_capital(self):
        self.run_audit.rules["checkpoints"] = [{"year": -400, "polities": ["乙"],
                                                "seats": {"新郑": "郑"}, "notSeats": []}]
        areas = [rectangle("乙", 0, 0, 1, 1)]
        city = {"from": -403, "to": -222, "ancient": "新郑", "coord": [.4, .6]}
        self.run_audit.cities([city], areas, self.run_audit.topology(areas))
        self.assertEqual(self.codes(), ["seatDate", "seatOwner"])

    def test_missing_license_and_restricted_layer(self):
        for edit in ("license", "layer", "id"):
            fc = collection()
            if edit == "license":
                fc["license"] = "unknown"
            elif edit == "layer":
                fc["features"][0]["properties"]["layer"] = "prefecture"
            else:
                fc["features"][0]["properties"]["id"] = "jiangshan:99"
            fixture = {"d": {"sample": {"regions": [], "polities": [0]}},
                       "f": [{"id": "jiangshan:1", "title": "甲"}]}
            with self.assertRaises(ValueError):
                self.run_audit.areas(fc, fixture)

    def test_baseline_detects_substitution_with_same_counts(self):
        a = self.run_audit
        a.issue("gap", ["甲"], deg2=1)
        original = a.baseline()
        self.assertEqual(a.compare(original), 0)
        self.assertFalse(a.findings[0]["new"])
        a.findings.clear()
        a.issue("gap", ["乙"], deg2=1)
        self.assertEqual(a.compare(original), 1)
        self.assertTrue(a.findings[0]["new"])
        a.issue("outsideLifetime", ["郑"], block=True)
        self.assertEqual(len(a.baseline()["entries"]), 1)


if __name__ == "__main__":
    unittest.main()
