import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { builtPageWide, wideStyles } from "../../frontend/lib/server/builtPageWide.ts";
import { comparePages, compareSeen, compareUses, lostTwice, replacedFaults } from "./compare.mjs";
import { correctedIn, correctionsFor, coversFor, filledFaults, filledFor, filledIn, freedFor, replacedFor, replacedIn, saidFor, saidRight, shapedIn, shapeFaults, shapesFor, sortedCorrections, uncoveredIn } from "./corrections.mjs";
import { namesOf } from "./names.mjs";
import { installEyes, openedByKit, servedItems } from "./page.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FRONTEND = join(ROOT, "frontend");
const { chromium } = createRequire(join(FRONTEND, "package.json"))("@playwright/test");
const { values, positionals } = parseArgs({ allowPositionals: true, options: { against: { type: "string", default: "origin/main" }, old: { type: "string" }, new: { type: "string" }, out: { type: "string", default: join(tmpdir(), "nothing-lost") }, all: { type: "boolean", default: false } } });
const local = !values.new;
const WIDTHS = [360, 1440, 1920];
const READINGS = 4;
const PER_LIST = values.all ? Infinity : 25;
const NAMES = `void (window.kvNamesOf = ${namesOf}, window.kvCorrectedIn = ${correctedIn}, window.kvShapedIn = ${shapedIn}, window.kvReplacedIn = ${replacedIn}, window.kvUncoveredIn = ${uncoveredIn}, window.kvFilledIn = ${filledIn})`;
const CORRECTIONS = JSON.parse(readFileSync(join(ROOT, "tools", "nothing_lost", "corrections.json"), "utf8"));
const TYPES = { js: "text/javascript", css: "text/css", svg: "image/svg+xml", json: "application/json", webp: "image/webp", jpg: "image/jpeg", png: "image/png", avif: "image/avif", woff2: "font/woff2" };

const SERVING = ["frontend/public/monographs", "frontend/app/monographs/wide", "frontend/app/wide-tokens.css", "frontend/lib/server/builtPageWide.ts"];

function mainFolder() {
  const folder = mkdtempSync(join(tmpdir(), "nothing-lost-main-"));
  const packed = join(folder, "main.tar");
  execFileSync("git", ["archive", "--format=tar", "-o", packed, values.against, ...SERVING], { cwd: ROOT });
  execFileSync("tar", ["-xf", "main.tar"], { cwd: folder });
  return join(folder, "frontend");
}

function serve(folder, page) {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://x");
    const asked = /^\/page\/([\w-]+)$/.exec(pathname);
    if (asked) {
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(page(asked[1], readFileSync(join(folder, "monographs", asked[1], "index.html"), "utf8")));
      return;
    }
    const file = [folder, join(FRONTEND, "public")].map((base) => join(base, decodeURIComponent(pathname))).find((path) => /\.\w+$/.test(path) && existsSync(path));
    response.statusCode = file ? 200 : 404;
    if (file) response.setHeader("content-type", TYPES[file.split(".").pop()] ?? "application/octet-stream");
    response.end(file && readFileSync(file));
  });
  return new Promise((done) => server.listen(0, () => done({ server, base: `http://localhost:${server.address().port}` })));
}

