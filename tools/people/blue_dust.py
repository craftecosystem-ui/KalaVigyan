import random

from arms import Arm
from blue_woman import woman
from body import Pen, head, poly, shift
from finish import finish
from pose import Shirt, arm2, legs_squat, top

from people import Pose, spl

G = 128
SIFTER = Pose((-4, G - 23), (22, G - 67), (42, G - 79), 42)
TRAY_UNDER = [(52, -5), (56, 1), (76, 4), (97, 1), (101, -5), (76, -1.6)]
TRAY = [(52, -5), (62, -8.4), (76, -9.4), (91, -8.4), (101, -5), (91, -1.6), (76, -0.6), (62, -1.6)]
TRAY_POWDER = [(60, -5), (68, -9.6), (76, -12), (86, -9), (93, -5), (76, -2.4)]
SIEVE = [(59, -24), (60, -16), (66, -12.6), (76, -11.6), (86, -12.6), (92, -16), (93, -24)]
SIEVE_POWDER = [(59, -24), (66, -27), (76, -28), (86, -27), (93, -24), (86, -21), (76, -20), (66, -21)]
QUERN_DUST = [
    (66, -24),
    (74, -30),
    (70, -39),
    (62, -46),
    (66, -54),
    (59, -60),
    (64, -68),
    (72, -61),
    (77, -49),
    (80, -37),
]
QUERN_DUST_SIZES = [7, 8, 8.4, 7.6, 7, 6.4, 5.6, 5.6, 6.6, 6.6]
QUERN_HAZE = [(70, -20), (80, -22), (88, -28), (90, -38), (84, -47), (76, -73), (67, -78)]
QUERN_HAZE_SIZES = [5, 6.4, 6.6, 6, 5, 4.4, 3.6]
SIEVE_DUST = [
    (68, -30),
    (80, -34),
    (76, -44),
    (66, -50),
    (70, -60),
    (62, -67),
    (67, -75),
    (76, -64),
    (84, -48),
    (90, -36),
]
SIEVE_DUST_SIZES = [6.6, 7.4, 7.6, 7, 6.4, 6, 5, 5.4, 6.4, 6]
GRADIENT = '<defs><radialGradient id="fig-dust-home-d"><stop offset="0" stop-color="#FBFAF6" stop-opacity=".95"/><stop offset=".55" stop-color="#FBFAF6" stop-opacity=".55"/><stop offset="1" stop-color="#FBFAF6" stop-opacity="0"/></radialGradient></defs>'


def cloud(pen, pts, r, op, seed=1):
    R = random.Random(seed)
    for (x, y), a in zip(pts, r, strict=False):
        c = pen.p((x, y))
        pen.out.append(
            f'<circle cx="{c[0]:.0f}" cy="{c[1]:.0f}" r="{a * 1.75 * pen.k:.0f}" fill="url(#fig-dust-home-d)" opacity="{op}"/>'
        )
        for _i in range(5):
            q = pen.p((x + R.gauss(0, a * 0.8), y + R.gauss(0, a * 0.9)))
            pen.out.append(
                f'<circle class="po" cx="{q[0]:.0f}" cy="{q[1]:.0f}" r="{R.uniform(1.2, 2.8):.1f}"/>'
            )


def room():
    b = Pen(1, 0, 0)
    b.hard([(96, 120), (1104, 120), (1104, 430), (96, 430)], "sl")
    b.hard([(80, 96), (1120, 96), (1120, 122), (80, 122)], "st ed")
    b.hard([(96, 122), (96, 430)], "ln", False)
    b.hard([(1104, 122), (1104, 430)], "ln", False)
    door(b)
    window(b)
    b.hard([(0, 430), (1200, 430), (1200, 560), (0, 560)], "so")
    b.hard([(0, 430), (1200, 430)], "fl", False)
    return b.text()


def door(b):
    b.hard([(604, 196), (712, 196), (712, 430), (604, 430)], "dk")
    b.hard(
        [(592, 184), (724, 184), (724, 430), (712, 430), (712, 196), (604, 196), (604, 430), (592, 430)],
        "br ed",
    )
    b.hard([(604, 196), (652, 204), (652, 430), (604, 430)], "wd ed")
    b.line([(640, 316), (640, 328)], "ln")


def window(b):
    b.hard([(976, 176), (1054, 176), (1054, 266), (976, 266)], "dk")
    b.hard([(966, 166), (1064, 166), (1064, 176), (966, 176)], "br ed")
    for x in (992, 1007, 1023, 1038):
        b.hard([(x, 176), (x, 266)], "fl", False)


def quern_dust():
    pen = Pen(4.0, 206, 520 - G * 4.0)
    cloud(pen, shift(QUERN_DUST, 0, G), QUERN_DUST_SIZES, 0.62)
    cloud(pen, shift(QUERN_HAZE, 0, G), QUERN_HAZE_SIZES, 0.42)
    return pen.text()


def sifter_pen(tol=0.5):
    return Pen(3.75, 1046, 520 - G * 3.75 - 6, flip=-1, tol=tol)


def sifting_arm(wrist, angle, curl):
    return Arm(wrist, cloth="kr", sleeve=0.8, kind="open", angle=angle, curl=curl)


def sifter():
    q = sifter_pen(0.7)
    arm2(q, (24, G - 64), sifting_arm((63, G - 36), 46, 4))
    legs_squat(q, SIFTER.hip, (16, G), "td")
    top(q, (-3, G - 24), SIFTER.shoulder, Shirt("kr", back=8))
    head(q, SIFTER.neck, SIFTER.head, SIFTER.tilt)
    for shape, cls in (
        (TRAY_UNDER, "st"),
        (TRAY, "st"),
        (TRAY_POWDER, "po"),
        (SIEVE, "st"),
        (SIEVE_POWDER, "po"),
    ):
        q.solid(poly(spl(shift(shape, 0, G))), cls)
    for x in (65, 71, 77, 83, 88):
        q.line([(x, G - 11), (x + 0.4, G - 8)], "du")
    arm2(q, (21, G - 65), sifting_arm((56, G - 32), 30, 5))
    return q.text()


def sieve_dust():
    pen = sifter_pen()
    cloud(pen, shift(SIEVE_DUST, 0, G), SIEVE_DUST_SIZES, 0.55)
    return pen.text()


def dust():
    out = [
        room(),
        woman(),
        f'<g class="bp-dust">{quern_dust()}</g>',
        sifter(),
        f'<g class="bp-dust">{sieve_dust()}</g>',
    ]
    return GRADIENT + finish("".join(out), None, {"ed": 2.2, "ln": 1.6, "fl": 2.2, "sil": 2.4, "du": 2})
