"""Blue Pottery: fig-dust-home (a woman grinds, a second worker sieves), fig-dome-kiln (two men), fig-not-thrown (two hands)"""
import sys,os; sys.path.insert(0,sys.path[0])
from pose import *; from finish import finish, svg
OUT=os.path.join(sys.path[0],'out','blue-pottery-of-jaipur'); os.makedirs(OUT,exist_ok=True)
def cloud(pen, pts, r, op, seed=1):
    """dust: soft round puffs and a few specks"""
    import random; R=random.Random(seed)
    for (x,y),a in zip(pts,r):
        c=pen.p((x,y)); pen.out.append('<circle cx="%.0f" cy="%.0f" r="%.0f" fill="url(#fig-dust-home-d)" opacity="%s"/>'%(c[0],c[1],a*1.75*pen.k,op))
        for i in range(5):
            q=pen.p((x+R.gauss(0,a*.8),y+R.gauss(0,a*.9))); pen.out.append('<circle class="po" cx="%.0f" cy="%.0f" r="%.1f"/>'%(q[0],q[1],R.uniform(1.2,2.8)))
def dust():
    W,H=1200,560; k=4.0; G=128; Y=lambda g: 520-G*k; out=[]
    p=Pen(k,206,Y(0),tol=.7); 
    # a house behind them: wall, door, a string cot leaning
    b=Pen(1,0,0)
    b.hard([(96,120),(1104,120),(1104,430),(96,430)],'sl'); b.hard([(80,96),(1120,96),(1120,122),(80,122)],'st ed'); b.hard([(96,122),(96,430)],'ln',False); b.hard([(1104,122),(1104,430)],'ln',False)
    b.hard([(604,196),(712,196),(712,430),(604,430)],'dk'); b.hard([(592,184),(724,184),(724,430),(712,430),(712,196),(604,196),(604,430),(592,430)],'br ed'); b.hard([(604,196),(652,204),(652,430),(604,430)],'wd ed'); b.line([(640,316),(640,328)],'ln')
    b.hard([(976,176),(1054,176),(1054,266),(976,266)],'dk'); b.hard([(966,166),(1064,166),(1064,176),(966,176)],'br ed')
    for x in (992,1007,1023,1038): b.hard([(x,176),(x,266)],'st',False); b.out[-1]=b.out[-1].replace('class="st"','class="fl"')
    b.hard([(0,430),(1200,430),(1200,560),(0,560)],'so'); b.hard([(0,430),(1200,430)],'fl',False)
    out.append(b.text())
    # ---- the woman: sits on the ground, one leg stretched past the flat stone
    hip=(0,G-14); sh=(23,G-60); hd=(41,G-75)
    # far leg stretched, foot beyond the stone
    p.solid(poly(spl([(94,G-6),(101,G-7),(105,G-12),(109,G-20),(112.4,G-19.6),(113,G-12),(110.6,G-3),(106,G),(94,G-.4)])),'sk'); p.line([(110,G-18),(111.6,G-15)],'ln'); p.line([(97,G-7),(98.6,G-3),(98,G-.6)],'sil')
    p.solid(limb([(6,G-14),(52,G-20),(93,G-5)],[11,9,6.2],2),'gh'); 
    # raw lumps and the flat stone
    heap=poly(spl([(40,G),(47,G-6),(60,G-8.6),(78,G-8),(92,G-5),(101,G-1),(98,G),(70,G+3),(50,G+3)])); p.solid(heap,'cl')
    p.hard([(53,G-10.4),(84,G-10.4),(88,G-6.6),(51,G-6.6)],'sl ed'); p.hard([(51,G-6.6),(88,G-6.6),(87,G-3.6),(52,G-3.6)],'st ed')
    p.solid(poly(spl([(63,G-10.6),(67,G-13.4),(74,G-14),(80,G-12.4),(83,G-10.6),(74,G-9.8)])),'po')
    for i,(x,y,r) in enumerate(((46,-2.4,1.8),(50,-1,1.4),(56,.6,2),(62,-.6,1.4),(68,1,1.9),(75,-.4,1.5),(82,.6,2),(90,-1.2,1.7),(95,-.4,1.3),(92,-3,1.3),(72,2,1.3),(48,1.4,1.3))):
        p.solid(poly(put([(-r,-.6*r),(.2*r,-r),(r,-.2*r),(.7*r,.8*r),(-.7*r,.7*r)],(x,G+y),i*37)),'cr')
    # left hand, on the lumps; the arm is far from the reader
    hands=Pen(k,206,Y(0),tol=.7)
    arm2(p,(26,G-57),(62,G-20),side=1,cloth='pu',sleeve=.75,kind=None)
    fa=math.atan2(0,1)
    P2=limb([(50,G-24.6),(62,G-20)],[3.6,2.9],.5)
    # the upper body, bent
    back=Pen(k,206,Y(0),tol=.7); t=big(limb([hip,(8,G-37),(23,G-58)],[15,17,10.8],3)); back.solid(t,'pu')
    # the near leg folded: knee forward, skirt over it
    skirt=big(limb([(-3,G-12.4),(18,G-14),(40,G-10.4),(18,G-6)],[12.8,12.6,9,6],3)).intersection(poly([(-60,0),(120,0),(120,G),(-60,G)])); 
    knee=Pen(k,206,Y(0),tol=.7); knee.solid(poly(spl([(30,G-8),(42,G-7),(50,G-4),(51,G-1),(46,G-.2),(30,G-.2)])),'sk'); knee.solid(big(skirt),'gh')
    knee.line([(8,G-22),(15,G-16),(14,G-10)],'ln'); knee.line([(40,G-15),(35,G-11),(34,G-6)],'ln'); knee.line([(24,G-23),(28,G-17),(26,G-9)],'ln')
    for x,y in ((0,-14),(10,-8),(20,-19),(31,-13),(22,-5),(38,-7),(-8,-8),(6,-19)): knee.solid(Point(x,G+y).buffer(1.5),'gd')
    # head, bent and veiled
    hp=Pen(k,206,Y(0),tol=.7); head(hp,(sh[0]+.5,sh[1]-2),hd,40,woman=True,bun=False)
    hp.out=[o for o in hp.out if True]
    ve=Pen(k,206,Y(0),tol=.7); V=lambda pts: put(pts,hd,40)
    c=V([(11.4,-6.4),(8,-11.4),(1,-14.4),(-7,-12.8),(-12.4,-6.4),(-13,1)])
    cloth=poly(spl(c+[(14,G-74),(4,G-62),(-10,G-44),(-17,G-24),(-20,G-7),(-13,G-4),(-6,G-7),(-3,G-22),(5,G-36),(14,G-45),(22,G-47),(30,G-50)]+V([(-1,9.6),(1.6,3.4),(3.2,-3)])))
    ve.solid(big(cloth),'od'); ve.line(V([(9,-8.6),(4,-6.4),(2.4,.6),(-1,8)]),'ln')
    ve.line([(12,G-64),(-1,G-46),(-8,G-28),(-11,G-9)],'ln'); ve.line([(18,G-60),(8,G-46),(-1,G-32)],'ln')
    # over the chest and down to the lap
    fr=poly(spl([(27,G-62),(36,G-55),(37,G-40),(33,G-24),(25,G-18),(17,G-22),(20,G-38),(20,G-52)])); fv=Pen(k,206,Y(0),tol=.7); fv.solid(fr,'od'); fv.line([(31,G-57),(32,G-40),(28,G-24)],'ln'); fv.line([(26,G-56),(26,G-40),(23,G-26)],'ln')
    na=Pen(k,206,Y(0),tol=.7)
    w=(56,G-27); 
    # the round grinding stone under the right hand
    na.solid(poly(spl(put([(-4,-3),(4,-5.4),(13,-4),(16,1),(12,5.6),(3,6),(-4,4)],(62,G-20),20))),'st')
    arm2(na,(23,G-57),w,side=1,cloth='pu',sleeve=.75,kind=None); 
    hd_=Pen(k,206,Y(0),tol=.7); open_hand(hd_,w,36,fore=limb([(47.6,G-30.4),w],[3.7,2.9],.4),curl=3)
    for t_ in (0,1): pass
    ha2=Pen(k,206,Y(0),tol=.7); open_hand(ha2,(62,G-20),30,fore=P2,curl=2)
    for pn,s0,w0 in ((hd_,(23,G-57),w),(ha2,(26,G-57),(62,G-20))):
        e0,_=ik(s0,w0,UA,FA,1); a0=math.degrees(math.atan2(w0[1]-e0[1],w0[0]-e0[0]))
        for u in (.8,.88): pn.line(put([(-.4,-4.2),(.8,0),(-.4,4.2)],along(e0,w0,u),a0),'sil')
    dc=Pen(k,206,Y(0)); 
    cloud(dc,[(66,G-24),(74,G-30),(70,G-39),(62,G-46),(66,G-54),(59,G-60),(64,G-68),(72,G-61),(77,G-49),(80,G-37)],[7,8,8.4,7.6,7,6.4,5.6,5.6,6.6,6.6],.62)
    cloud(dc,[(70,G-20),(80,G-22),(88,G-28),(90,G-38),(84,G-47),(76,G-73),(67,G-78)],[5,6.4,6.6,6,5,4.4,3.6],.42)
    I='fig-dust-home-'
    out.append(p.text())
    out.append('<g id="bp-hands-far">%s</g>'%ha2.text())
    out.append('<g id="bp-back">%s</g>'%back.text())
    # a place for the lungs: under the front cloth
    lu=Pen(k,206,Y(0)); lu.path(poly(spl([(14,G-52),(21,G-54),(26,G-48),(25,G-38),(17,G-33),(10,G-38)])),'ed')
    out.append('<g id="bp-knee">%s</g>'%knee.text()); out.append('<g id="bp-head">%s</g>'%hp.text())
    ey=Pen(k,206,Y(0)); ey.path(poly(spl(put([(5.3,-1.1),(6.7,-1.7),(8,-1.1),(6.7,-.2)],hd,40))),'dk'); 
    out.append('<g id="bp-veil">%s%s</g>'%(fv.text(),ve.text())); out.append('<g id="bp-eye">%s</g>'%ey.text())
    out.append('<g id="bp-lungs">%s</g>'%lu.text().replace('class="ed"','class="ln"'))
    out.append(na.text()); out.append('<g id="bp-hands">%s</g>'%hd_.text())
    out.append('<g class="bp-dust">%s</g>'%dc.text())
    # ---- the second worker squats and sieves, turned to the left
    k2=3.75; q=Pen(k2,1046,520-G*k2-6,flip=-1,tol=.7)
    pile=poly(spl([(92,G+3),(99,G-6),(110,G-16),(120,G-22),(130,G-18),(140,G-7),(147,G+3),(120,G+5)]))
    q2=Pen(k2,1046,520-G*k2-6,flip=1)
    hip2=(-4,G-23); sh2=(22,G-67); hd2=(42,G-79)
    arm2(q,(24,G-64),(63,G-36),side=1,cloth='kr',sleeve=.8,kind='open',hdeg=46,curl=4)
    legs_squat(q,hip2,G,16,'td')
    top(q,(-3,G-24),sh2,'kr',back=8); head(q,(sh2[0]+.5,sh2[1]-3),hd2,42)
    # tray, white powder, sieve
    q.solid(poly(spl([(52,G-5),(56,G+1),(76,G+4),(97,G+1),(101,G-5),(76,G-1.6)])),'st'); q.solid(poly(spl([(52,G-5),(62,G-8.4),(76,G-9.4),(91,G-8.4),(101,G-5),(91,G-1.6),(76,G-.6),(62,G-1.6)])),'st')
    q.solid(poly(spl([(60,G-5),(68,G-9.6),(76,G-12),(86,G-9),(93,G-5),(76,G-2.4)])),'po')
    q.solid(poly(spl([(59,G-24),(60,G-16),(66,G-12.6),(76,G-11.6),(86,G-12.6),(92,G-16),(93,G-24)])),'st'); q.solid(poly(spl([(59,G-24),(66,G-27),(76,G-28),(86,G-27),(93,G-24),(86,G-21),(76,G-20),(66,G-21)])),'po')
    for x in (65,71,77,83,88): q.line([(x,G-11),(x+.4,G-8)],'du')
    arm2(q,(21,G-65),(56,G-32),side=1,cloth='kr',sleeve=.8,kind='open',hdeg=30,curl=5)
    d2=Pen(k2,1046,520-G*k2-6,flip=-1); cloud(d2,[(68,G-30),(80,G-34),(76,G-44),(66,G-50),(70,G-60),(62,G-67),(67,G-75),(76,G-64),(84,G-48),(90,G-36)],[6.6,7.4,7.6,7,6.4,6,5,5.4,6.4,6],.55)
    out.append(q.text()); out.append('<g class="bp-dust">%s</g>'%d2.text())
    r=finish(''.join(out),None,dict(ed=2.2,ln=1.6,fl=2.2,sil=2.4,du=2)); 
    r='<defs><radialGradient id="fig-dust-home-d"><stop offset="0" stop-color="#FBFAF6" stop-opacity=".95"/><stop offset=".55" stop-color="#FBFAF6" stop-opacity=".55"/><stop offset="1" stop-color="#FBFAF6" stop-opacity="0"/></radialGradient></defs>'+r
    return r
