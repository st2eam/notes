#!/usr/bin/env python3
"""Build the Cliopatria reference. Rebuilds and topology checks use Shapely 2.1.2."""
import argparse
from collections import Counter
import hashlib
from itertools import groupby
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/geo/clio-world"
VERSION = "0.2.2"
SOURCE = f"https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v{VERSION}/cliopatria.geojson.zip"
ARCHIVE_HASH = "20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003"
LICENSE_HASH = "62ca7e92dee4ebe402372d5e64f87845de445a6c0e5d76fddb68b3e33739d1a6"
FIRST, LAST = -3400, 2024
SCALE = 100000
# Only these records from the pinned archive become invalid on pointwise E5 rounding.
PRECISION_REPAIRS = (1857, 3134, 4607, 7174, 7344, 7937, 9412)
# Target the *new* encoded geometry per time slice. Carry active rows across cuts.
BUDGET = 365000


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def encode(value):
    return (json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n").encode()


def source_rows(archive):
    if sha256(archive.read_bytes()) != ARCHIVE_HASH:
        raise ValueError("Unexpected Cliopatria archive checksum")
    # Each feature occupies one line in the pinned release. Do not unpack the archive.
    with zipfile.ZipFile(archive) as z, z.open("cliopatria.geojson") as stream:
        for line in stream:
            if line.startswith(b'{ "type": "Feature"'):
                yield json.loads(line.strip().rstrip(b","))


def encode_delta(value):
    n = value * 2 if value >= 0 else -value * 2 - 1
    chars = []
    while n >= 32:
        chars.append(chr((n & 31) + 95))
        n >>= 5
    chars.append(chr(n + 63))
    return "".join(chars)


def encode_ring(points):
    # Encoded polyline (latitude then longitude), excluding the duplicate closing point.
    x = y = 0
    parts = []
    for lon, lat in points[:-1]:
        parts.extend((encode_delta(lat - y), encode_delta(lon - x)))
        x, y = lon, lat
    return "".join(parts)


def topology_safe_precision(geometry, index):
    # Work on the valid source. Fixing an already rounded polygon and rounding again
    # can reintroduce self-intersections. Keep ordinary records byte-for-byte unchanged.
    import shapely as geo
    from shapely.geometry import mapping, shape

    source = shape(geometry)
    rounded = geo.transform(source, lambda xy: (xy * SCALE).round() / SCALE)
    if not source.is_valid or rounded.is_valid:
        raise ValueError(f"Unexpected E5 repair target {index}")
    fixed = geo.set_precision(source, 1 / SCALE, mode="valid_output")
    if (not fixed.is_valid or fixed.is_empty or
            abs(fixed.area - source.area) > 0.000002 * source.area):
        raise ValueError(f"Unexpected precision loss at source index {index}")
    return mapping(fixed)


def label_anchor(polygon):
    # Use the widest interior span near the middle, accounting for holes and concavities.
    ys = sorted({y for ring in polygon for _, y in ring})
    best = None
    for i in range(1, 10):
        y = ys[0] + (ys[-1] - ys[0]) * i / 10
        if y in ys:
            y += 0.25
        xs = sorted(x1 + (x2 - x1) * (y - y1) / (y2 - y1)
                    for ring in polygon for (x1, y1), (x2, y2) in zip(ring, ring[1:])
                    if (y1 > y) != (y2 > y))
        for left, right in zip(xs[::2], xs[1::2]):
            score = (right - left) * (10 - abs(i - 5))
            if score > 0 and (best is None or score > best[0]):
                best = (score, (left + right) / 2, y)
    if not best:
        raise ValueError("Cannot place an interior label")
    return [round(n / SCALE, 8) for n in best[1:]]


def compact_geometry(geometry):
    multi = geometry["type"] == "MultiPolygon"
    if not multi and geometry["type"] != "Polygon":
        raise ValueError("Expected a polygon")
    polygons = geometry["coordinates"] if multi else [geometry["coordinates"]]
    encoded = []
    largest, main = 0, None
    for polygon in polygons:
        rings, net_area = [], 0
        for i, ring in enumerate(polygon):
            coords = [(round(x * SCALE), round(y * SCALE)) for x, y in ring]
            if len(coords) < 4 or coords[0] != coords[-1]:
                raise ValueError("Invalid source ring")
            if any(abs(x) > 180 * SCALE or abs(y) > 90 * SCALE for x, y in coords):
                raise ValueError("Coordinate out of bounds")
            area = sum(x * v - u * y for (x, y), (u, v) in zip(coords, coords[1:]))
            if not area:
                raise ValueError("Collapsed ring")
            # RFC 7946 exterior counter-clockwise, holes clockwise.
            if (area > 0) != (i == 0):
                coords.reverse()
            net_area += abs(area) if i == 0 else -abs(area)
            rings.append(coords)
        if net_area > largest:
            largest, main = net_area, rings
        encoded.append([encode_ring(ring) for ring in rings])
    return label_anchor(main), encoded if multi else encoded[0]


def read_records(archive):
    names = json.loads((OUT / "names.zh.json").read_text(encoding="utf8"))
    records = []
    counts = Counter()
    for index, feature in enumerate(source_rows(archive)):
        p = feature["properties"]
        if p["Type"] == "RELATION":
            counts["relations"] += 1
            continue
        if p["Type"] != "POLITY":
            raise ValueError("Unexpected Cliopatria type")
        name = p["Name"]
        if p["Components"] or name.startswith("("):
            counts["composites"] += 1
            continue
        start, end = p["FromYear"], p["ToYear"]
        if end == 0:
            end = -1
            counts["zeroEnds"] += 1
        if not (FIRST <= start <= end <= LAST and start != 0):
            raise ValueError("Invalid source interval")
        geometry = feature["geometry"]
        if index in PRECISION_REPAIRS:
            geometry = topology_safe_precision(geometry, index)
        anchor, rings = compact_geometry(geometry)
        # Key by both name and authority id. Different periods may reuse the same name.
        polity_id = f'clio-{p["Wikidata"]}-{sha256(name.encode())[:12]}'
        entity = (polity_id, name, names.get(name, ""), p["Wikidata"])
        records.append((start, end, index, entity, anchor, rings))
        counts["records"] += 1
    if counts != dict(records=11504, relations=377, composites=1365, zeroEnds=5):
        raise ValueError(f"Incomplete source records {counts}")
    if names.keys() - {row[3][1] for row in records}:
        raise ValueError("Translation missing matching source name")
    return sorted(records), dict(counts)


def time_spans(records):
    first, used = FIRST, 0
    for year, group in groupby(records, lambda row: row[0]):
        size = sum(len(encode(row[5])) for row in group)
        if used and used + size > BUDGET:
            yield first, -1 if year == 1 else year - 1
            first, used = year, 0
        used += size
    yield first, LAST


def pack(records, first, last):
    entities, pool, rows = {}, {}, []
    for start, end, index, entity, anchor, shape in records:
        if start > last:
            break
        if end < first:
            continue
        def refs(rings):
            return [pool.setdefault(ring, len(pool)) for ring in rings]
        geometry = refs(shape) if isinstance(shape[0], str) else [refs(rings) for rings in shape]
        rows.append([entities.setdefault(entity, len(entities)), start, end, index, anchor, geometry])
    return encode(dict(version=VERSION, first=first, last=last,
                       entities=list(entities), rings=list(pool), rows=rows))


def outputs(archive):
    records, counts = read_records(archive)
    shards = []
    for index, (first, last) in enumerate(time_spans(records)):
        data = pack(records, first, last)
        filename = f"world-{index:02d}.json"
        shards.append(dict(first=first, last=last, file=filename, bytes=len(data), sha256=sha256(data)))
        yield filename, data
    yield "manifest.json", encode(dict(version=VERSION, source=SOURCE, sha256=ARCHIVE_HASH,
                                       license="CC-BY-4.0", counts=counts,
                                       precisionRepairs=PRECISION_REPAIRS, shards=shards))


def decode_ring(line):
    """Read the published E5 line independently of the browser decoder."""
    def deltas():
        value = shift = 0
        for char in line:
            digit = ord(char) - 63
            if not (0 <= digit <= 63 and shift < 30):
                raise ValueError("Malformed coordinate")
            value |= (digit & 31) << shift
            if digit >= 32:
                shift += 5
            else:
                yield (value >> 1) ^ -(value & 1)
                value = shift = 0
        if shift:
            raise ValueError("Truncated coordinate")

    x = y = 0
    points = []
    stream = deltas()
    for dy in stream:
        y += dy
        x += next(stream)
        points.append((x / SCALE, y / SCALE))
    return points


def check_shard(shard, checked):
    import shapely as geo

    # A record can cross multiple shards. Compare the actual encoded rings, not
    # their positions in the shard's ring table, before reusing an earlier check.
    for _, _, _, index, anchor, refs in shard["rows"]:
        polygons = refs if isinstance(refs[0], list) else [refs]
        rings = tuple(tuple(shard["rings"][k] for k in polygon) for polygon in polygons)
        if index in checked:
            if checked[index] != (rings, anchor):
                raise ValueError(f"Inconsistent geometry across shards at {index}")
            continue
        parts = [geo.Polygon(decode_ring(outer), [decode_ring(hole) for hole in holes])
                 for outer, *holes in rings]
        geometry = geo.MultiPolygon(parts) if len(parts) > 1 else parts[0]
        if not geometry.is_valid or geometry.is_empty:
            raise ValueError(f"Invalid geometry at {index}: {geo.is_valid_reason(geometry)}")
        if not geometry.contains(geo.Point(anchor)):
            raise ValueError(f"Label outside geometry at {index}")
        checked[index] = (rings, anchor)


def verify_or_write(archive, write=False, check_topology=False):
    if sha256((OUT / "LICENSE.txt").read_bytes()) != LICENSE_HASH:
        raise ValueError("Cliopatria license missing or modified")
    if archive:
        for name, data in outputs(archive):
            if write:
                (OUT / name).write_bytes(data)
            elif (OUT / name).read_bytes() != data:
                raise ValueError(f"Outdated {name}")
    manifest = json.loads((OUT / "manifest.json").read_bytes())
    if manifest["version"] != VERSION or manifest["sha256"] != ARCHIVE_HASH:
        raise ValueError("Wrong source version")
    if manifest.get("precisionRepairs") != list(PRECISION_REPAIRS):
        raise ValueError("Unexpected precision repair list")
    expected = {item["file"] for item in manifest["shards"]}
    if {p.name for p in OUT.glob("world-*.json")} != expected:
        raise ValueError("Unexpected shard list")
    total, checked = 0, {}
    for entry in manifest["shards"]:
        data = (OUT / entry["file"]).read_bytes()
        if len(data) != entry["bytes"] or sha256(data) != entry["sha256"]:
            raise ValueError("Shard checksum mismatch")
        if check_topology:
            check_shard(json.loads(data), checked)
        total += len(data)
    if check_topology:
        if len(checked) != 11504 or set(PRECISION_REPAIRS) - checked.keys():
            raise ValueError("Incomplete geometry audit")
        print(f"Cliopatria: {len(checked)} valid geometries with interior anchors")
    print(f"Cliopatria v{VERSION}: {len(expected)} shards, {total} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--archive", type=Path, help="Pinned v0.2.2 source zip")
    source.add_argument("--download", action="store_true", help="Read the pinned archive over HTTPS")
    parser.add_argument("--write", action="store_true", help="Regenerate files instead of checking")
    parser.add_argument("--check-topology", action="store_true",
                        help="Decode and check all published polygons and anchors offline using Shapely")
    args = parser.parse_args()
    if args.write and not (args.archive or args.download):
        parser.error("--write requires --archive or --download")
    if args.download:
        with tempfile.TemporaryDirectory(prefix="notes-clio-") as directory:
            archive = Path(directory) / "cliopatria.geojson.zip"
            subprocess.run(["curl", "--fail", "--silent", "--location", "--retry", "2",
                            "--proto", "=https", "--proto-redir", "=https", SOURCE, "-o", str(archive)], check=True)
            verify_or_write(archive, args.write, args.check_topology)
    else:
        verify_or_write(args.archive, args.write, args.check_topology)
