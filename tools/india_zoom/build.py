from __future__ import annotations

import hashlib
import io
import json
import re
import struct
import urllib.request
import zipfile
from collections import defaultdict
from collections.abc import Iterator
from itertools import pairwise
from pathlib import Path

from shapely import box, coverage_simplify, make_valid
from shapely.geometry import LineString, Polygon
from shapely.geometry.base import BaseGeometry
from shapely.ops import polygonize, unary_union

ROOT = Path(__file__).resolve().parents[2]
OUTLINE = ROOT / "frontend/components/map/indiaGeometry.ts"
BOUNDARIES = ROOT / "frontend/public/boundaries"
REGISTER = ROOT / "backend/app/data/lgd_register.json"
TARGET = ROOT / "frontend/public/monographs/kit/india.json"
LAND_URL = "https://naciscdn.org/naturalearth/50m/physical/ne_50m_land.zip"
LAND_SHA256 = "0b8e670cf80dce9cbebe2a193bc44ba5602758c22e1fa603980553646d7ff162"
ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
VALUES = {character: index for index, character in enumerate(ALPHABET)}
READ_SCALE = 1000
SCALE = 100
REACH_DEGREES = 0.2
INDIA_TOLERANCE = 0.012
AROUND_TOLERANCE = 0.05
SMALLEST_AROUND = 0.02
FRAME = box(64.7, 5.3, 98.5, 37.9)
WIDE = box(40, -15, 125, 58)
POLYGON_SHAPE = 5
CREDIT = (
    "The outline of India follows the Survey of India; state lines are only indicative. "
    "Land around it: Natural Earth."
)

Point = tuple[float, float]


def integers(text: str) -> Iterator[int]:
    shift = total = 0
    for character in text:
        value = VALUES[character]
        total |= (value & 31) << shift
        shift += 5
        if value < 32:
            yield ~(total >> 1) if total & 1 else total >> 1
            shift = total = 0


def records(text: str, *, holes: bool = False) -> Iterator[tuple[bool, list[Point]]]:
    read = integers(text)
    x = y = 0
    for count in read:
        if count <= 0:
            return
        hole = next(read) != 0 if holes else False
        points = []
        for _ in range(count):
            x += next(read)
            y += next(read)
            points.append((x / READ_SCALE, y / READ_SCALE))
        yield hole, points


def shape_of(rings: list[str]) -> BaseGeometry:
    drawn = [points for ring in rings for _, points in records(ring)]
    return unary_union([make_valid(Polygon(points)) for points in drawn if len(points) > 3])


def outline() -> BaseGeometry:
    source = OUTLINE.read_text("utf-8")
    payload = "".join(re.findall(r'"([A-Za-z0-9_-]+)"', source[source.index("PAYLOAD") :]))
    polygons: list[tuple[list[Point], list[list[Point]]]] = []
    for hole, points in records(payload, holes=True):
        if hole and polygons:
            polygons[-1][1].append(points)
        else:
            polygons.append((points, []))
    return unary_union([make_valid(Polygon(shell, inner)) for shell, inner in polygons])


def lengthened(line: list[Point]) -> list[Point]:
    def beyond(a: Point, b: Point) -> Point:
        dx, dy = b[0] - a[0], b[1] - a[1]
        length = (dx * dx + dy * dy) ** 0.5 or 1
        return b[0] + dx / length * REACH_DEGREES, b[1] + dy / length * REACH_DEGREES

    return line if line[0] == line[-1] else [beyond(line[1], line[0]), *line, beyond(line[-2], line[-1])]


def states(india: BaseGeometry) -> dict[int, BaseGeometry]:
    borders = json.loads((BOUNDARIES / "state-borders.json").read_text("utf-8"))["lines"]
    drawn = [LineString(lengthened(points)) for _, points in records(borders) if len(points) > 1]
    cells = [
        cell
        for cell in polygonize(unary_union([india.boundary, *drawn]))
        if india.contains(cell.representative_point())
    ]
    districts: dict[int, list[BaseGeometry]] = defaultdict(list)
    for district in json.loads((BOUNDARIES / "district-shapes.json").read_text("utf-8"))["districts"]:
        districts[district["stateLgd"]].append(shape_of(district["rings"]))
    areas = {lgd: unary_union(shapes) for lgd, shapes in districts.items()}
    held: dict[int, list[BaseGeometry]] = defaultdict(list)
    for cell in cells:
        shared = {lgd: area.intersection(cell).area for lgd, area in areas.items()}
        best = max(shared, key=lambda lgd: shared[lgd])
        if shared[best] <= 0:
            best = min(areas, key=lambda lgd: areas[lgd].distance(cell))
        held[best].append(cell)
    return {lgd: unary_union(shapes) for lgd, shapes in sorted(held.items())}


