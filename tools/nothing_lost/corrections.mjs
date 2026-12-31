const FIELDS = ["page", "figure", "was", "now", "reason"];
const SHAPE_FIELDS = { redrawn: ["page", "redrawn", "reason"], moved: ["page", "moved", "reason"] };
const COVER_FIELDS = ["page", "covered", "by", "reason"];
const MOVED_WORDS = 20;

const SAID_FIELDS = ["page", "said", "by", "was", "now", "reason"];

export function saidFor(list, name) {
  const said = list.filter((one) => "said" in one);
  for (const one of said) {
    for (const field of SAID_FIELDS) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`a corrected answer names no ${field}: ${JSON.stringify(one)}`);
    if (Object.keys(one).length !== SAID_FIELDS.length) throw new Error(`a corrected answer names only ${SAID_FIELDS.join(", ")}: ${JSON.stringify(one)}`);
  }
  return said.filter((one) => one.page === name);
}

export function saidRight(uses, now, said) {
  const right = uses.map((one) => ({ ...one }));
  const faults = said.flatMap((one) => {
    const name = `${one.said}: button ${one.by}`;
    const [old, fresh] = [right, now].map((list) => list.filter((use) => use.name === name));
    if (old.length !== 1 || fresh.length !== 1 || (old[0].words ?? "").split(one.was).length !== 2 || !(fresh[0].words ?? "").includes(one.now)) return [`${name}: "${one.was}" to "${one.now}" is not what that button says on main and here`];
    old[0].words = old[0].words.replace(one.was, () => one.now);
    return [];
  });
  return { uses: right, faults };
}

const REPLACED_FIELDS = ["page", "replaced", "by", "told", "reason"];

export function replacedFor(list, name) {
  const replaced = list.filter((one) => "replaced" in one);
  for (const one of replaced) {
    for (const field of REPLACED_FIELDS) if (field !== "told" && (typeof one[field] !== "string" || !one[field].trim())) throw new Error(`a replaced figure names no ${field}: ${JSON.stringify(one)}`);
    if (!Array.isArray(one.told) || !one.told.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((words) => typeof words === "string" && words.trim()))) throw new Error(`a replaced figure names no told: ${JSON.stringify(one)}`);
    if (Object.keys(one).length !== REPLACED_FIELDS.length) throw new Error(`a replaced figure names only ${REPLACED_FIELDS.join(", ")}: ${JSON.stringify(one)}`);
    if (Math.min(one.replaced.length, one.by.length) < MOVED_WORDS) throw new Error(`a replaced figure is named by its first ${MOVED_WORDS} letters or more: ${JSON.stringify(one)}`);
  }
  return replaced.filter((one) => one.page === name);
}

export function replacedIn(root, replaced, side) {
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  return replaced.map((one) => {
    const found = [...root.querySelectorAll("figure")].filter((el) => flat(el.textContent).startsWith(one[side === "was" ? "replaced" : "by"]));
    return found.length === 1 ? found[0] : null;
  });
}

const FILLED_FIELDS = ["page", "filled", "was", "reason"];

export function filledFor(list, name) {
  const filled = list.filter((one) => "filled" in one);
  for (const one of filled) {
    for (const field of FILLED_FIELDS) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`filled cells name no ${field}: ${JSON.stringify(one)}`);
    if (Object.keys(one).length !== FILLED_FIELDS.length) throw new Error(`filled cells name only ${FILLED_FIELDS.join(", ")}: ${JSON.stringify(one)}`);
  }
  return filled.filter((one) => one.page === name);
}

export function filledIn(root, filled, side) {
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  return filled.map((one) => {
    const figure = [...root.querySelectorAll("figure[id]")].find((el) => el.id === one.filled);
    const cells = figure ? [...figure.querySelectorAll("td")] : [];
    const shows = (link) => Boolean([...root.querySelectorAll("figure[id]")].find((el) => el !== figure && `#${el.id}` === link.getAttribute("href"))?.querySelector("[data-src-line]"));
    const cited = (cell) => Boolean(cell.querySelector("button.kcite")) || [...cell.querySelectorAll("a[data-fig-ref]")].some(shows);
    const states = cells.map((cell) => (flat(cell.textContent) === one.was ? "empty" : flat(cell.textContent) && cited(cell) ? "cited" : "other"));
    if (side === "was") cells.forEach((cell, at) => states[at] === "empty" && cell.replaceChildren());
    return states;
  });
}

export function filledFaults(filled, onMain, onPage) {
  return filled.flatMap((one, at) => {
    const [main, page] = [onMain[at], onPage[at]];
    const empty = main.flatMap((state, cell) => (state === "empty" ? [cell] : []));
    if (main.length && !empty.length && !page.includes("empty")) return [];
    const right = empty.length > 0 && main.length === page.length && !page.includes("empty") && empty.every((cell) => page[cell] === "cited");
    return right ? [] : [`filled ${one.filled}: "${one.was}" stands in ${empty.length} of ${main.length} cells on main, and ${empty.filter((cell) => page[cell] === "cited").length} of them hold cited words now, in ${page.length} cells`];
  });
}

const FREED_FIELDS = ["page", "freed", "reason"];

export function freedFor(list, name) {
  const freed = list.filter((one) => "freed" in one);
  for (const one of freed) {
    for (const field of FREED_FIELDS) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`source marks that stay open name no ${field}: ${JSON.stringify(one)}`);
    if (Object.keys(one).length !== FREED_FIELDS.length) throw new Error(`source marks that stay open name only ${FREED_FIELDS.join(", ")}: ${JSON.stringify(one)}`);
  }
  return freed.filter((one) => one.page === name);
}

