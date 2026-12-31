export function tornLabels() {
  const FAR = 1.8;
  const NEAR = 1.75;
  const SHAPES = "line, path, polyline, polygon, rect, circle, ellipse, use, image";
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const middle = (box) => (box.top + box.bottom) / 2;
  const words = (el) => el.textContent.replace(/\s+/g, " ").trim();
  const scaleOf = (el) => {
    const at = el.getScreenCTM();
    return at ? Math.hypot(at.b, at.a) : 1;
  };
  const lineOf = (el, holder) => {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const k = parseFloat(style.getPropertyValue("--k")) || 1;
    const size = parseFloat(style.fontSize);
    return { el, box, size: size * scaleOf(holder), asked: size / Math.min(1, k), y: parseFloat(el.getAttribute("y") ?? holder.getAttribute("y")), key: `${parseFloat(el.getAttribute("x") ?? holder.getAttribute("x"))} ${style.textAnchor}` };
  };
  const linesOf = (text) => {
    const parts = [...text.querySelectorAll("tspan[x], tspan[y], tspan[dy]")].filter((part) => words(part));
    return parts.length > 1 ? parts.map((part) => lineOf(part, text)) : [lineOf(text, text)];
  };
  const beside = (a, b, shapes) => {
    const step = middle(b.box) - middle(a.box);
    const by = (line) => shapes.filter(({ box }) => box.height < step * 1.15 && box.width > 2 && box.height > 2 && Math.abs(middle(box) - middle(line.box)) < step * 0.3);
    const later = by(b);
    return by(a).some((one) => later.some((other) => other.el !== one.el && other.el.localName === one.el.localName && Math.abs(middle(other.box) - middle(one.box) - step) < step * 0.2));
  };
  const ruled = (a, b, shapes) => shapes.some(({ box }) => box.height < 4 && box.width > 12 && middle(box) > middle(a.box) && middle(box) < middle(b.box) && box.left < Math.min(a.box.right, b.box.right) && box.right > Math.max(a.box.left, b.box.left));
  const over = (a, b) => {
    const lap = (from, to, start, end) => Math.min(to, end) - Math.max(from, start);
    const trim = (box) => box.height * 0.25;
    return lap(a.box.left + 1, a.box.right - 1, b.box.left + 1, b.box.right - 1) > 2 && lap(a.box.top + trim(a.box), a.box.bottom - trim(a.box), b.box.top + trim(b.box), b.box.bottom - trim(b.box)) > 0.5;
  };
  const found = { torn: [], rows: [], over: [], read: 0 };
  for (const svg of document.querySelectorAll("main svg")) {
    if (svg.parentElement.closest("svg") || !shown(svg)) continue;
    const where = svg.closest("figure[id], [id]")?.id ?? "";
    const texts = [...svg.querySelectorAll("text")].filter((text) => !text.closest("defs, symbol") && words(text) && shown(text) && text.getBoundingClientRect().width > 0);
    if (!texts.length) continue;
    found.read += texts.length;
    const shapes = [...svg.querySelectorAll(SHAPES)].filter((el) => !el.closest("defs, pattern, clipPath, mask, marker, symbol")).map((el) => ({ el, box: el.getBoundingClientRect() }));
    const groups = new Map();
    for (const text of texts) for (const line of linesOf(text)) {
      const kept = groups.get(text.parentNode) ?? new Map();
      groups.set(text.parentNode, kept);
      kept.set(line.key, [...(kept.get(line.key) ?? []), line]);
    }
    for (const kept of groups.values()) for (const lines of kept.values()) {
      lines.sort((a, b) => middle(a.box) - middle(b.box));
      for (let at = 1; at < lines.length; at += 1) {
        const [a, b] = [lines[at - 1], lines[at]];
        const step = middle(b.box) - middle(a.box);
        const size = Math.max(a.size, b.size);
        const asked = Number.isFinite(a.y) && Number.isFinite(b.y) && a.y !== b.y ? Math.abs(b.y - a.y) / Math.max(a.asked, b.asked) : 1;
        if (step <= size * FAR || asked > NEAR) continue;
        const kind = beside(a, b, shapes) || ruled(a, b, shapes) ? "rows" : "torn";
        found[kind].push(`#${where}: "${words(a.el)}" and "${words(b.el)}" stand ${Math.round(step)} px apart at letters of ${Math.round(size)} px`);
      }
    }
    const boxes = texts.map((el) => ({ el, box: el.getBoundingClientRect() }));
    boxes.forEach((a, at) => boxes.slice(at + 1).forEach((b) => {
      if (over(a, b) && words(a.el) !== words(b.el)) found.over.push(`#${where}: "${words(a.el)}" lies over "${words(b.el)}"`);
    }));
  }
  return found;
}
