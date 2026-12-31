import re, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT=sys.argv[1]; S=3.4; W,H=100,220; w,h=int(W*S),int(H*S); X0,Y0=15,10
FL='M-19.8 -0.9C-19.8 -4.3 -12 -3.4 -6.9 -3.4C-6 -10.3 -4.3 -17.2 0 -22.4C3.4 -25.8 8.6 -23.2 7.7 -19.8C6 -14.6 3.4 -10.3 4.3 -5.2L7.7 -4.3C9.5 -8.6 14.6 -12 18.9 -12C24.1 -10.3 30.1 -6 30.1 0C31 5.2 28.4 13.8 22.4 16.3C17.2 14.6 14.6 8.6 11.2 5.2C7.7 4.3 5.2 4.3 3.4 5.2C5.2 10.3 12 13.8 12 20.6C11.2 26.7 3.4 25.8 0.9 23.2C-3.4 18.1 -4.3 10.3 -5.2 4.3C-10.3 4.3 -18.9 5.2 -19.8 -0.9Z'
LEAF='M0 13C-1 9 -1 6 0 3C-7 5 -12 1 -12 -6C-6 -7 -1 -4 0 2C-3 -5 -2 -11 2 -15C6 -10 6 -4 1 2C4 -4 9 -6 14 -4C13 2 8 5 1 3C1 6 2 9 2 13C1.4 13.6 0.6 13.6 0 13Z'
def poly(d):
    out=[];cur=None
    for c,a in re.findall(r'([MCLZ])([^MCLZ]*)',d):
        n=[float(v) for v in a.split()]
        if c in 'ML': cur=(n[0],n[1]); out.append(cur)
        elif c=='C':
            for i in range(0,len(n),6):
                p=[cur,(n[i],n[i+1]),(n[i+2],n[i+3]),(n[i+4],n[i+5])]
                for t in np.linspace(.1,1,10):
                    u=1-t; out.append(tuple(u**3*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t**3*p[3][k] for k in(0,1)))
                cur=p[3]
    return out
R=np.random.default_rng(1851)
def noise(size,seed):
    r=np.random.default_rng(seed); gw,gh=int(w/size)+3,int(h/size)+3
    g=Image.fromarray((r.random((gh,gw))*255).astype('uint8')).resize((int(gw*size),int(gh*size)),Image.BICUBIC)
    return np.asarray(g,float)[:h,:w]/255-.5
SPOTS=[(x*80+25,y*80+20) for x in range(-1,3) for y in range(-1,4)]+[(x*80+65,y*80+60) for x in range(-1,3) for y in range(-1,4)]
GAPS=[(x*80+69,y*80+20) for x in range(-1,3) for y in range(-1,4)]+[(x*80+29,y*80+60) for x in range(-1,3) for y in range(-1,4)]
def placed(p,spot,slip,shake,q):
    (sx,sy),(jx,jy)=spot,shake
    return [((x+sx+slip[0]+jx-X0)*q,(y+sy+slip[1]+jy-Y0)*q) for x,y in p]
def stamped(dr,pts,line):
    dr.polygon(pts,fill=255)
    if line: dr.line(pts+[pts[0]],fill=255,width=line,joint='curve')
def mask(d,spots,grow=0,slip=(0,0),grain=(3,.5)):
    seed,rough=grain
    k=3; im=Image.new('L',(w*k,h*k)); dr=ImageDraw.Draw(im); p=poly(d); q=S*k
    for i,spot in enumerate(spots): stamped(dr,placed(p,spot,slip,np.random.default_rng(seed*97+i).normal(0,.35,2),q),int(grow*q))
    m=np.asarray(im.resize((w,h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.1)),float)/255
    return np.clip((m-.5+rough*.45*noise(4,seed)+rough*.3*noise(9,seed+1))*4+.5,0,1)
