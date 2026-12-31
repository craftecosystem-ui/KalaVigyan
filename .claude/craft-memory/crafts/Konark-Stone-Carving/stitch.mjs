import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CRAFT = dirname(fileURLToPath(import.meta.url));
const SLUG = basename(CRAFT);
const REPO = resolve(CRAFT, "..", "..", "..", "..");
const FOLDER = SLUG.toLowerCase();
const PAGE = join(REPO, "frontend", "public", "monographs", FOLDER);
const SERVED = `/monographs/${FOLDER}`;
const FRAME = join(PAGE, "frame.html");
const CHAPTERS = join(PAGE, "chapters");
const FIGURES = join(PAGE, "figures");
const IMAGES = join(PAGE, "img");
const CREDITS = join(IMAGES, "credits.json");
const OUT = join(PAGE, "index.html");
const CITATIONS = join(CRAFT, "citations.json");
const TITLES = join(CRAFT, "source-titles.json");
const WORKS = join(CRAFT, "source-works.json");
const TOKENS = join(REPO, "frontend", "app", "tokens.css");
const SITE = "https://kalavigyan.vercel.app";
const USAGE = "usage: node .claude/craft-memory/crafts/<Slug>/stitch.mjs [--fetch] [--with <Slug>]... [--strict] [--site <origin>]";

const CHAPTER_FILE = /^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.html$/;
const SLOTS = ["masthead-picture", "masthead-lede", "data-credits"];
const GROUPS = ["Government records", "Courts and law", "Scholarship", "Museums and references", "Community and press", "Compound records"];
const RECORDS = { COMPOUND_RECORD: "Compound records", GI_JOURNAL: "Government records", GOVERNMENT_REPORT: "Government records" };
const WRITINGS = { PAPER: "Scholarship", BOOK: "Scholarship", BOOK_CHAPTER: "Scholarship", DATASET: "Scholarship", ENCYCLOPEDIA: "Museums and references" };
const RELIABILITY = { A: "A · peer-reviewed article, statute or standard", B: "B · government record, institution, museum, scholarly book or reference", C: "C · general web", D: "D · unknown" };
const CLASSES = join(CRAFT, "source-classes.json");
const GRADE_ORDER = ["A", "B", "C", "D"];
const ARCHIVED = /^https?:\/\/web\.archive\.org\/web\/[^/]+\/(https?:\/\/.+)$/i;
const HOST_BYLINES = [
  [/(^|\.)cameo\.mfa\.org$/i, "CAMEO, Museum of Fine Arts, Boston"],
  [/(^|\.)wikipedia\.org$/i, "Wikipedia"],
  [/(^|\.)wikisource\.org$/i, "Wikisource"],
  [/(^|\.)dsal\.uchicago\.edu$/i, "Digital South Asia Library, University of Chicago"]
];
const GROUP_BY_HOST = [
  [/(^|\.)(gov\.in|nic\.in|gov|sansad\.in|ipindia\.gov\.in|who\.int|europa\.eu)$/i, "Government records"],
  [/(^|\.)(doi\.org|springer\.com|sciencedirect\.com|mdpi\.com|wiley\.com|tandfonline\.com|biomedcentral\.com|nature\.com|ias\.ac\.in|icar\.org\.in|zenodo\.org|core\.ac\.uk|carnegiescience\.edu|ac\.uk|edu|ac\.in|res\.in|jisem-journal\.com|ijssrr\.com|archive\.org)$/i, "Scholarship"],
  [/(^|\.)(wikipedia\.org|wikisource\.org|britannica\.com|mfa\.org|metmuseum\.org|vam\.ac\.uk|britishmuseum\.org|digitalfire\.com|dsource\.in|sahapedia\.org|uchicago\.edu)$/i, "Museums and references"],
  [/(^|\.)(pubchem\.ncbi\.nlm\.nih\.gov)$/i, "Compound records"]
];
const GRADES = ["A", "B", "C", "D"];
const SHORT_TITLE_LIMIT = 72;
const DRAWING_BYTES = 400_000;
const NOT_A_TITLE = /^[A-Za-z]:[\\/]|[\\]|\.(?:pmd|docx?|pdf|indd|xlsx?)$|\[\d+\]/i;
const BOILERPLATE = /authority control|last updated|^authors?$|^default$|^[A-Za-z]$|\bisni\b|\bviaf\b|worldcat/i;
const ENTITIES = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };
const VOID_TAGS = new Set(["br", "img", "wbr", "hr", "input", "source", "meta", "link"]);
const NESTED_AT_RULES = new Set(["media", "supports", "container", "layer"]);

class StitchError extends Error {}

function fail(message) {
  throw new StitchError(message);
}

function options(argv) {
  const chosen = { fetch: false, strict: false, site: SITE, kin: [] };
  for (let at = 0; at < argv.length; at += 1) {
    const word = argv[at];
    if (word === "--fetch") chosen.fetch = true;
    else if (word === "--strict") chosen.strict = true;
    else if (word === "--with" && argv[at + 1]) chosen.kin.push(argv[(at += 1)]);
    else if (word === "--site" && argv[at + 1]) chosen.site = argv[(at += 1)].replace(/\/+$/, "");
    else fail(`${word} is not an option\n${USAGE}`);
  }
  return chosen;
}

function read(path) {
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
}

