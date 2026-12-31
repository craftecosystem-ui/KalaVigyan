import math
from dataclasses import dataclass, replace

from arms import arm
from body import along, big, foot, head, leg, limb, poly, shift, soft
from shapely.geometry import Polygon
from shapely.ops import unary_union


def cut(s, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    a2 = (a[0] - dx * 3, a[1] - dy * 3)
    b2 = (b[0] + dx * 3, b[1] + dy * 3)
    return s.intersection(Polygon([a2, b2, (b2[0], b2[1] - 400), (a2[0], a2[1] - 400)]))


def torso(hip, sh, r=(12, 12.5, 10.5)):
    mid = along(hip, sh, 0.5)
    return limb([hip, mid, along(hip, sh, 0.93)], list(r), 3)


@dataclass(frozen=True)
class Pose:
    hip: tuple
    shoulder: tuple
    head: tuple
    tilt: float

    @property
    def neck(self):
        return (self.shoulder[0] + 0.5, self.shoulder[1] - 3)


@dataclass(frozen=True)
class Dress:
    cloth: str = "kn"
    hem: str = "stand"
    legcloth: str = "tr"


def shirt_shape(pose, kn, hem):
    hip = pose.hip
    t = torso(hip, pose.shoulder)
    if hem == "stand":
        a = along(hip, kn, 0.62)
        h = limb([hip, (hip[0] * 0.5 + a[0] * 0.5, a[1] + 20)], [12.6, 15], 1)
        h = cut(h, (a[0] - 20, a[1] + 3), (a[0] + 20, a[1] + 1))
        return big(soft(unary_union([t, h]), 0.9))
    if hem == "lap":
        h = limb([hip, along(hip, kn, 0.55)], [13.5, 11.5], 1)
        return big(soft(unary_union([t, h]), 1.2))
    return big(t)


def shirt_folds(pen, hip, kn, hem):
    if hem == "stand":
        a = along(hip, kn, 0.62)
        pen.line([(hip[0] + 4, hip[1] + 2), (a[0] + 5, a[1] - 3)], "ln")
        pen.line([(hip[0] - 5, hip[1] + 6), (a[0] - 6, a[1] - 2)], "ln")
    if hem == "lap":
        pen.line([(hip[0] - 2, hip[1] - 9), (hip[0] + 6, hip[1] - 6), (hip[0] + 15, hip[1] - 9)], "ln")


def man(pen, pose, legs, arms, dress=Dress()):
    hip, sh = pose.hip, pose.shoulder
    leg(pen, hip, replace(legs[1], cloth=dress.legcloth))
    if arms[1]:
        arm(pen, sh, replace(arms[1], cloth=dress.cloth))
    kn, _ = leg(pen, hip, replace(legs[0], cloth=dress.legcloth))
    pen.solid(shirt_shape(pose, kn, dress.hem), dress.cloth)
    shirt_folds(pen, hip, kn, dress.hem)
    head(pen, pose.neck, pose.head, pose.tilt)
    if arms[0]:
        arm(pen, sh, replace(arms[0], cloth=dress.cloth))


SARI_BAND = [
    (-6, 13),
    (10, 13.5),
    (24, 14),
    (35, 11),
    (44, 5.5),
    (49, -1),
    (47, -7),
    (40, -9),
    (31, -3),
    (20, 1),
    (8, -3),
    (-4, -6),
]
SARI_BACK = [(49, -1), (47, -8), (36, -14), (16, -17), (-8, -19), (-10, -11), (14, -9), (34, -6), (44, -1)]


def back_frame(hip, sh):
    ux, uy = (sh[0] - hip[0]), (sh[1] - hip[1])
    L = math.hypot(ux, uy)
    ux /= L
    uy /= L
    nx, ny = -uy, ux

    def place(pts):
        return [(hip[0] + ux * u + nx * v, hip[1] + uy * u + ny * v) for u, v in pts]

    return place


def woman_top(pen, pose, sari="kr"):
    place = back_frame(pose.hip, pose.shoulder)
    T = torso(pose.hip, pose.shoulder, (12, 10.5, 9.8))

    def half(u):
        return poly(place([(u, -60), (u, 60), (u + 90, 60), (u + 90, -60)]))

    pen.solid(big(T), sari)
    pen.path(T.intersection(half(13)), "sk ed")
    pen.solid(big(T.intersection(half(25))), "bl")
    pen.solid(big(poly(spl(place(SARI_BACK)))), sari)
    head(pen, pose.neck, pose.head, pose.tilt, "bun")
    pen.solid(big(poly(spl(place(SARI_BAND)))), sari)
    pen.line(place([(-2, 9), (12, 9.6), (26, 9), (38, 3.5), (46, -3)]), "gdl")
    pen.line(place([(0, 6.5), (12, 7.6), (25, 6), (37, -0.5)]), "ln")
    pen.line(place([(44, -6), (30, -10.6), (10, -13), (-7, -15)]), "gdl")


def turn(a, b, c, e, t):
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (-a + 3 * b - 3 * c + e) * t**3)


