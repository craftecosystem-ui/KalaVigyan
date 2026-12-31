"""More bodies: seated, squatting and kneeling people, a vest, a veil, hands closed round a tool. In cm, y down, facing right.
The arm and leg next to the reader are the person's RIGHT ones; Pen(flip=-1) turns the person round, and then they are the left ones."""
from people import *
BARE = dict(cloth='sk', sleeve=.3)
def grip_in(pen, wrist, deg, fore=None, flip=1):
    """a hand seen from the palm's side, closed round a rod that stands across it at x = 8"""
    J=lambda q: big(soft(q if fore is None else unary_union([q,fore]),.5)); P=lambda pts: put([(x,y*flip) for x,y in pts],wrist,deg)
    pen.solid(J(poly(P([(-2,-3),(3,-4.6),(8,-5),(11.6,-3.6),(12.8,-.6),(12.9,3),(12.6,6.4),(11,9),(7.6,9.4),(5,7.6),(2.6,4.6),(-2,3)]))),'sk')
    for y in (-.8,2.4,5.6): pen.line(P([(5.2,y+.5),(9,y-.3),(12.6,y+.1)]),'ln')
    pen.solid(poly(P([(0,-2.8),(3.6,-5.4),(7,-7.8),(9.4,-8.4),(10.2,-7),(8.6,-5.2),(5.8,-2.6),(3,.4)])),'sk')
def fist(pen, wrist, deg, fore=None, flip=1):
    """the back of a hand closed round a rod that stands across it at x = 8; the thumb lies on the rod"""
    J=lambda q: big(soft(q if fore is None else unary_union([q,fore]),.5)); P=lambda pts: put([(x,y*flip) for x,y in pts],wrist,deg)
    pen.solid(poly(P([(4,-3),(7,-6.6),(9.4,-7.6),(10.8,-6.4),(10,-4),(8,-1)])),'sk')
    pen.solid(J(poly(P([(-2,-3),(3,-4),(8,-4.4),(11.4,-3),(12.9,0),(13,4),(12,7.6),(9,9.2),(5.4,8.2),(2.8,4.8),(-2,3)]))),'sk')
    for y in (-.6,2.4,5.4): pen.line(P([(13,y),(10.6,y+.5),(8.6,y+1.4)]),'ln')
    pen.line(P([(8.2,-2),(8.8,-.8),(8.2,.4)]),'ln')
def open_hand(pen, wrist, deg, fore=None, flip=1, curl=0):
    """fingers and thumb apart, to hold something from the side"""
    J=lambda q: big(soft(q if fore is None else unary_union([q,fore]),.4)); P=lambda pts: put([(x,y*flip) for x,y in pts],wrist,deg)
    f=[limb(P([(4,a),(10,a*1.15+curl*.2),(15.5+b,a*1.1+curl)]),[2.2,1.7,1.35],.2) for a,b in ((-2.6,-1),(-.7,1),(1.2,.6),(3,-1.2))]
    th=limb(P([(2,2.2),(6,6),(10.6,7.6+curl*.3)]),[2.3,1.9,1.5],.2); palm=poly(P([(-2,-2.9),(3,-3.8),(6.4,-4),(7,3.8),(3,4),(-2,2.9)]))
    pen.solid(J(unary_union([palm,th]+f)),'sk')
    for a in (-1.7,.3,2.1): pen.line(P([(6.6,a),(10.4,a*1.15+curl*.2),(14,a*1.1+curl*.8)]),'ln')