import re
open(OUT+'/fig-dust-home.svg','w',encoding='utf8',newline='\n').write(svg(dust(),1200,560))

def kiln():
    """two men beside and on the dome kiln (the kiln itself, 600 high, is the page's own): one stands and hands up a plate, one sits on top"""
    G=180; k=2.55; a=Pen(k,96,640-G*k,tol=.7)
    leg(a,(3,95),(16,173.4),side=-1,cloth='tr'); leg(a,(2,95),(-7,173.4),side=-1,cloth='tr')
    H1=(66,22); H2=(52,36)
    arm2(a,(16,49),H1,side=1,cloth='cr',sleeve=1.55,kind=None,cuff=True)
    top(a,(2,93),(13,48),'cr',back=2); head(a,(13.6,45),(19,24),-14)
    plate=[(50,30),(58,-4),(84,2),(92,24),(76,44)]
    a.solid(poly(plate),'so'); a.line([(60,2),(80,7),(88,24)],'ln')
    a.line([(81,2.6),(89,24.4),(74.6,41.6)],'ln')
    arm2(a,(13,49),(49,36),side=1,cloth='cr',sleeve=1.55,kind='grip_in',hdeg=-38,cuff=True)
    # fingers of the far hand over the plate's edge
    for x,y in ((60,-3.4),(63.6,-2.6),(67.2,-1.8)): pass
    b=Pen(k,470,0,flip=-1,tol=.7); g=112
    hip=(0,g-12); sh=(24,g-58); hd=(41,g-73)
    legs_crossed(b,hip,g,'tr','far'); arm2(b,(26,g-55),(63,g-20),side=1,cloth='gd',sleeve=1.5,kind='open',hdeg=36,curl=3,cuff=True)
    top(b,hip,sh,'gd',back=7); head(b,(sh[0]+.5,sh[1]-3),hd,34); legs_crossed(b,hip,g,'tr','near')
    b.solid(poly([(50,g-7),(56,g-12),(98,g-9),(106,g-2),(102,g+3),(52,g)]),'so'); b.line([(51,g-4),(98,g-1),(105,g-1.6)],'ln')
    arm2(b,sh,(58,g-19),side=1,cloth='gd',sleeve=1.5,kind='open',hdeg=28,curl=3,cuff=True)
    s=lambda p: finish(p.text(),dict(gd='--pp-shirt-5|#D8C24A',cr='--pp-shirt-6|#E6DCC3',tr='--pp-trousers|#BDB19A'),dict(ed=2,ln=1.4))
    return '<g id="bp-kiln-man-side">%s</g><g id="bp-kiln-man-top">%s</g>'%(s(a),s(b))
