import os
import sys
from pathlib import Path

from arms import Arm, PlainArm, arm
from body import SH, TH, Leg, Pen, along, big, foot, head, ik, leg, limb, poly, shift
from finish import finish
from hands import HANDS, Hand
from pose import Person, Shirt, arm2, legs_crossed, legs_kneel, legs_squat, person, top

from people import Pose, spl, woman_stand, woman_top

G = 180
LW = {"ed": 1.1, "ln": 0.8, "fl": 1.1, "sil": 1.2, "gdl": 1.4, "bg": 1.4}


def new():
    return Pen(1, 60, 0, tol=0.45)


def two_legs(p, hip, a, b, cl="tr"):
    leg(p, (hip[0] + 1, hip[1]), Leg(b, cloth=cl))
    leg(p, hip, Leg(a, cloth=cl))


def resting(wrist, angle=None):
    return Arm(wrist, kind="open", angle=angle, curl=2)


def stand():
    p = new()
    two_legs(p, (0, 95), (-8, 173.4), (9, 173.4))
    pose = Pose((0, 93), (5, 47), (10, 24.5), 6)
    person(p, Person(pose, near=resting((17, 95), 84), far=resting((24, 92), 70)))
    return p


def stand_reach():
    p = new()
    two_legs(p, (0, 95), (-10, 173.4), (10, 173.4))
    pose = Pose((0, 93), (10, 48), (18, 26), 10)
    person(p, Person(pose, near=resting((47, 70)), far=resting((54, 66))))
    return p


def stand_bent():
    p = new()
    two_legs(p, (-10, 95), (-20, 173.4), (5, 173.4))
    pose = Pose((-10, 92), (29, 66), (49, 54), 42)
    near, far = resting((44, 113), 62), resting((54, 109), 56)
    person(p, Person(pose, near, far, shirt=Shirt(back=6)))
    return p


def squat():
    p = new()
    hip = (-14, G - 23)
    who = Person(
        Pose(hip, (12, G - 67), (32, G - 79), 36),
        near=resting((45, G - 33), 30),
        far=resting((52, G - 36), 34),
        legs=lambda q: legs_squat(q, hip, (6, G), "td"),
        shirt=Shirt(back=7),
    )
    person(p, who)
    return p


def sit_crossed():
    p = new()
    h = (-18, G - 13)
    legs_crossed(p, h, G, "td", "far")
    arm2(p, (10, G - 54), resting((46, G - 29), 24))
    top(p, h, (7, G - 57), Shirt("kn", back=7))
    head(p, (7.5, G - 60), (27, G - 72), 30)
    legs_crossed(p, h, G, "td", "near")
    arm2(p, (7, G - 57), resting((38, G - 27), 22))
    return p


def kneel():
    p = new()
    who = Person(
        Pose((-15, G - 26), (6, G - 70), (20, G - 87), 24),
        near=resting((34, G - 41), 26),
        far=resting((42, G - 44), 26),
        legs=lambda q: legs_kneel(q, (-14, G - 24), G, "td"),
        shirt=Shirt(back=5),
    )
    person(p, who)
    return p


def stool(p):
    p.hard([(-34, G - 21), (-5, G - 21), (-5, G - 17), (-34, G - 17)], "wd ed")
    p.hard([(-31, G - 17), (-27, G - 17), (-28, G), (-32, G)], "wd ed")
    p.hard([(-12, G - 17), (-8, G - 17), (-7, G), (-11, G)], "wd ed")


def seated_leg(p, hip, ankle):
    kn, an = ik(hip, ankle, TH, SH, -1)
    foot(p, an)
    p.solid(limb([hip, kn, along(kn, an, 0.9)], [11.2, 7.8, 5.9], 1.4), "td")


def sit_stool():
    p = new()
    stool(p)
    seated_leg(p, (-16, G - 31), (28, G - 6.6))
    arm2(p, (6, G - 74), resting((42, G - 56), 16))
    top(p, (-20, G - 31), (3, G - 76), Shirt("kn", back=6))
    head(p, (3.5, G - 79), (17, G - 95), 22)
    seated_leg(p, (-20, G - 31), (18, G - 6.6))
    arm2(p, (3, G - 76), resting((35, G - 53), 14))
    return p


def sari_arm(wrist, angle):
    return PlainArm(wrist, cloth="bl", sleeve=0.8, kind="flat", angle=angle, bangle=True)


def woman_stands():
    p = new()
    pose = Pose((0, 98), (5, 53), (12, 31.5), 12)
    woman_stand(p, pose, [sari_arm((40, 73), 10), sari_arm((46, 70), 10)], G)
    return p


SARI_LAP = [
    (-15, -20),
    (-16, -6),
    (-10, 0),
    (30, 0),
    (60, -0.4),
    (63, -10),
    (54, -19),
    (34, -22),
    (12, -28),
    (-4, -30),
]


def woman_sits():
    p = new()
    x = -18
    sh = (-4, G - 61)
    arm(p, sh, sari_arm((46, G - 44), 12))
    foot(p, (x + 56, G - 6.4), 0, 0.95)
    p.solid(big(poly(spl(shift(SARI_LAP, x, G)))), "kr")
    p.line([(x + 10, G - 22), (x + 34, G - 16), (x + 56, G - 8)], "ln")
    p.line([(x + 2, G - 18), (x + 26, G - 10), (x + 48, G - 3)], "ln")
    p.line([(x - 9, G - 3), (x + 30, G - 2.6), (x + 58, G - 4)], "gdl")
    woman_top(p, Pose((x, G - 16), sh, (7, G - 79), 20))
    arm(p, sh, sari_arm((38, G - 42), 14))
    return p


def one(kind, curl=0):
    p = Pen(3, 24, 54, tol=0.25)
    HANDS[kind](p, Hand((0, 0), 0, limb([(-7, 0), (0, 0)], [3.7, 2.9], 0.3), curl=curl))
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
    for n, hand in (
        ("hand-fist", one("fist")),
        ("hand-grip", one("grip_in")),
        ("hand-open", one("open", 3)),
    ):
        out += f'<symbol id="{n}" viewBox="0 0 80 100">{finish(hand.text(), None, {"ed": 1.8, "ln": 1.2})}</symbol>\n'
    t = os.path.join(sys.path[0], "..", "..", "frontend", "public", "monographs", "kit", "people.svg")
    Path(t).write_text(newline="\n", encoding="utf8", data=out + "</svg>\n")
    print(len(out))
