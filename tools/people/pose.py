import math
from collections.abc import Callable
from dataclasses import dataclass

from arms import Arm, forearm, long_sleeve, short_sleeve
from body import FA, SH, TH, UA, along, angle_of, big, foot, head, ik, limb, poly, put
from hands import HANDS
from shapely.geometry import Point

from people import Pose, spl

VEST_ARMHOLE = [
    (1.12, 2),
    (1.0, 7.6),
    (0.8, 6.6),
    (0.62, 3.6),
    (0.55, -1),
    (0.62, -6),
    (0.8, -9.2),
    (1.0, -8),
]
VEST_NECKLINE = [(1.1, 8.6), (1.0, 10), (0.86, 11.5), (0.78, 16), (0.95, 17), (1.1, 14)]
COLLAR = [(-6.6, -6), (6.4, -7), (9.6, -2.4), (4.6, -2.6), (-6.4, -1.4)]


def arm2(pen, sh, arm):
    el, w = ik(sh, arm.wrist, UA, FA, arm.side)
    joints = (sh, el, w)
    fa = angle_of(el, w)
    fore = forearm(joints, arm)
    if arm.kind:
        HANDS[arm.kind](pen, arm.hand(w, fa, fore))
    else:
        pen.solid(fore, "sk")
    if arm.bangle:
        for t in (0.84, 0.9):
            pen.line(put([(0, -3.8), (0.8, 0), (0, 3.8)], along(el, w, t), fa), "bg")
    if arm.cloth != "sk":
        sleeve = long_sleeve if arm.sleeve > 1 else short_sleeve
        sleeve(pen, joints, arm)
    return el, w


def legs_crossed(pen, hip, G, cloth="td", part="all"):
    x = hip[0]
    if part in ("far", "all"):
        pen.solid(limb([(x + 4, hip[1]), (x + 38, G - 17), (x + 22, G - 7)], [10, 8.4, 6], 1), cloth)
        pen.solid(
            poly(
                spl(
                    [
                        (x + 24, G - 9),
                        (x + 40, G - 8),
                        (x + 50, G - 4.6),
                        (x + 52, G - 1.6),
                        (x + 48, G - 0.3),
                        (x + 30, G - 0.3),
                        (x + 22, G - 3),
                    ]
                )
            ),
            "sk",
        )
        pen.line([(x + 49.4, G - 0.8), (x + 49.6, G - 2.6)], "ln")
    if part in ("near", "all"):
        s = big(
            limb(
                [(x - 1, hip[1] + 1.5), (x + 20, G - 13), (x + 41, G - 9.6), (x + 18, G - 6)],
                [12.2, 11.4, 8.4, 6],
                3,
            )
        )
        s = s.intersection(poly([(x - 60, G - 60), (x + 90, G - 60), (x + 90, G), (x - 60, G)]))
        pen.solid(big(s), cloth)
        pen.line([(x + 38, G - 4), (x + 27, G - 7.4), (x + 14, G - 7.6)], "ln")
        pen.line([(x + 8, G - 20.5), (x + 14, G - 16), (x + 13, G - 11)], "ln")
        pen.line([(x + 44, G - 13.6), (x + 38.6, G - 12), (x + 36.4, G - 9)], "ln")


def joint(pen, el, upper, cls="sk", r=7):
    pen.path(upper.intersection(Point(el).buffer(r)).buffer(-0.42), cls)


def legs_squat(pen, hip, foot_at, cloth="td", bare=False):
    f, G = foot_at
    for dx in (5, 0):
        kn, a = ik((hip[0] + dx * 0.6, hip[1]), (f + dx, G - 6.6), TH, SH, -1)
        foot(pen, a, 0, 1, limb([kn, along(kn, a, 0.4), a], [5.2, 5.4, 3.4], 1) if bare else None)
        pen.solid(
            limb([(hip[0] + dx * 0.6, hip[1]), kn, along(kn, a, 0.45 if bare else 0.9)], [10, 7.2, 5.8], 1),
            cloth,
        )
        pen.line([along(kn, a, 0.12), (kn[0] - 5, kn[1] + 7), (kn[0] - 9, kn[1] + 8)], "ln")
    return kn


def legs_kneel(pen, hip, G, cloth="td"):
    x = hip[0]
    for dx in (6, 0):
        kn = (x + dx + 32, G - 7)
        an = (x + dx - 7, G - 5)
        pen.solid(
            poly(put([(-2, -3.6), (3, 3.4), (-1, 5), (-9, 5), (-15, 2), (-16, -1), (-9, -2.4)], an, 0)), "sk"
        )
        pen.solid(limb([(x + dx, hip[1]), kn], [10.6, 7.2], 1), cloth)
        pen.solid(limb([kn, (an[0] + 4, an[1])], [6.8, 5.2], 1), cloth)
    pen.line([(kn[0] - 1, kn[1] - 7), (kn[0] - 6, kn[1] - 3), (kn[0] - 5, kn[1] + 2)], "ln")


@dataclass(frozen=True)
class Shirt:
    cloth: str = "kn"
    back: float = 0
    vest: bool = False
    plump: float = 1