async function opened(browser, url, width, { known, corrections = [], shapes = [], covers = [], replaced = [], freed = [], filled = [], side = "was", still = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: Math.round(Math.max(780, width * 0.5625)) }, reducedMotion: "reduce", isMobile: width < 640, hasTouch: width < 640 });
  const page = await context.newPage();
  const errors = [];
  if (still) await page.route(/\/kit\/monograph[\w.-]*\.js/, (route) => route.abort());
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
  await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0.42;
    HTMLMediaElement.prototype.play = function play() {
      this.dispatchEvent(new Event("play"));
      return Promise.resolve();
    };
    SpeechSynthesis.prototype.speak = () => {};
    SpeechSynthesis.prototype.cancel = () => {};
    window.kvPicturesInHand = 0;
    const { toBlob } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.toBlob = function counted(done, ...rest) {
      window.kvPicturesInHand += 1;
      const ready = (blob) => {
        window.kvPicturesInHand -= 1;
        done(blob);
      };
      try {
        toBlob.call(this, ready, ...rest);
      } catch (error) {
        window.kvPicturesInHand -= 1;
        throw error;
      }
    };
  });
  await page.goto(url, { waitUntil: "load", timeout: 90000 });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  if (!still) await drawnOut(page);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((to) => scrollTo(0, to), y);
    await page.waitForTimeout(40);
  }
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await arrived(page, url);
  if (!still) await drawnOut(page);
  await page.clock.fastForward(6000);
  await page.evaluate(NAMES);
  if (!still && (await page.evaluate(openedByKit))) await drawnOut(page);
  const uncovered = await page.evaluate((list) => window.kvUncoveredIn(document.querySelector("main"), list), covers);
  covers.forEach((one, at) => uncovered[at] || errors.push(`covered ${one.covered}: no button "${one.by}" is shown in it`));
  if (covers.length) {
    await page.clock.fastForward(5000);
    await drawnOut(page);
  }
  await page.evaluate(installEyes, { known, corrections, shapes, replaced, freed, filled, side });
  return { context, page, errors };
}

async function arrived(page, url) {
  for (let quiet = 0, tries = 0, before = -1; quiet < 5; tries += 1) {
    if (tries === 600) throw new Error(`${url}: the rest of the page did not come, so nothing can be compared`);
    await page.waitForTimeout(100);
    const { waits, parts } = await page.evaluate(() => ({ waits: document.querySelector("[data-kv-deferred]") !== null, parts: document.querySelectorAll("main *").length }));
    quiet = !waits && parts === before ? quiet + 1 : 0;
    before = parts;
  }
}

async function drawnOut(page) {
  for (let quiet = 0, tries = 0, before = -1; quiet < 5 && tries < 300; tries += 1) {
    await page.waitForTimeout(100);
    await page.clock.runFor(60);
    const { waits, parts } = await page.evaluate((native) => ({ waits: (native && window.KV === undefined) || Boolean(document.querySelector("main [aria-busy=true], main .kv-sk")), parts: document.querySelectorAll("main *").length }), !local);
    quiet = !waits && parts === before ? quiet + 1 : 0;
    before = parts;
  }
}

async function settled(page) {
  const waits = () => page.evaluate(() => window.kvPicturesInHand > 0 || document.querySelector("main [aria-busy=true]") !== null);
  for (let tries = 0; tries < 100 && (await waits()); tries += 1) {
    await page.waitForTimeout(100);
    await page.clock.runFor(60);
  }
}

const DAY = 86_400_000;
const MORNING = Date.UTC(2027, 0, 1, 9);

async function used(page) {
  const results = [];
  const count = await page.evaluate(() => window.kvEyes.count());
  for (let at = 0; at < count; at += 1) {
    await page.evaluate((index) => window.kvEyes.near(index), at);
    await page.waitForTimeout(60);
    await page.clock.runFor(60);
    await page.clock.setSystemTime(MORNING + at * DAY);
    const one = await page.evaluate((index) => window.kvEyes.use(index), at);
    if (!one.skipped) {
      await page.clock.fastForward(5000);
      await page.clock.runFor(60);
      await settled(page);
      Object.assign(one, await page.evaluate((index) => window.kvEyes.after(index), at));
      await page.keyboard.press("Escape");
    }
    results.push(one);
  }
  return results;
}

function told(title, list) {
  if (!list.length) return;
  console.log(`  ${title}: ${list.length}`);
  for (const item of list.slice(0, PER_LIST)) console.log(`    - ${String(item).slice(0, 220)}`);
  if (list.length > PER_LIST) console.log(`    … ${list.length - PER_LIST} more in the report`);
}

