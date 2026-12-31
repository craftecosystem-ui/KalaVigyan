export function servedItems(given) {
  const { html, corrections = [], shapes = [], replaced = [], filled = [], side = "was" } = typeof given === "string" ? { html: given } : given;
  const page = new DOMParser().parseFromString(html, "text/html");
  const root = page.querySelector("main");
  if (!root) throw new Error("no main");
  const cells = window.kvFilledIn ? window.kvFilledIn(root, filled, side) : [];
  const names = window.kvNamesOf(page);
  const [quotes, tallies] = [names.quotes(), names.tallies()];
  const shaped = window.kvShapedIn ? window.kvShapedIn(root, shapes) : [];
  const swapped = new Map((window.kvReplacedIn ? window.kvReplacedIn(root, replaced, side) : []).map((el, at) => [el ?? at, null]));
  const redrawn = new Set(shaped.filter((el, at) => el && shapes[at].redrawn));
  const moved = new Map(shaped.flatMap((el, at) => (el && shapes[at].moved ? [[el, []]] : [])));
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
  let items = [];
  const open = [];
  const put = (...found) => {
    items.push(...found);
    for (const figure of open) figure.items.push(...found);
  };
  const figures = [];
  const apart = (node, keep) => {
    const before = items;
    items = [];
    visited(node);
    const own = items;
    items = before;
    keep(own);
  };
  const visit = (node) => {
    const within = open.length;
    entered(node);
    open.length = within;
  };
  const entered = (node) => {
    if (swapped.has(node)) apart(node, (own) => swapped.set(node, own));
    else if (moved.has(node)) apart(node, (own) => moved.get(node).push(...own));
    else visited(node);
  };
  const notes = new Set();
  const drawnWords = new Map();
  const isRedrawn = (node) => [...redrawn].some((figure) => figure.contains(node));
  const visited = (node) => {
    if (node.nodeType === 3) {
      const text = flat(node.data);
      if (text) put(`text | ${text}`);
      return;
    }
    if (node.nodeType !== 1 || node.matches("style, template, [data-drawing]")) return;
    if (node.hasAttribute("data-notes")) {
      for (const note of node.children) notes.add(`source beside a passage | ${flat(note.textContent)}`);
      return;
    }
    const name = node.localName;
    if (name === "script") {
      if (node.id === "kv-cites") put(...Object.values(JSON.parse(node.textContent || "{}").s ?? {}).map(([, ...row]) => `source row | ${JSON.stringify(row)}`));
      else put(`script | ${node.getAttribute("src") ?? hash(node.textContent)}`);
      return;
    }
    if (name === "figure" || node.hasAttribute("data-component")) {
      figures.push({ id: node.id || node.getAttribute("data-component") || "", name: flat((node.querySelector(".chart-title, h2, h3, h4, figcaption") ?? node).textContent).slice(0, 70), mark: isRedrawn(node) ? "redrawn" : hash(markup(node)), replaced: [...swapped.keys()].some((one) => typeof one === "object" && one.contains(node)), items: [] });
      open.push(figures.at(-1));
    }
    if (name === "img" || name === "source" || name === "video" || name === "audio" || name === "iframe") put(`${name} | ${node.getAttribute("src") ?? ""} ${node.getAttribute("srcset") ?? ""} | ${node.getAttribute("alt") ?? node.getAttribute("title") ?? ""}`);
    if (node.matches(".kcite")) {
      for (const [said, held] of [["mark", flat(node.textContent)], ["mark says", (node.getAttribute("aria-label") ?? "").replace(/^Sources? /, "")], ["mark leads to", node.getAttribute("data-g") ?? ""]]) for (const source of held.split(" + ").filter(Boolean)) put(`${said} | ${source}`);
      return;
    }
    if (name === "a") put(`link | ${node.getAttribute("href") ?? ""}`);
    if (node.matches("button, input, select, textarea, summary, [role=button], [role=tab], [role=slider]")) put(`control | ${name} ${node.getAttribute("type") ?? ""} ${node.id} | ${node.getAttribute("aria-label") ?? flat(node.textContent)}`);
    if (node.hasAttribute("data-src") || node.hasAttribute("data-facts")) put(...(node.getAttribute("data-src") ?? node.getAttribute("data-facts")).split(/\s+/).filter(Boolean).map((fact) => `fact | ${fact}`));
    if (name === "svg" && isRedrawn(node)) {
      const words = [...node.querySelectorAll("text")].filter((text) => !text.parentElement.closest("text")).flatMap((text) => flat([...text.childNodes].map((part) => part.textContent).join(" ")).split(" "));
      const figure = [...redrawn].find((held) => held.contains(node));
      drawnWords.set(figure, [...(drawnWords.get(figure) ?? []), ...words.filter(Boolean)]);
      return;
    }
    if (name === "svg") {
      put(`drawing | ${node.getAttribute("aria-label") ?? node.getAttribute("class") ?? ""} | ${hash(markup(node))}`);
      for (const text of node.querySelectorAll("text, title, desc")) if (flat(text.textContent)) put(`text | ${flat(text.textContent)}`);
      return;
    }
    for (const child of node.childNodes) visit(child);
  };
  root.normalize();
  visit(root);
  for (const figure of redrawn) if (figure) items.push(...(drawnWords.get(figure) ?? []).sort().map((word) => `drawn word | ${word}`));
  items.push(...[...moved.values()].flat(), ...[...notes].sort());
  return { items, figures: figures.filter((figure) => !figure.replaced), quotes, tallies, corrected, shaped: shaped.map(Boolean), swapped: [...swapped.values()], cells };
}

