from arms import Arm
from body import FA, UA, Pen, along, angle_of, big, head, ik, limb, poly, put, shift
from hands import Hand, open_hand
from pose import arm2
from shapely.geometry import Point

from people import Pose, spl

G = 128
GRINDER = Pose((0, G - 14), (23, G - 60), (41, G - 75), 40)
NEAR_SHOULDER, NEAR_WRIST = (23, G - 57), (56, G - 27)
FAR_SHOULDER, FAR_WRIST = (26, G - 57), (62, G - 20)
FOOT = [
    (94, -6),
    (101, -7),
    (105, -12),
    (109, -20),
    (112.4, -19.6),
    (113, -12),
    (110.6, -3),
    (106, 0),
    (94, -0.4),
]
HEAP = [(40, 0), (47, -6), (60, -8.6), (78, -8), (92, -5), (101, -1), (98, 0), (70, 3), (50, 3)]
QUERN_POWDER = [(63, -10.6), (67, -13.4), (74, -14), (80, -12.4), (83, -10.6), (74, -9.8)]
GRAINS = (
    (46, -2.4, 1.8),
    (50, -1, 1.4),
    (56, 0.6, 2),
    (62, -0.6, 1.4),
    (68, 1, 1.9),
    (75, -0.4, 1.5),
    (82, 0.6, 2),
    (90, -1.2, 1.7),
    (95, -0.4, 1.3),
    (92, -3, 1.3),
    (72, 2, 1.3),
    (48, 1.4, 1.3),
)
KNEE = [(30, -8), (42, -7), (50, -4), (51, -1), (46, -0.2), (30, -0.2)]
SKIRT_DOTS = ((0, -14), (10, -8), (20, -19), (31, -13), (22, -5), (38, -7), (-8, -8), (6, -19))
VEIL_CROWN = [(11.4, -6.4), (8, -11.4), (1, -14.4), (-7, -12.8), (-12.4, -6.4), (-13, 1)]
VEIL_FALL = [
    (14, -74),
    (4, -62),
    (-10, -44),
    (-17, -24),
    (-20, -7),
    (-13, -4),
    (-6, -7),
    (-3, -22),
    (5, -36),
    (14, -45),
    (22, -47),
    (30, -50),
]
VEIL_FACE = [(-1, 9.6), (1.6, 3.4), (3.2, -3)]
VEIL_FRONT = [(27, -62), (36, -55), (37, -40), (33, -24), (25, -18), (17, -22), (20, -38), (20, -52)]
RUBBING_STONE = [(-4, -3), (4, -5.4), (13, -4), (16, 1), (12, 5.6), (3, 6), (-4, 4)]
LUNGS = [(14, -52), (21, -54), (26, -48), (25, -38), (17, -33), (10, -38)]
EYE = [(5.3, -1.1), (6.7, -1.7), (8, -1.1), (6.7, -0.2)]


def pen(tol=0.7):
    return Pen(4.0, 206, 520 - G * 4.0, tol=tol)


def on_floor(pts):
    return poly(spl(shift(pts, 0, G)))


def by_head(pts):
    return put(pts, GRINDER.head, GRINDER.tilt)


def far_leg(p):
    p.solid(on_floor(FOOT), "sk")
    p.line([(110, G - 18), (111.6, G - 15)], "ln")
    p.line([(97, G - 7), (98.6, G - 3), (98, G - 0.6)], "sil")
    p.solid(limb([(6, G - 14), (52, G - 20), (93, G - 5)], [11, 9, 6.2], 2), "gh")


def quern(p):
    p.solid(on_floor(HEAP), "cl")
    p.hard([(53, G - 10.4), (84, G - 10.4), (88, G - 6.6), (51, G - 6.6)], "sl ed")
    p.hard([(51, G - 6.6), (88, G - 6.6), (87, G - 3.6), (52, G - 3.6)], "st ed")
    p.solid(on_floor(QUERN_POWDER), "po")
    for i, (x, y, r) in enumerate(GRAINS):
        grain = [(-r, -0.6 * r), (0.2 * r, -r), (r, -0.2 * r), (0.7 * r, 0.8 * r), (-0.7 * r, 0.7 * r)]
        p.solid(poly(put(grain, (x, G + y), i * 37)), "cr")


def bare_wrist_arm(wrist):
    return Arm(wrist, cloth="pu", sleeve=0.75, kind=None)


