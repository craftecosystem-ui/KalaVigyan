import math
import os
import re
import sys
from pathlib import Path

from body import Pen, along, big, limb, poly, put, soft
from finish import finish
from pose import fist, open_hand
from shapely.ops import unary_union

from people import spl

OUT = os.path.join(sys.path[0], "out", "agates-of-cambay")
os.makedirs(OUT, exist_ok=True)


def f(p, lw=1.8):
    return finish(
        p.text(), {"kb": "--pp-shirt-4|#8FB4C4", "tr": "--pp-trousers|#EDE6DA"}, {"ed": lw, "ln": lw * 0.7}
    )


def half(x0, x1):
    return poly([(x0, -400), (x1, -400), (x1, 600), (x0, 600)])


def SK(s):
    return re.compile(rf'<path class="m-skin" d="{re.escape(s)}[^>]*/><path class="m-line"[^>]*/>')


def rig_leg():
    p = Pen(1, 0, 0, tol=0.6)
    W = half(-60, 328)
    p.solid(
        poly(
            spl(
                [
                    (40, 300),
                    (30, 302),
                    (26, 310),
                    (28, 318),
                    (74, 318),
                    (104, 318),
                    (108, 313),
                    (96, 306),
                    (78, 300),
                    (74, 286),
                    (48, 286),
                ]
            )
        ),
        "sk",
    )
    p.line([(34, 317), (35, 311)], "ln")
    leg_ = limb([(352, 20), (150, 42), (112, 92), (62, 292)], [29, 24, 22, 14], 5).intersection(W)
    p.solid(big(leg_).intersection(poly([(-60, -60), (328, -60), (328, 296), (-60, 290)])), "tr")
    p.line([(150, 70), (138, 84), (132, 104)], "ln")
    p.line([(128, 34), (140, 42), (146, 54)], "ln")
    p.line([(250, 20), (262, 36), (258, 50)], "ln")
    p.line([(74, 214), (86, 222), (92, 236)], "ln")
    return f(p)


def rig_palm():
    k = 3.9
    p = Pen(k, 0, 0, tol=0.4)
    W = half(-60, 328 / k)
    fore = limb([(96, 17), (74, 20), (58, 20.6)], [5.4, 4.8, 3.4], 0.5).intersection(W)

    def P(a):
        return [(x / k, y / k) for x, y in a]

    pal = poly(
        spl(
            P(
                [
                    (232, 68),
                    (206, 64),
                    (182, 64),
                    (160, 66),
                    (144, 74),
                    (134, 88),
                    (130, 100),
                    (135, 106),
                    (142, 102),
                    (150, 93),
                    (166, 89),
                    (184, 90),
                    (204, 96),
                    (232, 94),
                ]
            )
        )
    )
    p.solid(big(soft(unary_union([fore, pal]), 0.6)), "sk")
    for a in (
        [(146, 78), (140, 90), (137, 102)],
        [(160, 72), (150, 82), (146, 92)],
        [(176, 70), (166, 78), (163, 86)],
    ):
        p.line(P(a), "ln")
    p.solid(
        poly(spl(P([(208, 84), (196, 92), (186, 102), (188, 110), (195, 109), (204, 102), (216, 96)]))), "sk"
    )
    return f(p)


def rig_fist():
    k = 3.5
    Pen(k, 0, 0, tol=0.4)
    w = (2.4, 52.4)
    limb([(-12, 62), w], [5, 3.4], 0.5).intersection(half(0, 99))
    h = Pen(k, 0, 0, tol=0.4)
    fist(h, w, -34, fore=limb([(-14, 63.4), w], [5, 3.2], 0.5).intersection(half(0, 99)))
    return f"<g>{f(h)}</g>"


def spike_knee():
    p = Pen(1, 0, 0, tol=0.6)
    W = poly([(-9, 60), (328, 60), (328, 250), (-9, 250)])
    p.solid(big(limb([(196, 226), (110, 238), (-60, 240)], [15, 13, 13], 2).intersection(W)), "tr")
    p.solid(big(limb([(-60, 226), (110, 212), (192, 206)], [30, 26, 20], 3).intersection(W)), "tr")
    p.line([(204, 192), (196, 204), (198, 218)], "ln")
    p.line([(170, 196), (162, 206), (164, 218)], "ln")
    p.line([(20, 200), (34, 212), (36, 228)], "ln")
    return f(p)


