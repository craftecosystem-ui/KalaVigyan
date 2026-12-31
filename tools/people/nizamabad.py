import math
import os
import re
import sys
from pathlib import Path

from arms import Arm
from body import FA, SH, TH, UA, Leg, Pen, along, big, foot, head, ik, leg, limb, poly, shift, soft
from finish import finish, svg
from hands import Hand, open_hand
from pose import Shirt, arm2, rod, top
from shapely.ops import unary_union

from people import Pose, spl

OUT = os.path.join(sys.path[0], "out", "nizamabad-black-pottery")
os.makedirs(OUT, exist_ok=True)

PAL = {"kn": "--pp-shirt|#8C9A8E", "st": "--pp-stone|#C9CBC6", "sl": "--pp-stone-2|#E1E2DC"}
G = 100
SEATED = Pose((0, G - 31), (25, G - 71), (43, G - 85), 36)
FAR_SHOULDER, FAR_WRIST = (27, G - 69), (54.5, G - 73)
TALL_POT = [
    (58, -43),
    (57, -49),
    (59.4, -55),
    (58, -61),
    (66, -62.6),
    (74.4, -61),
    (73, -55),
    (75.4, -49),
    (74.4, -43),
    (66, -41.8),
]
YARD = 150
TURNER = Pose((-8, YARD - 84), (24, YARD - 118), (43, YARD - 129), 34)
X, Y = 100, YARD - 33
WHEEL_STONE = [(72, 0), (76, -10), (89, -15), (111, -15), (124, -10), (128, 0)]
CLAY_LUMP = [(86, 1), (86, -9), (92, -17), (100, -19), (108, -17), (114, -9), (114, 1), (100, 4)]
SCRAPER_SCALE = 3.3
SCRAPER_LINES = {"ed": 1.4, "ln": 0.9}
SCRAPER_PALM = [
    (300, 112),
    (286, 104),
    (274, 102),
    (264, 106),
    (262, 114),
    (268, 124),
    (280, 132),
    (292, 133),
]
SCRAPER_TOOL = '<path class="kh-tool" d="M228 96 L264 82 L268 90 L234 104 Z"/>'


def ell(x, y, a, b):
    return [(x + a * math.cos(math.radians(t)), y + b * math.sin(math.radians(t))) for t in range(0, 361, 12)]


def stool(p):
    p.hard([(-14, G - 21), (15, G - 21), (15, G - 17), (-14, G - 17)], "wd ed")
    p.hard([(-11, G - 17), (-7, G - 17), (-8, G), (-12, G)], "wd ed")
    p.hard([(8, G - 17), (12, G - 17), (13, G), (9, G)], "wd ed")


def seated_leg(p, hip, ankle, girth):
    kn, a = ik(hip, ankle, TH, SH, -1)
    foot(p, a)
    radii, smooth = girth
    p.solid(limb([hip, kn, along(kn, a, 0.9)], radii, smooth), "td")
    return kn, a


def electric_wheel(p):
    p.hard([(44, G - 36), (88, G - 36), (88, G - 16), (44, G - 16)], "sl ed")
    p.hard([(46, G - 16), (50, G - 16), (48.6, G), (45, G)], "st ed")
    p.hard([(82, G - 16), (86, G - 16), (87, G), (83.4, G)], "st ed")
    p.hard([(56, G - 16), (76, G - 16), (76, G - 7), (56, G - 7)], "st ed")
    p.line([(61, G - 15.6), (61, G - 7.4)], "ln")
    p.line([(76, G - 11), (84, G - 8), (93, G - 1)], "ln")
    p.hard([(63, G - 40), (69, G - 40), (69, G - 36), (63, G - 36)], "fe ed")
    p.solid(poly(ell(66, G - 42.4, 24, 3.6)), "cl")
    p.line(ell(66, G - 42.8, 15, 2), "ln")


def pot_with_far_hand(p):
    arm2(p, FAR_SHOULDER, Arm(FAR_WRIST, sleeve=0.8, kind=None))
    elbow, _ = ik(FAR_SHOULDER, FAR_WRIST, UA, FA, 1)
    p.solid(poly(spl(shift(TALL_POT, 0, G))), "mu")
    p.path(poly(ell(66.2, G - 61.2, 8, 1.7)), "dk")
    fore = limb([along(elbow, FAR_WRIST, 0.3), FAR_WRIST], [4.4, 2.9], 0.6)
    open_hand(p, Hand(FAR_WRIST, 34, fore, curl=5))
    front_rim = [
        (
            66.2 + 8 * math.cos(math.radians(180 - t * 30)),
            G - 61.2 + 1.7 * math.sin(math.radians(t * 30)),
        )
        for t in range(7)
    ]
    p.line(front_rim, "ln")


def wrist_mark(r):
    return f'<circle style="fill:none;stroke:var(--madder,#A5301F);stroke-width:2.4" cx="{r[0]:.1f}" cy="{r[1]:.1f}" r="11"/><path style="fill:none;stroke:var(--ink-2,#2C1E1D);stroke-width:1" d="M{r[0] + 5.6:.1f} {r[1] - 9.5:.1f}L276 62"/><text class="lab strong" x="324" y="54" text-anchor="end">the wrist</text>'


