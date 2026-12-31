import os
import re
import sys
from dataclasses import replace
from pathlib import Path

from arms import Arm
from body import Leg, Pen, head, leg, poly, put
from finish import finish
from pose import Shirt, arm2, legs_kneel, top

from people import spl

PAL = {
    "sk": "--pr-skin|#A8714B",
    "hr": "--pr-hair|#211B18",
    "dk": "--pr-line|#2A211C",
    "kn": "--dye-pomegranate|#B08A3C",
    "kb": "--dye-sky-blue|#7FA3BC",
    "kr": "--pr-shirt|#E3E0D6",
    "td": "--pr-cloth|#7C8794",
    "tr": "--pr-apron|#C9BFA6",
}


BRASS_POT = [
    (33, 132),
    (37, 129),
    (46, 129),
    (50, 132),
    (48.6, 135),
    (54, 142),
    (50, 152),
    (41, 154),
    (32, 151),
    (29, 142),
    (34.4, 135),
]
TILTED_POT = [
    (-5, -12),
    (5, -12),
    (4, -8.6),
    (10, -3),
    (9.6, 6),
    (3, 11),
    (-5, 10.6),
    (-10.4, 5),
    (-10, -3.4),
    (-4, -8.6),
]
HANGING_CLOTH = '<path class="sp-cloth-c sp-ol" d="M154 203C160 198 168 197 174 201C176 226 186 256 208 289L160 284C152 258 150 228 154 203Z"/><path class="sp-ln" d="M161 206C160 234 164 260 172 282M168 206C171 236 180 262 192 284"/>'


def f(p):
    return '<g class="sp-who">' + finish(p.text(), PAL, {"ed": 1.4, "ln": 1}) + "</g>"


def stand(p, hip, a, b):
    leg(p, (hip[0] + 1, hip[1]), Leg(b, cloth="td"))
    leg(p, hip, Leg(a, cloth="td"))


def cuffed(wrist, kind, angle, curl=0):
    return Arm(wrist, sleeve=1.3, kind=kind, angle=angle, curl=curl, cuff=True)


def story_pen(x, floor, flip=1, k=1.34):
    return Pen(k, x, floor - 180 * k, flip=flip)


def rinse():
    p = story_pen(64, 273)
    stand(p, (18, 95), (8, 173.4), (31, 173.4))
    arm2(p, (60, 72), replace(cuffed((87, 137), "grip_in", 62), side=-1))
    top(p, (18, 92), (57, 67), Shirt("kn", back=6))
    head(p, (58, 65), (77, 55), 44)
    q = story_pen(64, 273)
    arm2(q, (57, 69), replace(cuffed((74, 142), "fist", 66), side=-1))
    return f(p) + f(q)


def lift():
    p = story_pen(446, 307, -1)
    stand(p, (6, 95), (-6, 173.4), (16, 173.4))
    arm2(p, (17, 51), cuffed((57, 61), "grip_in", -78))
    top(p, (5, 93), (15, 48), Shirt("kn", back=1))
    head(p, (15.5, 45), (23, 26), 10)
    q = story_pen(446, 307, -1)
    arm2(q, (15, 49), cuffed((33, 65), "fist", -78))
    return f(p) + f(q)


def sprinkle():
    G = 180
    p = story_pen(424, 342, -1)
    legs_kneel(p, (0, G - 24), G, "td")
    arm2(p, (22, 112), cuffed((58, 128), "open", 28, 3))
    top(p, (-1, G - 26), (20, 110), Shirt("kn", back=6))
    head(p, (20.5, 108), (34, 93), 26)
    q = story_pen(424, 342, -1)
    q.solid(poly(spl(BRASS_POT)), "cu")
    q.path(poly(spl([(34, 131.6), (41.5, 129.6), (49, 131.6), (41.5, 133.4)])), "mu ln")
    arm2(q, (20, 112), cuffed((31, 146), "open", 8, 2))
    return f(p) + f(q)


def pot_sprinkle():
    p = story_pen(236, 270, k=1.26)
    stand(p, (0, 95), (-10, 173.4), (12, 173.4))
    arm2(p, (14, 50), cuffed((48, 72), "open", 20, 4))
    top(p, (0, 93), (12, 48), Shirt("kn", back=1))
    head(p, (12.5, 45), (21, 25.5), 14)
    q = story_pen(236, 270, k=1.26)
    q.solid(poly(spl(put(TILTED_POT, (57, 76), 104))), "cu")
    q.path(poly(spl(put([(-4.6, -12), (0, -13.2), (4.6, -12), (0, -10.8)], (57, 76), 104))), "mu ln")
    arm2(q, (12, 49), cuffed((42, 79), "open", 8, 2))
    return f(p) + f(q)


