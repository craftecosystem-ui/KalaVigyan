import os
import sys
from pathlib import Path

from body import SH, TH, Pen, along, arm, big, foot, head, ik, leg, limb, poly
from finish import finish
from pose import HANDS, arm2, legs_crossed, legs_kneel, legs_squat, person, top

from people import spl, woman_stand, woman_top

G = 180
LW = {"ed": 1.1, "ln": 0.8, "fl": 1.1, "sil": 1.2, "gdl": 1.4, "bg": 1.4}


def new():
    return Pen(1, 60, 0, tol=0.45)


def two_legs(p, hip, a, b, cl="tr"):
    leg(p, (hip[0] + 1, hip[1]), b, side=-1, cloth=cl)
    leg(p, hip, a, side=-1, cloth=cl)


def A(w, **k):
    return dict(
        {"wrist": w, "side": 1, "cloth": "kn", "sleeve": 1.2, "kind": "open", "hdeg": None, "curl": 2}, **k
    )


def stand():
    p = new()
    two_legs(p, (0, 95), (-8, 173.4), (9, 173.4))
    person(p, (0, 93), (5, 47), (10, 24.5), 6, near=A((17, 95), hdeg=84), far=A((24, 92), hdeg=70))
    return p


def stand_reach():
    p = new()
    two_legs(p, (0, 95), (-10, 173.4), (10, 173.4))
    person(p, (0, 93), (10, 48), (18, 26), 10, near=A((47, 70)), far=A((54, 66)))
    return p


def stand_bent():
    p = new()
    two_legs(p, (-10, 95), (-20, 173.4), (5, 173.4))
    person(
        p, (-10, 92), (29, 66), (49, 54), 42, back=6, near=A((44, 113), hdeg=62), far=A((54, 109), hdeg=56)
    )
    return p


def squat():
    p = new()
    person(
        p,
        (-14, G - 23),
        (12, G - 67),
        (32, G - 79),
        36,
        back=7,
        legs=lambda q: legs_squat(q, (-14, G - 23), G, 6, "td"),
        near=A((45, G - 33), hdeg=30),
        far=A((52, G - 36), hdeg=34),
    )
    return p


def sit_crossed():
    p = new()
    h = (-18, G - 13)
    legs_crossed(p, h, G, "td", "far")
    arm2(p, (10, G - 54), **A((46, G - 29), hdeg=24))
    top(p, h, (7, G - 57), "kn", back=7)
    head(p, (7.5, G - 60), (27, G - 72), 30)
    legs_crossed(p, h, G, "td", "near")
    arm2(p, (7, G - 57), **A((38, G - 27), hdeg=22))
    return p


def kneel():
    p = new()
    h = (-14, G - 24)
    person(
        p,
        (-15, G - 26),
        (6, G - 70),
        (20, G - 87),
        24,
        back=5,
        legs=lambda q: legs_kneel(q, h, G, "td"),
        near=A((34, G - 41), hdeg=26),
        far=A((42, G - 44), hdeg=26),
    )
    return p


def sit_stool():
    p = new()
    h = (-20, G - 31)
    p.hard([(-34, G - 21), (-5, G - 21), (-5, G - 17), (-34, G - 17)], "wd ed")
    p.hard([(-31, G - 17), (-27, G - 17), (-28, G), (-32, G)], "wd ed")
    p.hard([(-12, G - 17), (-8, G - 17), (-7, G), (-11, G)], "wd ed")

    def f(hx, a):
        return (
            lambda kn, an: (
                foot(p, an),
                p.solid(limb([(hx, G - 31), kn, along(kn, an, 0.9)], [11.2, 7.8, 5.9], 1.4), "td"),
            )
        )(*ik((hx, G - 31), a, TH, SH, -1))

    f(-16, (28, G - 6.6))
    arm2(p, (6, G - 74), **A((42, G - 56), hdeg=16))
    top(p, h, (3, G - 76), "kn", back=6)
    head(p, (3.5, G - 79), (17, G - 95), 22)
    f(-20, (18, G - 6.6))
    arm2(p, (3, G - 76), **A((35, G - 53), hdeg=14))
    return p


def woman_stands():
    p = new()
    woman_stand(
        p,
        (0, 98),
        (5, 53),
        (12, 31.5),
        12,
        [
            ((40, 73), {"side": 1, "sleeve": 0.8, "kind": "flat", "hdeg": 10, "bangle": True}),
            ((46, 70), {"side": 1, "sleeve": 0.8, "kind": "flat", "hdeg": 10, "bangle": True}),
        ],
        G,
    )
    return p


def woman_sits():
    p = new()
    x = -18
    hip = (x, G - 16)
    sh = (-4, G - 61)
    arm(p, sh, (46, G - 44), side=1, cloth="bl", sleeve=0.8, kind="flat", hdeg=12, bangle=True)
    foot(p, (x + 56, G - 6.4), 0, 0.95)
    lap = poly(
        spl(
            [
                (x - 15, G - 20),
                (x - 16, G - 6),
                (x - 10, G),
                (x + 30, G),
                (x + 60, G - 0.4),
                (x + 63, G - 10),
                (x + 54, G - 19),
                (x + 34, G - 22),
                (x + 12, G - 28),
                (x - 4, G - 30),
            ]
        )
    )
    p.solid(big(lap), "kr")
    p.line([(x + 10, G - 22), (x + 34, G - 16), (x + 56, G - 8)], "ln")
    p.line([(x + 2, G - 18), (x + 26, G - 10), (x + 48, G - 3)], "ln")
    p.line([(x - 9, G - 3), (x + 30, G - 2.6), (x + 58, G - 4)], "gdl")
    woman_top(p, hip, sh, (7, G - 79), 20, None)
    arm(p, sh, (38, G - 42), side=1, cloth="bl", sleeve=0.8, kind="flat", hdeg=14, bangle=True)
    return p


def one(kind, **k):
    p = Pen(3, 24, 54, tol=0.25)
    HANDS[kind](p, (0, 0), 0, fore=limb([(-7, 0), (0, 0)], [3.7, 2.9], 0.3), **k)
    return p


MEN = dict(
    stand=stand,
    **{
        "stand-reach": stand_reach,
        "stand-bent": stand_bent,
        "squat": squat,
        "sit-crossed": sit_crossed,
        "kneel": kneel,
        "sit-stool": sit_stool,
        "woman-stand": woman_stands,
        "woman-sit": woman_sits,
    },
)
if __name__ == "__main__":
    out = '<svg xmlns="http://www.w3.org/2000/svg">\n'
    for n, f in MEN.items():
        out += f'<symbol id="{n}" viewBox="0 0 140 185">{finish(f().text(), None, LW)}</symbol>\n'
    for n, k in (
        ("hand-fist", ("fist", {})),
        ("hand-grip", ("grip_in", {})),
        ("hand-open", ("open", {"curl": 3})),
    ):
        out += f'<symbol id="{n}" viewBox="0 0 80 100">{finish(one(k[0], **k[1]).text(), None, {"ed": 1.8, "ln": 1.2})}</symbol>\n'
    t = os.path.join(sys.path[0], "..", "..", "frontend", "public", "monographs", "kit", "people.svg")
    Path(t).write_text(newline="\n", encoding="utf8", data=out + "</svg>\n")
    print(len(out))
