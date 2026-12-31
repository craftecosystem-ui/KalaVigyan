"""Sanganeri, fig-story panels 5, 6, 7: python sanganeri.py <chapter 13-reading.html> writes out/sanganeri-hand-block-printing/fig-story-p5.svg ..."""
import re,sys,os; sys.path.insert(0,sys.path[0])
from pose import *; from finish import finish
PAL=dict(sk='--pr-skin|#A8714B',hr='--pr-hair|#211B18',dk='--pr-line|#2A211C',kn='--dye-pomegranate|#B08A3C',kb='--dye-sky-blue|#7FA3BC',kr='--pr-shirt|#E3E0D6',td='--pr-cloth|#7C8794',tr='--pr-apron|#C9BFA6')
f=lambda p: '<g class="sp-who">'+finish(p.text(),PAL,dict(ed=1.4,ln=1))+'</g>'
def stand(p,hip,a,b,cl):
    leg(p,(hip[0]+1,hip[1]),b,side=-1,cloth=cl); leg(p,hip,a,side=-1,cloth=cl)
def rinse():
    p=Pen(1.34,64,273-180*1.34)
    stand(p,(18,95),(8,173.4),(31,173.4),'td'); H=((74,142),(87,137))
    arm2(p,(60,72),H[1],side=-1,cloth='kn',sleeve=1.3,kind='grip_in',hdeg=62,cuff=True)
    top(p,(18,92),(57,67),'kn',back=6); head(p,(58,65),(77,55),44)
    arm=dict(side=-1,cloth='kn',sleeve=1.3,kind='fist',hdeg=66,cuff=True)
    q=Pen(1.34,64,273-180*1.34); arm2(q,(57,69),H[0],**arm); return p,q
def lift():
    p=Pen(1.34,446,307-180*1.34,flip=-1)
    stand(p,(6,95),(-6,173.4),(16,173.4),'td'); arm2(p,(17,51),(57,61),side=1,cloth='kn',sleeve=1.3,kind='grip_in',hdeg=-78,cuff=True)
    top(p,(5,93),(15,48),'kn',back=1); head(p,(15.5,45),(23,26),10)
    q=Pen(1.34,446,307-180*1.34,flip=-1); arm2(q,(15,49),(33,65),side=1,cloth='kn',sleeve=1.3,kind='fist',hdeg=-78,cuff=True); return p,q
def sprinkle():
    k=1.34; p=Pen(k,424,342-180*k,flip=-1); G=180; hip=(0,G-24)
    legs_kneel(p,hip,G,'td'); arm2(p,(22,112),(58,128),side=1,cloth='kn',sleeve=1.3,kind='open',hdeg=28,curl=3,cuff=True)
    top(p,(-1,G-26),(20,110),'kn',back=6); head(p,(20.5,108),(34,93),26)
    q=Pen(k,424,342-180*k,flip=-1); q.solid(poly(spl([(33,132),(37,129),(46,129),(50,132),(48.6,135),(54,142),(50,152),(41,154),(32,151),(29,142),(34.4,135)])),'cu')
    q.path(poly(spl([(34,131.6),(41.5,129.6),(49,131.6),(41.5,133.4)])),'mu ln')
    arm2(q,(20,112),(31,146),side=1,cloth='kn',sleeve=1.3,kind='open',hdeg=8,curl=2,cuff=True); return p,q
def panel(ch,n):
    s=re.search(r'<svg viewBox="0 0 480 360" role="img" aria-labelledby="fig-story-p%d-t.*?</svg>'%n,ch,re.S).group(0); who=re.search(r'<g class="sp-who">.*?</g>',s,re.S).group(0)
    if n==5:
        p,q=rinse(); s=s.replace(who,'')
        hang='<path class="sp-cloth-c sp-ol" d="M154 203C160 198 168 197 174 201C176 226 186 256 208 289L160 284C152 258 150 228 154 203Z"/><path class="sp-ln" d="M161 206C160 234 164 260 172 282M168 206C171 236 180 262 192 284"/>'
        i=s.index('<rect class="sp-film"'); s=(s[:i]+hang+s[i:]).replace('</svg>',f(p)+f(q)+'</svg>')
    if n==6:
        p,q=lift(); s=s.replace(who,'')
        s=re.sub(r'<path class="sp-pole" d="[^"]*"/><g transform="translate\(240 108\)">','<path class="sp-pole" d="M226 104L428 148"/><g transform="translate(240 107) skewY(12.3)">',s)
        s=s.replace('</svg>',f(p)+f(q)+'</svg>')
    if n==7:
        p,q=sprinkle(); pots=re.findall(r'<path class="sp-pot[^>]*/>|<ellipse class="sp-dung"[^>]*/>',s)
        s=s.replace(who,'').replace(pots[0],'')
        for x in pots[1:]: s=s.replace(x,'')
        drops=''.join(re.findall(r'<path class="sp-ddrop"[^>]*/>',s)); s=re.sub(r'<path class="sp-ddrop"[^>]*/>','',s)
        s=s.replace('</svg>','<g transform="translate(4 -72)">'+''.join(pots[1:])+'</g>'+f(p)+f(q)+'<g transform="translate(0 0)">'+drops+'</g></svg>')
    return s
if __name__=='__main__':
    ch=open(sys.argv[1],encoding='utf8').read(); out=os.path.join(sys.path[0],'out','sanganeri-hand-block-printing'); os.makedirs(out,exist_ok=True)
    for n in (5,6,7): open(os.path.join(out,'fig-story-p%d.svg'%n),'w',encoding='utf8',newline='\n').write(panel(ch,n)+'\n')
