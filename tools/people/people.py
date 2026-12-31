import math

from body import along, arm, big, foot, head, leg, limb, poly, soft
from shapely.geometry import Polygon
from shapely.ops import unary_union


def cut(s, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    a2 = (a[0] - dx * 3, a[1] - dy * 3)
    b2 = (b[0] + dx * 3, b[1] + dy * 3)
    return s.intersection(Polygon([a2, b2, (b2[0], b2[1] - 400), (a2[0], a2[1] - 400)]))


def torso(hip, sh, r=(12, 12.5, 10.5)):
    mid = along(hip, sh, 0.5)
    return limb([hip, mid, along(hip, sh, 0.93)], list(r), 3)


def man(pen, hip, sh, hd, hdeg, legs, arms, cloth="kn", hem="stand", legcloth="tr", bare=False, floor=None):
    for i in (1,):
        leg(pen, hip, legs[i][0], cloth=legcloth, **legs[i][1])
        if arms[i]:
            arm(pen, sh, arms[i][0], cloth=cloth, **arms[i][1])
    kn, _ = leg(pen, hip, legs[0][0], cloth=legcloth, **legs[0][1])
    t = torso(hip, sh)
    if hem == "stand":
        a = along(hip, kn, 0.62)
        h = limb([hip, (hip[0] * 0.5 + a[0] * 0.5, a[1] + 20)], [12.6, 15], 1)
        h = cut(h, (a[0] - 20, a[1] + 3), (a[0] + 20, a[1] + 1))
        s = big(soft(unary_union([t, h]), 0.9))
    elif hem == "lap":
        h = limb([hip, along(hip, kn, 0.55)], [13.5, 11.5], 1)
        along(hip, kn, 0.6)
        (kn[1] - hip[1], -(kn[0] - hip[0]))
        s = big(soft(unary_union([t, h]), 1.2))
    else:
        s = big(t)
    pen.solid(s, cloth)
    if hem == "stand":
        a = along(hip, kn, 0.62)
        pen.line([(hip[0] + 4, hip[1] + 2), (a[0] + 5, a[1] - 3)], "ln")
        pen.line([(hip[0] - 5, hip[1] + 6), (a[0] - 6, a[1] - 2)], "ln")
    if hem == "lap":
        pen.line([(hip[0] - 2, hip[1] - 9), (hip[0] + 6, hip[1] - 6), (hip[0] + 15, hip[1] - 9)], "ln")
    head(pen, (sh[0] + 0.5, sh[1] - 3), hd, hdeg)
    if arms[0]:
        arm(pen, sh, arms[0][0], cloth=cloth, **arms[0][1])


def woman_top(pen, hip, sh, hd, hdeg, arms, sari="kr"):
    ux, uy = (sh[0] - hip[0]), (sh[1] - hip[1])
    L = math.hypot(ux, uy)
    ux /= L
    uy /= L
    nx, ny = -uy, ux

    def at(u, v):
        return (hip[0] + ux * u + nx * v, hip[1] + uy * u + ny * v)

    T = torso(hip, sh, (12, 10.5, 9.8))

    def half(u):
        return poly([at(u, -60), at(u, 60), at(u + 90, 60), at(u + 90, -60)])

    pen.solid(big(T), sari)
    m = T.intersection(half(13))
    pen.path(m, "sk ed")
    pen.solid(big(T.intersection(half(25))), "bl")
    band = poly(
        spl(
            [
                at(-6, 13),
                at(10, 13.5),
                at(24, 14),
                at(35, 11),
                at(44, 5.5),
                at(49, -1),
                at(47, -7),
                at(40, -9),
                at(31, -3),
                at(20, 1),
                at(8, -3),
                at(-4, -6),
            ]
        )
    )
    back = poly(
        spl(
            [
                at(49, -1),
                at(47, -8),
                at(36, -14),
                at(16, -17),
                at(-8, -19),
                at(-10, -11),
                at(14, -9),
                at(34, -6),
                at(44, -1),
            ]
        )
    )
    pen.solid(big(back), sari)
    head(pen, (sh[0] + 0.5, sh[1] - 3), hd, hdeg, woman=True)
    pen.solid(big(band), sari)
    pen.line([at(-2, 9), at(12, 9.6), at(26, 9), at(38, 3.5), at(46, -3)], "gdl")
    pen.line([at(0, 6.5), at(12, 7.6), at(25, 6), at(37, -0.5)], "ln")
    pen.line([at(44, -6), at(30, -10.6), at(10, -13), at(-7, -15)], "gdl")


def turn(a, b, c, e, t):
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (-a + 3 * b - 3 * c + e) * t**3)


def spl(pts):
    out = []
    n = len(pts)
    for i in range(n):
        a, b, c, e = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        out += [(turn(a[0], b[0], c[0], e[0], j / 8), turn(a[1], b[1], c[1], e[1], j / 8)) for j in range(8)]
    return out


def woman_stand(pen, hip, sh, hd, hdeg, arms, G, sari="kr"):
    x, y = hip
    foot(pen, (x + 6, G - 6))
    foot(pen, (x - 5, G - 6))
    if arms[1]:
        arm(pen, sh, arms[1][0], cloth="bl", **arms[1][1])
    sk = poly(
        spl(
            [
                (x - 12, y - 6),
                (x - 13.5, y + 6),
                (x - 14, y + 34),
                (x - 15, G - 9),
                (x - 13, G - 4.5),
                (x + 2, G - 4),
                (x + 15, G - 5),
                (x + 14.5, y + 30),
                (x + 13.5, y + 4),
                (x + 11, y - 8),
                (x, y - 10),
            ]
        )
    )
    pen.solid(big(sk), sari)
    for a, b, c in ((11, 13, 12), (7.5, 8.5, 7), (4, 4.5, 2.5)):
        pen.line([(x + a - 1, y + 2), (x + b, y + 38), (x + c, G - 7)], "ln")
    pen.line([(x - 14, G - 9), (x, G - 7.6), (x + 14, G - 9)], "gdl")
    woman_top(pen, hip, sh, hd, hdeg, arms, sari)
    if arms[0]:
        arm(pen, sh, arms[0][0], cloth="bl", **arms[0][1])


def table(pen, x0, x1, top, G, cloth="cr", th=7, lw=8, inset=8):
    for x in (x0 + inset, x1 - inset - lw):
        pen.hard([(x, top + th), (x + lw, top + th), (x + lw, G), (x, G)], "wd ed")
    pen.hard([(x0, top), (x1, top), (x1, top + th), (x0, top + th)], "wd ed")
    pen.hard([(x0, top - 2.6), (x1, top - 2.6), (x1, top), (x0, top)], cloth + " ed")


def block(pen, x, y, w=14, h=7, grip=5):
    pen.hard([(x - 3.4, y - h - grip), (x + 3.4, y - h - grip), (x + 4.4, y - h), (x - 4.4, y - h)], "wd ed")
    pen.hard([(x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y), (x - w / 2, y)], "wd ed")
    pen.hard([(x - w / 2, y - 1.6), (x + w / 2, y - 1.6), (x + w / 2, y), (x - w / 2, y)], "dk")