function escaped(text) {
  return String(text ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
}

function plain(html) {
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function opening(html, at) {
  return html.slice(at, html.indexOf(">", at) + 1);
}

function attribute(tag, name) {
  return new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
}

function closeOf(html, open, tag) {
  const pattern = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  pattern.lastIndex = open;
  let depth = 0;
  for (let match = pattern.exec(html); match; match = pattern.exec(html)) {
    if (match[0].endsWith("/>")) continue;
    depth += match[1] ? -1 : 1;
    if (depth === 0) return match.index + match[0].length;
  }
  return fail(`the <${tag}> that starts "${plain(html.slice(open, open + 160)).slice(0, 60)}" is never closed`);
}

function shortTitle(title) {
  const text = String(title).replace(/\s+/g, " ").trim();
  if (text.length <= SHORT_TITLE_LIMIT) return text;
  const cut = text.slice(0, SHORT_TITLE_LIMIT);
  const space = text[SHORT_TITLE_LIMIT] === " " ? SHORT_TITLE_LIMIT : cut.lastIndexOf(" ");
  return `${(space > 24 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "")}…`;
}

function byline(source) {
  const people = source.authors.filter(Boolean);
  const named = people.length > 2 ? `${people[0]} and others` : people.join(" and ");
  return named || source.publisher || "";
}

function hostOf(url) {
  try {
    const archived = ARCHIVED.exec(url ?? "");
    return new URL(archived ? archived[1] : url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function kindGroup(source) {
  if (source.group && GROUPS.includes(source.group)) return source.group;
  if (RECORDS[source.kind]) return RECORDS[source.kind];
  if (WRITINGS[source.kind]) return WRITINGS[source.kind];
  const host = hostOf(source.url);
  for (const [pattern, group] of GROUP_BY_HOST) if (pattern.test(host)) return group;
  if (/\b(museum|archives?|gallery)\b/i.test(source.publisher ?? "")) return "Museums and references";
  return WRITINGS[source.kind] ?? (/\b(university|institute)\b/i.test(source.publisher ?? "") ? "Scholarship" : "Community and press");
}

async function heldPage(site, slug) {
  const url = `${site}/api/crafts/${encodeURIComponent(slug)}/page`;
  for (let attempt = 1; ; attempt += 1) {
    try {
      const answer = await fetch(url, { headers: { accept: "application/json" } });
      if (!answer.ok) fail(`${url} answered ${answer.status}; the craft's page could not be read`);
      return await answer.json();
    } catch (error) {
      if (error instanceof StitchError || attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
}

function quoted(citation) {
  return { sourceId: citation.sourceId, quote: citation.quote, locator: citation.locator ?? null };
}

function heldCitations(pages, site) {
  const facts = {};
  const sources = {};
  for (const { slug, page } of pages) {
    for (const source of page.sources ?? []) {
      sources[source.id] ??= { title: source.title, authors: source.authors ?? [], publisher: source.publisher ?? null, year: source.year ?? null, url: source.url ?? null, kind: source.kind ?? null, reliability: source.reliability ?? null, page: slug };
    }
    for (const claim of page.claims ?? []) {
      facts[claim.id] ??= { text: claim.text, field: claim.discipline ?? null, page: slug, citations: (claim.citations ?? []).filter((citation) => citation.quote).map(quoted) };
    }
  }
  const own = pages[0]?.slug;
  const citedBy = {};
  for (const fact of Object.values(facts)) for (const citation of fact.citations) (citedBy[citation.sourceId] ??= []).push(fact.page);
  for (const [id, source] of Object.entries(sources)) {
    const by = citedBy[id];
    if (by?.length) source.page = by.includes(own) ? own : by[0];
  }
  return { schemaVersion: 1, site, read: new Date().toISOString().slice(0, 10), pages: pages.map(({ slug, page }) => ({ slug, name: page.craft?.name ?? slug })), facts, sources };
}

async function citations(chosen) {
  if (!chosen.fetch && existsSync(CITATIONS)) return JSON.parse(read(CITATIONS));
  const slugs = [SLUG, ...chosen.kin.filter((slug) => slug !== SLUG)];
  const pages = [];
  for (const slug of slugs) pages.push({ slug, page: await heldPage(chosen.site, slug) });
  const held = heldCitations(pages, chosen.site);
  writeFileSync(CITATIONS, `${JSON.stringify(held, null, 2)}\n`);
  return held;
}

const VOLATILE_PARAM = /^(x-amz-[a-z-]+|utm_[a-z]+|expires|signature|key-pair-id|policy|token|fbclid|gclid)$/i;

function bare(url) {
  const [path, query = ""] = String(url ?? "").split("#")[0].split("?");
  const kept = query.split("&").filter((pair) => pair && !VOLATILE_PARAM.test(decodeURIComponent(pair.split("=")[0])));
  return kept.length ? `${path}?${kept.join("&")}` : path;
}

function keyed(table, url) {
  if (table[url]) return table[url];
  const plain = bare(url);
  return Object.entries(table).find(([key]) => bare(key) === plain)?.[1];
}

function decoded(text) {
  return String(text ?? "").replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity]);
}

function workKey(source) {
  return `${plain(source.title).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()}|${source.year ?? ""}`;
}

function worked(held) {
  const titles = existsSync(TITLES) ? JSON.parse(read(TITLES)) : {};
  const classes = existsSync(CLASSES) ? JSON.parse(read(CLASSES)) : {};
  const works = existsSync(WORKS) ? JSON.parse(read(WORKS)) : {};
  const ownPage = held.pages[0]?.slug;
  for (const source of Object.values(held.sources)) {
    const named = keyed(titles, source.url);
    if (named) {
      source.title = named.title ?? source.title;
      if (named.byline) source.authors = [named.byline];
      if (named.year) source.year = named.year;
    }
    source.title = plain(decoded(source.title));
    source.authors = source.authors.filter((name) => name && !BOILERPLATE.test(String(name).trim()));
    const kind = keyed(classes, source.url);
    if (kind) {
      if (GRADE_ORDER.includes(kind.grade)) source.reliability = kind.grade;
      if (kind.group) source.group = kind.group;
      if (kind.kind) source.workKind = kind.kind;
      if (kind.byline) source.authors = [kind.byline];
      if ("year" in kind) source.year = kind.year;
      if (kind.apart) source.apart = true;
      source.classed = true;
    }
    const archived = ARCHIVED.exec(source.url ?? "");
    if (archived && !named?.byline && !keyed(classes, source.url)?.byline) {
      const host = hostOf(source.url);
      const known = HOST_BYLINES.find(([pattern]) => pattern.test(host));
      source.authors = [];
      source.publisher = known ? `${known[1]}, via the Internet Archive` : `${host}, via the Internet Archive`;
    }
    if (source.publisher && BOILERPLATE.test(String(source.publisher).trim())) source.publisher = null;
    source.href = named?.href ?? kind?.href ?? source.url;
    if (/[?&](x-amz-signature|signature|expires)=/i.test(source.href ?? "")) console.warn(`warning: ${source.title} links to a signed address that expires; give its stable address as "href" in source-titles.json`);
  }
  const hidden = new Set(Object.entries(held.sources).filter(([, source]) => keyed(classes, source.url)?.hide).map(([id]) => id));
  for (const fact of Object.values(held.facts)) {
    const kept = fact.citations.filter((citation) => !hidden.has(citation.sourceId));
    if (kept.length) fact.citations = kept;
    else if (fact.citations.length) console.warn(`warning: a fact rests only on a source marked hide; it stays cited to it: ${fact.citations.map((citation) => held.sources[citation.sourceId]?.title).join("; ")}`);
  }
  const bare = (href) => (href ?? "").split("?")[0];
  const groups = new Map();
  const grouped = (key, id) => groups.set(key, [...(groups.get(key) ?? []), id]);
  const byUrl = new Map();
  for (const [id, source] of Object.entries(held.sources)) byUrl.set(source.url, [...(byUrl.get(source.url) ?? []), id]);
  const listed = new Set();
  for (const [work, urls] of Object.entries(works)) {
    for (const url of urls) {
      for (const id of byUrl.get(url) ?? []) {
        grouped(`file:${work}`, id);
        listed.add(id);
      }
    }
  }
  for (const [id, source] of Object.entries(held.sources)) if (!listed.has(id)) grouped(`title:${workKey(source)}`, id);
  const canonical = new Map();
  for (const ids of groups.values()) {
    const first = ids.find((id) => held.sources[id].page === ownPage) ?? ids[0];
    const classed = ids.find((id) => held.sources[id].classed);
    if (classed && classed !== first) for (const key of ["reliability", "group", "workKind", "apart", "authors", "year"]) if (held.sources[classed][key] !== undefined) held.sources[first][key] = held.sources[classed][key];
    const best = ids.map((id) => held.sources[id].reliability).filter((grade) => GRADE_ORDER.includes(grade)).sort((a, b) => GRADE_ORDER.indexOf(a) - GRADE_ORDER.indexOf(b))[0];
    if (best && !held.sources[first].classed && !classed) held.sources[first].reliability = best;
    for (const id of ids) canonical.set(id, first);
    if (ids.some((id) => listed.has(id))) held.sources[first].also = ids.filter((id) => held.sources[id].title !== held.sources[first].title && bare(held.sources[id].url) !== bare(held.sources[first].url)).map((id) => ({ title: held.sources[id].title, href: held.sources[id].href }));
  }
  for (const fact of Object.values(held.facts)) {
    for (const citation of fact.citations) citation.sourceId = canonical.get(citation.sourceId) ?? citation.sourceId;
  }
  const untitled = Object.values(held.sources).filter((source) => NOT_A_TITLE.test(source.title)).map((source) => source.url ?? source.title);
  return { merged: [...canonical].filter(([id, to]) => id !== to).length, untitled };
}

function factFinder(held) {
  const ids = Object.keys(held.facts);
  const pages = held.pages.map((page) => page.slug).join(", ");
  return (token, where) => {
    const wanted = token.toLowerCase();
    if (held.facts[wanted]) return wanted;
    const found = wanted.length >= 8 ? ids.filter((id) => id.startsWith(wanted)) : [];
    if (found.length === 1) return found[0];
    if (found.length > 1) return fail(`${where} cites fact ${token}, which starts more than one held fact; write its whole id`);
    return fail(`${where} cites fact ${token}, which KalaVigyan does not show for ${pages}: propose it through the gates, wait for it to be published, then run stitch with --fetch`);
  };
}

function scopedStyle(css, chapter, ids, where) {
  const stack = [];
  let prelude = "";
  const scoped = (selector) => [...selector.matchAll(/#([A-Za-z][\w-]*)/g)].some((match) => match[1] === chapter || ids.has(match[1]));
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (char === "{") {
      const head = prelude.trim();
      const within = stack[stack.length - 1];
      prelude = "";
      if (head.startsWith("@")) {
        const rule = head.slice(1).split(/[\s(]/)[0].toLowerCase();
        if (rule.endsWith("keyframes")) {
          const name = head.split(/\s+/)[1] ?? "";
          if (!name.startsWith(`${chapter}-`)) fail(`${where}: the keyframes "${name}" must be named ${chapter}-something, so no chapter's motion replaces another's`);
          stack.push("keyframes");
        } else if (NESTED_AT_RULES.has(rule)) stack.push("group");
        else fail(`${where}: @${rule} is not allowed in a chapter's style`);
      } else if (within === "keyframes") stack.push("frame");
      else if (within === "rule") stack.push("rule");
      else {
        for (const selector of head.split(",")) {
          if (!scoped(selector)) fail(`${where}: the selector "${selector.trim()}" names neither #${chapter} nor an id inside the chapter, so it could restyle another chapter`);
        }
        stack.push("rule");
      }
    } else if (char === "}") {
      if (!stack.length) fail(`${where}: its style closes a block it never opened; check the braces`);
      stack.pop();
      prelude = "";
    } else if (char === ";") {
      if (prelude.trim().startsWith("@")) fail(`${where}: ${prelude.trim()} is not allowed in a chapter's style`);
      prelude = "";
    } else prelude += char;
  }
  if (stack.length) fail(`${where}: its style leaves ${stack.length} ${stack.length === 1 ? "block" : "blocks"} open, so every later chapter's rules would fall inside it; check the braces`);
}

const BALANCED_TAGS = ["div", "figure", "figcaption", "section", "table", "thead", "tbody", "ul", "ol", "dl", "details", "aside", "nav", "header", "footer"];

function balancedElements(html, where) {
  const body = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "");
  const bare = body.replace(/<style[\s\S]*?<\/style>/g, "").match(/<(?![a-zA-Z\/!])[^<]{0,30}/);
  if (bare) fail(`${where}: a raw "<" in text ("${bare[0]}") must be written &lt;, or the sentence scan can stall`);
  for (const tag of BALANCED_TAGS) {
    const opened = (body.match(new RegExp(`<${tag}(?=[\\s>])`, "g")) ?? []).length;
    const closed = (body.match(new RegExp(`</${tag}>`, "g")) ?? []).length;
    if (opened !== closed) fail(`${where}: it opens ${opened} <${tag}> and closes ${closed}, so the page's grid can break after it; balance its elements`);
  }
}

function chapterFiles() {
  if (!existsSync(CHAPTERS)) return [];
  return readdirSync(CHAPTERS)
    .filter((name) => CHAPTER_FILE.test(name))
    .sort()
    .map((name) => ({ name, marker: `<kv-slot chapter="${name.replace(/\.html$/, "")}"></kv-slot>`, html: read(join(CHAPTERS, name)).trim() }));
}

function chapterParts(file) {
  const where = `chapters/${file.name}`;
  if (!file.html.startsWith("<section")) fail(`${where} must hold one <section class="kv-ch" ...> and nothing around it`);
  if (closeOf(file.html, 0, "section") !== file.html.length) fail(`${where} must hold one <section class="kv-ch" ...> and nothing around it`);
  const tag = opening(file.html, 0);
  const id = attribute(tag, "id");
  if (!/(^|\s)(kv-ch|kv-part)(\s|$)/.test(attribute(tag, "class") ?? "")) fail(`${where}: its section needs class="kv-ch", or class="kv-part" for a part set inside the frame`);
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) fail(`${where}: its section needs an id in lower case with hyphens`);
  if (!attribute(tag, "data-label") || !attribute(tag, "data-rail")) fail(`${where}: its section needs data-label (the menu's title) and data-rail (the rail's short label)`);
  const ids = new Set([...file.html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  const styles = [];
  const html = file.html.replace(/<style>([\s\S]*?)<\/style>\n?/g, (_, css) => {
    scopedStyle(css, id, ids, where);
    styles.push(css.trim());
    return "";
  });
  balancedElements(html, where);
  return { id, html, styles };
}

function assembled(chosen) {
  let page = read(FRAME);
  if (existsSync(TOKENS)) page = page.replace(/<style id="kv-tokens">[\s\S]*?<\/style>/, () => `<style id="kv-tokens">\n${read(TOKENS).trimEnd()}\n</style>`);
  for (const slot of SLOTS) {
    const file = join(CHAPTERS, `${slot}.html`);
    page = page.replace(`<kv-slot part="${slot}"></kv-slot>`, () => (existsSync(file) ? read(file).trim() : ""));
  }
  const styles = [];
  const placed = [];
  for (const file of chapterFiles()) {
    if (!page.includes(file.marker)) fail(`chapters/${file.name} has no marker ${file.marker} in frame.html; add the marker where the chapter goes`);
    const parts = chapterParts(file);
    styles.push(...parts.styles);
    page = page.replace(file.marker, () => parts.html.trim());
    placed.push(file.name);
  }
  const waiting = [...page.matchAll(/<kv-slot chapter="([0-9]{2}-[a-z0-9-]+)"><\/kv-slot>\n?/g)].map((match) => match[1]);
  if (waiting.length && chosen.strict) fail(`frame.html waits for chapters with no file yet: ${waiting.join(", ")}`);
  page = page.replace(/<kv-slot chapter="[0-9]{2}-[a-z0-9-]+"><\/kv-slot>\n?/g, "");
  if (/<kv-slot\b/.test(page)) fail(`frame.html holds a <kv-slot> stitch does not know: ${/<kv-slot\b[^>]*>/.exec(page)[0]}`);
  page = intoId(page, "kv-chapter-styles", styles.length ? `\n${styles.join("\n")}\n` : "");
  return { page, placed, waiting };
}

function intoId(page, id, html) {
  const pattern = new RegExp(`(<(\\w+)\\b[^>]*\\sid="${id}"[^>]*>)[\\s\\S]*?(</\\2>)`);
  if (!pattern.test(page)) fail(`frame.html has no element with id ${id} for stitch to fill`);
  return page.replace(pattern, (_, open, name, close) => `${open}${html}${close}`);
}

function sections(page) {
  const found = [];
  for (const match of page.matchAll(/<section\b[^>]*\bclass="kv-ch\b[^"]*"[^>]*>/g)) {
    found.push({ at: match.index, end: closeOf(page, match.index, "section"), tag: match[0] });
  }
  return found;
}

function filled(html, mark, text, every = true) {
  const pattern = new RegExp(`(<(\\w+)\\b[^>]*\\b${mark}\\b[^>]*>)(</\\2>)`, every ? "g" : "");
  return html.replace(pattern, (_, open, name, close) => `${open}${text}${close}`);
}

function numberedChapters(page) {
  let number = 0;
  const chapters = sections(page).map((section) => {
    const fixed = attribute(section.tag, "data-ch") === "0";
    return { section, fixed, number: fixed ? 0 : (number += 1) };
  });
  let out = page;
  for (const { section, number: n, fixed } of [...chapters].reverse()) {
    const body = filled(out.slice(section.at, section.end), "data-ch-no", String(n));
    const tag = fixed ? section.tag : section.tag.replace(/\sdata-ch="[^"]*"/, "").replace(/^<section/, `<section data-ch="${n}"`);
    out = out.slice(0, section.at) + tag + body.slice(section.tag.length) + out.slice(section.end);
  }
  const listed = chapters.map(({ section, number: n }) => ({ id: attribute(section.tag, "id"), number: n, label: attribute(section.tag, "data-label"), rail: attribute(section.tag, "data-rail") }));
  for (const chapter of listed) if (!chapter.id || !chapter.label || !chapter.rail) fail(`a chapter section lacks an id, data-label or data-rail: ${JSON.stringify(chapter)}`);
  return { page: out, chapters: listed };
}

function withRail(page, chapters) {
  const numeral = (n) => (n ? `<b>${n}</b>` : "");
  const rail = chapters.map((c, at) => `<li><a href="#${c.id}"${at === 0 ? ' aria-current="location"' : ""}>${numeral(c.number)}<span>${escaped(c.rail)}</span></a></li>`).join("");
  const menu = chapters.map((c) => `<li><a href="#${c.id}"><b>${c.number || ""}</b><span>${escaped(c.label)}</span></a></li>`).join("");
  return intoId(intoId(page, "kv-rail-list", rail), "kv-menu-list", menu);
}

function numberedFigures(page) {
  const numbers = new Map();
  let out = page;
  const figures = [...page.matchAll(/<figure\b[^>]*\bclass="[^"]*\bkv-fig\b[^"]*"[^>]*>/g)];
  figures.forEach((match, at) => {
    const id = attribute(match[0], "id");
    if (!id) fail(`a kv-fig figure has no id: ${match[0].slice(0, 120)}`);
    numbers.set(id, at + 1);
  });
  for (const match of [...figures].reverse()) {
    const end = closeOf(out, match.index, "figure");
    const body = out.slice(match.index, end);
    const id = attribute(match[0], "id");
    if (!/\bdata-fig-no\b/.test(body)) fail(`figure ${id} has no <b data-fig-no></b> for its number`);
    out = out.slice(0, match.index) + filled(body, "data-fig-no", String(numbers.get(id)), false) + out.slice(end);
  }
  out = out.replace(/(<a\b[^>]*\bhref="#([^"]+)"[^>]*\bdata-fig-ref\b[^>]*>)(<\/a>)/g, (_, tag, id, close) => {
    if (!numbers.has(id)) fail(`a figure reference points to #${id}, which is no numbered figure on the page`);
    return `${tag}Fig. ${numbers.get(id)}${close}`;
  });
  return { page: out, figures: numbers.size };
}

const SENTENCE = /<span\s+class="s(?:\s[^"]*)?"[^>]*>/g;
const TRANSLATED = /[ऀ-ॿঀ-৿଀-୿؀-ۿఀ-౿]/g;
const LATIN = /[A-Za-z]/g;
const isTranslated = (text) => (text.match(TRANSLATED) ?? []).length > (text.match(LATIN) ?? []).length;
const HAS_SENTENCE = /<span\s+class="s(?:\s[^"]*)?"/;

function sentenceAt(page, match) {
  const end = closeOf(page, match.index, "span");
  const innerStart = match.index + match[0].length;
  return { at: match.index, end, tag: match[0], inner: page.slice(innerStart, end - "</span>".length) };
}

function tokens(list) {
  return (list ?? "").split(/[\s,]+/).filter(Boolean);
}

function placeOf(page, at) {
  const section = [...page.slice(0, at).matchAll(/<section\b[^>]*\bclass="kv-ch\b[^"]*"[^>]*>/g)].pop();
  return section ? `chapter #${attribute(section[0], "id")}` : "the frame";
}

function sentenceName(page, at, inner) {
  return `the sentence "${plain(inner).slice(0, 70)}" in ${placeOf(page, at)}`;
}

function sourceNumbers(page, held, find) {
  const numbers = new Map();
  const ownPage = held.pages[0]?.slug;
  const kinPages = new Map();
  const take = (factId) => {
    const factPage = held.facts[factId].page;
    for (const citation of held.facts[factId].citations) {
      if (!held.sources[citation.sourceId]) fail(`fact ${factId} cites source ${citation.sourceId}, which citations.json does not hold; run stitch with --fetch`);
      if (!numbers.has(citation.sourceId)) numbers.set(citation.sourceId, numbers.size + 1);
      if (factPage !== ownPage) kinPages.set(citation.sourceId, [...(kinPages.get(citation.sourceId) ?? []), factPage]);
    }
  };
  const marks = /<span\s+class="s(?:\s[^"]*)?"[^>]*>|<figure\b[^>]*\bdata-facts="[^"]*"[^>]*>/g;
  for (const match of page.matchAll(marks)) {
    const list = attribute(match[0], match[0].startsWith("<figure") ? "data-facts" : "data-src");
    const where = match[0].startsWith("<figure") ? `figure ${attribute(match[0], "id")} in ${placeOf(page, match.index)}` : sentenceName(page, match.index, page.slice(match.index, match.index + 240));
    if (list === null || !tokens(list).length) fail(`${where} names no facts: write data-src="<fact id> ..." on every <span class="s">`);
    for (const token of tokens(list)) {
      const id = find(token, where);
      if (!held.facts[id].citations.length) fail(`${where} cites fact ${id}, which has no quoted source`);
      take(id);
    }
  }
  for (const [id, pages] of kinPages) {
    const source = held.sources[id];
    if (source.page !== ownPage && !pages.includes(source.page)) source.page = pages[0];
  }
  return numbers;
}

function lastWordAt(inner) {
  let depth = 0;
  let found = -1;
  for (let at = 0; at < inner.length; at += 1) {
    if (inner[at] === "<") {
      const close = inner.indexOf(">", at);
      const tag = inner.slice(at, close + 1);
      const name = /^<\/?\s*([a-zA-Z0-9]+)/.exec(tag)?.[1]?.toLowerCase() ?? "";
      if (tag.startsWith("</")) depth -= 1;
      else if (!tag.endsWith("/>") && !VOID_TAGS.has(name)) depth += 1;
      at = close;
    } else if (depth === 0 && /\s/.test(inner[at])) found = at;
  }
  return found;
}

function citedSentences(page, held, find, numbers) {
  const quotes = {};
  const counts = new Map();
  const replaced = [];
  for (const match of page.matchAll(SENTENCE)) {
    const sentence = sentenceAt(page, match);
    const where = sentenceName(page, sentence.at, sentence.inner);
    if (/class="kcite"/.test(sentence.inner)) fail(`${where} already holds a citation button; write data-src only and let stitch draw the button`);
    if (HAS_SENTENCE.test(sentence.inner)) fail(`${where} holds another sentence; sentences do not nest`);
    const facts = [...new Set(tokens(attribute(sentence.tag, "data-src")).map((token) => find(token, where)))].sort();
    const key = `f:${facts.join("+")}`;
    const cited = facts.flatMap((id) => held.facts[id].citations);
    const sourceIds = [...new Set(cited.map((citation) => citation.sourceId))].sort((a, b) => numbers.get(a) - numbers.get(b));
    const seen = new Set();
    quotes[key] = cited
      .map((citation) => [`g${numbers.get(citation.sourceId)}`, citation.locator ?? "", citation.quote])
      .filter((entry) => !seen.has(`${entry[0]}\u0000${entry[2]}`) && seen.add(`${entry[0]}\u0000${entry[2]}`));
    if (!isTranslated(sentence.inner.replace(/<[^>]*>/g, ""))) for (const id of sourceIds) counts.set(id, (counts.get(id) ?? 0) + 1);
    const shown = sourceIds.map((id) => numbers.get(id));
    const name = shown.length === 1 ? `Source ${shown[0]}` : `Sources ${shown.join(", ")}`;
    const titles = sourceIds.map((id) => shortTitle(held.sources[id].title)).join("; ");
    const button = `<button class="kcite" type="button" data-c="${key}" data-g="${shown.map((n) => `g${n}`).join(" ")}" aria-haspopup="dialog" aria-expanded="false" aria-label="${name}" aria-description="${escaped(titles)}">${shown.join(",")}</button>`;
    const inner = sentence.inner.replace(/\s+$/, "");
    const space = lastWordAt(inner);
    const glued = space < 0 ? `<span class="nw">${inner}${button}</span>` : `${inner.slice(0, space + 1)}<span class="nw">${inner.slice(space + 1)}${button}</span>`;
    replaced.push({ at: sentence.at, end: sentence.end, html: `${sentence.tag}${glued}</span>` });
  }
  let out = page;
  for (const { at, end, html } of replaced.reverse()) out = out.slice(0, at) + html + out.slice(end);
  return { page: out, quotes, counts, sentences: replaced.length };
}

function sourceLines(page, held, find, numbers) {
  let out = page;
  const figures = [...page.matchAll(/<figure\b[^>]*\bdata-facts="([^"]*)"[^>]*>/g)].reverse();
  for (const match of figures) {
    const end = closeOf(out, match.index, "figure");
    let body = out.slice(match.index, end);
    const id = attribute(match[0], "id");
    if (!/\bdata-src-line\b/.test(body)) fail(`figure ${id} names its facts but has no <p class="src-line" data-src-line></p>`);
    const facts = new Set(tokens(match[1]).map((token) => find(token, `figure ${id}`)));
    for (const tag of body.matchAll(SENTENCE)) for (const token of tokens(attribute(tag[0], "data-src"))) facts.add(find(token, `figure ${id}`));
    const sourceIds = [...new Set([...facts].flatMap((fact) => held.facts[fact].citations.map((citation) => citation.sourceId)))].sort((a, b) => numbers.get(a) - numbers.get(b));
    const named = sourceIds.map((sid) => `<b>${numbers.get(sid)}</b> ${escaped(shortTitle(held.sources[sid].title))}`).join("; ");
    body = filled(body, "data-src-line", `${sourceIds.length === 1 ? "Source" : "Sources"}: ${named}`, false);
    out = out.slice(0, match.index) + body + out.slice(end);
  }
  return out;
}

function marginNotes(page, held, numbers) {
  const byNumber = new Map([...numbers].map(([id, n]) => [n, id]));
  const chapterStarts = sections(page).map((section) => section.at);
  const noted = new Map();
  return page.replace(/<ul data-notes><\/ul>/g, (whole, at) => {
    const chapter = chapterStarts.filter((start) => start < at).pop() ?? 0;
    const seen = noted.get(chapter) ?? new Set();
    noted.set(chapter, seen);
    const spread = page.lastIndexOf('<div class="spread', at);
    const shown = [];
    for (const match of page.slice(spread, at).matchAll(/class="kcite"[^>]*\bdata-g="([^"]*)"/g)) {
      for (const group of tokens(match[1])) {
        if (seen.has(group)) continue;
        seen.add(group);
        shown.push(group);
      }
    }
    const items = shown.map((group) => {
      const source = held.sources[byNumber.get(Number(group.slice(1)))];
      return `<li data-g="${group}"><b>${group.slice(1)}</b><span>${escaped(shortTitle(source.title))}${source.year ? `, ${source.year}` : ""}</span></li>`;
    });
    return `<ul data-notes>${items.join("")}</ul>`;
  });
}

function figureSupport(page, held, find) {
  const counts = new Map();
  for (const match of page.matchAll(/<figure\b[^>]*\bdata-facts="([^"]*)"[^>]*>/g)) {
    const id = attribute(match[0], "id");
    const sourceIds = new Set(tokens(match[1]).flatMap((token) => held.facts[find(token, `figure ${id}`)].citations.map((citation) => citation.sourceId)));
    for (const sid of sourceIds) counts.set(sid, (counts.get(sid) ?? 0) + 1);
  }
  return counts;
}