def lift_harda():
    p = story_pen(388, 304, -1)
    stand(p, (4, 95), (-8, 173.4), (14, 173.4))
    arm2(p, (17, 51), cuffed((60, 63), "grip_in", 4))
    top(p, (3, 93), (15, 48), Shirt("kn", back=1))
    head(p, (15.5, 45), (24, 26), 12)
    q = story_pen(388, 304, -1)
    arm2(q, (15, 49), cuffed((43, 76), "fist", 8))
    return f(p) + f(q)


def printer_at(x, cl):
    p = story_pen(x, 306)
    stand(p, (0, 95), (-10, 173.4), (10, 173.4))
    arm2(p, (26, 56), replace(cuffed((44, 69), "fist", 70), cloth=cl))
    top(p, (0, 93), (23, 54), Shirt(cl, back=3))
    head(p, (23.5, 51), (36, 34), 28)
    q = story_pen(x, 306)
    arm2(q, (23, 55), replace(cuffed((39.6, 91.6), "fist", 66), cloth=cl))
    return f(p), f(q)


def before_end(s, markup):
    return s.replace("</svg>", markup + "</svg>")


def people_of(s):
    return re.findall(r'<g class="sp-who">.*?</g>', s, re.S)


def pot_panel(s):
    s = s.replace(people_of(s)[0], pot_sprinkle())
    s = re.sub(r'<path class="sp-pot"[^>]*/><path class="sp-ln" d="M332 180[^>]*/>', "", s)
    drops = re.findall(r'<path class="sp-drop"[^>]*/>', s)
    for x in drops:
        s = s.replace(x, "")
    return before_end(s, '<g transform="translate(-24 -30)">' + "".join(drops) + "</g>")


def harda_panel(s):
    return s.replace(people_of(s)[0], lift_harda())


def printing_panel(s):
    w = people_of(s)
    (p1, q1), (p2, q2) = printer_at(94, "kn"), printer_at(284, "kb")
    s = s.replace(w[0], p1).replace(w[1], p2)
    s = s.replace('<g class="sp-block">', '<g class="sp-block" transform="translate(0 24)">')
    return before_end(s, q1 + q2)


def rinsing_panel(s):
    s = s.replace(people_of(s)[0], "")
    i = s.index('<rect class="sp-film"')
    return before_end(s[:i] + HANGING_CLOTH + s[i:], rinse())


def lifting_panel(s):
    s = s.replace(people_of(s)[0], "")
    s = re.sub(
        r'<path class="sp-pole" d="[^"]*"/><g transform="translate\(240 108\)">',
        '<path class="sp-pole" d="M226 104L428 148"/><g transform="translate(240 107) skewY(12.3)">',
        s,
    )
    return before_end(s, lift())


def sprinkling_panel(s):
    pots = re.findall(r'<path class="sp-pot[^>]*/>|<ellipse class="sp-dung"[^>]*/>', s)
    s = s.replace(people_of(s)[0], "")
    for x in pots:
        s = s.replace(x, "")
    drops = "".join(re.findall(r'<path class="sp-ddrop"[^>]*/>', s))
    s = re.sub(r'<path class="sp-ddrop"[^>]*/>', "", s)
    moved = '<g transform="translate(4 -72)">' + "".join(pots[1:]) + "</g>"
    return before_end(s, moved + sprinkle() + '<g transform="translate(0 0)">' + drops + "</g>")


PANELS = {
    1: pot_panel,
    2: harda_panel,
    3: printing_panel,
    5: rinsing_panel,
    6: lifting_panel,
    7: sprinkling_panel,
}


def panel(ch, n):
    s = re.search(
        r'<svg viewBox="0 0 480 360" role="img" aria-labelledby="fig-story-p' + str(n) + r"-t.*?</svg>",
        ch,
        re.S,
    ).group(0)
    return PANELS[n](s)


if __name__ == "__main__":
    ch = Path(sys.argv[1]).read_text(encoding="utf8")
    out = os.path.join(sys.path[0], "out", "sanganeri-hand-block-printing")
    os.makedirs(out, exist_ok=True)
    for n in PANELS:
        Path(os.path.join(out, f"fig-story-p{n}.svg")).write_text(
            newline="\n", encoding="utf8", data=panel(ch, n) + "\n"
        )
