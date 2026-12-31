"""People drawn in cm, y down, facing right. Shapes are unions of tapered limbs, written as smooth paths."""
import math
from shapely.geometry import Point, Polygon, MultiPolygon, LineString
from shapely.ops import unary_union
from shapely import affinity

def taper(a, b, ra, rb, n=9):
    c = [Point(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n).buffer(ra+(rb-ra)*i/n, 24) for i in range(n+1)]
    return unary_union([unary_union([c[i], c[i+1]]).convex_hull for i in range(n)])
def limb(pts, rs, soft=2.0):
    s = unary_union([taper(pts[i], pts[i+1], rs[i], rs[i+1]) for i in range(len(pts)-1)])
    return s.buffer(soft).buffer(-2*soft).buffer(soft)
def poly(pts): return Polygon(pts).buffer(0)
def soft(s, r): return s.buffer(r).buffer(-2*r).buffer(r)
def big(s):
    return max(s.geoms, key=lambda g: g.area) if hasattr(s, 'geoms') else s

def spline(pts, closed=True, d=1):
    n = len(pts); f = lambda v: ('%.*f' % (d, v)).rstrip('0').rstrip('.') if d else str(round(v))
    P = lambda i: pts[i % n] if closed else pts[max(0, min(n-1, i))]
    out = 'M%s %s' % (f(pts[0][0]), f(pts[0][1]))
    for i in range(n if closed else n-1):
        a, b, c, e = P(i-1), P(i), P(i+1), P(i+2)
        ab = math.dist(a, b) or 1; bc = math.dist(b, c) or 1; ce = math.dist(c, e) or 1
        t1 = min(1, bc/ab)/6; t2 = min(1, bc/ce)/6
        out += 'C%s %s %s %s %s %s' % tuple(f(v) for v in (b[0]+(c[0]-a[0])*t1, b[1]+(c[1]-a[1])*t1, c[0]-(e[0]-b[0])*t2, c[1]-(e[1]-b[1])*t2, c[0], c[1]))
    return out + ('Z' if closed else '')

class Pen:
    def __init__(self, k=1, x=0, y=0, tol=0.5, d=1, flip=1): self.k, self.x, self.y, self.tol, self.d, self.flip, self.out = k, x, y, tol, d, flip, []
    def p(self, q): return (q[0]*self.k*self.flip+self.x, q[1]*self.k+self.y)
    def path(self, s, cls, extra=''):
        d = ''
        for g in (s.geoms if hasattr(s, 'geoms') else [s]):
            if g.is_empty or g.area < 0.5: continue
            g = g.simplify(self.tol/self.k if self.k < 1 else self.tol)
            for r in [g.exterior, *g.interiors]:
                d += spline([self.p(q) for q in list(r.coords)[:-1]], True, self.d)
        if d: self.out.append('<path class="%s"%s d="%s"/>' % (cls, extra, d))
    def hard(self, pts, cls, closed=True, extra=''):
        f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
        q = [self.p(p) for p in pts]
        self.out.append('<path class="%s"%s d="M%s%s"/>' % (cls, extra, 'L'.join(f(a)+' '+f(b) for a, b in q), 'Z' if closed else ''))
    def line(self, pts, cls):
        self.out.append('<path class="%s" d="%s"/>' % (cls, spline([self.p(q) for q in pts], False, self.d)))
    def solid(self, s, fill, light=(-1.6, -1.8), edge='ed'):
        light = (light[0]*self.flip, light[1])
        self.path(s, fill+(' '+edge if edge else ''))
        self.path(s.difference(affinity.translate(s, *light)).buffer(-.45), 'sd')
    def text(self): return ''.join(self.out)

def ik(a, b, l1, l2, side):
    d = min(math.dist(a, b), (l1+l2)*0.995) or 1
    th = math.atan2(b[1]-a[1], b[0]-a[0]); c = max(-1, min(1, (l1*l1+d*d-l2*l2)/(2*l1*d)))
    g = th + side*math.acos(c)
    j = (a[0]+l1*math.cos(g), a[1]+l1*math.sin(g))
    return j, (a[0]+d*math.cos(th), a[1]+d*math.sin(th))
def along(a, b, t): return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)

HEAD = [(6.6,-6.4),(7.9,-3.6),(8.4,-1.4),(8.0,-.2),(9.0,1.6),(10.3,3.5),(9.9,4.3),(8.6,4.6),(9.2,5.7),(8.6,6.5),(9.0,7.5),(8.2,8.6),(8.3,10.2),(6.8,11.4),(4.4,11.2),(1.2,9.6),(-1.2,8.0),(-5.2,7),(-8.6,3.4),(-9.6,-1.4),(-8.6,-6.4),(-5.2,-10),(-.6,-11.4),(3.8,-10)]
HAIR = [(7.2,-6.2),(3.6,-5.8),(1.6,-3.4),(1.4,.6),(.2,1.2),(-.6,-1),(-2,-1.4),(-2.6,1.6),(-3.4,5.4),(-6,7.4),(-9.2,4),(-10.6,-1.4),(-9.4,-7),(-5.6,-11),(-.6,-12.4),(4.2,-11.2),(7.2,-8.6)]
def put(pts, at, deg, k=1):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return [(at[0]+k*(x*c-y*s), at[1]+k*(x*s+y*c)) for x, y in pts]

