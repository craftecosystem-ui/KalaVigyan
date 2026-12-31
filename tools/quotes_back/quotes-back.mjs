import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..");
const CRAFTS = join(REPO, ".claude", "craft-memory", "crafts");
const PAGES = join(REPO, "frontend", "public", "monographs");
const HOMES = join(HERE, "homes.json");
const LINE_CLASS = "fig-cap fig-words";
const LINE_TEXT = "What this figure draws on, in its sources’ own words.";
const BEFORE_HEAD = "Also listed on this page before";
const BEFORE = /\n<div class="sources kv-sources" id="kv-sources-before">[^\n]*<\/div>/;
const UNREAD_BOOK = { reliability: "B", group: "Scholarship", authors: ["A book whose words are not yet read here"], workKind: undefined };
const NO_WORK = /^(General (textile knowledge|observation|physics analogy|chemistry|construction knowledge|physiology)\b|DCH Science Behind Craft programme\b)/;
const PASSING = /^(x-amz-[a-z-]+|utm_[a-z]+|expires|signature|key-pair-id|policy|token|fbclid|gclid|error|code)$/i;
const USAGE = "usage: node tools/quotes_back/quotes-back.mjs --stored <folder> (--page <slug> | --all) [--blocks <file>] [--list <file>] [--check]";

function fail(message) {
  console.error(message);
  process.exit(2);
}

function options(argv) {
  const chosen = { pages: [], all: false, check: false, stored: null, blocks: null, list: null };
  for (let at = 0; at < argv.length; at += 1) {
    const word = argv[at];
    if (word === "--check") chosen.check = true;
    else if (word === "--all") chosen.all = true;
    else if (word === "--page" && argv[at + 1]) chosen.pages.push(argv[(at += 1)].toLowerCase());
    else if (["--stored", "--blocks", "--list"].includes(word) && argv[at + 1]) chosen[word.slice(2)] = resolve(argv[(at += 1)]);
    else fail(`${word} is not an option\n${USAGE}`);
  }
  if (!chosen.stored || !existsSync(chosen.stored) || (!chosen.all && !chosen.pages.length)) fail(USAGE);
  return chosen;
}

const json = (path) => JSON.parse(readFileSync(path, "utf8"));