def electric():
    p = Pen(2.62, 78, 284 - G * 2.62, tol=0.6)
    p.hard([(-28, G), (94, G)], "fl", False)
    stool(p)
    seated_leg(p, (4, G - 30), (54, G - 6.6), ([10, 7.4, 5.8], 1))
    electric_wheel(p)
    pot_with_far_hand(p)
    hip, sh = SEATED.hip, SEATED.shoulder
    top(p, hip, sh, Shirt("kn", back=7))
    head(p, SEATED.neck, SEATED.head, SEATED.tilt)
    kn, a = seated_leg(p, hip, (40, G - 6.6), ([11.4, 7.8, 5.9], 1.4))
    p.line([along(kn, a, 0.12), (kn[0] - 5, kn[1] + 7), (kn[0] - 9, kn[1] + 8)], "ln")
    arm2(p, sh, Arm((56.5, G - 52), sleeve=0.8, kind="open", angle=4, curl=1.6))
    return finish(p.text(), PAL, {"ed": 1.7, "ln": 1.1, "fl": 1.7}) + wrist_mark(p.p((56, G - 52)))


def block_wheel(p):
    p.solid(poly(spl(shift(WHEEL_STONE, 0, YARD))), "st")
    p.hard([(97.4, YARD - 12), (102.6, YARD - 12), (101, Y + 8), (99, Y + 8)], "dk")
    rim = poly(ell(X, Y, 60, 12))
    edge = poly([(X - 60, Y), (X + 60, Y), (X + 60, Y + 11), (X - 60, Y + 11)])
    p.solid(unary_union([rim, poly(ell(X, Y + 11, 60, 12)), edge]), "br")
    p.solid(rim, "cu")
    for t in (20, 60, 100, 140, 185, 225, 270, 315):
        q = (X + 52 * math.cos(math.radians(t)), Y + 9.4 * math.sin(math.radians(t)))
        p.path(poly(ell(q[0], q[1], 2.4, 1)), "dk")
    p.solid(poly(spl(shift(CLAY_LUMP, 0, Y))), "mu")
    p.line([(87, Y - 7), (100, Y - 4.6), (113, Y - 7)], "ln")
    p.line([(91, Y - 14), (100, Y - 12), (109, Y - 14)], "ln")


def stick():
    p = Pen(2.55, 170, 404 - YARD * 2.55, tol=0.6)
    p.hard([(-60, YARD), (176, YARD)], "fl", False)
    hip, sh = TURNER.hip, TURNER.shoulder
    leg(p, (-4, YARD - 84), Leg((24, YARD - 6.6)))
    block_wheel(p)
    leg(p, hip, Leg((-22, YARD - 6.6)))
    rod(p, (60, Y - 74), (48.2, Y + 0.6), (2.6, 2.6), "wd ed")
    arm2(p, (26, sh[1] + 2), Arm((48.5, Y - 55), sleeve=0.8, kind="grip_in", angle=2))
    top(p, hip, sh, Shirt("kn", back=4))
    head(p, TURNER.neck, TURNER.head, TURNER.tilt)
    arm2(p, sh, Arm((45, Y - 38), sleeve=0.8, kind="fist", angle=4))
    return finish(
        p.text(),
        {"kn": "--pp-shirt|#A39B86", "tr": "--pp-trousers|#EDE6DA", "mu": "--pp-mud|#8F877B"},
        {"ed": 2, "ln": 1.3, "fl": 2.2},
    )


def on_page(pts):
    return [(x / SCRAPER_SCALE, y / SCRAPER_SCALE) for x, y in pts]


def scraper_hand():
    p = Pen(SCRAPER_SCALE, 0, 0, tol=0.4)
    sheet = poly([(0, 0), (328 / SCRAPER_SCALE, 0), (328 / SCRAPER_SCALE, 200), (0, 200)])
    fore = limb(on_page([(352, 150), (318, 134), (296, 122)]), [5.6, 4.6, 3.4], 0.5).intersection(sheet)
    palm = poly(spl(on_page(SCRAPER_PALM)))
    index = limb(on_page([(280, 106), (264, 98), (248, 96)]), [2.2, 2, 1.5], 0.3)
    p.solid(limb(on_page([(284, 130), (272, 132), (264, 126)]), [2, 1.8, 1.5], 0.3), "sk")
    p.solid(limb(on_page([(280, 124), (264, 122), (256, 114)]), [2.2, 2, 1.6], 0.3), "sk")
    p.solid(limb(on_page([(278, 114), (262, 108), (249, 105)]), [2.2, 2, 1.5], 0.3), "sk")
    p.solid(big(soft(unary_union([fore, palm, index]), 0.5)), "sk")
    return finish(p.text(), None, SCRAPER_LINES)


def scraper_thumb():
    q = Pen(SCRAPER_SCALE, 0, 0, tol=0.4)
    q.solid(limb(on_page([(290, 110), (276, 94), (262, 86), (252, 87)]), [2.7, 2.4, 2, 1.5], 0.3), "sk")
    q.path(limb(on_page([(291, 114), (284, 104)]), [2.3, 2.2], 0.1), "sk")
    return finish(q.text(), None, SCRAPER_LINES)


def scraper(s):
    assert SCRAPER_TOOL in s
    s = s.replace(SCRAPER_TOOL, scraper_hand() + SCRAPER_TOOL + scraper_thumb(), 1)
    return re.sub(
        r'<path class="kh-lead" d="M262 82 L292 62"/>', '<path class="kh-lead" d="M240 90 L268 60"/>', s
    )


if __name__ == "__main__":

    def w(n, x):
        return Path(os.path.join(OUT, n)).write_text(newline="\n", encoding="utf8", data=x)

    w("fig-low-stool-potter.svg", svg(electric(), 328, 300))
    w("fig-stone-to-electric-potter.svg", svg(stick(), 640, 420))
    s = Path(sys.argv[1]).read_text(encoding="utf8")
    i = s.index('id="fig-kharad"')
    w("fig-kharad.svg", scraper(re.search(r"<svg.*?</svg>", s[i:], re.S).group(0)) + "\n")