def spl(pts):
    out = []
    n = len(pts)
    for i in range(n):
        a, b, c, e = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        out += [(turn(a[0], b[0], c[0], e[0], j / 8), turn(a[1], b[1], c[1], e[1], j / 8)) for j in range(8)]
    return out


def sari_skirt(pen, hip, G, sari):
    x, y = hip
    left = shift([(-12, -6), (-13.5, 6), (-14, 34)], x, y)
    hem = shift([(-15, -9), (-13, -4.5), (2, -4), (15, -5)], x, G)
    right = shift([(14.5, 30), (13.5, 4), (11, -8), (0, -10)], x, y)
    pen.solid(big(poly(spl([*left, *hem, *right]))), sari)
    for a, b, c in ((11, 13, 12), (7.5, 8.5, 7), (4, 4.5, 2.5)):
        pen.line([(x + a - 1, y + 2), (x + b, y + 38), (x + c, G - 7)], "ln")
    pen.line([(x - 14, G - 9), (x, G - 7.6), (x + 14, G - 9)], "gdl")


def woman_stand(pen, pose, arms, G, sari="kr"):
    x, sh = pose.hip[0], pose.shoulder
    foot(pen, (x + 6, G - 6))
    foot(pen, (x - 5, G - 6))
    if arms[1]:
        arm(pen, sh, replace(arms[1], cloth="bl"))
    sari_skirt(pen, pose.hip, G, sari)
    woman_top(pen, pose, sari)
    if arms[0]:
        arm(pen, sh, replace(arms[0], cloth="bl"))


@dataclass(frozen=True)
class Table:
    x0: float
    x1: float
    top: float
    floor: float
    cloth: str = "cr"
    thick: float = 7
    leg: float = 8
    inset: float = 8


def table(pen, t):
    x0, x1, top, under = t.x0, t.x1, t.top, t.top + t.thick
    for x in (x0 + t.inset, x1 - t.inset - t.leg):
        pen.hard([(x, under), (x + t.leg, under), (x + t.leg, t.floor), (x, t.floor)], "wd ed")
    pen.hard([(x0, top), (x1, top), (x1, under), (x0, under)], "wd ed")
    pen.hard([(x0, top - 2.6), (x1, top - 2.6), (x1, top), (x0, top)], t.cloth + " ed")


def block(pen, at, w=14, h=7, grip=5):
    x, y = at
    pen.hard([(x - 3.4, y - h - grip), (x + 3.4, y - h - grip), (x + 4.4, y - h), (x - 4.4, y - h)], "wd ed")
    pen.hard([(x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y), (x - w / 2, y)], "wd ed")
    pen.hard([(x - w / 2, y - 1.6), (x + w / 2, y - 1.6), (x + w / 2, y), (x - w / 2, y)], "dk")
