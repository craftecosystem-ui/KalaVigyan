import math
from dataclasses import dataclass, field

from shapely import affinity
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union


def taper(a, b, ra, rb, n=9):
    c = [
        Point(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n).buffer(ra + (rb - ra) * i / n, 24)
        for i in range(n + 1)
    ]
    return unary_union([unary_union([c[i], c[i + 1]]).convex_hull for i in range(n)])


def limb(pts, rs, soft=2.0):
    s = unary_union([taper(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)])
    return s.buffer(soft).buffer(-2 * soft).buffer(soft)


def poly(pts):
    return Polygon(pts).buffer(0)


def soft(s, r):
    return s.buffer(r).buffer(-2 * r).buffer(r)


def big(s):
    return max(s.geoms, key=lambda g: g.area) if hasattr(s, "geoms") else s


def spline(pts, closed=True, d=1):
    n = len(pts)

    def f(v):
        return f"{v:.{d}f}".rstrip("0").rstrip(".") if d else str(round(v))

    def P(i):
        return pts[i % n] if closed else pts[max(0, min(n - 1, i))]

    out = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(n if closed else n - 1):
        a, b, c, e = P(i - 1), P(i), P(i + 1), P(i + 2)
        ab = math.dist(a, b) or 1
        bc = math.dist(b, c) or 1
        ce = math.dist(c, e) or 1
        t1 = min(1, bc / ab) / 6
        t2 = min(1, bc / ce) / 6
        out += "C{} {} {} {} {} {}".format(
            *tuple(
                f(v)
                for v in (
                    b[0] + (c[0] - a[0]) * t1,
                    b[1] + (c[1] - a[1]) * t1,
                    c[0] - (e[0] - b[0]) * t2,
                    c[1] - (e[1] - b[1]) * t2,
                    c[0],
                    c[1],
                )
            )
        )
    return out + ("Z" if closed else "")


@dataclass
class Pen:
    k: float = 1
    x: float = 0
    y: float = 0
    tol: float = 0.5
    d: int = 1
    flip: int = 1
    out: list[str] = field(default_factory=list)

    def p(self, q):
        return (q[0] * self.k * self.flip + self.x, q[1] * self.k + self.y)

    def path(self, s, cls, extra=""):
        d = ""
        for g in s.geoms if hasattr(s, "geoms") else [s]:
            if g.is_empty or g.area < 0.5:
                continue
            plain = g.simplify(self.tol / self.k if self.k < 1 else self.tol)
            for r in [plain.exterior, *plain.interiors]:
                d += spline([self.p(q) for q in list(r.coords)[:-1]], True, self.d)
        if d:
            self.out.append(f'<path class="{cls}"{extra} d="{d}"/>')

    def hard(self, pts, cls, closed=True, extra=""):
        def f(v):
            return (f"{v:.1f}").rstrip("0").rstrip(".")

        q = [self.p(p) for p in pts]
        self.out.append(
            '<path class="{}"{} d="M{}{}"/>'.format(
                cls, extra, "L".join(f(a) + " " + f(b) for a, b in q), "Z" if closed else ""
            )
        )

    def line(self, pts, cls):
        self.out.append(f'<path class="{cls}" d="{spline([self.p(q) for q in pts], False, self.d)}"/>')

    def solid(self, s, fill, light=(-1.6, -1.8), edge="ed"):
        light = (light[0] * self.flip, light[1])
        self.path(s, fill + (" " + edge if edge else ""))
        self.path(s.difference(affinity.translate(s, *light)).buffer(-0.45), "sd")

    def text(self):
        return "".join(self.out)


def ik(a, b, l1, l2, side):
    d = min(math.dist(a, b), (l1 + l2) * 0.995) or 1
    th = math.atan2(b[1] - a[1], b[0] - a[0])
    c = max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))
    g = th + side * math.acos(c)
    j = (a[0] + l1 * math.cos(g), a[1] + l1 * math.sin(g))
    return j, (a[0] + d * math.cos(th), a[1] + d * math.sin(th))


