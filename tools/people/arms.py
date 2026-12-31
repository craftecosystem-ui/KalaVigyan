from dataclasses import dataclass

from body import FA, UA, along, angle_of, ik, limb, put
from hands import HANDS, Hand


@dataclass(frozen=True)
class Arm:
    wrist: tuple
    side: int = 1
    cloth: str = "kn"
    sleeve: float = 1.2
    kind: str | None = "fist"
    angle: float | None = None
    flip: int = 1
    curl: float = 0
    bangle: bool = False
    cuff: bool = False
    size: float = 1

    def hand(self, wrist, fore_angle, fore):
        angle = fore_angle if self.angle is None else self.angle
        return Hand(wrist, angle, fore, self.flip, self.curl)


@dataclass(frozen=True)
class PlainArm(Arm):
    sleeve: float = 1.0
    kind: str | None = "grip"


def arm(pen, sh, pose):
    el, w = ik(sh, pose.wrist, UA, FA, pose.side)
    fa = angle_of(el, w)
    if pose.kind:
        fore = limb([along(sh, el, 0.5), el, along(el, w, 0.35), w], [4.6, 4.3, 4.4, 2.9], 0.8)
        HANDS[pose.kind](pen, pose.hand(w, fa, fore))
    if pose.bangle:
        for t in (0.86, 0.92):
            pen.line(put([(0, -3.6), (0.7, 0), (0, 3.6)], along(el, w, t), fa), "bg")
    pts, rs = [sh, along(sh, el, min(1, pose.sleeve))], [6.9, 6.2]
    if pose.sleeve > 1:
        pts.append(along(el, w, pose.sleeve - 1))
        rs = [6.9, 5.9, 5.4]
    pen.solid(limb(pts, rs, 0.8), pose.cloth)
    if pose.sleeve > 1:
        pen.line(put([(-1.5, -4.5), (1, -1), (-1, 2.5)], el, fa), "ln")
    return el, w


def forearm(joints, pose):
    sh, el, w = joints
    k = pose.size
    if pose.cloth == "sk":
        return limb(
            [sh, along(sh, el, 0.45), el, along(el, w, 0.3), w],
            [6.4 * k, 5.3 * k, 4.4 * k, 4.5 * k, 2.9 * k],
            0.8,
        )
    return limb([along(sh, el, 0.5), el, along(el, w, 0.35), w], [4.8 * k, 4.4 * k, 4.5 * k, 2.9 * k], 0.8)


def long_sleeve(pen, joints, pose):
    sh, el, w = joints
    fa = angle_of(el, w)
    pen.solid(limb([sh, el, along(el, w, pose.sleeve - 1)], [7.2, 6, 5.2], 0.8), pose.cloth)
    pen.line(put([(-1.5, -4.6), (1.2, -1), (-1, 2.6)], el, fa), "ln")
    pen.line(put([(4, -3.6), (5.4, -0.6)], el, fa), "ln")
    if pose.cuff:
        c = along(el, w, pose.sleeve - 1 - 0.07)
        pen.line(put([(0, -4.8), (0.9, 0), (0, 4.8)], c, fa), "ln")


def short_sleeve(pen, joints, pose):
    sh, el, _ = joints
    pen.solid(limb([sh, along(sh, el, min(1, pose.sleeve))], [7.2, 6.4], 0.8), pose.cloth)
    c = along(sh, el, min(1, pose.sleeve) - 0.1)
    pen.line(put([(1.4, -5.8), (2.4, 0), (1.4, 5.8)], c, angle_of(sh, el)), "ln")