def ground_and_far_arm():
    p = pen()
    far_leg(p)
    quern(p)
    arm2(p, FAR_SHOULDER, bare_wrist_arm(FAR_WRIST))
    return p


def back():
    p = pen()
    p.solid(big(limb([GRINDER.hip, (8, G - 37), (23, G - 58)], [15, 17, 10.8], 3)), "pu")
    return p


def knee():
    p = pen()
    skirt = big(
        limb([(-3, G - 12.4), (18, G - 14), (40, G - 10.4), (18, G - 6)], [12.8, 12.6, 9, 6], 3)
    ).intersection(poly([(-60, 0), (120, 0), (120, G), (-60, G)]))
    p.solid(on_floor(KNEE), "sk")
    p.solid(big(skirt), "gh")
    p.line([(8, G - 22), (15, G - 16), (14, G - 10)], "ln")
    p.line([(40, G - 15), (35, G - 11), (34, G - 6)], "ln")
    p.line([(24, G - 23), (28, G - 17), (26, G - 9)], "ln")
    for x, y in SKIRT_DOTS:
        p.solid(Point(x, G + y).buffer(1.5), "gd")
    return p


def veiled_head():
    p = pen()
    sh = GRINDER.shoulder
    head(p, (sh[0] + 0.5, sh[1] - 2), GRINDER.head, GRINDER.tilt, "veiled")
    return p


def veil():
    p = pen()
    p.solid(big(poly(spl([*by_head(VEIL_CROWN), *shift(VEIL_FALL, 0, G), *by_head(VEIL_FACE)]))), "od")
    p.line(by_head([(9, -8.6), (4, -6.4), (2.4, 0.6), (-1, 8)]), "ln")
    p.line([(12, G - 64), (-1, G - 46), (-8, G - 28), (-11, G - 9)], "ln")
    p.line([(18, G - 60), (8, G - 46), (-1, G - 32)], "ln")
    return p


def veil_front():
    p = pen()
    p.solid(on_floor(VEIL_FRONT), "od")
    p.line([(31, G - 57), (32, G - 40), (28, G - 24)], "ln")
    p.line([(26, G - 56), (26, G - 40), (23, G - 26)], "ln")
    return p


def near_arm():
    p = pen()
    p.solid(poly(spl(put(RUBBING_STONE, (62, G - 20), 20))), "st")
    arm2(p, NEAR_SHOULDER, bare_wrist_arm(NEAR_WRIST))
    return p


def silver_bangles(p, shoulder, wrist):
    e, _ = ik(shoulder, wrist, UA, FA, 1)
    a = angle_of(e, wrist)
    for u in (0.8, 0.88):
        p.line(put([(-0.4, -4.2), (0.8, 0), (-0.4, 4.2)], along(e, wrist, u), a), "sil")


def near_hand():
    p = pen()
    fore = limb([(47.6, G - 30.4), NEAR_WRIST], [3.7, 2.9], 0.4)
    open_hand(p, Hand(NEAR_WRIST, 36, fore, curl=3))
    silver_bangles(p, NEAR_SHOULDER, NEAR_WRIST)
    return p


def far_hand():
    p = pen()
    fore = limb([(50, G - 24.6), FAR_WRIST], [3.6, 2.9], 0.5)
    open_hand(p, Hand(FAR_WRIST, 30, fore, curl=2))
    silver_bangles(p, FAR_SHOULDER, FAR_WRIST)
    return p


def lungs():
    p = pen(0.5)
    p.path(on_floor(LUNGS), "ln")
    return p


def eye():
    p = pen(0.5)
    p.path(poly(spl(by_head(EYE))), "dk")
    return p


def woman():
    parts = [
        ground_and_far_arm().text(),
        f'<g id="bp-hands-far">{far_hand().text()}</g>',
        f'<g id="bp-back">{back().text()}</g>',
        f'<g id="bp-knee">{knee().text()}</g>',
        f'<g id="bp-head">{veiled_head().text()}</g>',
        f'<g id="bp-veil">{veil_front().text()}{veil().text()}</g>',
        f'<g id="bp-eye">{eye().text()}</g>',
        f'<g id="bp-lungs">{lungs().text()}</g>',
        near_arm().text(),
        f'<g id="bp-hands">{near_hand().text()}</g>',
    ]
    return "".join(parts)