def along(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


HEAD = [
    (6.6, -6.4),
    (7.9, -3.6),
    (8.4, -1.4),
    (8.0, -0.2),
    (9.0, 1.6),
    (10.3, 3.5),
    (9.9, 4.3),
    (8.6, 4.6),
    (9.2, 5.7),
    (8.6, 6.5),
    (9.0, 7.5),
    (8.2, 8.6),
    (8.3, 10.2),
    (6.8, 11.4),
    (4.4, 11.2),
    (1.2, 9.6),
    (-1.2, 8.0),
    (-5.2, 7),
    (-8.6, 3.4),
    (-9.6, -1.4),
    (-8.6, -6.4),
    (-5.2, -10),
    (-0.6, -11.4),
    (3.8, -10),
]
HAIR = [
    (7.2, -6.2),
    (3.6, -5.8),
    (1.6, -3.4),
    (1.4, 0.6),
    (0.2, 1.2),
    (-0.6, -1),
    (-2, -1.4),
    (-2.6, 1.6),
    (-3.4, 5.4),
    (-6, 7.4),
    (-9.2, 4),
    (-10.6, -1.4),
    (-9.4, -7),
    (-5.6, -11),
    (-0.6, -12.4),
    (4.2, -11.2),
    (7.2, -8.6),
]


def put(pts, at, deg, k=1):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return [(at[0] + k * (x * c - y * s), at[1] + k * (x * s + y * c)) for x, y in pts]


def shift(pts, x, y):
    return [(x + a, y + b) for a, b in pts]


def angle_of(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


def head(pen, neck, at, deg, hairdo="short"):
    woman = hairdo != "short"
    pen.solid(
        big(
            soft(
                unary_union(
                    [limb([neck, along(neck, at, 0.75)], [5.6, 5.0]), poly(put(HEAD, at, deg)).buffer(0.01)]
                ),
                0.5,
            )
        ),
        "sk",
    )
    hair = poly(put(HAIR, at, deg))
    if hairdo == "bun":
        bun = Point(put([(-10.6, 3.6)], at, deg)[0]).buffer(5)
        hair = unary_union([hair, bun])
    pen.path(soft(hair, 0.4), "hr")
    pen.path(
        poly(put([(-1.7, 0.2), (-0.3, -1.2), (1.1, -0.4), (0.9, 1.8), (-0.2, 3.6), (-1.3, 2.4)], at, deg)),
        "sk ln",
    )
    pen.line(put([(5.6, -3.2), (6.9, -3.9), (7.9, -3.3)], at, deg), "ln")
    pen.line(put([(5.6, -0.9), (6.7, -0.4), (7.6, -0.9)], at, deg), "ln")
    pen.line(put([(8.7, 5.9), (7.4, 6.0)], at, deg), "ln")
    if not woman:
        pen.path(poly(put([(8.9, 4.9), (8.2, 4.2), (6.4, 5.2), (6.0, 6), (7.4, 5.6)], at, deg)), "hr")
    if woman:
        pen.path(Point(put([(-0.2, 4.6)], at, deg)[0]).buffer(0.9), "gd")


def foot(pen, ankle, deg=0, k=1, shin=None):
    s = poly(
        put(
            [(-5.4, -3), (-6.2, 3.4), (-5, 6.6), (16, 6.8), (18.2, 5.2), (16.6, 3.4), (10, 0.8), (5.2, -3.6)],
            ankle,
            deg,
            k,
        )
    )
    pen.solid(big(soft(s if shin is None else unary_union([s, shin]), 0.8)), "sk")
    pen.line(put([(15.4, 6), (15.7, 4.4)], ankle, deg, k), "ln")


UA, FA, TH, SH = 28, 24.5, 41, 39


@dataclass(frozen=True)
class Leg:
    ankle: tuple
    side: int = -1
    cloth: str = "tr"
    foot_angle: float = 0
    hem: float = 0.93
    wide: float = 1.0
    bare: bool = False


def leg(pen, hip, pose):
    kn, a = ik(hip, pose.ankle, TH, SH, pose.side)
    shin = limb([kn, along(kn, a, 0.35), a], [5.4, 5.6, 3.4], 1) if pose.bare else None
    foot(pen, a, pose.foot_angle, 1, shin)
    wide = pose.wide
    trouser = limb([hip, kn, along(kn, a, pose.hem)], [9.6 * wide, 7.2 * wide, 5.6 * wide], 1)
    pen.solid(trouser, pose.cloth)
    return kn, a