HANDS=dict(fist=fist,grip_in=grip_in,open=open_hand)
def arm2(pen, sh, wrist, side=1, cloth='kn', sleeve=1.2, kind='fist', hdeg=None, flip=1, curl=0, bangle=False, watch=False, cuff=False, sizes=1):
    el,w=ik(sh,wrist,UA,FA,side); fa=math.degrees(math.atan2(w[1]-el[1],w[0]-el[0])); k=sizes
    bare=cloth=='sk'; fore=limb([along(sh,el,.5),el,along(el,w,.35),w],[4.8*k,4.4*k,4.5*k,2.9*k],.8); hd=fa if hdeg is None else hdeg
    if bare: fore=limb([sh,along(sh,el,.45),el,along(el,w,.3),w],[6.4*k,5.3*k,4.4*k,4.5*k,2.9*k],.8)
    if kind in HANDS: HANDS[kind](pen,w,hd,fore=fore,flip=flip,**(dict(curl=curl) if kind=='open' else {}))
    elif kind: hand(pen,w,hd,kind,flip,fore)
    else: pen.solid(fore,'sk')
    if bangle:
        for t in (.84,.9): c=along(el,w,t); pen.line(put([(0,-3.8),(.8,0),(0,3.8)],c,fa),'bg')
    if not bare:
        end=along(sh,el,min(1,sleeve)); pts,rs=[sh,end],[7.2,6.4]
        if sleeve>1: pts=[sh,el,along(el,w,sleeve-1)]; rs=[7.2,6,5.2]
        pen.solid(limb(pts,rs,.8),cloth)
        if sleeve>1:
            pen.line(put([(-1.5,-4.6),(1.2,-1),(-1,2.6)],el,fa),'ln'); pen.line(put([(4,-3.6),(5.4,-.6)],el,fa),'ln')
            if cuff: c=along(el,w,sleeve-1-.07); pen.line(put([(0,-4.8),(.9,0),(0,4.8)],c,fa),'ln')
        else: 
            c=along(sh,el,min(1,sleeve)-.1); a=math.degrees(math.atan2(el[1]-sh[1],el[0]-sh[0])); pen.line(put([(1.4,-5.8),(2.4,0),(1.4,5.8)],c,a),'ln')
    return el,w
def legs_crossed(pen, hip, G, cloth='td', part='all'):
    """seated on the ground with crossed legs; part 'far' goes before the upper body, 'near' after it"""
    x=hip[0]
    if part in('far','all'):
        pen.solid(limb([(x+4,hip[1]),(x+38,G-17),(x+22,G-7)],[10,8.4,6],1),cloth)
        pen.solid(poly(spl([(x+24,G-9),(x+40,G-8),(x+50,G-4.6),(x+52,G-1.6),(x+48,G-.3),(x+30,G-.3),(x+22,G-3)])),'sk'); pen.line([(x+49.4,G-.8),(x+49.6,G-2.6)],'ln')
    if part in('near','all'):
        s=big(limb([(x-1,hip[1]+1.5),(x+20,G-13),(x+41,G-9.6),(x+18,G-6)],[12.2,11.4,8.4,6],3)); s=s.intersection(poly([(x-60,G-60),(x+90,G-60),(x+90,G),(x-60,G)]))
        pen.solid(big(s),cloth); pen.line([(x+38,G-4),(x+27,G-7.4),(x+14,G-7.6)],'ln'); pen.line([(x+8,G-20.5),(x+14,G-16),(x+13,G-11)],'ln'); pen.line([(x+44,G-13.6),(x+38.6,G-12),(x+36.4,G-9)],'ln')
def joint(pen, el, upper, cls='sk', r=7):
    """hides the seam where a moving forearm is laid over an upper arm"""
    pen.path(upper.intersection(Point(el).buffer(r)).buffer(-.42),cls)
def legs_squat(pen, hip, G, foot_x, cloth='td', bare=False):
    f=foot_x
    for dx in (5,0):
        kn,a=ik((hip[0]+dx*.6,hip[1]),(f+dx,G-6.6),TH,SH,-1); foot(pen,a,0,1,limb([kn,along(kn,a,.4),a],[5.2,5.4,3.4],1) if bare else None)
        pen.solid(limb([(hip[0]+dx*.6,hip[1]),kn,along(kn,a,.45 if bare else .9)],[10,7.2,5.8],1),cloth); pen.line([along(kn,a,.12),(kn[0]-5,kn[1]+7),(kn[0]-9,kn[1]+8)],'ln')
    return kn
def legs_kneel(pen, hip, G, cloth='td'):
    x=hip[0]
    for dx in (6,0):
        kn=(x+dx+32,G-7); an=(x+dx-7,G-5); pen.solid(poly(put([(-2,-3.6),(3,3.4),(-1,5),(-9,5),(-15,2),(-16,-1),(-9,-2.4)],an,0)),'sk')
        pen.solid(limb([(x+dx,hip[1]),kn],[10.6,7.2],1),cloth); pen.solid(limb([kn,(an[0]+4,an[1])],[6.8,5.2],1),cloth)
    pen.line([(kn[0]-1,kn[1]-7),(kn[0]-6,kn[1]-3),(kn[0]-5,kn[1]+2)],'ln')