function supportLine(sentences, figures) {
  const said = sentences ? `${sentences} ${sentences === 1 ? "sentence" : "sentences"}` : "";
  const drawn = figures ? `${figures} ${figures === 1 ? "figure" : "figures"}` : "";
  return `Supports ${[said, drawn].filter(Boolean).join(" and ")} here`;
}

function sourceList(held, numbers, counts, drawnCounts) {
  const ownPage = held.pages[0]?.slug;
  const names = new Map(held.pages.map((page) => [page.slug, page.name]));
  const ordered = [...numbers].sort((a, b) => a[1] - b[1]);
  const groupOf = (id) => {
    const source = held.sources[id];
    if (source.page !== ownPage) return `From the ${names.get(source.page) ?? source.page} monograph, counted apart`;
    if (source.apart) {
      const kin = Object.values(held.facts).find((fact) => fact.page !== ownPage && fact.citations.some((citation) => citation.sourceId === id))?.page;
      return kin ? `From the ${names.get(kin) ?? kin} monograph, counted apart` : "From the kin monographs, counted apart";
    }
    return kindGroup(source);
  };
  const titles = [...GROUPS, ...[...new Set(ordered.map(([id]) => groupOf(id)))].filter((title) => !GROUPS.includes(title))];
  return titles.map((title) => {
    const rows = ordered.filter(([id]) => groupOf(id) === title).map(([id, n]) => {
      const source = held.sources[id];
      const by = [byline(source), source.year].filter(Boolean).join(", ");
      const grade = GRADES.includes(source.reliability) ? `<span class="relw"><span class="rel ${source.reliability}" aria-hidden="true"></span>${source.workKind ? `${source.reliability} · ${escaped(source.workKind)}` : RELIABILITY[source.reliability]}</span>` : "";
      const supports = supportLine(counts.get(id) ?? 0, drawnCounts.get(id) ?? 0);
      const from = source.page !== ownPage ? `<span class="mg">From the ${escaped(names.get(source.page) ?? source.page)} monograph</span>` : "";
      const link = source.href ? `<a class="kv-src-link" href="${escaped(source.href)}" rel="noopener" target="_blank">Open the source<span class="vh">: ${escaped(shortTitle(source.title))}</span></a>` : "";
      const also = (source.also ?? []).map((one) => `<a class="kv-src-link also" href="${escaped(one.href)}" rel="noopener" target="_blank">Also cited: ${escaped(shortTitle(one.title))}</a>`).join("");
      return `<li class="kv-src-li"><button type="button" class="src" data-g="g${n}" aria-pressed="false"><b>${n}</b><span class="src-main"><span class="src-t">${escaped(source.title)}</span><small>${by ? `<span>${escaped(by)}</span>` : ""}${grade}<span>${supports}</span></small>${from}</span></button>${link}${also}</li>`;
    });
    return rows.length ? `<div class="src-group"><h3>${title}</h3><ul>${rows.join("")}</ul></div>` : "";
  }).join("");
}

