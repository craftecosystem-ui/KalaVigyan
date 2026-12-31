import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const LISTS = join(ROOT, "tools", "nothing_lost", "inventory");
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const KINDS = ["fact", "quote", "source", "figure", "picture", "link", "value", "doing"];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const plain = (text) => text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (ENTITIES[name] ?? all)));
const flat = (text) => plain(text).replace(/\s+/g, " ").trim();
const said = (text) => flat(text).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
const unsigned = (url) => plain(url).replace(/\?.*X-Amz-.*$/i, "");
const address = (url) => unsigned(url).replace(/^https?:\/\/(www\.)?/, "").replace(/#.*$/, "").replace(/\/$/, "").toLowerCase().replace(/^(?:(?:ia|dn)\d+\.[a-z]+\.)archive\.org\/\d+\/items\//, "archive.org/items/");
const fileOf = (src) => plain(src).split(/[?#]/)[0].split("/").pop().replace(/[-.][0-9a-f]{8,}(?=\.\w+$)/, "").replace(/(-\d+)?\.(avif|webp|jpe?g|png|svg|gif|mp4|webm|mp3|m4a|ogg|wav)$/i, "").toLowerCase();

function valueInTable(one, table) {
  const [[place], ...numbers] = one.needs;
  return table.includes(place) && one.word.some((word) => table.toLowerCase().includes(word)) && numbers.every((ways) => ways.some((way) => numberAt(way).test(table)));
}

const told = (html) => plain(html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<\/?[a-z][^<>]*>/gi, " ").replace(/\s+/g, " ")).replace(/(?<=\d),(?=\d{2,3}(?:\D|$))/g, "");

export function readPage(html) {
  const written = /<script[^>]*id="kv-cites"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  const cites = written ? JSON.parse(written[1]) : { s: {}, c: {} };
  const ids = new Set([...html.matchAll(/f:((?:[0-9a-f-]{36}\+?)+)/g)].flatMap((found) => found[1].match(UUID) ?? []));
  const open = html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, "");
  const listed = (found) => found.split(/[\s,+]+/).map((id) => id.slice(0, 8));
  const passages = new Set([
    ...[...open.matchAll(/<(\w+)\b[^>]*\sdata-(?:src|fact)="([0-9a-f -]{8,})"[^>]*>([\s\S]*?)<\/\1>/g)].filter((found) => /[\p{L}\p{N}]/u.test(found[3].replace(/<button\b[\s\S]*?<\/button>|<[^>]+>/g, ""))).flatMap((found) => listed(found[2])),
    ...[...open.matchAll(/\sdata-facts="([0-9a-f, -]{8,})"/g)].flatMap((found) => listed(found[1])),
  ]);
  const media = [...html.matchAll(/["'(= ,]([^"'()\s,=]+\.(?:avif|webp|jpe?g|png|svg|gif|mp4|webm|mp3|m4a|ogg|wav))(?=["')\s?#,])/gi)].map((found) => found[1]);
  const words = said(html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<\/?[a-z][^<>]*>/gi, " "));
  const quotes = new Set(Object.values(cites.c ?? {}).flat().map((one) => said(one[2] ?? "")).filter(Boolean));
  return {
    facts: ids,
    passages,
    quotes: [...quotes],
    sources: Object.values(cites.s ?? {}).map((one) => ({ url: one[6] ?? "", title: flat(one[2] || one[1] || "") })),
    figures: new Map([...html.matchAll(/<figure\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)(?=<figure\b|<\/figure>)/g)].map((found) => [found[1], flat((/<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>/.exec(found[2]) ?? /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/.exec(found[2]) ?? ["", ""])[1].replace(/<[^>]+>/g, " ")).slice(0, 160)])),
    ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((found) => found[1])),
    pictures: new Set(media.map(fileOf).filter((name) => name.length > 3)),
    links: new Set([...html.matchAll(/\shref="(https?:[^"]+)"/g)].map((found) => plain(found[1]))),
    addresses: new Set([...html.matchAll(/https?:[^"'\s<>\\]+/g)].map((found) => address(found[0]))),
    words,
    close: told(html),
    tables: (html.match(/<table[\s\S]*?<\/table>/g) ?? []).map(told),
    html,
  };
}

const TITLE = 45;
const NEAR = 500;
const numberAt = (text) => new RegExp(`(?<![\\d.,])${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\d|[.,]\\d)`);

function valueStands(one, text) {
  const [[place], ...numbers] = one.needs;
  for (let at = text.indexOf(place); at >= 0; at = text.indexOf(place, at + 1)) {
    const round = text.slice(Math.max(0, at - NEAR), at + NEAR);
    if (numbers.every((ways) => ways.some((way) => numberAt(way).test(round))) && one.word.some((word) => round.toLowerCase().includes(word))) return true;
  }
  return false;
}

export const HOLDS = {
  fact: (one, page) => page.passages.has(one.id.slice(0, 8)),
  quote: (one, page) => page.quotes.some((quote) => quote.includes(said(one.id))) || page.words.includes(said(one.id)),
  source: (one, page) => page.addresses.has(address(one.id)) || page.sources.some((source) => said(source.title).slice(0, TITLE) === said(one.was).slice(0, TITLE)),
  figure: (one, page) => page.ids.has(one.id),
  picture: (one, page) => page.pictures.has(one.id) || (/^[0-9a-f]{12}$/.test(one.id) && page.html.includes(one.id)),
  link: (one, page) => page.addresses.has(address(one.id)),
  value: (one, page) => valueStands(one, page.close) || page.tables.some((table) => valueInTable(one, table)),
  doing: (one, page) => (one.file ? existsSync(join(ROOT, one.file)) && (one.has ?? []).length > 0 && one.has.every((text) => readFileSync(join(ROOT, one.file), "utf8").includes(text)) : Boolean(one.at || one.has || one.any)) && (!one.any || one.any.some((id) => page.ids.has(id))) && (one.at ?? []).every((id) => page.ids.has(id)) && (one.file ? [] : (one.has ?? [])).every((text) => page.words.includes(said(text)) || page.html.includes(text)),
};

export function itemsOf(page, last) {
  const sources = new Set(page.sources.map((one) => address(one.url)));
  return [
    ...[...page.facts].map((id) => ({ kind: "fact", id })),
    ...(page.facts.size ? [] : page.quotes.map((quote) => ({ kind: "quote", id: quote.slice(0, 90) }))),
    ...page.sources.filter((one) => one.url).map((one) => ({ kind: "source", id: unsigned(one.url), was: one.title })),
    ...[...page.figures].map(([id, was]) => ({ kind: "figure", id, was })),
    ...[...page.pictures].map((id) => ({ kind: "picture", id })),
    ...[...page.links].filter((url) => !sources.has(address(url)) && !/^https?:\/\/([\w-]+\.)?(kalavigyan\.|localhost)/.test(url)).map((id) => ({ kind: "link", id: unsigned(id) })),
  ].map((one) => ({ ...one, last }));
}

const keyOf = (one) => `${one.kind} ${one.kind === "source" || one.kind === "link" ? address(one.id) : one.id}`;

export function taken(items, page, last) {
  const held = new Map(items.map((one) => [keyOf(one), one]));
  for (const one of items) if (HOLDS[one.kind](one, page)) one.last = last;
  for (const one of itemsOf(page, last)) if (!held.has(keyOf(one))) held.set(keyOf(one), one);
  return [...held.values()].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.id < b.id ? -1 : 1));
}

export function exceptionsFor(list, name) {
  for (const one of list) {
    for (const field of ["page", "kind", "id", "reason", "by"]) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`an exception names no ${field}: ${JSON.stringify(one)}`);
    if (!KINDS.includes(one.kind)) throw new Error(`an exception names an unknown kind: ${JSON.stringify(one)}`);
    if (one.reason.trim().split(/\s+/).length < 4) throw new Error(`an exception's reason is not a reason: ${JSON.stringify(one)}`);
  }
  return new Map(list.filter((one) => one.page === name).map((one) => [keyOf(one), one]));
}

export function judged(items, page, exceptions) {
  const verdict = { there: [], elsewhere: [], removed: [], lost: [], broken: [] };
  for (const one of items) {
    if (HOLDS[one.kind](one, page)) { verdict.there.push(one); continue; }
    const pass = exceptions.get(keyOf(one));
    if (!pass) verdict.lost.push(one);
    else if (!pass.says && !pass.at) verdict.removed.push({ ...one, reason: pass.reason, by: pass.by });
    else if ((!pass.says || page.words.includes(said(pass.says))) && (!pass.at || page.ids.has(pass.at))) verdict.elsewhere.push({ ...one, reason: pass.reason });
    else verdict.broken.push({ ...one, reason: `the exception says it stands at "${pass.at ?? pass.says}", and nothing stands there` });
  }
  return verdict;
}

export const struck = (before, now) => { const held = new Set(now.map(keyOf)); return before.filter((one) => !held.has(keyOf(one))); };

export const written = (list) => `${JSON.stringify({ page: list.page, read: list.read, cannotBeRead: list.cannotBeRead }).slice(0, -1)},"items":[\n${list.items.map((one) => JSON.stringify(one)).join(",\n")}\n]}\n`;

function fromGit(ref, path) {
  try { return execFileSync("git", ["show", `${ref}:${path}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; }
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { against: { type: "string", default: "origin/main" }, take: { type: "string" }, from: { type: "string" }, all: { type: "boolean", default: false }, json: { type: "string" } } });
  const names = positionals.length ? positionals : readdirSync(LISTS).filter((file) => file.endsWith(".json")).map((file) => file.slice(0, -5));
  const table = [];
  const exceptions = JSON.parse(readFileSync(join(ROOT, "tools", "nothing_lost", "exceptions.json"), "utf8"));
  if (!values.take && !fromGit(values.against, "README.md")) throw new Error(`${values.against} cannot be read: fetch it first`);
  for (const name of names) {
    const [file, path] = [join(LISTS, `${name}.json`), `frontend/public/monographs/${name}/index.html`];
    const list = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { page: name, read: [], cannotBeRead: "", items: [] };
    const page = readPage(readFileSync(values.from ?? join(ROOT, path), "utf8"));
    if (values.take) {
      list.items = taken(list.items, page, values.take);
      if (!list.read.includes(values.take)) list.read.push(values.take);
      writeFileSync(file, written(list));
      continue;
    }
    const mine = exceptionsFor(exceptions, name);
    const before = fromGit(values.against, path);
    const verdict = judged(before ? taken(structuredClone(list.items), readPage(before), values.against) : list.items, page, mine);
    const old = fromGit(values.against, `tools/nothing_lost/inventory/${name}.json`);
    verdict.struck = old ? struck(JSON.parse(old).items, list.items) : [];
    const red = verdict.lost.length + verdict.broken.length + verdict.struck.length;
    table.push({ page: name, before: Object.values(verdict).flat().length - verdict.struck.length, there: verdict.there.length, elsewhere: verdict.elsewhere.length, removed: verdict.removed.length, lost: red, verdict });
    console.log(`\n${red ? "RED  " : "green"} ${name}: ${verdict.there.length} there, ${verdict.elsewhere.length} told elsewhere, ${verdict.removed.length} removed with a reason, ${red} lost`);
    for (const [word, some] of [["lost", verdict.lost], ["exception does not hold", verdict.broken], ["struck from the inventory", verdict.struck]]) for (const kind of KINDS) {
      const these = some.filter((one) => one.kind === kind);
      if (these.length) console.log(`  ${word}: ${these.length} ${kind}${these.length > 1 ? "s" : ""}`);
      for (const one of these.slice(0, values.all ? Infinity : 15)) console.log(`    ${one.id}${one.was ? `  ${one.was}` : ""}  (last in ${one.last})${one.reason ? `: ${one.reason}` : ""}`);
      if (!values.all && these.length > 15) console.log(`    and ${these.length - 15} more: --all`);
    }
  }
  if (values.json) writeFileSync(values.json, JSON.stringify(table, null, 1));
  if (table.some((one) => one.lost)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
