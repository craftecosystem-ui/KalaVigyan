export function splitText() {
  const root = document.documentElement;
  const range = document.createRange();
  const found = [];
  for (const block of document.querySelectorAll(".kv-fig :is(p, li, h3, h4)")) {
    if (!block.checkVisibility() || block.querySelector("p, li")) continue;
    let held = block.parentElement;
    while (held && held.matches(".kv-fig *") && getComputedStyle(held).columnCount === "auto" && getComputedStyle(held).columnWidth === "auto") held = held.parentElement;
    if (!held?.matches(".kv-fig *") || !held.querySelector(":scope > :is(.fig-drawing, svg, canvas, figure)")) continue;
    range.selectNodeContents(block);
    const lines = [...range.getClientRects()].filter((line) => line.width > 1 && line.height > 1);
    if (lines.length < 2) continue;
    const first = lines[0];
    const jump = lines.find((line) => line.top < first.top - first.height && Math.abs(line.left - first.left) > root.clientWidth * 0.1);
    if (jump) found.push({ in: block.closest(".kv-fig[id]")?.id ?? "", words: block.textContent.trim().replace(/\s+/g, " ").slice(0, 60) });
  }
  return found;
}