def apart(whole: dict[int, BaseGeometry]) -> dict[int, BaseGeometry]:
    found: dict[int, list[BaseGeometry]] = defaultdict(list)
    for district in json.loads((BOUNDARIES / "district-shapes.json").read_text("utf-8"))["districts"]:
        shape, lgd = shape_of(district["rings"]), int(district["stateLgd"])
        if not shape.intersects(whole[lgd]):
            found[lgd].append(shape)
    return {lgd: unary_union(shapes) for lgd, shapes in found.items()}


def far_land() -> BaseGeometry:
    with urllib.request.urlopen(LAND_URL, timeout=60) as answer:
        packed = answer.read()
    if hashlib.sha256(packed).hexdigest() != LAND_SHA256:
        raise SystemExit(f"{LAND_URL} is not the file this script was written for")
    data = zipfile.ZipFile(io.BytesIO(packed)).read("ne_50m_land.shp")
    lands: list[BaseGeometry] = []
    at = 100
    while at < len(data):
        size = struct.unpack(">i", data[at + 4 : at + 8])[0] * 2
        record = data[at + 8 : at + 8 + size]
        at += 8 + size
        if struct.unpack("<i", record[:4])[0] != POLYGON_SHAPE:
            continue
        parts, count = struct.unpack("<ii", record[36:44])
        starts = [*struct.unpack(f"<{parts}i", record[44 : 44 + 4 * parts]), count]
        offset = 44 + 4 * parts
        points = list(struct.iter_unpack("<dd", record[offset : offset + 16 * count]))
        land: BaseGeometry = Polygon()
        for start, end in pairwise(starts):
            land = land.symmetric_difference(make_valid(Polygon(points[start:end])))
        lands.append(land.intersection(WIDE))
    return unary_union(lands).difference(FRAME)


def encoded(value: int) -> str:
    value = ~(value << 1) if value < 0 else value << 1
    text = ""
    while value >= 32:
        text += ALPHABET[(value & 31) | 32]
        value >>= 5
    return text + ALPHABET[value]


def rings(shape: BaseGeometry, smallest: float = 0) -> list[str]:
    x = y = 0
    found = []
    for polygon in getattr(shape, "geoms", [shape]):
        if polygon.geom_type != "Polygon" or polygon.area < smallest:
            continue
        for ring in (polygon.exterior, *polygon.interiors):
            points: list[tuple[int, int]] = []
            for longitude, latitude in ring.coords[:-1]:
                point = (round(longitude * SCALE), round(latitude * SCALE))
                if not points or points[-1] != point:
                    points.append(point)
            if len(points) < 3:
                continue
            text = ""
            for point in points:
                text += encoded(point[0] - x) + encoded(point[1] - y)
                x, y = point
            found.append(text)
    return found


def main() -> None:
    india = outline()
    names = {state["lgd"]: state["name"] for state in json.loads(REGISTER.read_text("utf-8"))["states"]}
    whole = states(india)
    missing = [name for lgd, name in names.items() if lgd not in whole]
    if missing:
        raise SystemExit(f"no area found for {', '.join(missing)}")
    neighbours = json.loads((BOUNDARIES / "neighbours.json").read_text("utf-8"))["countries"]
    near = unary_union([shape_of(country["rings"]) for country in neighbours]).buffer(0).difference(india)
    around = unary_union([near, far_land()]).simplify(AROUND_TOLERANCE)
    lone = apart(whole)
    drawn = []
    for lgd, shape in zip(whole, coverage_simplify(list(whole.values()), INDIA_TOLERANCE), strict=True):
        inside = shape.representative_point()
        parts = unary_union([shape, lone[lgd]]) if lgd in lone else shape
        drawn.append(
            {
                "lgd": lgd,
                "name": names[lgd],
                "box": [round(edge, 2) for edge in parts.bounds],
                "at": [round(inside.x, 2), round(inside.y, 2)],
                "rings": rings(parts),
            }
        )
    document = {
        "schemaVersion": 1,
        "scale": SCALE,
        "credit": CREDIT,
        "box": [round(edge, 2) for edge in india.bounds],
        "around": rings(around, SMALLEST_AROUND),
        "states": drawn,
    }
    TARGET.write_text(json.dumps(document, ensure_ascii=False, separators=(",", ":")), "utf-8", newline="\n")
    print(f"{TARGET.relative_to(ROOT)}: {TARGET.stat().st_size} bytes, {len(drawn)} states and territories")


if __name__ == "__main__":
    main()
