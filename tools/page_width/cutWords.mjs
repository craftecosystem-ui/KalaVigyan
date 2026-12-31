export function cutWords() {
  const absent = ["Newsreader", "IBM Plex Sans"].filter((name) => ![...document.fonts].some((face) => face.family.replace(/["']/g, "") === name && face.status === "loaded"));
  if (absent.length > 0) throw new Error(`the page stands in a substitute: ${absent.join(", ")} did not load`);
  const main = document.querySelector("main");
  const kept = main?.style.overflowX ?? "";
  if (main) main.style.overflowX = "visible";
  const root = document.documentElement;
  const width = root.clientWidth;
  const styles = new Map();
  const styleOf = (element) => styles.get(element) ?? styles.set(element, getComputedStyle(element)).get(element);
  const boxes = new Map();
  const innerOf = (element) => {
    if (boxes.has(element)) return boxes.get(element);
    const box = element.getBoundingClientRect();
    const style = styleOf(element);
    const scale = element.offsetWidth ? box.width / element.offsetWidth : 1;
    const inner = { left: box.left + parseFloat(style.borderLeftWidth) * scale, right: box.right - parseFloat(style.borderRightWidth) * scale, width: box.width, height: box.height };
    boxes.set(element, inner);
    return inner;
  };
  const named = (element) => `${element.localName}${element.id ? `#${element.id}` : ""}${element.getAttribute("class") ? `.${element.getAttribute("class").trim().split(/\s+/).join(".")}` : ""}`;
  const found = new Map();
  const look = (element, box, words) => {
    let { left, right } = box;
    if (right - left < 0.5 || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
    const cuts = [];
    let floating = false;
    for (let around = element; around && around !== document.body; around = around.parentElement) {
      const style = styleOf(around);
      if (style.position === "fixed") floating = true;
      const holds = around !== element || words;
      const shape = around.localName === "svg" ? !around.parentElement?.closest("svg") : !(around instanceof SVGElement);
      if (!holds || !shape || style.overflowX === "visible") continue;
      const inner = innerOf(around);
      if (inner.width <= 2 || inner.height <= 2 || ((style.clip !== "auto" || style.clipPath === "inset(50%)") && style.position === "absolute")) return;
      if (style.overflowX === "auto" || style.overflowX === "scroll") {
        [left, right] = [inner.left, inner.right];
        continue;
      }
      if (style.textOverflow === "ellipsis") return;
      if (around.matches("svg.geo") && (left >= inner.right || right <= inner.left)) return;
      const spare = style.overflowX === "clip" ? parseFloat(style.overflowClipMargin) || 0 : 0;
      cuts.push([Math.max(right - inner.right, inner.left - left) - spare, `inside ${named(around)}`]);
    }
    if (!floating || (right > 0 && left < width)) cuts.push([Math.max(right - width, -left), "at the window's edge"]);
    const [most, where] = cuts.reduce((worst, cut) => (cut[0] > worst[0] ? cut : worst), [0, ""]);
    if (most <= 1) return;
    const figure = element.closest("figure[id], section[id], [id]");
    const key = `${figure?.id} ${where}`;
    const before = found.get(key);
    if (!before || before.by < most) found.set(key, { by: Math.round(most), in: figure?.id ?? "", part: named(element), words: (words || element.getAttribute("aria-label") || element.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60), where });
  };
  const over = root.scrollWidth - width;
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    const node = texts.currentNode;
    const holder = node.parentElement;
    if (!node.data.trim() || !holder || /^(script|style|title|desc|option|noscript|template)$/i.test(holder.localName)) continue;
    if (holder instanceof SVGElement) {
      look(holder, holder.getBoundingClientRect(), node.data);
      continue;
    }
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) look(holder, box, node.data);
  }
  for (const control of document.body.querySelectorAll("button, input, select, textarea, summary, a[href]")) for (const box of control.getClientRects()) look(control, box, "");
  if (main) main.style.overflowX = kept;
  return { over, cut: [...found.values()].sort((one, other) => other.by - one.by) };
}