def across(hip, sh):
    ux, uy = sh[0] - hip[0], sh[1] - hip[1]
    L = math.hypot(ux, uy)
    return (uy / L, -ux / L)


def top(pen, hip, sh, shirt=Shirt()):
    n = across(hip, sh)
    m = along(hip, sh, 0.52)
    mid = (m[0] + n[0] * shirt.back, m[1] + n[1] * shirt.back)
    e = along(hip, sh, 0.94)
    t = big(limb([hip, mid, e], [12.4 * shirt.plump, 12.6 * shirt.plump, 10.6], 3))
    if shirt.vest:
        pen.solid(t, "ve")
        vest_openings(pen, t, (hip, sh), shirt.back)
    else:
        pen.solid(t, shirt.cloth)
        shirt_creases(pen, hip, mid, n)
    return t


def shirt_creases(pen, hip, mid, n):
    pen.line(
        [(mid[0] - n[0] * 6, mid[1] - n[1] * 6 + 4), (mid[0] - n[0] * 10.6, mid[1] - n[1] * 10.6 + 9)],
        "ln",
    )
    pen.line(
        [(hip[0] - n[0] * 4, hip[1] - n[1] * 4 - 6), (hip[0] - n[0] * 10.5, hip[1] - n[1] * 10.5 - 3)],
        "ln",
    )


def vest_openings(pen, trunk, spine, back):
    hip, sh = spine
    ux, uy = sh[0] - hip[0], sh[1] - hip[1]
    n = across(hip, sh)

    def w(u, v):
        return (
            hip[0] + ux * u - n[0] * v + n[0] * back * (1 - abs(u - 0.5) * 2) * 0.9,
            hip[1] + uy * u - n[1] * v + n[1] * back * (1 - abs(u - 0.5) * 2) * 0.9,
        )

    for opening in (VEST_ARMHOLE, VEST_NECKLINE):
        pen.path(trunk.intersection(poly(spl([w(u, v) for u, v in opening]))), "sk ed")


@dataclass(frozen=True)
class Person:
    pose: Pose
    near: Arm | None = None
    far: Arm | None = None
    legs: Callable | None = None
    shirt: Shirt = Shirt()
    glasses: bool = False
    collar: str | None = None
    hairdo: str = "short"


def person(pen, who):
    pose = who.pose
    sh = pose.shoulder
    if who.legs:
        who.legs(pen)
    if who.far:
        arm2(pen, (sh[0] + 1.5, sh[1] + 1), who.far)
    top(pen, pose.hip, sh, who.shirt)
    head(pen, pose.neck, pose.head, pose.tilt, who.hairdo)
    if who.collar:
        d = angle_of(sh, pose.head) + 90
        pen.solid(poly(spl(put(COLLAR, (sh[0] + 1, sh[1]), d))), who.collar)
    if who.glasses:
        glasses(pen, pose)
    if who.near:
        arm2(pen, sh, who.near)


def glasses(pen, pose):
    g = put([(8.2, -1)], pose.head, pose.tilt)[0]
    pen.out.append('<circle class="ln" cx="{:.1f}" cy="{:.1f}" r="{:.1f}"/>'.format(*pen.p(g), 2.7 * pen.k))
    pen.line(put([(5.8, -1.6), (0, -1.4)], pose.head, pose.tilt), "ln")


def rod(pen, a, b, widths, cls="fe ed"):
    w, w2 = widths
    d = math.dist(a, b)
    n = ((b[1] - a[1]) / d * w / 2, -(b[0] - a[0]) / d * w / 2)
    m = w2 / w
    pen.hard(
        [
            (a[0] + n[0], a[1] + n[1]),
            (b[0] + n[0] * m, b[1] + n[1] * m),
            (b[0] - n[0] * m, b[1] - n[1] * m),
            (a[0] - n[0], a[1] - n[1]),
        ],
        cls,
    )


@dataclass(frozen=True)
class Hammer:
    length: float = 27
    tail: float = 8
    head_width: float = 3.4
    head_length: float = 9.5
    wood: str = "wd ed"
    iron: str = "fe ed"
    side: int = 1


def hammer(pen, grip, deg, tool=Hammer()):
    length, headw, headl, s = tool.length, tool.head_width, tool.head_length, tool.side
    a, b = put([(-tool.tail, 0), (length, 0)], grip, deg)
    rod(pen, a, b, (2.7, 2.2), tool.wood)
    iron = [
        (length - headw / 2, -headl * 0.4 * s),
        (length + headw / 2, -headl * 0.4 * s),
        (length + headw / 2 + 0.4, headl * 0.6 * s),
        (length - headw / 2 - 0.4, headl * 0.6 * s),
    ]
    pen.hard(put(iron, grip, deg), tool.iron)
    return put([(length, headl * 0.6 * s)], grip, deg)[0]


def base_block(pen, top_left, bottom_right, cls="wd"):
    (x0, y0), (x1, y1) = top_left, bottom_right
    pen.hard([(x0, y0), (x1, y0), (x1 - 1, y1), (x0 + 1, y1)], cls + " ed")
