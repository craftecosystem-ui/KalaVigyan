"""Colours. The drawing code names materials (sk = skin, kn = shirt ...); finish() writes each one as an inline
style, var(--name, colour), so that the drawing keeps its colours in a <use> copy, in the dark theme and on any page."""
import re, os, subprocess, sys, tempfile
INK = '#2C1E1D'
BASE = dict(sk=('--pp-skin','#A86F4E'), hr=('--pp-hair','#241A19'), kn=('--pp-shirt','#395A85'), kr=('--pp-shirt-2','#A5301F'), kg=('--pp-shirt-3','#5B6A35'),
  kb=('--pp-shirt-4','#6F95BB'), tr=('--pp-trousers','#E9E0CA'), td=('--pp-trousers-2','#4B4A50'), cr=('--pp-cloth','#F0E7D0'), bl=('--pp-blouse','#DDBB4A'),
  ve=('--pp-vest','#F2F0E8'), od=('--pp-veil','#D9822B'), pu=('--pp-blouse-2','#80629A'), gh=('--pp-skirt','#7F9A83'), gd=('--pp-gold','#DDBB4A'),
  wd=('--pp-wood','#9B6B3E'), mu=('--pp-mud','#8F877B'), st=('--pp-stone','#B9B4A6'), sl=('--pp-stone-2','#D3CFC2'), dk=('--pp-ink',INK), fe=('--pp-iron','#5D6167'),
  cu=('--pp-copper','#B4673F'), so=('--pp-soil','#B08A5E'), wa=('--pp-water','#4C739F'), cl=('--pp-clay','#A98B6B'), wx=('--pp-wax','#39332F'), ho=('--pp-horn','#6B5238'),
  po=('--pp-powder','#F4F2EC'), br=('--pp-brick','#B0603F'), ag=('--pp-agate','#B5502F'), lt=('--pp-light','#FFFFFF'))
STROKE = dict(ed=('--pp-ink',INK,1.4,''), ln=('--pp-ink',INK,1,''), fl=('--pp-ink',INK,1.6,''), gdl=('--pp-gold','#DDBB4A',1.8,''), bg=('--pp-bangle','#A5301F',1.8,''),
  wt=('--pp-water','#4C739F',2.2,''), du=('--pp-powder','#F4F2EC',2,''), sil=('--pp-silver','#DCDDDA',2,''))
def finish(markup, palette=None, stroke=None, scale=1, shade=.17):
    """palette: {'kn': '--pr-shirt|#E3E0D6'} puts a page's own name and colour in place of the kit's; scale multiplies the line widths"""
    b, s = dict(BASE), dict(STROKE)
    for k, v in (palette or {}).items():
        n, c = v.split('|')
        if k in b: b[k] = (n, c)
        if k == 'dk':
            for q in ('ed','ln','fl'): s[q] = (n, c)+s[q][2:]
    for k, v in (stroke or {}).items(): s[k] = s[k][:2]+(v, s[k][3])
    val = lambda n, c: 'var(%s,%s)' % (n, c) if n else c
    def one(m):
        c = m.group(1).split(); p = []
        f = next((x for x in c if x in b), None); l = next((x for x in c if x in s), None)
        if 'sd' in c: return 'style="fill:%s;fill-opacity:%s"' % (val(*b['dk']), shade)
        p.append('fill:'+(val(*b[f]) if f else 'none'))
        if l: p.append('stroke:%s;stroke-width:%s;stroke-linejoin:round;stroke-linecap:round' % (val(*s[l][:2]), round(s[l][2]*scale, 2)))
        return 'style="%s"' % ';'.join(p)
    return re.sub(r'class="([^"]*)"', one, markup)
def svg(body, w, h, ident='', title='', desc=''):
    lab = ' role="img" aria-labelledby="%s-st %s-sd"' % (ident, ident) if title else ' aria-hidden="true"'
    t = '<title id="%s-st">%s</title><desc id="%s-sd">%s</desc>' % (ident, title, ident, desc) if title else ''
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d"%s>%s%s</svg>\n' % (w, h, lab, t, body)
