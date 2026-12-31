import os
import sys
from pathlib import Path

from arms import Arm
from blue_dust import dust
from body import Leg, Pen, angle_of, big, head, leg, limb, poly, put, soft
from finish import finish, svg
from pose import Shirt, arm2, legs_crossed, top
from shapely.ops import unary_union

from people import Pose, spl

OUT = os.path.join(sys.path[0], "out", "blue-pottery-of-jaipur")
os.makedirs(OUT, exist_ok=True)

KILN_TOP = 112
STACKER = Pose((0, KILN_TOP - 12), (24, KILN_TOP - 58), (41, KILN_TOP - 73), 34)
PALM = [
    (-20.6, -10.4),
    (-15, -10.6),
    (-10, -7.6),
    (-8, -3),
    (-7.4, 3),
    (-8.2, 8.6),
    (-11.6, 9.6),
    (-15.4, 5),
    (-18.4, -1),
    (-21.4, -5),
]
FINGERS = [
    ((-11, -2.6), (-6.4, -1.6), (-1.6, 1.6), 2.15),
    ((-11.4, 1.4), (-6.6, 2.8), (-1.2, 5.4), 2.2),
    ((-11.6, 5), (-7, 6.8), (-2.2, 9), 2.05),
    ((-11.4, 8), (-7.8, 10.2), (-4, 12), 1.75),
]
KNUCKLES = [
    ([(-13, -2.4), (-9.4, -2.2)], [1.6, 1.6]),
    ([(-13, 1.6), (-9.4, 2)], [1.6, 1.6]),
    ([(-12.4, 5), (-9.6, 5.8)], [1.5, 1.5]),
    ([(-11.4, 7.6), (-9.8, 8.8)], [0.8, 1.2]),
]
THUMB_NAIL = [(-1.7, -0.9), (0.7, -0.95), (1.3, 0), (0.7, 0.95), (-1.7, 0.9)]


def man_beside():
    a = Pen(2.55, 96, 640 - 180 * 2.55, tol=0.7)
    leg(a, (3, 95), Leg((16, 173.4)))
    leg(a, (2, 95), Leg((-7, 173.4)))
    arm2(a, (16, 49), Arm((66, 22), cloth="cr", sleeve=1.55, kind=None, cuff=True))
    top(a, (2, 93), (13, 48), Shirt("cr", back=2))
    head(a, (13.6, 45), (19, 24), -14)
    a.solid(poly([(50, 30), (58, -4), (84, 2), (92, 24), (76, 44)]), "so")
    a.line([(60, 2), (80, 7), (88, 24)], "ln")
    a.line([(81, 2.6), (89, 24.4), (74.6, 41.6)], "ln")
    arm2(a, (13, 49), Arm((49, 36), cloth="cr", sleeve=1.55, kind="grip_in", angle=-38, cuff=True))
    return a


def stacking_arm(wrist, angle):
    return Arm(wrist, cloth="gd", sleeve=1.5, kind="open", angle=angle, curl=3, cuff=True)


def man_above():
    b = Pen(2.55, 470, 0, flip=-1, tol=0.7)
    g = KILN_TOP
    hip, sh = STACKER.hip, STACKER.shoulder
    legs_crossed(b, hip, g, "tr", "far")
    arm2(b, (26, g - 55), stacking_arm((63, g - 20), 36))
    top(b, hip, sh, Shirt("gd", back=7))
    head(b, STACKER.neck, STACKER.head, STACKER.tilt)
    legs_crossed(b, hip, g, "tr", "near")
    b.solid(poly([(50, g - 7), (56, g - 12), (98, g - 9), (106, g - 2), (102, g + 3), (52, g)]), "so")
    b.line([(51, g - 4), (98, g - 1), (105, g - 1.6)], "ln")
    arm2(b, sh, stacking_arm((58, g - 19), 28))
    return b


def kiln():
    def s(p):
        return finish(
            p.text(),
            {"gd": "--pp-shirt-5|#D8C24A", "cr": "--pp-shirt-6|#E6DCC3", "tr": "--pp-trousers|#BDB19A"},
            {"ed": 2, "ln": 1.4},
        )

    return f'<g id="bp-kiln-man-side">{s(man_beside())}</g><g id="bp-kiln-man-top">{s(man_above())}</g>'


def finger(q, x, y, z, r):
    q.solid(limb([x, y, z], [r, r * 0.95, r * 0.74], 0.2), "sk")
    g = angle_of(y, z)
    nail = [(-1.5, -r * 0.42), (0.6, -r * 0.46), (1.15, 0), (0.6, r * 0.46), (-1.5, r * 0.42)]
    q.path(poly(spl(put(nail, (z[0] - 0.1, z[1] - 0.15), g))), "cr ln")
    q.line(put([(-0.5, -r * 0.5), (0.1, 0), (-0.5, r * 0.5)], (y[0] + 0.6, y[1] + 0.3), g), "ln")


def thumb(q):
    q.solid(limb([(-15, -8), (-9.6, -8.8), (-4.6, -6.8), (-1.6, -4.6)], [2.8, 2.5, 2.1, 1.6], 0.3), "sk")
    q.path(poly(spl(put(THUMB_NAIL, (-2, -5), 36))), "cr ln")
    q.path(limb([(-16.4, -7.6), (-12, -8)], [2.2, 2.2], 0.1), "sk")
    q.line([(-8.8, -10.6), (-8, -9)], "ln")
    q.line([(-20.4, -9), (-21.6, -6.2)], "ln")


def pressing_hand(f, name):
    q = Pen(9, 400 - 42 * f, 300, flip=f, tol=0.5)
    fore = limb([(-34, -22), (-19, -7)], [5, 3.4], 0.4)
    palm = poly(spl(PALM))
    q.solid(big(soft(unary_union([fore, palm]), 0.5)), "sk")
    for x, y, z, r in FINGERS[::-1]:
        finger(q, x, y, z, r)
    knuckles = [limb(pts, rs, 0.1) for pts, rs in KNUCKLES]
    q.path(big(soft(unary_union([palm.buffer(-0.7), *knuckles]), 0.2)), "sk")
    for y0 in (-0.4, 3.7, 7.4):
        q.line([(-12.4, y0 - 0.9), (-9.6, y0), (-7.4, y0 + 0.6)], "ln")
    thumb(q)
    drawn = finish(q.text(), {"cr": "--pp-nail|#D9A98A"}, {"ed": 2.6, "ln": 1.8})
    return f'<g id="{name}">{drawn}</g>'


def hands():
    return pressing_hand(1, "bp-hand-left") + pressing_hand(-1, "bp-hand-right")


Path(OUT + "/fig-dust-home.svg").write_text(newline="\n", encoding="utf8", data=svg(dust(), 1200, 560))
Path(OUT + "/fig-dome-kiln-men.svg").write_text(newline="\n", encoding="utf8", data=svg(kiln(), 600, 680))
Path(OUT + "/fig-not-thrown-hands.svg").write_text(newline="\n", encoding="utf8", data=svg(hands(), 800, 480))
