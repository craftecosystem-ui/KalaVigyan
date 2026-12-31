"""python look.py a.svg out.png [width] : a picture of the drawing, on the paper ground (needs node and sharp; RAS names the script)"""
import sys,os,subprocess,re
RAS=os.environ.get('RAS','')
def look(src,out,w=1200,bg='#F3EFE4'):
    s=src if src.startswith('<svg') else open(src,encoding='utf8').read(); s=re.sub(r'var\(--[\w-]+,([^()]*)\)',r'\1',s)
    v=[float(x) for x in re.search(r'viewBox="([^"]*)"',s).group(1).split()]
    s=s.replace('<svg ','<svg width="%d" height="%d" '%(w,w*v[3]/v[2]),1); i=s.index('>')+1; s=s[:i]+'<rect x="%s" y="%s" width="%s" height="%s" fill="%s"/>'%(*v,bg)+s[i:]
    t=os.path.splitext(out)[0]+'.look.svg'; open(t,'w',encoding='utf8').write(s); r=subprocess.run(['node',RAS,t,out],capture_output=True,text=True); print(r.stdout[-300:],r.stderr[-300:])
if __name__=='__main__': look(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 1200)