def top(pen, hip, sh, cloth='kn', back=0, vest=False, low=0, plump=1):
    """the upper body from the seat to the shoulder; back bends the spine outwards"""
    ux,uy=sh[0]-hip[0],sh[1]-hip[1]; L=math.hypot(ux,uy); n=(uy/L,-ux/L); m=along(hip,sh,.52); mid=(m[0]+n[0]*back,m[1]+n[1]*back)
    e=along(hip,sh,.94); t=big(limb([hip,mid,e],[12.4*plump,12.6*plump,10.6],3)); pen.solid(t,cloth if not vest else 'ed' and 've')
    if not vest: pen.line([(mid[0]-n[0]*6,mid[1]-n[1]*6+4),(mid[0]-n[0]*10.6,mid[1]-n[1]*10.6+9)],'ln'); pen.line([(hip[0]-n[0]*4,hip[1]-n[1]*4-6),(hip[0]-n[0]*10.5,hip[1]-n[1]*10.5-3)],'ln')
    else:
        # skin over the shoulder blade, two straps
        w=lambda u,v:(hip[0]+ux*u-n[0]*v+n[0]*back*(1-abs(u-.5)*2)*.9,hip[1]+uy*u-n[1]*v+n[1]*back*(1-abs(u-.5)*2)*.9)
        hole=poly(spl([w(1.12,2),w(1.0,7.6),w(.8,6.6),w(.62,3.6),w(.55,-1),w(.62,-6),w(.8,-9.2),w(1.0,-8)])); pen.path(t.intersection(hole),'sk ed')
        neckline=poly(spl([w(1.1,8.6),w(1.0,10),w(.86,11.5),w(.78,16),w(.95,17),w(1.1,14)])); pen.path(t.intersection(neckline),'sk ed')
    return t
def person(pen, hip, sh, hd, hdeg, near=None, far=None, legs=None, cloth='kn', vest=False, back=0, glasses=False, collar=None, woman=False, order=None):
    if legs: legs(pen)
    if far: arm2(pen,(sh[0]+1.5,sh[1]+1),**far)
    top(pen,hip,sh,cloth,back,vest); head(pen,(sh[0]+.5,sh[1]-3),hd,hdeg,woman=woman)
    if collar:
        d=math.degrees(math.atan2(hd[1]-sh[1],hd[0]-sh[0]))+90; pen.solid(poly(spl(put([(-6.6,-6),(6.4,-7),(9.6,-2.4),(4.6,-2.6),(-6.4,-1.4)],(sh[0]+1,sh[1]),d))),collar)
    if glasses:
        g=put([(8.2,-1)],hd,hdeg)[0]; pen.out.append('<circle class="ln" cx="%.1f" cy="%.1f" r="%.1f"/>'%(*pen.p(g),2.7*pen.k)); pen.line(put([(5.8,-1.6),(0,-1.4)],hd,hdeg),'ln')
    if near: arm2(pen,sh,**near)
def rod(pen,a,b,w,cls='fe ed',w2=None):
    d=math.dist(a,b); n=((b[1]-a[1])/d*w/2,-(b[0]-a[0])/d*w/2); m=(w2 or w)/w; pen.hard([(a[0]+n[0],a[1]+n[1]),(b[0]+n[0]*m,b[1]+n[1]*m),(b[0]-n[0]*m,b[1]-n[1]*m),(a[0]-n[0],a[1]-n[1])],cls)
def hammer(pen, grip, deg, length=27, tail=8, headw=3.4, headl=9.5, wood='wd ed', iron='fe ed', side=1):
    """grip: where the hand holds it; deg: direction from the hand to the head"""
    P=lambda pts: put(pts,grip,deg); a,b=P([(-tail,0),(length,0)]); rod(pen,a,b,2.7,wood,2.2)
    s=side; pen.hard(P([(length-headw/2,-headl*.4*s),(length+headw/2,-headl*.4*s),(length+headw/2+.4,headl*.6*s),(length-headw/2-.4,headl*.6*s)]),iron)
    return P([(length,headl*.6*s)])[0]
def base_block(pen,x0,x1,y0,y1,cls='wd'):
    pen.hard([(x0,y0),(x1,y0),(x1-1,y1),(x0+1,y1)],cls+' ed')
