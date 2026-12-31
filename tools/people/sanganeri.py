import os
import re
import sys
from pathlib import Path

from body import Pen, head, leg, poly, put
from finish import finish
from pose import arm2, legs_kneel, top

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


def f(p):
    return '<g class="sp-who">' + finish(p.text(), PAL, {"ed": 1.4, "ln": 1}) + "</g>"


def stand(p, hip, a, b, cl):
    leg(p, (hip[0] + 1, hip[1]), b, side=-1, cloth=cl)
    leg(p, hip, a, side=-1, cloth=cl)


def rinse():
    p = Pen(1.34, 64, 273 - 180 * 1.34)
    stand(p, (18, 95), (8, 173.4), (31, 173.4), "td")
    H = ((74, 142), (87, 137))
    arm2(p, (60, 72), H[1], side=-1, cloth="kn", sleeve=1.3, kind="grip_in", hdeg=62, cuff=True)
    top(p, (18, 92), (57, 67), "kn", back=6)
    head(p, (58, 65), (77, 55), 44)
    arm = {"side": -1, "cloth": "kn", "sleeve": 1.3, "kind": "fist", "hdeg": 66, "cuff": True}
    q = Pen(1.34, 64, 273 - 180 * 1.34)
    arm2(q, (57, 69), H[0], **arm)
    return p, q


def lift():
    p = Pen(1.34, 446, 307 - 180 * 1.34, flip=-1)
    stand(p, (6, 95), (-6, 173.4), (16, 173.4), "td")
    arm2(p, (17, 51), (57, 61), side=1, cloth="kn", sleeve=1.3, kind="grip_in", hdeg=-78, cuff=True)
    top(p, (5, 93), (15, 48), "kn", back=1)
    head(p, (15.5, 45), (23, 26), 10)
    q = Pen(1.34, 446, 307 - 180 * 1.34, flip=-1)
    arm2(q, (15, 49), (33, 65), side=1, cloth="kn", sleeve=1.3, kind="fist", hdeg=-78, cuff=True)
    return p, q