function decoded(text) {
  return String(text ?? "").replace(/&(lt|gt|quot|#39|amp|nbsp);/g, (_, name) => ({ lt: "<", gt: ">", quot: '"', "#39": "'", amp: "&", nbsp: " " })[name]);
}

function words(text) {
  return (decoded(String(text ?? "").replace(/<[^>]+>/g, " ")).toLowerCase().replace(/[\u2019']/g, "").match(/[\p{L}\p{N}]+/gu) ?? []).join(" ");
}

function address(url) {
  const archived = /^https?:\/\/web\.archive\.org\/web\/[^/]+\/(https?:\/\/.+)$/i.exec(url ?? "");
  const [path, query = ""] = String(archived ? archived[1] : (url ?? "")).split("#")[0].split("?");
  const kept = query.split("&").filter((pair) => pair && !PASSING.test(pair.split("=")[0]));
  const host = path.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "");
  return (kept.length ? `${host}?${kept.join("&")}` : host).toLowerCase();
}

function written(path, value, before) {
  const newline = before.includes("\r\n") ? "\r\n" : "\n";
  const indent = /^\{\r?\n( +)"/.exec(before)?.[1].length ?? 2;
  const text = JSON.stringify(value, null, indent).replace(/\n/g, newline) + (/\n$/.test(before) ? newline : "");
  if (text !== before) writeFileSync(path, text);
}

function storedVersions(folder, slug) {
  const found = readdirSync(folder).map((name) => /^(.+)\.v(\w+)\.json$/.exec(name)).filter((match) => match && match[1].toLowerCase() === slug);
  const order = (match) => (match[2] === "latest" ? Infinity : Number(match[2]));
  return found.sort((a, b) => order(b) - order(a)).map((match) => json(join(folder, match[0])).content);
}

function storedQuotes(versions, blocks) {
  const rows = new Map();
  for (const content of versions) {
    for (const [unit, list] of Object.entries(content.citations ?? {})) {
      for (const entry of list) {
        const source = content.sources[entry.source];
        const said = words(entry.quote);
        if (!said || !source) continue;
        const key = `${said}\u0000${address(source.url) || words(source.title)}`;
        const row = rows.get(key) ?? { said, quote: entry.quote, locator: entry.locator ?? null, source, units: new Set(), claims: new Map() };
        row.units.add(unit);
        const claims = content.citationClaims?.[unit] ?? [];
        row.claims.set(claims.join(" "), claims);
        rows.set(key, row);
      }
    }
  }
  const byAddress = new Map(versions.flatMap((content) => Object.values(content.sources ?? {})).reverse().map((source) => [address(source.url), source]));
  for (const block of blocks) {
    const said = words(block.quote);
    if ([...rows.values()].some((row) => row.said === said)) continue;
    rows.set(`${said}\u0000${address(block.address)}`, { said, quote: block.quote, locator: null, source: byAddress.get(address(block.address)) ?? { title: null, url: block.address }, units: new Set([block.where]), claims: new Map() });
  }
  return [...rows.values()];
}

function storedBooks(versions) {
  const books = new Map();
  for (const content of versions) {
    for (const [unit, list] of Object.entries(content.citations ?? {})) {
      for (const entry of list) {
        const source = content.sources[entry.source];
        if (!source || source.url || words(entry.quote) || NO_WORK.test(source.title)) continue;
        for (const claim of content.citationClaims?.[unit] ?? []) {
          const key = `${claim}\u0000${words(source.title)}`;
          if (!books.has(key)) books.set(key, { claim, source, locator: entry.locator ?? null });
        }
      }
    }
  }
  return [...books.values()];
}

function booksBack(versions, held, told, sourceOf) {
  const { facts } = held;
  let back = 0;
  for (const { claim, source, locator } of storedBooks(versions)) {
    if (!facts[claim]?.citations.length || !told.has(claim)) continue;
    const found = sourceOf(source);
    if (found) Object.assign(held.sources[found.id], UNREAD_BOOK);
    if (!found || facts[claim].citations.some((citation) => citation.sourceId === found.id)) continue;
    facts[claim].citations.push({ sourceId: found.id, quote: "", locator });
    back += 1;
  }
  return back;
}

function unlisted(versions, page, held, works) {
  const cited = Object.values(page.cites.s);
  const urls = new Set(cited.map((entry) => address(entry[6])).filter(Boolean));
  const titles = new Set(cited.map((entry) => words(entry[2])));
  const heldTitles = new Map(Object.values(held.sources).filter((source) => source.url).map((source) => [address(source.url), words(source.title)]));
  const groups = Object.values(works).map((list) => new Set(list.map(address)));
  const old = new Map();
  for (const content of versions) {
    for (const [id, source] of Object.entries(content.sources ?? {})) {
      const url = address(source.url);
      const one = old.get(url || words(source.title)) ?? { source, url, quotes: new Set() };
      for (const list of Object.values(content.citations ?? {})) for (const entry of list) if (entry.source === id && words(entry.quote)) one.quotes.add(words(entry.quote));
      old.set(url || words(source.title), one);
    }
  }
  const listed = ({ source, url, quotes }) => urls.has(url) || titles.has(words(source.title)) || titles.has(heldTitles.get(url)) || groups.some((group) => group.has(url) && [...group].some((other) => urls.has(other))) || [...quotes].some((said) => stands(page, said));
  const out = [...old.values()].filter((one) => !listed(one));
  const once = new Map(out.map((one) => [words(one.source.title), one.source]));
  return { before: [...once.values()].filter((source) => !NO_WORK.test(source.title)), noWork: [...once.values()].filter((source) => NO_WORK.test(source.title)) };
}

const escaped = (text) => String(text).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

function beforeList(slug, sources) {
  const path = join(PAGES, slug, "frame.html");
  const html = readFileSync(path, "utf8");
  const rows = sources.map((source) => {
    const by = [source.publisher, source.year].filter(Boolean).join(", ");
    const title = escaped(decoded(source.title));
    const link = source.url ? `<a class="kv-src-link" href="${escaped(source.url)}" rel="noopener" target="_blank">Open the source<span class="vh">: ${title}</span></a>` : "";
    return `<li class="kv-src-li"><span class="src-main"><span class="src-t">${title}</span>${by ? `<small>${escaped(decoded(by))}</small>` : ""}</span>${link}</li>`;
  });
  const block = rows.length ? `\n<div class="sources kv-sources" id="kv-sources-before"><div class="src-group"><h3>${BEFORE_HEAD}</h3><ul>${rows.join("")}</ul></div></div>` : "";
  const place = '<div class="sources kv-sources" id="kv-sources"></div>';
  const bare = html.replace(BEFORE, "");
  if (!bare.includes(place)) fail(`${slug}: frame.html has no place for the sources`);
  const next = bare.replace(place, () => place + block);
  if (next !== html) writeFileSync(path, next);
}

function builtPage(slug) {
  const html = readFileSync(join(PAGES, slug, "index.html"), "utf8");
  const cites = JSON.parse(/<script\b[^>]*\bid="kv-cites"[^>]*>([\s\S]*?)<\/script>/.exec(html)[1]);
  const listed = (name) => [...html.matchAll(new RegExp(`<(\\w+)\\b[^>]*\\s${name}="([^"]*)"[^>]*>`, "g"))].map((match) => ({ id: /\sid="([^"]+)"/.exec(match[0])?.[1], tokens: match[2].split(/[\s,]+/).filter(Boolean) }));
  return { cites, cards: ` | ${Object.values(cites.c).flat().map((entry) => words(entry[2])).join(" | ")} | `, sentences: listed("data-src"), figures: listed("data-facts").filter((figure) => figure.id), bytes: Buffer.byteLength(html) };
}

const stands = (page, said) => page.cards.includes(` ${said} `);

function factIds(facts) {
  const ids = Object.keys(facts);
  const known = new Map();
  return (token) => {
    const wanted = token.toLowerCase();
    if (!known.has(wanted)) known.set(wanted, facts[wanted] ? wanted : (ids.filter((id) => id.startsWith(wanted))[0] ?? null));
    return known.get(wanted);
  };
}

function partFiles(slug) {
  const folder = join(PAGES, slug);
  return [join(folder, "frame.html"), ...readdirSync(join(folder, "chapters")).filter((name) => name.endsWith(".html")).map((name) => join(folder, "chapters", name))];
}

function closeOf(html, start) {
  let depth = 0;
  for (const match of html.slice(Math.max(start, 0)).matchAll(/<(\/?)figure\b/g)) {
    depth += match[1] ? -1 : 1;
    if (!depth) return Math.max(start, 0) + match.index;
  }
  return html.length;
}

function figureLines(slug, wanted) {
  const missed = [];
  for (const [figure, facts] of wanted) {
    const file = partFiles(slug).find((path) => new RegExp(`<figure\\b[^>]*\\sid="${figure}"`).test(readFileSync(path, "utf8")));
    const html = file ? readFileSync(file, "utf8") : "";
    const start = html.search(new RegExp(`<figure\\b[^>]*\\sid="${figure}"`));
    const end = closeOf(html, start);
    const body = html.slice(start, end);
    const line = /<p class="fig-cap fig-words"><span class="s" data-src="([^"]*)">[^<]*<\/span><\/p>/.exec(body);
    const place = /<p\b[^>]*\bdata-src-line\b[^>]*><\/p>/.exec(body);
    if (!file || (!line && !place)) {
      missed.push(figure);
      continue;
    }
    const ids = [...new Set([...(line ? line[1].split(/\s+/) : []), ...facts])];
    const made = `<p class="${LINE_CLASS}"><span class="s" data-src="${ids.join(" ")}">${LINE_TEXT}</span></p>`;
    const next = line ? body.replace(line[0], () => made) : body.replace(place[0], () => `${made}\n${place[0]}`);
    writeFileSync(file, html.slice(0, start) + next + html.slice(end));
  }
  return missed;
}

function sourceFinder(held, slug) {
  const entries = Object.entries(held.sources);
  return (source) => {
    const url = address(source.url);
    const title = words(source.title);
    const found = (url && entries.find(([, one]) => one.url === source.url)) || (url && entries.find(([, one]) => address(one.url) === url)) || (title && entries.find(([, one]) => words(one.title) === title && (one.year ?? null) === (source.year ?? null)));
    if (found) return { id: found[0], made: false };
    const hash = createHash("sha256").update(url || title).digest("hex");
    const id = [hash.slice(0, 8), hash.slice(8, 12), hash.slice(12, 16), hash.slice(16, 20), hash.slice(20, 32)].join("-");
    if (!source.title) return null;
    held.sources[id] = { title: source.title, authors: source.authors ?? [], publisher: source.publisher ?? null, year: source.year ?? null, url: source.url ?? null, kind: source.kind ?? null, reliability: source.grade ?? null, page: held.pages[0].slug };
    entries.push([id, held.sources[id]]);
    return { id, made: true };
  };
}

function homeOf(row, facts, find, told, drawn, homes) {
  const chosen = homes.quotes?.[row.said] ?? [...row.units].map((unit) => homes.units?.[unit]).find(Boolean) ?? [...row.claims.values()].flat().map((claim) => homes.facts?.[claim]).find(Boolean);
  if (chosen) {
    const id = find(chosen);
    if (id && told.has(id)) return { id };
    return { why: `homes.json sends it to ${chosen}, which no sentence of the page cites` };
  }
  const claims = [...row.claims.values()];
  const all = [...new Set(claims.flat())];
  const holds = (id) => facts[id]?.citations.some((citation) => words(citation.quote) === row.said);
  const alone = claims.filter((list) => list.length === 1).map((list) => list[0]);
  const tellers = [...alone.filter((id) => told.has(id)), ...all.filter((id) => told.has(id) && holds(id))];
  if (tellers.length) return { id: tellers[0] };
  const figured = [...alone, ...all.filter(holds)].find((id) => drawn.has(id));
  if (figured) return { id: figured, figures: drawn.get(figured) };
  const holder = Object.keys(facts).filter((id) => facts[id].citations.some((citation) => ` ${words(citation.quote)} `.includes(` ${row.said} `)));
  const teller = holder.find((id) => told.has(id)) ?? holder.find((id) => drawn.has(id));
  if (teller) return told.has(teller) ? { id: teller } : { id: teller, figures: drawn.get(teller) };
  if (!all.length) return { why: "the stored version names no fact for it" };
  if (all.some((id) => told.has(id) || drawn.has(id))) return { why: `it stood behind ${all.length} facts together and none of them holds it` };
  return { why: all.some((id) => facts[id]) ? "its fact is held but told nowhere on the page" : "its fact is not among the page's held facts" };
}

function stitched(craft) {
  const run = spawnSync(process.execPath, [join(CRAFTS, craft, "stitch.mjs")], { cwd: REPO, encoding: "utf8" });
  if (run.status !== 0) fail(`${craft}: the page's own build failed\n${run.stderr}${run.stdout}`);
}

function worked(craft, chosen, homes) {
  const slug = craft.toLowerCase();
  const versions = storedVersions(chosen.stored, slug);
  const blocks = chosen.blocks ? (json(chosen.blocks)[slug] ?? []) : [];
  if (!versions.length && !blocks.length) return { slug, none: true };
  if (!chosen.check) stitched(craft);
  const before = builtPage(slug);
  const citationsPath = join(CRAFTS, craft, "citations.json");
  const citationsText = readFileSync(citationsPath, "utf8");
  const held = JSON.parse(citationsText);
  const classesPath = join(CRAFTS, craft, "source-classes.json");
  const classesText = existsSync(classesPath) ? readFileSync(classesPath, "utf8") : "{}\n";
  const classes = JSON.parse(classesText);
  const find = factIds(held.facts);
  const told = new Set(before.sentences.flatMap((sentence) => sentence.tokens.map(find)).filter(Boolean));
  const drawn = new Map();
  for (const figure of before.figures) for (const token of figure.tokens) if (find(token)) drawn.set(find(token), [...(drawn.get(find(token)) ?? []), figure.id]);
  const sourceOf = sourceFinder(held, slug);
  const missing = storedQuotes(versions, blocks).filter((row) => !stands(before, row.said));
  const homeless = [];
  const shown = new Set();
  const made = new Set();
  const lines = new Map();
  const placed = [];
  const byFigure = new Map();
  const homesOf = missing.map((row) => [row, homeOf(row, held.facts, find, told, drawn, homes)]);
  for (const [, home] of homesOf) for (const figure of home.figures ?? []) byFigure.set(figure, (byFigure.get(figure) ?? 0) + 1);
  for (const [row, home] of homesOf) {
    const source = home.id ? sourceOf(row.source) : null;
    if (!home.id || !source) {
      homeless.push({ row, why: home.why ?? "its source has no title in any stored version" });
      continue;
    }
    if (source.made) made.add(held.sources[source.id].title);
    const fact = held.facts[home.id];
    const has = (citation) => ` ${words(citation.quote)} `.includes(` ${row.said} `);
    if (!fact.citations.some(has)) fact.citations.push({ sourceId: source.id, quote: row.quote, locator: row.locator });
    const kept = fact.citations.find(has);
    const url = address(held.sources[kept.sourceId].url);
    for (const [key, entry] of Object.entries(classes)) {
      if (!entry?.hide || !url || address(key) !== url) continue;
      delete entry.hide;
      shown.add(key);
    }
    if (home.figures) {
      const figure = [...home.figures].sort((a, b) => byFigure.get(b) - byFigure.get(a))[0];
      lines.set(figure, new Set([...(lines.get(figure) ?? []), home.id]));
    }
    placed.push({ row, home });
  }
  const books = booksBack(versions, held, told, sourceOf);
  const out = { slug, books, missing: missing.length, sentence: placed.filter(({ home }) => !home.figures).length, figure: placed.filter(({ home }) => home.figures).length, figures: lines.size, homeless, made: [...made], shown: [...shown], bytes: [before.bytes], sources: [Object.keys(before.cites.s).length] };
  if (chosen.check) return out;
  written(citationsPath, held, citationsText);
  if (existsSync(classesPath)) written(classesPath, classes, classesText);
  out.missed = figureLines(slug, lines);
  stitched(craft);
  const worksPath = join(CRAFTS, craft, "source-works.json");
  const { before: listedBefore, noWork } = unlisted(versions, builtPage(slug), held, existsSync(worksPath) ? json(worksPath) : {});
  beforeList(slug, listedBefore);
  stitched(craft);
  out.before = listedBefore.map((source) => source.title);
  out.noWork = noWork.map((source) => source.title);
  const after = builtPage(slug);
  out.lost = [...new Set(Object.values(before.cites.c).flat().map((entry) => words(entry[2])))].filter((said) => said && !stands(after, said)).length;
  out.still = placed.filter(({ row }) => !stands(after, row.said)).map(({ row, home }) => `${home.id} ${row.quote}`);
  out.bytes.push(after.bytes);
  out.sources.push(Object.keys(after.cites.s).length);
  const titles = (cites) => new Map(Object.values(cites.s).map((entry) => [`${entry[6]}|${entry[2]}`, entry[0]]));
  const now = titles(after.cites);
  out.renumbered = [...titles(before.cites)].filter(([key, number]) => now.get(key) !== number).length;
  return out;
}

const chosen = options(process.argv.slice(2));
const homes = existsSync(HOMES) ? json(HOMES) : {};
const crafts = readdirSync(CRAFTS).filter((name) => existsSync(join(CRAFTS, name, "stitch.mjs")) && (chosen.all || chosen.pages.includes(name.toLowerCase())));
for (const slug of chosen.pages) if (!crafts.some((craft) => craft.toLowerCase() === slug)) fail(`${slug} has no stitch.mjs of its own`);
const list = {};
let bad = 0;
for (const craft of crafts) {
  const told = worked(craft, chosen, homes[craft.toLowerCase()] ?? {});
  if (told.none) {
    console.log(`${told.slug}: no stored version, nothing to put back`);
    continue;
  }
  list[told.slug] = told.homeless.map(({ row, why }) => ({ quote: row.quote, locator: row.locator, title: row.source.title, address: row.source.url, units: [...row.units], facts: [...new Set([...row.claims.values()].flat())], why }));
  console.log(`${told.slug}: ${told.missing} missing; ${told.sentence} to a sentence's card, ${told.figure} to ${told.figures} figures, ${told.homeless.length} with no home; ${told.made.length} sources new to the page's file, ${told.shown.length} hidden sources shown again`);
  if (told.books) console.log(`  ${told.books} times a book stands again as a source of the fact it was named for`);
  if (!chosen.check) {
    for (const title of told.before) console.log(`  ${BEFORE_HEAD}: ${title}`);
    for (const title of told.noWork) console.log(`  stays out: ${title}`);
    console.log(`  now ${told.still.length} of the placed still missing, ${told.lost} earlier quotations gone, sources ${told.sources.join(" to ")}, ${told.renumbered} renumbered, index.html ${told.bytes.join(" to ")} bytes`);
    for (const one of told.still) console.log(`  STILL ${one}`);
    for (const figure of told.missed) console.log(`  NO PLACE in ${figure}`);
    if (told.still.length || told.lost || told.missed.length) bad += 1;
  }
  for (const title of told.made) console.log(`  new source: ${title}`);
  for (const url of told.shown) console.log(`  shown again: ${url}`);
}
if (chosen.list) writeFileSync(chosen.list, `${JSON.stringify(list, null, 1)}\n`);
process.exitCode = bad ? 1 : 0;