def head(pen, neck, at, deg, woman=False, turban=False):
    pen.solid(big(soft(unary_union([limb([neck, along(neck, at, .75)], [5.6, 5.0]), poly(put(HEAD, at, deg)).buffer(.01)]), .5)), 'sk')
    if turban: pass
    hair = poly(put(HAIR, at, deg))
    if woman:
        bun = Point(put([(-10.6, 3.6)], at, deg)[0]).buffer(5)
        hair = unary_union([hair, bun])
    pen.path(soft(hair, .4), 'hr')
    pen.path(poly(put([(-1.7,.2),(-.3,-1.2),(1.1,-.4),(.9,1.8),(-.2,3.6),(-1.3,2.4)], at, deg)), 'sk ln')
    pen.line(put([(5.6,-3.2),(6.9,-3.9),(7.9,-3.3)], at, deg), 'ln')
    pen.line(put([(5.6,-.9),(6.7,-.4),(7.6,-.9)], at, deg), 'ln')
    pen.line(put([(8.7,5.9),(7.4,6.0)], at, deg), 'ln')
    if not woman: pen.path(poly(put([(8.9,4.9),(8.2,4.2),(6.4,5.2),(6.0,6),(7.4,5.6)], at, deg)), 'hr')
    if woman: pen.path(Point(put([(-.2, 4.6)], at, deg)[0]).buffer(.9), 'gd')

def hand(pen, wrist, deg, kind='grip', flip=1, fore=None):
    """from the wrist along +x; grip: a fist closed downwards over a handle; flat: a palm laid on; pinch"""
    J = lambda q: big(soft(q if fore is None else unary_union([q, fore]), .5))
    P = lambda pts: put([(x, y*flip) for x, y in pts], wrist, deg)
    if kind == 'grip':
        s = poly(P([(-2,-3),(3,-3.7),(7,-3.6),(10.6,-1.8),(12.4,1.6),(12.4,5.6),(11,8),(8,8.6),(4.4,7.8),(2.4,4.6),(-2,3)]))
        pen.solid(J(s), 'sk')
        for x in (5.4, 7.9, 10.2): pen.line(P([(x+.6,1.4),(x+.2,4.6),(x-.2,7.9)]), 'ln')
        pen.line(P([(1.6,1.0),(3.6,3.2),(4.2,6.4)]), 'ln')
    elif kind == 'flat':
        s = poly(P([(-2,-2.8),(4,-3.4),(8.4,-2.8),(13,-1.2),(17.2,1),(17.4,2.4),(15.6,2.8),(10,2.4),(6,3.6),(2,3.2),(-2,2.8)]))
        th = poly(P([(3,1),(6,3),(9.4,5.6),(8.8,7),(6.6,6.6),(2,3.6)]))
        pen.solid(J(unary_union([s, th])), 'sk')
        pen.line(P([(9,-.6),(13,.4),(16.6,1.6)]), 'ln')
    elif kind == 'hook':
        s = poly(P([(-2,-2.8),(4,-3.4),(9,-3),(11.4,-.6),(11.2,3.4),(8.8,5.4),(6.6,4.6),(7.4,1.8),(5,2.6),(-2,2.8)]))
        pen.solid(J(s), 'sk')
        pen.line(P([(8.2,-1.4),(8.9,1),(8.3,3.6)]), 'ln')

def foot(pen, ankle, deg=0, k=1, shin=None):
    s = poly(put([(-5.4,-3),(-6.2,3.4),(-5,6.6),(16,6.8),(18.2,5.2),(16.6,3.4),(10,.8),(5.2,-3.6)], ankle, deg, k))
    pen.solid(big(soft(s if shin is None else unary_union([s, shin]), .8)), 'sk')
    pen.line(put([(15.4,6),(15.7,4.4)], ankle, deg, k), 'ln')

UA, FA, TH, SH = 28, 24.5, 41, 39
def arm(pen, sh, wrist, side=1, cloth='kn', sleeve=1.0, kind='grip', hdeg=None, flip=1, bangle=False):
    el, w = ik(sh, wrist, UA, FA, side)
    fa = math.degrees(math.atan2(w[1]-el[1], w[0]-el[0]))
    hand(pen, w, fa if hdeg is None else hdeg, kind, flip, limb([along(sh, el, .5), el, along(el, w, .35), w], [4.6, 4.3, 4.4, 2.9], .8))
    if bangle:
        for t in (.86, .92): 
            c = along(el, w, t); n = put([(0,-3.6),(.7,0),(0,3.6)], c, fa); pen.line(n, 'bg')
    end = along(sh, el, min(1, sleeve)); pts, rs = [sh, end], [6.9, 6.2]
    if sleeve > 1: pts.append(along(el, w, sleeve-1)); rs = [6.9, 5.9, 5.4]
    pen.solid(limb(pts, rs, .8), cloth)
    if sleeve > 1:
        q = put([(-1.5,-4.5),(1,-1),(-1,2.5)], el, fa); pen.line(q, 'ln')
    return el, w
def leg(pen, hip, ankle, side=-1, cloth='tr', fdeg=0, hem=.93, wide=1.0, bare=False):
    kn, a = ik(hip, ankle, TH, SH, side)
    foot(pen, a, fdeg, 1, limb([kn, along(kn, a, .35), a], [5.4, 5.6, 3.4], 1) if bare else None)
    pen.solid(limb([hip, kn, along(kn, a, hem)], [9.6*wide, 7.2*wide, 5.6*wide], 1), cloth)
    return kn, a