def sprinkle():
    k = 1.34
    p = Pen(k, 424, 342 - 180 * k, flip=-1)
    G = 180
    hip = (0, G - 24)
    legs_kneel(p, hip, G, "td")
    arm2(p, (22, 112), (58, 128), side=1, cloth="kn", sleeve=1.3, kind="open", hdeg=28, curl=3, cuff=True)
    top(p, (-1, G - 26), (20, 110), "kn", back=6)
    head(p, (20.5, 108), (34, 93), 26)
    q = Pen(k, 424, 342 - 180 * k, flip=-1)
    q.solid(
        poly(
            spl(
                [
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
            )
        ),
        "cu",
    )
    q.path(poly(spl([(34, 131.6), (41.5, 129.6), (49, 131.6), (41.5, 133.4)])), "mu ln")
    arm2(q, (20, 112), (31, 146), side=1, cloth="kn", sleeve=1.3, kind="open", hdeg=8, curl=2, cuff=True)
    return p, q


A = {"cloth": "kn", "sleeve": 1.3, "cuff": True}


def pot_sprinkle():
    def mk():
        return Pen(1.26, 236, 270 - 180 * 1.26)

    p = mk()
    stand(p, (0, 95), (-10, 173.4), (12, 173.4), "td")
    arm2(p, (14, 50), (48, 72), side=1, kind="open", hdeg=20, curl=4, **A)
    top(p, (0, 93), (12, 48), "kn", back=1)
    head(p, (12.5, 45), (21, 25.5), 14)
    q = mk()

    def P(a):
        return put(a, (57, 76), 104)

    q.solid(
        poly(
            spl(
                P(
                    [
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
                )
            )
        ),
        "cu",
    )
    q.path(poly(spl(P([(-4.6, -12), (0, -13.2), (4.6, -12), (0, -10.8)]))), "mu ln")
    arm2(q, (12, 49), (42, 79), side=1, kind="open", hdeg=8, curl=2, **A)
    return p, q


def lift_harda():
    def mk():
        return Pen(1.34, 388, 304 - 180 * 1.34, flip=-1)

    p = mk()
    stand(p, (4, 95), (-8, 173.4), (14, 173.4), "td")
    arm2(p, (17, 51), (60, 63), side=1, kind="grip_in", hdeg=4, **A)
    top(p, (3, 93), (15, 48), "kn", back=1)
    head(p, (15.5, 45), (24, 26), 12)
    q = mk()
    arm2(q, (15, 49), (43, 76), side=1, kind="fist", hdeg=8, **A)
    return p, q


def printer_at(x, cl):
    a = dict(A, cloth=cl)

    def mk():
        return Pen(1.34, x, 306 - 180 * 1.34)

    p = mk()
    stand(p, (0, 95), (-10, 173.4), (10, 173.4), "td")
    arm2(p, (26, 56), (44, 69), side=1, kind="fist", hdeg=70, **a)
    top(p, (0, 93), (23, 54), cl, back=3)
    head(p, (23.5, 51), (36, 34), 28)
    q = mk()
    arm2(q, (23, 55), (39.6, 91.6), side=1, kind="fist", hdeg=66, **a)
    return p, q


def panel(ch, n):
    s = re.search(
        r'<svg viewBox="0 0 480 360" role="img" aria-labelledby="fig-story-p' + str(n) + r"-t.*?</svg>",
        ch,
        re.S,
    ).group(0)
    who = re.search(r'<g class="sp-who">.*?</g>', s, re.S).group(0)
    if n == 1:
        p, q = pot_sprinkle()
        s = re.sub(
            r'<path class="sp-pot"[^>]*/><path class="sp-ln" d="M332 180[^>]*/>',
            "",
            s.replace(who, f(p) + f(q)),
        )
        dr = re.findall(r'<path class="sp-drop"[^>]*/>', s)
        for x in dr:
            s = s.replace(x, "")
        s = s.replace("</svg>", '<g transform="translate(-24 -30)">' + "".join(dr) + "</g></svg>")
    if n == 2:
        p, q = lift_harda()
        s = s.replace(who, f(p) + f(q))
    if n == 3:
        w = re.findall(r'<g class="sp-who">.*?</g>', s, re.S)
        (p1, q1), (p2, q2) = printer_at(94, "kn"), printer_at(284, "kb")
        s = (
            s.replace(w[0], f(p1))
            .replace(w[1], f(p2))
            .replace('<g class="sp-block">', '<g class="sp-block" transform="translate(0 24)">')
        )
        s = s.replace("</svg>", f(q1) + f(q2) + "</svg>")
    if n == 5:
        p, q = rinse()
        s = s.replace(who, "")
        hang = '<path class="sp-cloth-c sp-ol" d="M154 203C160 198 168 197 174 201C176 226 186 256 208 289L160 284C152 258 150 228 154 203Z"/><path class="sp-ln" d="M161 206C160 234 164 260 172 282M168 206C171 236 180 262 192 284"/>'
        i = s.index('<rect class="sp-film"')
        s = (s[:i] + hang + s[i:]).replace("</svg>", f(p) + f(q) + "</svg>")
    if n == 6:
        p, q = lift()
        s = s.replace(who, "")
        s = re.sub(
            r'<path class="sp-pole" d="[^"]*"/><g transform="translate\(240 108\)">',
            '<path class="sp-pole" d="M226 104L428 148"/><g transform="translate(240 107) skewY(12.3)">',
            s,
        )
        s = s.replace("</svg>", f(p) + f(q) + "</svg>")
    if n == 7:
        p, q = sprinkle()
        pots = re.findall(r'<path class="sp-pot[^>]*/>|<ellipse class="sp-dung"[^>]*/>', s)
        s = s.replace(who, "").replace(pots[0], "")
        for x in pots[1:]:
            s = s.replace(x, "")
        drops = "".join(re.findall(r'<path class="sp-ddrop"[^>]*/>', s))
        s = re.sub(r'<path class="sp-ddrop"[^>]*/>', "", s)
        s = s.replace(
            "</svg>",
            '<g transform="translate(4 -72)">'
            + "".join(pots[1:])
            + "</g>"
            + f(p)
            + f(q)
            + '<g transform="translate(0 0)">'
            + drops
            + "</g></svg>",
        )
    return s


if __name__ == "__main__":
    ch = Path(sys.argv[1]).read_text(encoding="utf8")
    out = os.path.join(sys.path[0], "out", "sanganeri-hand-block-printing")
    os.makedirs(out, exist_ok=True)
    for n in (1, 2, 3, 5, 6, 7):
        Path(os.path.join(out, f"fig-story-p{n}.svg")).write_text(
            newline="\n", encoding="utf8", data=panel(ch, n) + "\n"
        )
