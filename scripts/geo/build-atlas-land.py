"""Build a single modern land layer from the pinned Natural Earth 1:50m source."""
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_50m_land.geojson"
SHA = "e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b"
OUTPUT = Path(__file__).resolve().parents[2] / "public/geo/v1/atlas-land.geojson"


def build(raw):
    if hashlib.sha256(raw).hexdigest() != SHA:
        raise ValueError("Unexpected Natural Earth source")
    polygons = []
    for feature in json.loads(raw)["features"]:
        g = feature["geometry"]
        if g["type"] == "Polygon":
            polygons.append(g["coordinates"])
        elif g["type"] == "MultiPolygon":
            polygons.extend(g["coordinates"])
        else:
            raise ValueError(g["type"])
    # Keep all islands and holes, sharing one non-interactive Leaflet path.
    return {"type": "FeatureCollection", "attribution": "Made with Natural Earth · 1:50m",
            "features": [{"type": "Feature", "properties": {}, "geometry": {
                "type": "MultiPolygon", "coordinates": polygons}}]}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        raw = Path(sys.argv[1]).read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=90) as response:
            raw = response.read()
    OUTPUT.write_text(json.dumps(build(raw), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