P=5
yy,xx=np.mgrid[0:h,0:w]
warp=np.repeat(R.normal(0,1,w//P+1),P)[:w]; weft=np.repeat(R.normal(0,1,h//P+1),P)[:h]
cx,cy=xx//P,yy//P; fx,fy=(xx%P+.5)/P-.5,(yy%P+.5)/P-.5
top=((cx+cy)%2==0)
along=np.where(top,fy,fx); across=np.where(top,fx,fy)
WEAVE=1+.075*(1-9*across**2)*1-.10*(np.abs(along)>.38)+.022*np.where(top,warp[None,:],weft[:,None])
WEAVE*=1+.05*noise(70,8)+.05*noise(26,9)
FOLD=1+.035*np.sin(xx/w*2*np.pi*1.1+.7+yy/h*1.1)
HOLLOW=(np.abs(along)>.38)*1.
def rgb(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)],float)
def over(a,b): return '#%02X%02X%02X'%tuple((rgb(a)*rgb(b)/255).astype(int))
CLOTH,HARDA,CREAM,BLACK,PASTE,RED,MUD,GREEN='#F4F2EA','#E7D48D','#F0E7D0','#2C1E1D','#C07F58','#A5301F','#8F877B','#5B6A35'
B2,B4='#6F95BB','#395A85'
fl=mask(FL,SPOTS,0); rim=mask(FL,SPOTS,5,grain=(4,.5)); wide=mask(FL,SPOTS,9,(.6,-.4),(5,.8)); leaf=mask(re.sub(r'-?[\d.]+',lambda m:'%.2f'%(float(m[0])*.92),LEAF),GAPS,.9,grain=(6,.7))
r=np.random.default_rng(77); pts=[]
while len(pts)<125:
    q=r.random(2)*[h,w]
    if all(np.hypot(*(q-o))>26 for o in pts): pts.append(q)
d=np.stack([np.hypot(yy-a+7*noise(22,31),xx-b+7*noise(22,32)) for a,b in pts]); d.sort(axis=0)
CR=np.clip(1.5-(d[1]-d[0]),0,1)*(noise(60,33)>-.10)
def lay(img,m,c,deep=.0):
    a=(m*(1-deep*HOLLOW))[...,None]; return img*(1-a)+rgb(c)*a
def printed(img,flower,edge,leafc,wash):
    layers=[(rim,edge,.18),(fl,flower,.10),(leaf,leafc,.05),(CR*fl*.5,'#3A1C22' if wash and flower else None,.0)]
    for m,c,deep in layers: img=lay(img,m,c,deep) if c else img
    return img
def muddied(img,m):
    thick=m*(1+.25*noise(6,21)+.3*noise(20,22)); t=np.asarray(Image.fromarray((np.clip(thick,0,1.3)/1.3*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6)),float)/255
    gy,gx=np.gradient(t); light=1+2.6*(gx*-.7+gy*-.7)*-1+.10*noise(3,23)+.08*noise(14,24)
    sh=np.roll(np.roll(m,3,0),2,1); img=img*(1-.28*np.clip(sh-m,0,1))[...,None]
    c=rgb(MUD)*np.clip(light,.55,1.35)[...,None]*FOLD[...,None]
    c*=(1-.5*CR)[...,None]
    return img*(1-m[...,None])+c*m[...,None]
def build(look):
    img=printed(np.ones((h,w,3))*rgb(look['ground']),*(look.get(k) for k in('flower','edge','leafc','wash')))*(WEAVE*FOLD*(1+.05*noise(12,12)))[...,None]
    for m in look.get('mud',()): img=muddied(img,m)
    return Image.fromarray(np.clip(img,0,255).astype('uint8'))
dark=over(RED,B2); P_={
 'white':dict(ground=CLOTH),'harda':dict(ground=HARDA),
 'printed':dict(ground=HARDA,flower=PASTE,edge=BLACK),'rinsed':dict(ground=CREAM,flower=PASTE,edge=BLACK),
 'red':dict(ground=CREAM,flower=RED,edge=BLACK),'mud':dict(ground=CREAM,flower=RED,edge=BLACK,mud=[wide]),
 'blue':dict(ground=B2,mud=[wide]),'yellow':dict(ground=GREEN,mud=[wide]),
 'end-green':dict(ground=GREEN,flower=RED,edge=BLACK,wash=True),
 'mud-again':dict(ground=B2,mud=[wide,leaf]),'deep-blue':dict(ground=B4,mud=[wide,leaf]),
 'end-two-blues':dict(ground=B4,flower=RED,edge=BLACK,leafc=B2,wash=True),
 'yellow-kept':dict(ground=GREEN,mud=[wide,leaf]),'end-blue-kept':dict(ground=GREEN,flower=RED,edge=BLACK,leafc=B2,wash=True),
 'blue-over':dict(ground=B2,flower=dark,edge=BLACK),
 'end-dark':dict(ground=GREEN,flower=dark,edge=BLACK),
}
os.makedirs(OUT,exist_ok=True); tot=0

for i,(n,k) in enumerate(P_.items()):
    im=build(k); f=f'{OUT}/order-{n}.webp'; im.save(f,quality=80,method=6); tot+=os.path.getsize(f)

