import os
import sys
from pathlib import Path

from arms import Arm
from body import FA, UA, Leg, Pen, along, angle_of, head, ik, leg, limb, poly, put, shift
from finish import finish, svg
from hands import Hand, fist, grip_in
from pose import Hammer, Shirt, arm2, hammer, joint, legs_crossed, rod, top
from shapely.geometry import Point

from people import Pose, spl

OUT = os.path.join(sys.path[0], "out", "bidriware")
os.makedirs(OUT, exist_ok=True)
LW = {"ed": 2.6, "ln": 1.8, "fl": 2.6, "sil": 3}
G = 100
INLAYER = Pose((-8, G - 14), (19, 43), (39.5, 28.5), 33)
WAX = [
    (62, -23),
    (66, -26.6),
    (79, -27.4),
    (95, -27),
    (104, -25),
    (106, -20),
    (104, -17),
    (65, -17),
    (61, -19),
]
SILVER = [(84, -28.1), (86.4, -28.7), (88.8, -27.5), (91.2, -28.7), (93.6, -27.5), (96, -28.2)]
FLOOR = 200
T = FLOOR - 30
POURER = Pose((-8, T - 86), (26, T - 119), (43, T - 133), 34)
CRUCIBLE = [(-9, -9), (9, -9), (8, 2), (5, 9), (-5, 9), (-8, 2)]


def bench_pen():
    return Pen(6.0, 352, 612 - G * 6.0, tol=0.8)


def bench_block(p):
    p.hard([(62, G - 18), (106, G - 18), (108, G), (60, G)], "wd ed")
    p.path(poly([(101, G - 17), (105.4, G - 17), (107.4, G - 0.6), (102.4, G - 0.6)]), "sd")
    p.line([(66, G - 11), (80, G - 11.6), (103, G - 10.6)], "ln")
    p.line([(64, G - 5), (86, G - 5.6), (105, G - 4.6)], "ln")
    p.solid(poly(spl(shift(WAX, 0, G))), "wx")
    p.line([(66, G - 22), (73, G - 20.4), (81, G - 21.6), (91, G - 20), (102, G - 21.6)], "ln")
    p.hard([(73, G - 29.6), (98, G - 29.6), (100, G - 26.6), (71, G - 26.6)], "fe ed")
    p.line(shift(SILVER, 0, G), "sil")


def inlayer(p):
    hip, sh, hd, tilt = INLAYER.hip, INLAYER.shoulder, INLAYER.head, INLAYER.tilt
    legs_crossed(p, hip, G, "td", "far")
    rod(p, (76.6, 46), (80.6, G - 29.8), (2, 0.8))
    arm2(p, (22, 46), Arm((68.4, 63.4), cloth="sk", sleeve=0.3, kind="grip_in", angle=12))
    top(p, hip, sh, Shirt(back=8, vest=True))
    head(p, INLAYER.neck, hd, tilt)
    g = p.p(put([(8.1, -0.9)], hd, tilt)[0])
    p.out.append(f'<circle class="ln" cx="{g[0]:.1f}" cy="{g[1]:.1f}" r="{2.6 * p.k:.1f}"/>')
    p.line(put([(5.6, -1.6), (0, -1.2)], hd, tilt), "ln")
    legs_crossed(p, hip, G, "td", "near")


def hammer_arm(p):
    sh, w = INLAYER.shoulder, (55.5, 46.5)
    el, _ = ik(sh, w, UA, FA, 1)
    upper = limb([sh, along(sh, el, 0.45), el], [7.4, 5.9, 4.7], 0.8)
    p.solid(upper, "sk")
    p.line([(sh[0] - 3, sh[1] + 6), (sh[0] + 1.4, sh[1] + 9.4)], "ln")
    q = bench_pen()
    h = angle_of(el, w) + 22
    hammer(q, put([(8, 1.6)], w, h)[0], -4, Hammer(length=15.4, tail=9, head_width=4.4, head_length=12))
    fist(q, Hand(w, h, limb([el, along(el, w, 0.32), w], [4.6, 4.7, 3], 0.6)))
    j = bench_pen()
    joint(j, el, upper)
    return p.p(el), q, j


def bench():
    p = bench_pen()
    p.hard([(-54, G), (136, G)], "fl", False)
    bench_block(p)
    inlayer(p)
    ex, q, j = hammer_arm(p)
    print("elbow", ex)
    return finish(
        p.text() + f'<g id="bidri-hammer" data-elbow="{ex[0]:.0f} {ex[1]:.0f}">{q.text()}</g>' + j.text(),
        None,
        LW,
    )


def iron_table(p):
    p.hard([(-110, FLOOR), (170, FLOOR)], "fl", False)
    p.hard([(-62, T + 6), (62, T + 6), (62, FLOOR), (-62, FLOOR)], "fe ed")
    p.hard([(-62, T + 6), (62, T + 6), (62, T + 9), (-62, T + 9)], "ln")
    p.hard([(-62, T + 17), (62, T + 17)], "ln", False)
    for x in (-54, 54):
        p.solid(Point(x, T + 13).buffer(1.6), "dk")
        p.solid(Point(x, FLOOR - 5).buffer(1.6), "dk")
    p.hard([(-58, T), (44, T), (44, T + 6), (-58, T + 6)], "wd ed")
    p.line([(-54, T + 3), (-20, T + 2.4), (10, T + 3.4), (40, T + 2.8)], "ln")
    p.solid(poly([(46, T + 6), (48, T - 1), (62, T - 1), (60, T + 6)]), "br")


def crucible(p):
    at = (50, T - 28)
    rod(p, (33, T - 104), (47, T - 36), (2, 2))
    rod(p, (37, T - 104), (56, T - 36), (2, 2))
    p.solid(poly(spl(put(CRUCIBLE, at, 38))), "cl")
    p.line(put([(-9, -9), (0, -7.4), (9, -9)], at, 38), "ln")
    s = put([(8.6, -8.4)], at, 38)[0]
    p.solid(limb([s, (s[0] + 2, s[1] + 5), (54.6, T - 2)], [1.2, 1.1, 0.9], 0.1), "sl")


def pour():
    p = Pen(3.3, 440, 660 - FLOOR * 3.3, tol=0.8)
    iron_table(p)
    hip, sh = POURER.hip, POURER.shoulder
    leg(p, (-6, hip[1]), Leg((12, T - 6.6), cloth="td"))
    leg(p, hip, Leg((-18, T - 6.6), cloth="td"))
    far = (47, T - 73)
    arm2(p, (28, sh[1] + 2), Arm(far, cloth="kb", sleeve=1.25, kind=None))
    crucible(p)
    top(p, hip, sh, Shirt("kb", back=4))
    head(p, POURER.neck, POURER.head, POURER.tilt)
    grip_in(p, Hand(far, 48))
    arm2(p, sh, Arm((38, T - 86), cloth="kb", sleeve=1.25, kind="fist", angle=30))
    return finish(p.text(), None, {"ed": 2.2, "ln": 1.5, "fl": 2.4})


Path(OUT + "/fig-bench.svg").write_text(newline="\n", encoding="utf8", data=svg(bench(), 1200, 640))
Path(OUT + "/fig-flask.svg").write_text(newline="\n", encoding="utf8", data=svg(pour(), 900, 700))
