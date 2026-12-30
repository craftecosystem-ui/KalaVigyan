export function servedItems(given) {
  const { html, corrections = [], side = "was" } = typeof given === "string" ? { html: given } : given;
  const page = new DOMParser().parseFromString(html, "text/html");
  const root = page.querySelector("main");
  if (!root) throw new Error("no main");
  const names = window.kvNamesOf(page);
  const [quotes, tallies] = [names.quotes(), names.tallies()];
  names.rewritten(root);
  const corrected = corrections.length ? window.kvCorrectedIn(root, corrections, side) : [];
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const hash = (text) => {
    let sum = 5381;
    for (let at = 0; at < text.length; at += 1) sum = ((sum << 5) + sum + text.charCodeAt(at)) >>> 0;
    return sum.toString(36);
  };
  const markup = (el) => {
    const copy = el.cloneNode(true);
    for (const added of copy.querySelectorAll("[data-drawing]")) added.remove();
    const walker = page.createTreeWalker(copy, 128);
    const notes = [];
    while (walker.nextNode()) notes.push(walker.currentNode);
    for (const note of notes) note.remove();
    for (const img of [copy, ...copy.querySelectorAll("[sizes]")]) img.removeAttribute("sizes");
    copy.normalize();
    return flat(copy.outerHTML);
  };
  const items = [];
  const figures = [];
  const visit = (node) => {
    if (node.nodeType === 3) {
      const text = flat(node.data);
      if (text) items.push(`text | ${text}`);
      return;
    }
    if (node.nodeType !== 1 || node.matches("style, template, [data-drawing]")) return;
    const name = node.localName;
    if (name === "script") {
      items.push(`script | ${node.getAttribute("src") ?? hash(node.textContent)}`);
      return;
    }
    if (name === "figure" || node.hasAttribute("data-component")) figures.push({ id: node.id || node.getAttribute("data-component") || "", name: flat((node.querySelector(".chart-title, h2, h3, h4, figcaption") ?? node).textContent).slice(0, 70), mark: hash(markup(node)) });
    if (name === "img" || name === "source" || name === "video" || name === "audio" || name === "iframe") items.push(`${name} | ${node.getAttribute("src") ?? ""} ${node.getAttribute("srcset") ?? ""} | ${node.getAttribute("alt") ?? node.getAttribute("title") ?? ""}`);
    if (name === "a") items.push(`link | ${node.getAttribute("href") ?? ""}`);
    if (node.matches("button, input, select, textarea, summary, [role=button], [role=tab], [role=slider]")) items.push(`control | ${name} ${node.getAttribute("type") ?? ""} ${node.id} | ${node.getAttribute("aria-label") ?? flat(node.textContent)}`);
    if (node.hasAttribute("data-src") || node.hasAttribute("data-facts")) items.push(`facts | ${node.getAttribute("data-src") ?? node.getAttribute("data-facts")}`);
    if (name === "svg") {
      items.push(`drawing | ${node.getAttribute("aria-label") ?? node.getAttribute("class") ?? ""} | ${hash(markup(node))}`);
      for (const text of node.querySelectorAll("text, title, desc")) if (flat(text.textContent)) items.push(`text | ${flat(text.textContent)}`);
      return;
    }
    for (const child of node.childNodes) visit(child);
  };
  root.normalize();
  visit(root);
  return { items, figures, quotes, tallies, corrected };
}

