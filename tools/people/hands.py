from dataclasses import dataclass

from body import big, limb, poly, put, soft
from shapely.geometry.base import BaseGeometry
from shapely.ops import unary_union

GRIP = [
    (-2, -3),
    (3, -3.7),
    (7, -3.6),
    (10.6, -1.8),
    (12.4, 1.6),
    (12.4, 5.6),
    (11, 8),
    (8, 8.6),
    (4.4, 7.8),
    (2.4, 4.6),
    (-2, 3),
]
FLAT = [
    (-2, -2.8),
    (4, -3.4),
    (8.4, -2.8),
    (13, -1.2),
    (17.2, 1),
    (17.4, 2.4),
    (15.6, 2.8),
    (10, 2.4),
    (6, 3.6),
    (2, 3.2),
    (-2, 2.8),
]
FLAT_THUMB = [(3, 1), (6, 3), (9.4, 5.6), (8.8, 7), (6.6, 6.6), (2, 3.6)]
HOOK = [
    (-2, -2.8),
    (4, -3.4),
    (9, -3),
    (11.4, -0.6),
    (11.2, 3.4),
    (8.8, 5.4),
    (6.6, 4.6),
    (7.4, 1.8),
    (5, 2.6),
    (-2, 2.8),
]
GRIP_IN = [
    (-2, -3),
    (3, -4.6),
    (8, -5),
    (11.6, -3.6),
    (12.8, -0.6),
    (12.9, 3),
    (12.6, 6.4),
    (11, 9),
    (7.6, 9.4),
    (5, 7.6),
    (2.6, 4.6),
    (-2, 3),
]
GRIP_IN_THUMB = [
    (0, -2.8),
    (3.6, -5.4),
    (7, -7.8),
    (9.4, -8.4),
    (10.2, -7),
    (8.6, -5.2),
    (5.8, -2.6),
    (3, 0.4),
]
FIST = [
    (-2, -3),
    (3, -4),
    (8, -4.4),
    (11.4, -3),
    (12.9, 0),
    (13, 4),
    (12, 7.6),
    (9, 9.2),
    (5.4, 8.2),
    (2.8, 4.8),
    (-2, 3),
]
FIST_THUMB = [(4, -3), (7, -6.6), (9.4, -7.6), (10.8, -6.4), (10, -4), (8, -1)]
OPEN_PALM = [(-2, -2.9), (3, -3.8), (6.4, -4), (7, 3.8), (3, 4), (-2, 2.9)]
OPEN_FINGERS = ((-2.6, -1), (-0.7, 1), (1.2, 0.6), (3, -1.2))


@dataclass(frozen=True)
class Hand:
    wrist: tuple
    angle: float
    fore: BaseGeometry | None = None
    flip: int = 1
    curl: float = 0

    def place(self, pts):
        return put([(x, y * self.flip) for x, y in pts], self.wrist, self.angle)

    def joined(self, shape, smooth=0.5):
        whole = shape if self.fore is None else unary_union([shape, self.fore])
        return big(soft(whole, smooth))


def grip(pen, hand):
    pen.solid(hand.joined(poly(hand.place(GRIP))), "sk")
    for x in (5.4, 7.9, 10.2):
        pen.line(hand.place([(x + 0.6, 1.4), (x + 0.2, 4.6), (x - 0.2, 7.9)]), "ln")
    pen.line(hand.place([(1.6, 1.0), (3.6, 3.2), (4.2, 6.4)]), "ln")


def flat(pen, hand):
    palm, thumb = poly(hand.place(FLAT)), poly(hand.place(FLAT_THUMB))
    pen.solid(hand.joined(unary_union([palm, thumb])), "sk")
    pen.line(hand.place([(9, -0.6), (13, 0.4), (16.6, 1.6)]), "ln")


def hook(pen, hand):
    pen.solid(hand.joined(poly(hand.place(HOOK))), "sk")
    pen.line(hand.place([(8.2, -1.4), (8.9, 1), (8.3, 3.6)]), "ln")


def grip_in(pen, hand):
    pen.solid(hand.joined(poly(hand.place(GRIP_IN))), "sk")
    for y in (-0.8, 2.4, 5.6):
        pen.line(hand.place([(5.2, y + 0.5), (9, y - 0.3), (12.6, y + 0.1)]), "ln")
    pen.solid(poly(hand.place(GRIP_IN_THUMB)), "sk")


def fist(pen, hand):
    pen.solid(poly(hand.place(FIST_THUMB)), "sk")
    pen.solid(hand.joined(poly(hand.place(FIST))), "sk")
    for y in (-0.6, 2.4, 5.4):
        pen.line(hand.place([(13, y), (10.6, y + 0.5), (8.6, y + 1.4)]), "ln")
    pen.line(hand.place([(8.2, -2), (8.8, -0.8), (8.2, 0.4)]), "ln")


def open_hand(pen, hand):
    place, curl = hand.place, hand.curl
    fingers = [
        limb(place([(4, a), (10, a * 1.15 + curl * 0.2), (15.5 + b, a * 1.1 + curl)]), [2.2, 1.7, 1.35], 0.2)
        for a, b in OPEN_FINGERS
    ]
    thumb = limb(place([(2, 2.2), (6, 6), (10.6, 7.6 + curl * 0.3)]), [2.3, 1.9, 1.5], 0.2)
    palm = poly(place(OPEN_PALM))
    pen.solid(hand.joined(unary_union([palm, thumb, *fingers]), 0.4), "sk")
    for a in (-1.7, 0.3, 2.1):
        pen.line(place([(6.6, a), (10.4, a * 1.15 + curl * 0.2), (14, a * 1.1 + curl * 0.8)]), "ln")


HANDS = {"grip": grip, "flat": flat, "hook": hook, "fist": fist, "grip_in": grip_in, "open": open_hand}
