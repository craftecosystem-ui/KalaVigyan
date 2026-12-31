import os
import re
import subprocess
import sys
from pathlib import Path

RAS = os.environ.get("RAS", "")


def look(src, out, w=1200, bg="#F3EFE4"):
    s = src if src.startswith("<svg") else Path(src).read_text(encoding="utf8")
    s = re.sub(r"var\(--[\w-]+,([^()]*)\)", r"\1", s)
    v = [float(x) for x in re.search(r'viewBox="([^"]*)"', s).group(1).split()]
    s = s.replace("<svg ", f'<svg width="{int(w)}" height="{int(w * v[3] / v[2])}" ', 1)
    i = s.index(">") + 1
    s = s[:i] + '<rect x="{}" y="{}" width="{}" height="{}" fill="{}"/>'.format(*v, bg) + s[i:]
    t = os.path.splitext(out)[0] + ".look.svg"
    Path(t).write_text(encoding="utf8", data=s)
    r = subprocess.run(["node", RAS, t, out], check=False, capture_output=True, text=True)
    print(r.stdout[-300:], r.stderr[-300:])


if __name__ == "__main__":
    look(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1200)