export function installEyes({ known: before, corrections = [], side = "was" } = {}) {
  const root = document.querySelector("main");
  const known = before && new Set(before.ids);
  const knownSources = before && new Set(before.sources);
  const knownCredits = before && new Set(before.credits);
  const names = window.kvNamesOf(document);
  const newSource = (el) => {
    const row = el.closest(".kv-src-li")?.querySelector(".src[data-g]");
    return Boolean(knownSources && row && !knownSources.has(names.sourceOf(row.getAttribute("data-g"))));
  };
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const added = (el) => Boolean(el.closest("[data-drawing], [data-kvm-part]")) || newSource(el) || newCredit(el) || Boolean(known && el.closest("figure[id]") && !known.has(el.closest("figure[id]").id));
  const newCredit = (el) => {
    const line = el.closest("#kv-credit-list > *");
    return Boolean(knownCredits && line && !knownCredits.has(flat(line.textContent)));
  };
  const shown = (el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const all = (selector) => [...root.querySelectorAll(selector)].filter((el) => !added(el));
  const words = (el) => {
    const copy = document.createElement("div");
    copy.append(el.cloneNode(true));
    for (const part of copy.querySelectorAll("[data-drawing], [data-kvm-part], script, style")) part.remove();
    for (const row of copy.querySelectorAll(".kv-src-li")) if (newSource(row)) row.remove();
    for (const line of [...copy.querySelectorAll("#kv-credit-list > *")]) if (newCredit(line)) line.remove();
    for (const svg of copy.querySelectorAll("svg")) svg.replaceWith([...svg.querySelectorAll("text")].map((part) => flat(part.textContent)).sort().join(" "));
    if (known) for (const figure of copy.querySelectorAll("figure[id]")) if (!known.has(figure.id)) figure.remove();
    names.rewritten(copy);
    window.kvCorrectedIn(copy, corrections, side);
    return flat(copy.textContent);
  };
  const called = (el) => {
    const copy = document.createElement("div");
    copy.append(el.cloneNode(true));
    const named = names.rewritten(copy).firstElementChild;
    const said = flat(named.getAttribute("aria-label") || named.getAttribute("alt") || named.textContent || el.getAttribute("class") || "");
    const corrected = corrections.filter((one) => el.closest(`[id="${one.figure}"]`)).reduce((text, one) => text.replace(one[side], () => `[corrected: ${one.reason}]`), said);
    return `${el.localName}${el.id ? `#${el.id}` : ""} ${corrected.slice(0, 90)}`;
  };
  const CONTROLS = "button:not(.kcite, .kcite *), summary, select, input:not([type=hidden]), [role=button]:not(.kcite, .kcite *), [role=tab], [role=slider]";
  const listed = (el) => (el.matches(".kv-sources .src[data-g]") ? names.sourceOf(el.getAttribute("data-g")) : undefined);
  const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const found = [...new Set(all(CONTROLS))];
  const controls = [...found.filter((el) => !listed(el)), ...found.filter(listed).sort((a, b) => byName(listed(a), listed(b)))];
  const place = (el) => el.closest("figure, [data-component], section, .bx") ?? root;
  const state = (el) => {
    const room = place(el);
    const marks = [...room.querySelectorAll("[aria-pressed], [aria-selected], [aria-expanded], [aria-current], [aria-checked], [aria-valuenow], [hidden], [open], input, select")]
      .filter((part) => !added(part))
      .map((part) => [listed(part) ?? "", part])
      .sort(([a], [b]) => byName(a, b))
      .map(([, part]) => ["aria-pressed", "aria-selected", "aria-expanded", "aria-current", "aria-checked", "aria-valuenow", "hidden", "open"].map((name) => part.getAttribute(name) ?? "-").join("") + (part.value ?? ""));
    return { words: words(room), lit: [...room.textContent.matchAll(/lights (\d+) sentence/g)].map((said) => Number(said[1])), marks: marks.join(" "), overlays: document.querySelectorAll("dialog[open], [role=dialog]:not([hidden])").length };
  };
  window.kvEyes = {
    known: () => ({ ids: [...root.querySelectorAll("figure[id]")].map((el) => el.id), sources: names.sourceIds(), credits: [...root.querySelectorAll("#kv-credit-list > *")].map((line) => flat(line.textContent)) }),
    seen: () => all("figure, img, svg, video, canvas, table, iframe, button, input, select, summary, a[href], p, li, h1, h2, h3, h4, dt, dd").filter((el) => !el.closest("svg svg") && (!/^(p|li|h\d|dt|dd)$/.test(el.localName) || flat(el.textContent))).map((el) => ({ name: called(el), shown: shown(el) })),
    count: () => controls.length,
    near: (at) => controls[at].isConnected && controls[at].scrollIntoView({ block: "center", behavior: "instant" }),
    use: (at) => {
      const el = controls[at];
      if (!el.isConnected) return { name: "gone", skipped: true };
      const name = called(el);
      if (!shown(el) || el.disabled) return { name, skipped: true };
      el.scrollIntoView({ block: "center", behavior: "instant" });
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      const reached = Boolean(top && (el.contains(top) || top.contains(el) || top.closest("label")?.control === el));
      if (el.localName === "select") {
        el.selectedIndex = el.options.length - 1;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (el.localName === "input" && !/^(button|checkbox|radio)$/.test(el.type)) {
        if (el.type !== "range") return { name, reached, skipped: true };
        el.value = el.max || "100";
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else el.click();
      return { name, reached };
    },
    after: (at) => (controls[at].isConnected ? state(controls[at]) : { words: "", lit: [], marks: "gone", overlays: 0 })
  };
}