export function coversFor(list, name) {
  const covers = list.filter((one) => "covered" in one);
  for (const one of covers) {
    for (const field of COVER_FIELDS) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`a covered answer names no ${field}: ${JSON.stringify(one)}`);
    if (Object.keys(one).length !== COVER_FIELDS.length) throw new Error(`a covered answer names only ${COVER_FIELDS.join(", ")}: ${JSON.stringify(one)}`);
  }
  return covers.filter((one) => one.page === name);
}

export function uncoveredIn(root, covers) {
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  return covers.map((one) => {
    const figure = [...root.querySelectorAll("[id]")].find((el) => el.id === one.covered);
    const button = figure && [...figure.querySelectorAll("button")].find((el) => flat(el.textContent) === one.by && el.checkVisibility());
    if (!button) return false;
    button.setAttribute("data-kv-uncovers", "");
    button.click();
    return true;
  });
}

export function shapesFor(list, name) {
  const shapes = list.filter((one) => "redrawn" in one || "moved" in one);
  for (const one of shapes) {
    const fields = SHAPE_FIELDS["redrawn" in one ? "redrawn" : "moved"];
    for (const field of fields) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`a changed shape names no ${field}: ${JSON.stringify(one)}`);
    if (Object.keys(one).length !== fields.length) throw new Error(`a changed shape names only ${fields.join(", ")}: ${JSON.stringify(one)}`);
    if (one.moved && !one.moved.startsWith("#") && one.moved.length < MOVED_WORDS) throw new Error(`a moved block is named by its #id or by its first ${MOVED_WORDS} letters or more: ${JSON.stringify(one)}`);
  }
  return shapes.filter((one) => one.page === name);
}

export function shapedIn(root, shapes) {
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const byId = (id) => [...root.querySelectorAll("[id]")].find((el) => el.id === id);
  return shapes.map((one) => {
    if (one.redrawn) return byId(one.redrawn) ?? null;
    if (one.moved.startsWith("#")) return byId(one.moved.slice(1)) ?? null;
    return [...root.querySelectorAll("p, li, blockquote, h2, h3, h4, dl, table, aside, figure")].filter((el) => flat(el.textContent).startsWith(one.moved)).at(-1) ?? null;
  });
}

export function shapeFaults(shapes, onMain, onPage) {
  return shapes.flatMap((one, at) => (onMain[at] && onPage[at] ? [] : [`${one.redrawn ? "redrawn" : "moved"} ${one.redrawn ?? one.moved}: stands ${onMain[at] ? "on main" : "not on main"} and ${onPage[at] ? "on this page" : "not on this page"}`]));
}

export function correctionsFor(every, name) {
  const list = every.filter((one) => !("redrawn" in one || "moved" in one || "covered" in one || "said" in one || "freed" in one || "replaced" in one || "filled" in one));
  for (const one of list) for (const field of FIELDS) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`a correction names no ${field}: ${JSON.stringify(one)}`);
  for (const one of list) if ("others" in one && !(Array.isArray(one.others) && one.others.length === 2 && one.others.every((count) => Number.isInteger(count) && count >= 0) && !one.reason.includes(one.now))) throw new Error(`a correction says how many of the same words stand before and after its own, and its reason does not repeat them: ${JSON.stringify(one)}`);
  for (const one of list) if (one.was === one.now) throw new Error(`a correction changes nothing: ${JSON.stringify(one)}`);
  return list.filter((one) => one.page === name);
}

export function correctedIn(scope, list, side) {
  const others = (one) => (one.others ?? []).reduce((sum, count) => sum + count, 0);
  const placed = list.map((one) => {
    const root = [...scope.querySelectorAll("figure[id], section[id]")].find((figure) => figure.id === one.figure);
    if (!root) return { was: 0, now: 0, named: 1 };
    root.normalize();
    const walker = root.ownerDocument.createTreeWalker(root, 4);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const times = (text) => nodes.reduce((sum, node) => sum + node.data.split(text).length - 1, 0);
    return { nodes, was: times(one.was), now: times(one.now), named: list.filter((other) => other.figure === one.figure && other.was === one.was && other.now === one.now).length };
  });
  list.forEach((one, at) => {
    const { nodes, named } = placed[at];
    if (!nodes || (placed[at][side] !== named && !(side === "now" && placed[at].now === named + others(one)))) return;
    const before = side === "now" && placed[at].now > named ? one.others[0] : 0;
    const node = nodes.filter((held) => held.data.includes(one[side]))[before];
    if (node) node.data = node.data.replace(one[side], () => `[corrected: ${one.reason}]`);
  });
  return placed.map(({ was, now, named }) => ({ was, now, named }));
}

export function sortedCorrections(list, onMain, onPage) {
  const [made, idle, faults] = [[], [], []];
  const others = (one) => (one.others ?? []).reduce((sum, count) => sum + count, 0);
  list.forEach((one, at) => {
    const [main, page] = [onMain[at], onPage[at]];
    const named = `${one.figure}: "${one.was}" to "${one.now}"`;
    if (main.was === main.named && page.now === page.named + others(one)) made.push(one);
    else if (main.was === main.named && page.was === page.named) idle.push(`${named}: not made on this page yet`);
    else if (main.now === main.named && page.now === page.named) idle.push(`${named}: main has it, take it out of the list`);
    else faults.push(`${named}: the old text stands ${main.was} times in that figure on main and the new text ${page.now} times now, not ${main.named + others(one)}`);
  });
  return { made, idle, faults };
}