function provenance(held, numbers) {
  const ownPage = held.pages[0]?.slug;
  const own = [...numbers.keys()].filter((id) => held.sources[id].page === ownPage && !held.sources[id].apart);
  const apart = numbers.size - own.length;
  const total = own.length;
  const tally = GRADES.map((grade) => [grade, own.filter((id) => held.sources[id].reliability === grade).length]).filter(([, count]) => count);
  const ungraded = total - tally.reduce((sum, [, count]) => sum + count, 0);
  const spoken = [...tally.map(([grade, count]) => `${count} graded ${grade}`), ...(ungraded ? [`${ungraded} not graded`] : [])].join(", ");
  const strip = tally.map(([grade, count]) => `<span class="rs-g"><span class="rel ${grade}" aria-hidden="true"></span>${grade}&#8239;${count}</span>`).join("");
  const kin = apart ? `, and ${apart} from kin monographs counted apart` : "";
  return `<span>Drawn from ${total} ${total === 1 ? "source" : "sources"}${kin}</span><span class="rel-strip" role="img" aria-label="Reliability of the ${total} sources: ${spoken}">${strip}</span>`;
}

function citeData(held, numbers, quotes) {
  const ownPage = held.pages[0]?.slug;
  const names = new Map(held.pages.map((page) => [page.slug, page.name]));
  const s = {};
  for (const [id, n] of numbers) {
    const source = held.sources[id];
    const scope = source.page !== ownPage ? `${names.get(source.page) ?? source.page} monograph` : "";
    s[`g${n}`] = [n, shortTitle(source.title), source.title, byline(source), source.year, source.reliability, source.href, scope];
  }
  return JSON.stringify({ s, c: quotes }).replace(/</g, "\\u003c");
}

