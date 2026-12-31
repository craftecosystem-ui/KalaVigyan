"""Nizamabad: a potter at the electric wheel, a potter who sets the block wheel spinning with a stick, the hand that holds the scraper"""
import sys,os,re; sys.path.insert(0,sys.path[0])
from pose import *; from finish import finish, svg
OUT=os.path.join(sys.path[0],'out','nizamabad-black-pottery'); os.makedirs(OUT,exist_ok=True)
def ell(x,y,a,b,t0=0,t1=360): return [(x+a*math.cos(math.radians(t)),y+b*math.sin(math.radians(t))) for t in range(t0,t1+1,12)]
PAL=dict(kn='--pp-shirt|#8C9A8E',st='--pp-stone|#C9CBC6',sl='--pp-stone-2|#E1E2DC')
def electric():
    k=2.62; G=100; n=lambda: Pen(k,78,284-G*k,tol=.6); p=n()
    p.hard([(-28,G),(94,G)],'fl',False)
    hip=(0,G-31); sh=(25,G-71); hd=(43,G-85)
    # low stool
    p.hard([(-14,G-21),(15,G-21),(15,G-17),(-14,G-17)],'wd ed'); p.hard([(-11,G-17),(-7,G-17),(-8,G),(-12,G)],'wd ed'); p.hard([(8,G-17),(12,G-17),(13,G),(9,G)],'wd ed')
    # far leg behind the wheel's box
    kn,a=ik((4,G-30),(54,G-6.6),TH,SH,-1); foot(p,a); p.solid(limb([(4,G-30),kn,along(kn,a,.9)],[10,7.4,5.8],1),'td')
    # the electric wheel: a box, the motor under it, the head
    p.hard([(44,G-36),(88,G-36),(88,G-16),(44,G-16)],'sl ed'); p.hard([(46,G-16),(50,G-16),(48.6,G),(45,G)],'st ed'); p.hard([(82,G-16),(86,G-16),(87,G),(83.4,G)],'st ed')
    p.hard([(56,G-16),(76,G-16),(76,G-7),(56,G-7)],'st ed'); p.line([(61,G-15.6),(61,G-7.4)],'ln'); p.line([(76,G-11),(84,G-8),(93,G-1)],'ln')
    p.hard([(63,G-40),(69,G-40),(69,G-36),(63,G-36)],'fe ed')
    p.solid(poly(ell(66,G-42.4,24,3.6)),'cl'); p.line(ell(66,G-42.8,15,2)[:],'ln')
    P2=(54.5,G-73); arm2(p,(27,G-69),P2,side=1,cloth='kn',sleeve=.8,kind=None); e2,_=ik((27,G-69),P2,UA,FA,1)
    pot=poly(spl([(58,G-43),(57,G-49),(59.4,G-55),(58,G-61),(66,G-62.6),(74.4,G-61),(73,G-55),(75.4,G-49),(74.4,G-43),(66,G-41.8)]))
    p.solid(pot,'mu'); p.path(poly(ell(66.2,G-61.2,8,1.7)),'dk')
    far=n(); 
    # the far hand reaches into the mouth from above
    h=n(); open_hand(h,P2,34,fore=limb([along(e2,P2,.3),P2],[4.4,2.9],.6),curl=5)
    p.out+=h.out
    p.line([along((58.2,G-61),(74.2,G-61),t/6) if 0 else (66.2+8*math.cos(math.radians(180-t*30)),G-61.2+1.7*math.sin(math.radians(t*30))) for t in range(7)],'ln')
    top(p,hip,sh,'kn',back=7); head(p,(sh[0]+.5,sh[1]-3),hd,36)
    kn,a=ik(hip,(40,G-6.6),TH,SH,-1); foot(p,a); p.solid(limb([hip,kn,along(kn,a,.9)],[11.4,7.8,5.9],1.4),'td'); p.line([along(kn,a,.12),(kn[0]-5,kn[1]+7),(kn[0]-9,kn[1]+8)],'ln')
    w=(56.5,G-52); arm2(p,sh,w,side=1,cloth='kn',sleeve=.8,kind='open',hdeg=4,curl=1.6)
    r=p.p((56,G-52)); s=finish(p.text(),PAL,dict(ed=1.7,ln=1.1,fl=1.7))
    return s+'<circle style="fill:none;stroke:var(--madder,#A5301F);stroke-width:2.4" cx="%.1f" cy="%.1f" r="11"/><path style="fill:none;stroke:var(--ink-2,#2C1E1D);stroke-width:1" d="M%.1f %.1fL276 62"/><text class="lab strong" x="324" y="54" text-anchor="end">the wrist</text>'%(r[0],r[1],r[0]+5.6,r[1]-9.5)
