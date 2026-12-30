export function emptyArea() {
  const CELL = 16;
  const SIDE = 15;
  const root = document.querySelector("main") ?? document.body;
  const frame = root.getBoundingClientRect();
  const top = frame.top + scrollY;
  const cols = Math.ceil(innerWidth / CELL);
  const rows = Math.ceil(frame.height / CELL);
  const ink = new Uint8Array(cols * rows);
  const paint = (box) => {
    if (box.width < 1 || box.height < 1) return;
    const x0 = Math.max(0, Math.floor(box.left / CELL));
    const x1 = Math.min(cols - 1, Math.floor((box.right - 1) / CELL));
    const y0 = Math.max(0, Math.floor((box.top + scrollY - top) / CELL));
    const y1 = Math.min(rows - 1, Math.floor((box.bottom + scrollY - top - 1) / CELL));
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) ink[y * cols + x] = 1;
  };
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  for (const el of root.querySelectorAll("img, svg, canvas, video, button, input, table, iframe")) if (!el.parentElement.closest("svg") && shown(el)) paint(el.getBoundingClientRect());
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data.trim() || !node.parentElement || node.parentElement.closest("svg, script, style, .vh") || !shown(node.parentElement)) continue;
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) paint(box);
  }
  const fits = new Uint16Array(cols * rows);
  const free = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    const at = y * cols + x;
    if (ink[at]) continue;
    fits[at] = x && y ? 1 + Math.min(fits[at - 1], fits[at - cols], fits[at - cols - 1]) : 1;
  }
  const grown = new Uint8Array(cols * rows);
  for (let x = 0; x < cols; x += 1) for (let y = 0; y < rows; y += 1) if (fits[y * cols + x] >= SIDE) for (let yy = y - SIDE + 1; yy <= y; yy += 1) grown[yy * cols + x] = 1;
  for (let y = 0; y < rows; y += 1) for (let x = cols - 1, left = 0; x >= 0; x -= 1) {
    const at = y * cols + x;
    if (grown[at]) left = SIDE;
    if (left) free[at] = 1;
    left -= left ? 1 : 0;
  }
  const label = (el) => {
    if (el.matches(".spread")) {
      const kids = [...el.children].filter((kid) => !kid.matches("style, script"));
      return kids.map((kid) => (kid.className?.baseVal ?? kid.className).trim().split(/\s+/).slice(0, 2).join(".")).join("+").replace(/\+margin\.note/, "+notes") + (kids.some((kid) => kid.querySelector(":scope > .t-h2")) ? " opener" : "");
    }
    return `${el.localName}.${(el.className?.baseVal ?? el.className ?? "").trim().split(/\s+/).join(".")}`;
  };
  const rowsOf = [...root.querySelectorAll(".spread, .kv-spread")].map((el) => ({ el, box: el.getBoundingClientRect() }));
  const seen = [];
  const cover = new Int32Array(rows).fill(-1);
  rowsOf.forEach(({ el, box }, index) => {
    const from = Math.max(0, Math.floor((box.top + scrollY - top) / CELL));
    const to = Math.min(rows - 1, Math.floor((box.bottom + scrollY - top - 1) / CELL));
    for (let y = from; y <= to; y += 1) if (cover[y] < 0) cover[y] = index;
    seen.push({ name: label(el), id: el.querySelector("figure[id]")?.id ?? el.closest("section[id]")?.id ?? "", height: Math.round(box.height), cells: 0 });
  });
  let cells = 0;
  let outside = 0;
  let sides = 0;
  const content = document.querySelector(".spread")?.getBoundingClientRect() ?? frame;
  const others = {};
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    if (!free[y * cols + x]) continue;
    cells += 1;
    if (x * CELL + 8 < content.left || x * CELL + 8 > content.right) sides += 1;
    if (cover[y] >= 0) seen[cover[y]].cells += 1;
    else outside += 1;
  }
  const mega = (n) => Math.round((n * CELL * CELL) / 1e4) / 100;
  const kinds = {};
  for (const one of seen) {
    const kind = one.name.includes("kv-fig") ? "figure" : one.name;
    kinds[kind] ??= { rows: 0, mega: 0, height: 0 };
    kinds[kind].rows += 1;
    kinds[kind].height += one.height;
    kinds[kind].mega = Math.round((kinds[kind].mega + mega(one.cells)) * 100) / 100;
  }
  for (const el of root.querySelectorAll("main > *, main > * > section, section.kv-ch > *")) {
    const box = el.getBoundingClientRect();
    if (el.querySelector(".spread") || !box.height) continue;
    const from = Math.max(0, Math.floor((box.top + scrollY - top) / CELL));
    const to = Math.min(rows - 1, Math.floor((box.bottom + scrollY - top - 1) / CELL));
    let sum = 0;
    for (let y = from; y <= to; y += 1) if (cover[y] < 0) for (let x = 0; x < cols; x += 1) sum += free[y * cols + x];
    if (sum > 400) others[`${label(el)}#${el.id}`] = mega(sum);
  }
  let columns = 0;
  const standing = [];
  for (const grid of root.querySelectorAll("*")) {
    const style = getComputedStyle(grid);
    if (style.display !== "grid" && style.display !== "flex") continue;
    const box = grid.getBoundingClientRect();
    if (box.height < 320 || box.width < 500) continue;
    for (const child of grid.children) {
      const own = child.getBoundingClientRect();
      if (own.width < 220 || own.width > box.width * 0.85 || own.height < 1) continue;
      let bottom = own.top;
      for (const el of child.querySelectorAll("img, svg, p, li, h2, h3, h4, dd, dt, button, td, video, canvas, figcaption")) {
        const rect = el.getBoundingClientRect();
        if (rect.width && rect.height) bottom = Math.max(bottom, rect.bottom);
      }
      if (["P", "IMG", "LI"].includes(child.tagName)) bottom = own.bottom;
      const next = [...grid.children].filter((other) => other !== child).map((other) => other.getBoundingClientRect()).filter((other) => other.top >= bottom - 1 && other.left < own.right && other.right > own.left);
      const end = Math.min(box.bottom, ...next.map((other) => other.top));
      if (end - bottom > 260) {
        columns += (end - bottom) * own.width;
        standing.push(`${Math.round(((end - bottom) * own.width) / 1e4) / 100} ${label(child)} < ${label(grid)} ${child.closest("figure[id], section[id]")?.id}`);
      }
    }
  }
  [...seen].map((one, index) => ({ one, index })).filter(({ one }) => one.cells).sort((a, b) => b.one.cells - a.one.cells).slice(0, 14).forEach(({ index }, at) => rowsOf[index].el.setAttribute("data-worst", at));
  return {
    page: Math.round((frame.height * innerWidth) / 1e4) / 100,
    empty: mega(cells),
    share: Math.round((cells / (cols * rows)) * 1000) / 1000,
    sides: mega(sides),
    outside: mega(outside),
    columns: Math.round(columns / 1e4) / 100,
    height: Math.round(frame.height),
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    kinds,
    standing,
    others,
    worst: seen.filter((one) => one.cells).sort((a, b) => b.cells - a.cells).slice(0, 25).map((one) => `${mega(one.cells)} ${one.height}px ${one.name} ${one.id}`)
  };
}

export function longLines() {
  const root = document.querySelector("main");
  const found = [];
  for (const el of root.querySelectorAll("p, li, dd, figcaption, blockquote, td")) {
    if (el.querySelector("p, li, dd, ul, ol, div, figure") || el.textContent.trim().length < 80) continue;
    const rows = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest("sup, .kcite, .vh, button")) continue;
      for (const word of node.data.matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const rect = range.getClientRects()[0];
        if (!rect || !rect.width) continue;
        const middle = rect.top + rect.height / 2;
        const row = rows.find((one) => Math.abs(one.middle - middle) < rect.height * 0.45 && rect.left - one.right < 28 && rect.left >= one.right - 2);
        if (row) {
          row.chars += word[0].length + 1;
          row.right = rect.right;
        } else rows.push({ middle, right: rect.right, chars: word[0].length });
      }
    }
    const most = Math.max(0, ...rows.map((row) => row.chars));
    if (most > 75) found.push(`${most} ${el.closest("figure[id], section[id]")?.id} ${el.localName}.${el.className} < ${el.parentElement.className}`);
  }
  return found;
}