function checkedDrawing(page, match, src) {
  const file = join(PAGE, src.slice(SERVED.length + 1));
  if (!existsSync(file)) fail(`the drawing ${src} does not exist`);
  if (readFileSync(file).length > DRAWING_BYTES) fail(`the drawing ${src} is over ${DRAWING_BYTES} bytes`);
  if (attribute(match[0], "alt") === null) fail(`the drawing ${src} has no alt text`);
  const figure = opening(page, page.lastIndexOf("<figure", match.index));
  if (!/\bkv-fig\b/.test(attribute(figure, "class") ?? "") || !attribute(figure, "data-facts")) fail(`the drawing ${src} stands outside a kv-fig figure with data-facts, so no source says what it shows`);
}

function credited(page) {
  const credits = existsSync(CREDITS) ? JSON.parse(read(CREDITS)).pictures ?? {} : {};
  const byFile = new Map(Object.entries(credits).flatMap(([key, entry]) => entry.files.map((file) => [file, key])));
  for (const [key, entry] of Object.entries(credits)) {
    for (const file of entry.files) if (!existsSync(join(IMAGES, file))) fail(`img/credits.json lists ${file} under ${key}, but img/ has no such file`);
    for (const field of ["shows", "author", "licence", "source"]) if (!entry[field]) fail(`img/credits.json: ${key} gives no ${field}`);
    if (/\bND\b/.test(entry.licence) && entry.changes) fail(`img/credits.json: ${key} is ${entry.licence}, which may not be changed, yet it records "${entry.changes}"; show it whole`);
  }
  for (const file of existsSync(IMAGES) ? readdirSync(IMAGES) : []) {
    if (file !== "credits.json" && !byFile.has(file)) fail(`img/${file} has no entry in img/credits.json: record its author, licence and source`);
  }
  const line = (entry) => `Photo: <a href="${escaped(entry.source)}" rel="noopener" target="_blank">${escaped(entry.author)}</a>, ${entry.licenceUrl ? `<a href="${escaped(entry.licenceUrl)}" rel="noopener" target="_blank">${escaped(entry.licence)}</a>` : escaped(entry.licence)}${entry.via ? `, via ${escaped(entry.via)}` : ""}${entry.changes ? `, ${escaped(entry.changes)}` : ""}`;
  const shown = [];
  for (const match of page.matchAll(/<img\b[^>]*>/g)) {
    const src = attribute(match[0], "src") ?? "";
    if (src.startsWith(`${SERVED}/drawings/`)) {
      checkedDrawing(page, match, src);
      continue;
    }
    if (!src.startsWith(`${SERVED}/img/`)) fail(`a picture is served from ${src}; keep every picture in ${SERVED}/img/ with its credit`);
    const files = [src, ...(attribute(match[0], "srcset") ?? "").split(",").map((part) => part.trim().split(/\s+/)[0]).filter(Boolean)];
    const keys = new Set(files.map((file) => byFile.get(file.slice(`${SERVED}/img/`.length)) ?? fail(`${file} has no entry in img/credits.json`)));
    if (keys.size !== 1) fail(`one <img> mixes the files of ${[...keys].join(" and ")}`);
    const key = [...keys][0];
    if (shown.includes(key)) fail(`the picture ${key} appears twice on the page; a page shows each picture once`);
    const figure = page.lastIndexOf("<figure", match.index);
    if (/\bND\b/.test(credits[key].licence) && !/class="[^"]*\bwhole\b/.test(opening(page, figure))) fail(`${key} is ${credits[key].licence}: its <figure class="plate"> needs the class whole, so it is shown uncropped`);
    shown.push(key);
  }
  const out = page.replace(/(<p\b[^>]*\bdata-credit="([^"]+)"[^>]*>)(<\/p>)/g, (_, tag, key, close) => {
    if (!credits[key]) fail(`a credit names ${key}, which img/credits.json does not hold`);
    if (!shown.includes(key)) fail(`a credit names ${key}, but no <img> on the page shows it`);
    return `${tag}${line(credits[key])}${close}`;
  });
  const list = shown.map((key) => `<li>${escaped(credits[key].shows)}. ${line(credits[key])}</li>`).join("");
  return intoId(out, "kv-credit-list", list);
}