def hands():
    """two hands on a lump about 150 wide, whose middle is at x = 400 and whose top is at y = 300"""
    k=9; out=[]
    def one(f,name):
        q=Pen(k,400-42*f,300,flip=f,tol=.5)
        P=lambda x,y:(x,y)
        fore=limb([(-34,-22),(-19,-7)],[5,3.4],.4)
        palm=poly(spl([(-20.6,-10.4),(-15,-10.6),(-10,-7.6),(-8,-3),(-7.4,3),(-8.2,8.6),(-11.6,9.6),(-15.4,5),(-18.4,-1),(-21.4,-5)]))
        F=[((-11,-2.6),(-6.4,-1.6),(-1.6,1.6),2.15),((-11.4,1.4),(-6.6,2.8),(-1.2,5.4),2.2),((-11.6,5),(-7,6.8),(-2.2,9),2.05),((-11.4,8),(-7.8,10.2),(-4,12),1.75)]
        fs=[limb([x,y,z],[r,r*.95,r*.74],.2) for x,y,z,r in F]
        q.solid(big(soft(unary_union([fore,palm]),.5)),'sk')
        for (x,y,z,r),s_ in list(zip(F,fs))[::-1]:
            q.solid(s_,'sk'); g=math.degrees(math.atan2(z[1]-y[1],z[0]-y[0]))
            q.path(poly(spl(put([(-1.5,-r*.42),(.6,-r*.46),(1.15,0),(.6,r*.46),(-1.5,r*.42)],(z[0]-.1,z[1]-.15),g))),'cr ln')
            q.line(put([(-.5,-r*.5),(.1,0),(-.5,r*.5)],(y[0]+.6,y[1]+.3),g),'ln')
        # the back of the hand runs into the fingers: no line where they begin
        q.path(big(soft(unary_union([palm.buffer(-.7),limb([(-13,-2.4),(-9.4,-2.2)],[1.6,1.6],.1),limb([(-13,1.6),(-9.4,2)],[1.6,1.6],.1),limb([(-12.4,5),(-9.6,5.8)],[1.5,1.5],.1),limb([(-11.4,7.6),(-9.8,8.8)],[.8,1.2],.1)]),.2)),'sk')
        for y0 in (-.4,3.7,7.4): q.line([(-12.4,y0-.9),(-9.6,y0),(-7.4,y0+.6)],'ln')
        th=limb([(-15,-8),(-9.6,-8.8),(-4.6,-6.8),(-1.6,-4.6)],[2.8,2.5,2.1,1.6],.3); q.solid(th,'sk'); q.path(poly(spl(put([(-1.7,-.9),(.7,-.95),(1.3,0),(.7,.95),(-1.7,.9)],(-2,-5),36))),'cr ln')
        q.path(limb([(-16.4,-7.6),(-12,-8)],[2.2,2.2],.1),'sk'); q.line([(-8.8,-10.6),(-8,-9)],'ln'); q.line([(-20.4,-9),(-21.6,-6.2)],'ln')
        return '<g id="%s">%s</g>'%(name,finish(q.text(),dict(cr='--pp-nail|#D9A98A'),dict(ed=2.6,ln=1.8)))
    return one(1,'bp-hand-left')+one(-1,'bp-hand-right')
open(OUT+'/fig-dome-kiln-men.svg','w',encoding='utf8',newline='\n').write(svg(kiln(),600,680))
open(OUT+'/fig-not-thrown-hands.svg','w',encoding='utf8',newline='\n').write(svg(hands(),800,480))