async function stored(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

async function drawn(browser, url) {
  const { context, page } = await opened(browser, url, 1440, { still: true });
  const html = await page.content();
  await context.close();
  return html;
}

const figuresIn = (html) => html.split("<figure").length - 1;

async function bothWhole(browser, before, now) {
  for (let reading = 1; reading <= READINGS; reading += 1) {
    const pages = await Promise.all([before, now].map((url) => drawn(browser, url)));
    const [old, fresh] = pages.map(figuresIn);
    if (old * 2 >= fresh) return pages;
    console.log(`${before} was not whole: ${old} figures beside ${fresh}, reading ${reading} of ${READINGS}`);
  }
  throw new Error(`${before} was not whole in ${READINGS} readings, so nothing can be compared`);
}

async function lookedAt(browser, [before, now], width, corrections, shapes, covers, said, freed, replaced, filled) {
  const old = await opened(browser, before, width, { corrections, shapes, replaced, freed, filled, side: "was" });
  const known = await old.page.evaluate(() => window.kvEyes.known());
  const fresh = await opened(browser, now, width, { known, corrections, shapes, covers, replaced, side: "now" });
  const found = { seen: compareSeen(await old.page.evaluate(() => window.kvEyes.seen()), await fresh.page.evaluate(() => window.kvEyes.seen())), uses: [] };
  if (width === 1440) {
    const [usedOld, usedNew] = await Promise.all([used(old.page), used(fresh.page)]);
    const right = saidRight(usedOld, usedNew, said);
    found.uses = [...right.faults, ...compareUses(right.uses, usedNew)];
    found.controls = { before: usedOld.length, used: usedOld.filter((one) => !one.skipped).length, now: usedNew.length };
  }
  found.errors = fresh.errors.filter((error) => !old.errors.includes(error));
  await old.context.close();
  await fresh.context.close();
  return found;
}

async function checked(browser, blank, name, before, now) {
  const [oldHtml, newHtml] = local ? await Promise.all([before, now].map(stored)) : await bothWhole(browser, before, now);
  const listed = correctionsFor(CORRECTIONS, name);
  const shapes = shapesFor(CORRECTIONS, name);
  const covers = coversFor(CORRECTIONS, name);
  const said = saidFor(CORRECTIONS, name);
  const freed = freedFor(CORRECTIONS, name);
  const replaced = replacedFor(CORRECTIONS, name);
  const filled = filledFor(CORRECTIONS, name);
  const read = async (corrections) => [await blank.evaluate(servedItems, { html: oldHtml, corrections, shapes, replaced, filled, side: "was" }), await blank.evaluate(servedItems, { html: newHtml, corrections, shapes, replaced, filled, side: "now" })];
  const [mainText, pageText] = await read(listed);
  const { made: corrections, idle, faults } = listed.length ? sortedCorrections(listed, mainText.corrected, pageText.corrected) : { made: [], idle: [], faults: [] };
  const [was, is] = corrections.length === listed.length ? [mainText, pageText] : await read(corrections);
  const uncorrected = [...faults, ...shapeFaults(shapes, was.shaped, is.shaped), ...replacedFaults(replaced, was.swapped, is.swapped), ...filledFaults(filled, was.cells, is.cells)];
  const { items, figures, fallen } = comparePages(was, is);
  const report = { name, corrections, shapes, covers, said, freed, replaced, filled, idle, uncorrected, items: { before: was.items.length, now: is.items.length, ...items }, figures: { before: was.figures.length, now: is.figures.length, ...figures }, fallen, hidden: {}, uses: [], errors: [] };
  for (const width of WIDTHS) {
    let found = await lookedAt(browser, [before, now], width, corrections, shapes, covers, said, freed, replaced, filled);
    for (let reading = 1; reading < READINGS && found.seen.hidden.length + found.uses.length + found.errors.length; reading += 1) {
      const again = await lookedAt(browser, [before, now], width, corrections, shapes, covers, said, freed, replaced, filled);
      report.readAgain = [...(report.readAgain ?? []), { width, reading, left: { hidden: found.seen.hidden, uses: found.uses, errors: found.errors } }];
      found = { ...again, seen: { ...again.seen, hidden: lostTwice(found.seen.hidden, again.seen.hidden) }, uses: lostTwice(found.uses, again.uses), errors: lostTwice(found.errors, again.errors) };
    }
    report.hidden[width] = found.seen;
    if (found.controls) [report.uses, report.controls] = [found.uses, found.controls];
    report.errors.push(...found.errors);
  }
  const lost = items.missing.length + items.moved.length + figures.missing.length + figures.changed.length + uncorrected.length + fallen.length + report.uses.length + report.errors.length + Object.values(report.hidden).reduce((sum, seen) => sum + seen.hidden.length, 0);
  console.log(`${lost ? "LOST" : "whole"} ${name}: ${was.items.length} pieces and ${was.figures.length} figures on main, ${figures.same} figures the same to the letter, ${figures.grown} with more in them, ${items.added.length} pieces and ${figures.added.length} figures added, ${report.controls.used} controls used on both`);
  for (const { width, reading, left } of report.readAgain ?? []) console.log(`  read again at ${width}: after reading ${reading}, ${left.hidden.length} things seen, ${left.uses.length} controls and ${left.errors.length} errors differed, kept in the report`);
  told("corrected on purpose", corrections.map((one) => `${one.figure}: "${one.was}" is now "${one.now}": ${one.reason}`));
  told("redrawn or moved on purpose", shapes.map((one) => `${one.redrawn ? "redrawn" : "moved"} ${one.redrawn ?? one.moved}: ${one.reason}`));
  told("covered on purpose, read after its button is pressed", covers.map((one) => `${one.covered}, "${one.by}": ${one.reason}`));
  told("replaced on purpose, each of its pieces told in the new one", replaced.map((one) => `${one.replaced} by ${one.by}: ${one.reason}`));
  told("empty cells filled with cited words", filled.map((one) => `${one.filled}, "${one.was}": ${one.reason}`));
  told("source marks that stay open now", freed.map((one) => `${one.freed}: ${one.reason}`));
  told("a button that says a right number now", said.map((one) => `${one.said}, "${one.by}": "${one.was}" is now "${one.now}": ${one.reason}`));
  told("corrections that excuse nothing here", idle);
  told("corrections that are not there", uncorrected);
  told("missing", items.missing);
  told("out of their order", items.moved);
  told("tallies fallen", fallen);
  told("figures missing", figures.missing.map((figure) => `${figure.id} ${figure.name}`));
  told("figures changed", figures.changed.map((figure) => `${figure.id} ${figure.name}`));
  for (const [width, seen] of Object.entries(report.hidden)) told(`seen on main, not now, at ${width}`, seen.hidden);
  told("controls", report.uses);
  told("new page errors", report.errors);
  return { report, lost };
}

const names = positionals.length ? positionals : readdirSync(join(FRONTEND, "public", "monographs")).filter((name) => name !== "kutch-ajrakh" && existsSync(join(FRONTEND, "public", "monographs", name, "index.html")));
const servers = [];
let bases;
if (local) {
  const folder = mainFolder();
  const main = await import(pathToFileURL(join(folder, "lib", "server", "builtPageWide.ts")).href);
  servers.push(await serve(join(folder, "public"), (name, html) => main.builtPageWide(name, html, main.wideStyles(name, folder))), await serve(join(FRONTEND, "public"), (name, html) => builtPageWide(name, html, wideStyles(name, FRONTEND))));
  bases = names.filter((name) => existsSync(join(folder, "public", "monographs", name, "index.html"))).map((name) => [name, ...servers.map(({ base }) => `${base}/page/${name}`)]);
} else bases = names.map((path) => [path, new URL(path, values.old).href, new URL(path, values.new).href]);

const browser = await chromium.launch();
const blank = await browser.newPage();
await blank.evaluate(NAMES);
mkdirSync(values.out, { recursive: true });
let failed = 0;
for (const [name, before, now] of bases) {
  const { report, lost } = await checked(browser, blank, name, before, now);
  writeFileSync(join(values.out, `${name.replace(/\W+/g, "-").replace(/^-/, "")}.json`), JSON.stringify(report, null, 1));
  failed += lost ? 1 : 0;
}
await browser.close();
for (const { server } of servers) server.close();
console.log(failed ? `${failed} of ${bases.length} pages lost something that is on ${local ? values.against : values.old}` : `Nothing lost on ${bases.length} pages`);
process.exit(failed ? 1 : 0);