function checkedFigureScripts(page) {
  const used = new Set();
  for (const match of page.matchAll(/<figure\b[^>]*\bdata-script="([^"]*)"[^>]*>/g)) {
    const id = attribute(match[0], "id");
    const expected = `${SERVED}/figures/${id}.js`;
    if (match[1] !== expected) fail(`figure ${id} loads ${match[1]}; its script must be ${expected}`);
    const file = join(FIGURES, `${id}.js`);
    if (!existsSync(file)) fail(`figure ${id} loads figures/${id}.js, which does not exist`);
    if (!new RegExp(`BP\\.figure\\(\\s*['"]${id}['"]`).test(read(file))) fail(`figures/${id}.js must register itself with BP.figure('${id}', ...)`);
    used.add(`${id}.js`);
  }
  for (const file of existsSync(FIGURES) ? readdirSync(FIGURES) : []) {
    if (!used.has(file) && !(file.endsWith(".json") && used.has(file.replace(/\.json$/, ".js")))) fail(`figures/${file} belongs to no figure on the page: give its figure data-script, or name its data file for that figure's script, or delete it`);
  }
  return used.size;
}

function checkedIds(page) {
  const seen = new Map();
  for (const match of page.matchAll(/\sid="([^"]+)"/g)) seen.set(match[1], (seen.get(match[1]) ?? 0) + 1);
  const twice = [...seen].filter(([, count]) => count > 1).map(([id]) => id);
  if (twice.length) fail(`these ids appear more than once on the page, so two parts would collide: ${twice.join(", ")}`);
}

