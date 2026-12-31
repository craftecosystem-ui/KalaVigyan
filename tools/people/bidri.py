import math
import os
import sys
from pathlib import Path

from body import FA, UA, Pen, along, head, ik, leg, limb, poly, put
from finish import finish, svg
from pose import BARE, arm2, fist, grip_in, hammer, joint, legs_crossed, rod, top
from shapely.geometry import Point

from people import spl

OUT = os.path.join(sys.path[0], "out", "bidriware")
os.makedirs(OUT, exist_ok=True)
LW = {"ed": 2.6, "ln": 1.8, "fl": 2.6, "sil": 3}


def bench():
    k = 6.0
    G = 100

    def new():
        return Pen(k, 352, 612 - G * k, tol=0.8)

    p = new()
    p.hard([(-54, G), (136, G)], "fl", False)
    hip = (-8, G - 14)
    sh = (19, 43)
    hd = (39.5, 28.5)
    p.hard([(62, G - 18), (106, G - 18), (108, G), (60, G)], "wd ed")
    p.path(poly([(101, G - 17), (105.4, G - 17), (107.4, G - 0.6), (102.4, G - 0.6)]), "sd")
    p.line([(66, G - 11), (80, G - 11.6), (103, G - 10.6)], "ln")
    p.line([(64, G - 5), (86, G - 5.6), (105, G - 4.6)], "ln")
    p.solid(
        poly(
            spl(
                [
                    (62, G - 23),
                    (66, G - 26.6),
                    (79, G - 27.4),
                    (95, G - 27),
                    (104, G - 25),
                    (106, G - 20),
                    (104, G - 17),
                    (65, G - 17),
                    (61, G - 19),
                ]
            )
        ),
        "wx",
    )
    p.line([(66, G - 22), (73, G - 20.4), (81, G - 21.6), (91, G - 20), (102, G - 21.6)], "ln")
    p.hard([(73, G - 29.6), (98, G - 29.6), (100, G - 26.6), (71, G - 26.6)], "fe ed")
    p.line(
        [
            (84, G - 28.1),
            (86.4, G - 28.7),
            (88.8, G - 27.5),
            (91.2, G - 28.7),
            (93.6, G - 27.5),
            (96, G - 28.2),
        ],
        "sil",
    )
    legs_crossed(p, hip, G, "td", "far")
    rod(p, (76.6, 46), (80.6, G - 29.8), 2, "fe ed", 0.8)
    arm2(p, (22, 46), (68.4, 63.4), side=1, kind="grip_in", hdeg=12, **BARE)
    top(p, hip, sh, "ve", back=8, vest=True)
    head(p, (sh[0] + 0.5, sh[1] - 3), hd, 33)
    g = p.p(put([(8.1, -0.9)], hd, 33)[0])
    p.out.append(f'<circle class="ln" cx="{g[0]:.1f}" cy="{g[1]:.1f}" r="{2.6 * k:.1f}"/>')
    p.line(put([(5.6, -1.6), (0, -1.2)], hd, 33), "ln")
    legs_crossed(p, hip, G, "td", "near")
    w = (55.5, 46.5)
    el, _ = ik(sh, w, UA, FA, 1)
    u = limb([sh, along(sh, el, 0.45), el], [7.4, 5.9, 4.7], 0.8)
    p.solid(u, "sk")
    p.line([(sh[0] - 3, sh[1] + 6), (sh[0] + 1.4, sh[1] + 9.4)], "ln")
    a = math.degrees(math.atan2(w[1] - el[1], w[0] - el[0]))
    q = new()
    h = a + 22
    hammer(q, put([(8, 1.6)], w, h)[0], -4, length=15.4, tail=9, headw=4.4, headl=12)
    fist(q, w, h, fore=limb([el, along(el, w, 0.32), w], [4.6, 4.7, 3], 0.6))
    j = new()
    joint(j, el, u)
    ex = p.p(el)
    print("elbow", ex)
    return finish(
        p.text() + f'<g id="bidri-hammer" data-elbow="{ex[0]:.0f} {ex[1]:.0f}">{q.text()}</g>' + j.text(),
        None,
        LW,
    )


def pour():
    k = 3.3
    G = 200
    p = Pen(k, 440, 660 - G * k, tol=0.8)
    T = G - 30
    p.hard([(-110, G), (170, G)], "fl", False)
    p.hard([(-62, T + 6), (62, T + 6), (62, G), (-62, G)], "fe ed")
    p.hard([(-62, T + 6), (62, T + 6), (62, T + 9), (-62, T + 9)], "ln")
    p.hard([(-62, T + 17), (62, T + 17)], "ln", False)
    for x in (-54, 54):
        p.solid(Point(x, T + 13).buffer(1.6), "dk")
        p.solid(Point(x, G - 5).buffer(1.6), "dk")
    p.hard([(-58, T), (44, T), (44, T + 6), (-58, T + 6)], "wd ed")
    p.line([(-54, T + 3), (-20, T + 2.4), (10, T + 3.4), (40, T + 2.8)], "ln")
    p.solid(poly([(46, T + 6), (48, T - 1), (62, T - 1), (60, T + 6)]), "br")
    hip = (-8, T - 86)
    sh = (26, T - 119)
    hd = (43, T - 133)
    leg(p, (-6, hip[1]), (12, T - 6.6), side=-1, cloth="td")
    leg(p, hip, (-18, T - 6.6), side=-1, cloth="td")
    (56, T - 9)
    H1 = (47, T - 73)
    H2 = (38, T - 86)
    arm2(p, (28, sh[1] + 2), H1, side=1, cloth="kb", sleeve=1.25, kind=None)
    (49, T - 22)
    rod(p, (33, T - 104), (47, T - 36), 2, "fe ed")
    rod(p, (37, T - 104), (56, T - 36), 2, "fe ed")
    cruc = poly(spl(put([(-9, -9), (9, -9), (8, 2), (5, 9), (-5, 9), (-8, 2)], (50, T - 28), 38)))
    p.solid(cruc, "cl")
    p.line(put([(-9, -9), (0, -7.4), (9, -9)], (50, T - 28), 38), "ln")
    s = put([(8.6, -8.4)], (50, T - 28), 38)[0]
    p.solid(limb([s, (s[0] + 2, s[1] + 5), (54.6, T - 2)], [1.2, 1.1, 0.9], 0.1), "sl")
    top(p, hip, sh, "kb", back=4)
    head(p, (sh[0] + 0.5, sh[1] - 3), hd, 34)
    grip_in(p, H1, 48, fore=None)
    arm2(p, sh, H2, side=1, cloth="kb", sleeve=1.25, kind="fist", hdeg=30)
    return finish(p.text(), None, {"ed": 2.2, "ln": 1.5, "fl": 2.4})


Path(OUT + "/fig-bench.svg").write_text(newline="\n", encoding="utf8", data=svg(bench(), 1200, 640))
Path(OUT + "/fig-flask.svg").write_text(newline="\n", encoding="utf8", data=svg(pour(), 900, 700))