def stick():
    k=2.55; G=150; n=lambda: Pen(k,170,404-G*k,tol=.6); p=n()
    p.hard([(-60,G),(176,G)],'fl',False)
    hip=(-8,G-84); sh=(24,G-118); hd=(43,G-129)
    leg(p,(-4,G-84),(24,G-6.6),side=-1,cloth='tr'); 
    X,Y=100,G-33
    p.solid(poly(spl([(72,G),(76,G-10),(89,G-15),(111,G-15),(124,G-10),(128,G)])),'st'); p.hard([(97.4,G-12),(102.6,G-12),(101,Y+8),(99,Y+8)],'dk')
    rim=poly(ell(X,Y,60,12)+[]) ; body=unary_union([rim,poly(ell(X,Y+11,60,12)),poly([(X-60,Y),(X+60,Y),(X+60,Y+11),(X-60,Y+11)])]); p.solid(body,'br'); p.solid(rim,'cu')
    for t in (20,60,100,140,185,225,270,315): q=(X+52*math.cos(math.radians(t)),Y+9.4*math.sin(math.radians(t))); p.path(poly(ell(q[0],q[1],2.4,1)),'dk')
    p.solid(poly(spl([(86,Y+1),(86,Y-9),(92,Y-17),(100,Y-19),(108,Y-17),(114,Y-9),(114,Y+1),(100,Y+4)])),'mu'); p.line([(87,Y-7),(100,Y-4.6),(113,Y-7)],'ln'); p.line([(91,Y-14),(100,Y-12),(109,Y-14)],'ln')
    a=(48.2,Y+.6); b=(60,Y-74)
    leg(p,hip,(-22,G-6.6),side=-1,cloth='tr')
    H1=(48.5,Y-55); H2=(45,Y-38)
    rod(p,b,a,2.6,'wd ed')
    arm2(p,(26,sh[1]+2),H1,side=1,cloth='kn',sleeve=.8,kind='grip_in',hdeg=2)
    top(p,hip,sh,'kn',back=4); head(p,(sh[0]+.5,sh[1]-3),hd,34)
    arm2(p,sh,H2,side=1,cloth='kn',sleeve=.8,kind='fist',hdeg=4)
    return finish(p.text(),dict(kn='--pp-shirt|#A39B86',tr='--pp-trousers|#EDE6DA',mu='--pp-mud|#8F877B'),dict(ed=2,ln=1.3,fl=2.2))
def scraper(s):
    k=3.3; p=Pen(k,0,0,tol=.4); P=lambda a: [(x/k,y/k) for x,y in a]; W=poly([(0,0),(328/k,0),(328/k,200),(0,200)])
    fore=limb(P([(352,150),(318,134),(296,122)]),[5.6,4.6,3.4],.5).intersection(W)
    palm=poly(spl(P([(300,112),(286,104),(274,102),(264,106),(262,114),(268,124),(280,132),(292,133)])))
    idx=limb(P([(280,106),(264,98),(248,96)]),[2.2,2,1.5],.3); mid=limb(P([(278,114),(262,108),(249,105)]),[2.2,2,1.5],.3)
    r3=limb(P([(280,124),(264,122),(256,114)]),[2.2,2,1.6],.3); r4=limb(P([(284,130),(272,132),(264,126)]),[2,1.8,1.5],.3)
    p.solid(r4,'sk'); p.solid(r3,'sk'); p.solid(mid,'sk'); p.solid(big(soft(unary_union([fore,palm,idx]),.5)),'sk')
    th=limb(P([(290,110),(276,94),(262,86),(252,87)]),[2.7,2.4,2,1.5],.3); 
    tool='<path class="kh-tool" d="M228 96 L264 82 L268 90 L234 104 Z"/>'; hand_=finish(p.text(),None,dict(ed=1.4,ln=.9)); q=Pen(k,0,0,tol=.4); q.solid(th,'sk'); q.path(limb(P([(291,114),(284,104)]),[2.3,2.2],.1),'sk')
    # the thumb lies over the tool, the fingers under it
    assert tool in s; s=s.replace(tool,hand_+tool+finish(q.text(),None,dict(ed=1.4,ln=.9)),1)
    s=re.sub(r'<path class="kh-lead" d="M262 82 L292 62"/>','<path class="kh-lead" d="M240 90 L268 60"/>',s); return s
if __name__=='__main__':
    w=lambda n,x: open(os.path.join(OUT,n),'w',encoding='utf8',newline='\n').write(x)
    w('fig-low-stool-potter.svg',svg(electric(),328,300)); w('fig-stone-to-electric-potter.svg',svg(stick(),640,420))
    s=open(sys.argv[1],encoding='utf8').read(); i=s.index('id="fig-kharad"'); w('fig-kharad.svg',scraper(re.search(r'<svg.*?</svg>',s[i:],re.S).group(0))+'\n')