async function stitch(argv) {
  const chosen = options(argv);
  if (!existsSync(FRAME)) fail(`${FRAME} does not exist`);
  const held = await citations(chosen);
  const { merged, untitled } = worked(held);
  const find = factFinder(held);
  const { page: joined, placed, waiting } = assembled(chosen);
  const { page: chaptered, chapters } = numberedChapters(joined);
  const railed = withRail(chaptered, chapters);
  const { page: figured, figures } = numberedFigures(railed);
  const numbers = sourceNumbers(figured, held, find);
  const { page: cited, quotes, counts, sentences } = citedSentences(figured, held, find, numbers);
  const lined = sourceLines(cited, held, find, numbers);
  const noted = marginNotes(lined, held, numbers);
  const sourced = intoId(noted, "kv-sources", sourceList(held, numbers, counts, figureSupport(lined, held, find)));
  const listed = intoId(intoId(sourced, "kv-provenance", provenance(held, numbers)), "kv-cites", citeData(held, numbers, quotes));
  const page = credited(listed);
  const scripts = checkedFigureScripts(page);
  checkedIds(page);
  writeFileSync(OUT, page);
  const drawn = [...page.matchAll(/<figure\b/g)].length;
  return [
    `${SLUG}: wrote ${OUT.slice(REPO.length + 1).replace(/\\/g, "/")} (${Buffer.byteLength(page)} bytes)`,
    `chapters: ${placed.length ? placed.join(", ") : "none yet"}${waiting.length ? `; markers still waiting: ${waiting.join(", ")}` : ""}`,
    `${sentences} cited sentences, ${numbers.size} sources, ${figures} numbered figures and ${drawn} figure elements, ${scripts} figure scripts`,
    `facts read ${held.read} from ${held.site} for ${held.pages.map((p) => p.slug).join(", ")}`,
    `${merged} source records folded into the works they repeat`,
    ...(untitled.length ? [`warning: ${untitled.length} sources still show a file path or a footnoted sentence as their title; give each its title in source-titles.json: ${untitled.join(" ; ")}`] : [])
  ].join("\n");
}

stitch(process.argv.slice(2)).then(
  (told) => console.log(told),
  (error) => {
    console.error(error instanceof StitchError ? `stitch: ${error.message}` : error);
    process.exitCode = 1;
  }
);