export function installEyes({ known: before, corrections = [], shapes = [], replaced = [], freed = [], filled = [], side = "was" } = {}) {
  const free = side === "was" ? new Set(freed.map((one) => one.freed)) : new Set();
  const markOf = (part, name) => (name === "hidden" && part.matches("button.kcite") && free.has(part.closest("figure[id]")?.id) ? null : part.getAttribute(name));
  const root = document.querySelector("main");
  window.kvFilledIn?.(root, filled, side);
  (window.kvShapedIn ? window.kvShapedIn(root, shapes) : []).forEach((el, at) => el?.setAttribute(shapes[at].redrawn ? "data-kv-redrawn" : "data-kv-moved", ""));
  for (const el of window.kvReplacedIn ? window.kvReplacedIn(root, replaced, side) : []) el?.setAttribute("data-kv-replaced", "");
  const known = before && new Set(before.ids);
  const knownSources = before && new Set(before.sources);
  const knownCredits = before && new Set(before.credits);
  const names = window.kvNamesOf(document);
  const newSource = (el) => {
    const row = el.closest(".kv-src-li")?.querySelector(".src[data-g]");
    return Boolean(knownSources && row && !knownSources.has(names.sourceOf(row.getAttribute("data-g"))));
  };
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const added = (el) => Boolean(el.closest("[data-drawing], [data-kv-replaced]")) || newSource(el) || newCredit(el) || Boolean(known && el.closest("figure[id]") && !known.has(el.closest("figure[id]").id));
  const newCredit = (el) => {
    const line = el.closest("#kv-credit-list > *");
    return Boolean(knownCredits && line && !knownCredits.has(flat(line.textContent)));
  };
  const shown = (el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const all = (selector) => {
    const found = [...root.querySelectorAll(selector)].filter((el) => !added(el) && !el.closest("[data-kv-uncovers]") && !el.closest("[data-kv-redrawn] svg:not([role=button], [role=slider])"));
    return [...found.filter((el) => !el.closest("[data-kv-moved]")), ...found.filter((el) => el.closest("[data-kv-moved]"))];
  };
  const dayOfReading = (said) => said.replace(/Accessed \d{1,2} [A-Z][a-z]+ \d{4}/g, "Accessed on the day of reading").replace(/urldate = \{\d{4}-\d{2}-\d{2}\}/g, "urldate = {the day of reading}");
  const WHOLE = 20;
  const fitting = (el) => corrections.filter((one) => {
    const chapter = el.parentElement?.closest(`[id="${one.figure}"]`);
    if (!chapter || Math.min(one.was.length, one.now.length) > WHOLE) return true;
    const walker = document.createTreeWalker(chapter, 4);
    const nodes = [];
    while (walker.nextNode()) for (let times = walker.currentNode.data.split(one[side]).length - 1; times > 0; times -= 1) nodes.push(walker.currentNode);
    const named = corrections.filter((other) => other.figure === one.figure && other.was === one.was && other.now === one.now).length;
    const [before, after] = side === "now" ? (one.others ?? [0, 0]) : [0, 0];
    return nodes.length === named + before + after && nodes.slice(before, before + named).every((node) => el.contains(node));
  });
  const words = (el) => {
    const copy = document.createElement("div");
    copy.append(el.cloneNode(true));
    for (const part of copy.querySelectorAll("[data-drawing], [data-kv-replaced], script, style")) part.remove();
    for (const row of copy.querySelectorAll(".kv-src-li")) if (newSource(row)) row.remove();
    for (const line of [...copy.querySelectorAll("#kv-credit-list > *")]) if (newCredit(line)) line.remove();
    for (const svg of copy.querySelectorAll("[data-kv-redrawn] svg")) svg.remove();
    if (!el.closest("[data-notes]")) for (const list of copy.querySelectorAll("[data-notes]")) list.remove();
    if (!el.closest("[data-kv-moved]")) for (const block of copy.querySelectorAll("[data-kv-moved]")) block.remove();
    for (const svg of copy.querySelectorAll("svg")) svg.replaceWith([...svg.querySelectorAll("text")].map((part) => flat(part.textContent)).sort().join(" "));
    if (known) for (const figure of copy.querySelectorAll("figure[id]")) if (!known.has(figure.id)) figure.remove();
    names.rewritten(copy);
    let room = copy;
    for (let above = el.parentElement?.closest("figure[id], section[id]"); corrections.length && above; above = above.parentElement?.closest("figure[id], section[id]")) {
      const shell = document.createElement(above.localName);
      shell.id = above.id;
      shell.append(room);
      room = shell;
    }
    const scope = document.createElement("div");
    scope.append(room);
    const fit = fitting(el);
    const placed = window.kvCorrectedIn(scope, fit, side);
    for (const heard of copy.querySelectorAll(".kvp-status, .kvp-t")) heard.textContent = heard.textContent.replace(/\d+/g, "…");
    for (const part of copy.querySelectorAll("*")) part.after(" ");
    for (const part of copy.querySelectorAll("*")) part.prepend(" ");
    const said = flat(copy.textContent);
    const split = fit.filter((one, at) => !one.others && Math.min(one.was.length, one.now.length) > WHOLE && placed[at][side] !== placed[at].named && (el.closest(`[id="${one.figure}"]`) || el.querySelector(`[id="${one.figure}"]`)));
    return dayOfReading(split.reduce((text, one) => (text.split(flat(one[side])).length === 2 ? text.replace(flat(one[side]), () => `[corrected: ${one.reason}]`) : text), said));
  };
  const holds = (el, one) => {
    const chapter = el.closest(`[id="${one.figure}"]`);
    if (!chapter || !one.others) return Boolean(chapter);
    const walker = document.createTreeWalker(chapter, 4);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.data.includes(one[side])) nodes.push(walker.currentNode);
    const named = corrections.filter((other) => other.figure === one.figure && other.was === one.was && other.now === one.now).length;
    const before = side === "now" ? one.others[0] : 0;
    return nodes.slice(before, before + named).some((node) => el.contains(node));
  };
  const asCorrected = (el, said) => corrections.filter((one) => holds(el, one)).reduce((text, one) => text.replace(flat(one[side]), () => `[corrected: ${one.reason}]`), said);
  const called = (el) => {
    if (el.matches(".src-line")) return { name: `the sources of ${place(el).id || flat(place(el).textContent).slice(0, 40)}` };
    if (el.localName === "figure" && el.id) return { name: `figure#${el.id}` };
    const copy = document.createElement(el.parentElement?.closest("blockquote, q") ? "blockquote" : "div");
    if (el.parentElement?.hasAttribute("data-notes")) copy.setAttribute("data-notes", "");
    copy.append(el.cloneNode(true));
    const named = names.rewritten(copy).firstElementChild;
    const spoken = named.getAttribute("aria-label") || named.getAttribute("alt");
    const said = flat(spoken || named.textContent || el.getAttribute("class") || "");
    for (const part of named.querySelectorAll("*")) part.before(" ");
    for (const part of named.querySelectorAll("*")) part.after(" ");
    const apart = flat(spoken || named.textContent || el.getAttribute("class") || "");
    const kind = `${el.localName}${el.id ? `#${el.id}` : ""}`;
    return { name: `${kind} ${asCorrected(el, said).slice(0, 90)}`, full: `${kind} ${asCorrected(el, apart)}` };
  };
  const CONTROLS = "button:not(.kcite, .kcite *), summary, select, input:not([type=hidden]), [role=button]:not(.kcite, .kcite *), [role=tab], [role=slider]";
  const listed = (el) => (el.matches(".kv-sources .src[data-g]") ? names.sourceOf(el.getAttribute("data-g")) : undefined);
  const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const found = [...new Set(all(CONTROLS))];
  const controls = [...found.filter((el) => !listed(el)), ...found.filter(listed).sort((a, b) => byName(listed(a), listed(b)))];
  const place = (el) => el.closest("figure, [data-component], section, .bx") ?? root;
  const numbered = (part) => {
    const copy = document.createElement("div");
    copy.append(part.cloneNode(true));
    return names.rewritten(copy).textContent;
  };
  const state = (el) => {
    const room = place(el);
    const marks = [...room.querySelectorAll("[aria-pressed], [aria-selected], [aria-expanded], [aria-current], [aria-checked], [aria-valuenow], [hidden], [open], input, select")]
      .filter((part) => !added(part) && (room.closest("[data-kv-moved]") || !part.closest("[data-kv-moved]")))
      .map((part) => [listed(part) ?? "", part])
      .sort(([a], [b]) => byName(a, b))
      .map(([row, part]) => `${row || (part.matches(".kcite") ? "mark" : asCorrected(part, flat(part.getAttribute("aria-label") || part.id || numbered(part))).slice(0, 40))} ${["aria-pressed", "aria-selected", "aria-expanded", "aria-current", "aria-checked", "aria-valuenow", "hidden", "open"].map((name) => markOf(part, name) ?? "-").join("")}${part.value ?? ""}`);
    const heard = [...room.querySelectorAll(".kvp-status, .kvp-t")].map((part) => /(?:of |\/ )(\d+)(?::(\d+))?/.exec(part.textContent)).map((said) => (said ? (said[2] ? Number(said[1]) * 60 + Number(said[2]) : Number(said[1])) : 0));
    return { words: words(room), heard, lit: [...room.textContent.matchAll(/lights (\d+) sentence/g)].map((said) => Number(said[1])), marks, overlays: document.querySelectorAll("dialog[open], [role=dialog]:not([hidden])").length };
  };
  window.kvEyes = {
    known: () => ({ ids: [...root.querySelectorAll("figure[id]")].map((el) => el.id), sources: names.sourceIds(), credits: [...root.querySelectorAll("#kv-credit-list > *")].map((line) => flat(line.textContent)) }),
    seen: () => all("figure, img, svg, video, canvas, table, iframe, button, input, select, summary, a[href], p, li, h1, h2, h3, h4, dt, dd").filter((el) => !el.closest("svg svg, [data-notes]") && (!/^(p|li|h\d|dt|dd)$/.test(el.localName) || flat(el.textContent))).map((el) => ({ ...called(el), shown: shown(el) })),
    count: () => controls.length,
    near: (at) => controls[at].isConnected && controls[at].scrollIntoView({ block: "center", behavior: "instant" }),
    use: (at) => {
      const el = controls[at];
      if (!el.isConnected) return { name: "gone", skipped: true };
      const name = `${place(el).id ? `${place(el).id}: ` : ""}${called(el).name}`;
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
    after: (at) => (controls[at].isConnected ? state(controls[at]) : { words: "", lit: [], marks: [], overlays: 0 })
  };
}

export function openedByKit() {
  const pressed = [...document.querySelectorAll("main [data-kv-all], main .kv-fold:not([open]) > summary")].filter((el) => el.checkVisibility() && el.getBoundingClientRect().height > 0);
  for (const el of pressed) el.click();
  return pressed.length;
}