def spike_hold():
    k = 3.7
    p = Pen(k, 0, 0, tol=0.4)

    def P(a):
        return [(x / k, y / k) for x, y in a]

    s = poly(
        spl(
            P(
                [
                    (62, 252),
                    (74, 226),
                    (92, 204),
                    (100, 188),
                    (108, 176),
                    (120, 172),
                    (134, 178),
                    (150, 182),
                    (160, 186),
                    (158, 196),
                    (146, 203),
                    (132, 212),
                    (118, 226),
                    (106, 252),
                ]
            )
        )
    ).intersection(poly(P([(0, 0), (400, 0), (400, 250), (0, 250)])))
    p.solid(big(s), "sk")
    for a in (
        P([(112, 190), (118, 174), (121, 163)]),
        P([(126, 192), (133, 177), (137, 166)]),
        P([(140, 193), (147, 180), (151, 170)]),
        P([(152, 193), (159, 183), (163, 175)]),
    ):
        p.solid(limb(a, [2.2, 2, 1.6], 0.2), "sk")
        t = limb([along(a[1], a[2], -0.45), along(a[1], a[2], 0.5)], [2.35, 2.1], 0.1)
        p.solid(t, "ve")
        u = math.degrees(math.atan2(a[2][1] - a[1][1], a[2][0] - a[1][0]))
        for q in (-0.1, 0.25):
            p.line(put([(-0.3, -1.9), (0.4, 1.9)], along(a[1], a[2], q), u), "ln")
    p.solid(limb(P([(104, 194), (98, 182), (103, 167)]), [2.6, 2.2, 1.7], 0.3), "sk")
    p.path(limb(P([(106, 200), (104, 192)]), [2.4, 2], 0.1), "sk")
    return f(p)


def spike_fist():
    k = 3.3
    p = Pen(k, 0, 0, tol=0.4)
    w = (1.2, 75.4)
    fist(
        p,
        w,
        -86,
        fore=limb([(-3.5, 92), w], [4.8, 3.2], 0.5).intersection(
            poly([(-20, 0), (60, 0), (60, 250 / k), (-20, 250 / k)])
        ),
    )
    return f(p)


def wet_hand():
    k = 2.75
    Pen(k, 0, 0, flip=1, tol=0.35)
    w = (57, 34.4)
    Pen(k, 0, 0, tol=0.35)
    h = Pen(k, 160, 0, flip=-1, tol=0.35)
    w = (4.4, 34.6)
    open_hand(h, w, 3, fore=limb([(-2, 34.4), w], [3.6, 3], 0.3).intersection(half(0, 60)), curl=1.6)
    h.solid(poly([(0, 29.6), (2.6, 29.9), (3, 34.6), (2.6, 39.2), (0, 39.4)]), "kb")
    return f(h, 1.5)


def swap(s):
    s = (
        re.sub(r'<path class="legline" d="M328 14[^>]*/><path class="legline" d="M328 50[^>]*/>', "", s)
        if "M328 14C270" in s
        else s
    )
    if "M328 58C286" in s:
        leg = rig_leg()
        i = s.index('<rect class="m-wood ol" x="138" y="292"')
        s = s[:i] + leg + s[i:]
        s = SK("M328 58").sub("", s)
        shell = re.search(r'<path class="m-shell"[^>]*/>', s).group(0)
        s = s.replace(shell, shell + rig_palm())
        s = SK("M0 176").sub(lambda m: rig_fist(), s)
    if "M326 128C286" in s:
        s = re.sub(r'<path class="legline" d="M326 128[^>]*/>', "", s)
        i = s.index('<path class="m-iron ol" d="M181 148')
        s = s[:i] + spike_knee() + s[i:]
        s = SK("M58 250").sub(lambda m: spike_hold(), s)
        s = SK("M0 252").sub(lambda m: spike_fist(), s)
    m = re.search(r'<text class="[^"]*" x="([\d.]+)" y="([\d.]+)"[^>]*>the knee</text>', s)
    if m:
        x, y = float(m.group(1)), float(m.group(2))
        s = s.replace(
            m.group(0),
            m.group(0)
            + f'<path style="fill:none;stroke:var(--ink-2,#2C1E1D);stroke-width:1.2" d="M{x - 4:g} {y - 4:g}L{x - 102:g} {y + 51:g}"/>',
        )
    return SK("M160 82").sub(lambda m: wet_hand(), s)


if __name__ == "__main__":
    for ch, fig in (("07-drilling", "fig-rig"), ("06-breaking", "fig-spike"), ("14-dust", "fig-wet-dry")):
        s = Path(os.path.join(sys.argv[1], ch + ".html")).read_text(encoding="utf8")
        i = s.index(f'id="{fig}"')
        v = re.findall(r"<svg.*?</svg>", s[i : s.index("</figure>", i)], re.S)
        for z in v[:2]:
            w = "narrow" if 'class="at-s"' in z else "wide"
            Path(os.path.join(OUT, f"{fig}-{w}.svg")).write_text(
                newline="\n", encoding="utf8", data=swap(z) + "\n"
            )
