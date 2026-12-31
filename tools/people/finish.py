import re
from dataclasses import dataclass

INK = "#2C1E1D"
BASE = {
    "sk": ("--pp-skin", "#A86F4E"),
    "hr": ("--pp-hair", "#241A19"),
    "kn": ("--pp-shirt", "#395A85"),
    "kr": ("--pp-shirt-2", "#A5301F"),
    "kg": ("--pp-shirt-3", "#5B6A35"),
    "kb": ("--pp-shirt-4", "#6F95BB"),
    "tr": ("--pp-trousers", "#E9E0CA"),
    "td": ("--pp-trousers-2", "#4B4A50"),
    "cr": ("--pp-cloth", "#F0E7D0"),
    "bl": ("--pp-blouse", "#DDBB4A"),
    "ve": ("--pp-vest", "#F2F0E8"),
    "od": ("--pp-veil", "#D9822B"),
    "pu": ("--pp-blouse-2", "#80629A"),
    "gh": ("--pp-skirt", "#7F9A83"),
    "gd": ("--pp-gold", "#DDBB4A"),
    "wd": ("--pp-wood", "#9B6B3E"),
    "mu": ("--pp-mud", "#8F877B"),
    "st": ("--pp-stone", "#B9B4A6"),
    "sl": ("--pp-stone-2", "#D3CFC2"),
    "dk": ("--pp-ink", INK),
    "fe": ("--pp-iron", "#5D6167"),
    "cu": ("--pp-copper", "#B4673F"),
    "so": ("--pp-soil", "#B08A5E"),
    "wa": ("--pp-water", "#4C739F"),
    "cl": ("--pp-clay", "#A98B6B"),
    "wx": ("--pp-wax", "#39332F"),
    "ho": ("--pp-horn", "#6B5238"),
    "po": ("--pp-powder", "#F4F2EC"),
    "br": ("--pp-brick", "#B0603F"),
    "ag": ("--pp-agate", "#B5502F"),
    "lt": ("--pp-light", "#FFFFFF"),
}
STROKE = {
    "ed": ("--pp-ink", INK, 1.4, ""),
    "ln": ("--pp-ink", INK, 1, ""),
    "fl": ("--pp-ink", INK, 1.6, ""),
    "gdl": ("--pp-gold", "#DDBB4A", 1.8, ""),
    "bg": ("--pp-bangle", "#A5301F", 1.8, ""),
    "wt": ("--pp-water", "#4C739F", 2.2, ""),
    "du": ("--pp-powder", "#F4F2EC", 2, ""),
    "sil": ("--pp-silver", "#DCDDDA", 2, ""),
}


def finish(markup, palette=None, stroke=None, scale=1, shade=0.17):
    b, s = dict(BASE), dict(STROKE)
    for k, v in (palette or {}).items():
        n, c = v.split("|")
        if k in b:
            b[k] = (n, c)
        if k == "dk":
            for q in ("ed", "ln", "fl"):
                s[q] = (n, c, *s[q][2:])
    for k, v in (stroke or {}).items():
        s[k] = (*s[k][:2], v, s[k][3])

    def val(n, c):
        return f"var({n},{c})" if n else c

    def one(m):
        c = m.group(1).split()
        p = []
        f = next((x for x in c if x in b), None)
        line = next((x for x in c if x in s), None)
        if "sd" in c:
            return 'style="fill:{};fill-opacity:{}"'.format(val(*b["dk"]), shade)
        p.append("fill:" + (val(*b[f]) if f else "none"))
        if line:
            p.append(
                f"stroke:{val(*s[line][:2])};stroke-width:{round(s[line][2] * scale, 2)};stroke-linejoin:round;stroke-linecap:round"
            )
        return 'style="{}"'.format(";".join(p))

    return re.sub(r'class="([^"]*)"', one, markup)


@dataclass(frozen=True)
class Label:
    ident: str
    title: str
    desc: str = ""


def svg(body, w, h, label=None):
    lab, t = ' aria-hidden="true"', ""
    if label:
        ident = label.ident
        lab = f' role="img" aria-labelledby="{ident}-st {ident}-sd"'
        t = f'<title id="{ident}-st">{label.title}</title><desc id="{ident}-sd">{label.desc}</desc>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {int(w)} {int(h)}"{lab}>{t}{body}</svg>\n'
