export function pageFigures() {
  return [...document.querySelectorAll("figure")].filter((figure) => !figure.parentElement?.closest("figure")).length;
}

export function pageChapters() {
  const railed = [...document.querySelectorAll('nav.kv-rail a[href^="#"]')].map((link) => ({ id: decodeURIComponent(link.getAttribute("href").slice(1)), title: link.textContent.trim() }));
  const sections = [...document.querySelectorAll("section.chapter[id], main > section[id]")].map((section) => ({ id: section.id, title: section.querySelector("h1, h2")?.textContent.trim() ?? section.id }));
  const seen = new Set();
  const chapters = (railed.length > 0 ? railed : sections).filter((chapter) => chapter.id && document.getElementById(chapter.id) && !seen.has(chapter.id) && seen.add(chapter.id));
  if (chapters.length > 0) return chapters;
  if (!document.body.id) document.body.id = "review-whole-page";
  return [{ id: document.body.id, title: document.title || "The page" }];
}

export function pageCitations() {
  const block = document.getElementById("kv-cites");
  let cites = null;
  try {
    cites = block ? JSON.parse(block.textContent || "") : null;
  } catch {
    cites = null;
  }
  const buttons = [...document.querySelectorAll("button.kcite")];
  const sentences = [...document.querySelectorAll("span.s")];
  const counted = { cited: buttons.length, sentences: sentences.length, uncited: sentences.filter((sentence) => !sentence.querySelector("button.kcite")).length, sources: 0 };
  if (!cites || typeof cites.s !== "object" || typeof cites.c !== "object" || !cites.s || !cites.c) return { ...counted, unresolved: ["the page has no readable kv-cites block of sources (s) and cited quotes (c)"] };
  const unresolved = new Set();
  for (const button of buttons) {
    const key = button.dataset.c ?? "";
    const quoted = Array.isArray(cites.c[key]) ? cites.c[key] : null;
    const groups = [...(button.dataset.g ?? "").split(/\s+/).filter(Boolean), ...(quoted ?? []).map((entry) => (Array.isArray(entry) ? entry[0] : null))];
    if (quoted === null) unresolved.add(`citation ${key || "without data-c"} has no quote in kv-cites`);
    if (groups.length === 0) unresolved.add(`citation ${key || "without data-c"} names no source`);
    for (const group of groups) if (!Object.hasOwn(cites.s, String(group))) unresolved.add(`citation ${key} names source ${group}, which is not on the page`);
  }
  return { ...counted, sources: Object.keys(cites.s).length, unresolved: [...unresolved] };
}

export function chapterBox(id) {
  const element = document.getElementById(id);
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return { top: box.top + window.scrollY, height: box.height, width: document.documentElement.clientWidth };
}

export function pageOverflow() {
  const main = document.querySelector("main");
  const clip = main ? main.style.overflowX : "";
  if (main) main.style.overflowX = "visible";
  const root = document.documentElement;
  const width = root.clientWidth;
  const scrollWidth = Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0);
  if (scrollWidth <= width) {
    if (main) main.style.overflowX = clip;
    return null;
  }
  const clipped = (element) => {
    for (let at = element.parentElement; at && at !== document.body; at = at.parentElement) if (getComputedStyle(at).overflowX !== "visible") return true;
    return false;
  };
  const named = (element) => `${element.localName}${element.id ? `#${element.id}` : ""}${typeof element.className === "string" && element.className.trim() ? `.${element.className.trim().split(/\s+/).join(".")}` : ""}`;
  const offenders = [];
  for (const element of document.body.querySelectorAll("*")) {
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.right <= width + 1 || clipped(element)) continue;
    offenders.push(`${named(element)} reaches ${Math.round(box.right)} px`);
    if (offenders.length === 12) break;
  }
  if (!offenders.length && scrollWidth > width + 1) {
    const wide = () => document.documentElement.scrollWidth;
    const guilty = (parent, depth) => {
      for (const child of [...parent.children]) {
        const before = child.style.display;
        child.style.display = "none";
        const fixed = wide() <= width + 1;
        child.style.display = before;
        if (fixed) {
          offenders.push(`${named(child)}: hiding it brings the page to ${width} px`);
          if (depth < 8 && child.children.length) guilty(child, depth + 1);
          return true;
        }
      }
      return false;
    };
    if (!guilty(document.body, 0)) offenders.push(`no single element restores ${width} px`);
  }
  if (main) main.style.overflowX = clip;
  return { width, scrollWidth, offenders };
}
