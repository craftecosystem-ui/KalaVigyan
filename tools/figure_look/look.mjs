import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { builtPageWide } from "./lib/server/builtPageWide.ts";

const SLUG = process.env.SLUG;
const OUT = process.env.OUT;
const root = resolve("public");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
  const file = resolve(root, `.${path.endsWith("/") ? `${path}index.html` : path}`);
  if (!file.startsWith(root + sep)) return response.writeHead(403).end();
  try {
    const was = file.endsWith("was.html");
    let body = await readFile(was ? process.env.WAS : file);
    if (was || file.endsWith("index.html")) body = Buffer.from(builtPageWide(SLUG, body.toString("utf8")));
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((done) => server.listen(4100, done));
await mkdir(OUT, { recursive: true });
const URL_ = `http://localhost:4100/monographs/${SLUG}/`;
const uday = SLUG.startsWith("uday");
const IDS = uday ? ["fig-spoon-twice", "fig-range", "fig-mk-boards", "fig-mk-stages", "fig-gr-length", "fig-gr-plank", "fig-gr-knot"] : ["fig-great-eye", "fig-upright-blow", "fig-stopped-stone", "fig-six-stages", "fig-one-slice", "fig-rock-of-years", "fig-record-in-rock"];
const LOOKS = [
  { name: "390", w: 390, h: 844, touch: true, dpr: 2 }, { name: "390-dark", w: 390, h: 844, touch: true, dpr: 2, dark: true },
  { name: "834", w: 834, h: 1112, touch: true }, { name: "1024", w: 1024, h: 768 }, { name: "1200", w: 1200, h: 800 },
  { name: "1440", w: 1440, h: 900 }, { name: "1440-dark", w: 1440, h: 900, dark: true }, { name: "1536", w: 1536, h: 864 },
  { name: "2560", w: 2560, h: 1300 }, { name: "2560-dark", w: 2560, h: 1300, dark: true },
  { name: "1440-noscript", w: 1440, h: 900, still: true }, { name: "390-noscript", w: 390, h: 844, still: true },
  { name: "large-390", w: 390, h: 844, touch: true, dpr: 2, large: true }, { name: "large-1024", w: 1024, h: 768, large: true }, { name: "large-1200", w: 1200, h: 800, large: true }, { name: "large-1440", w: 1440, h: 900, large: true }
];
const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
const report = [];
const note = (line) => { report.push(line); console.log(line); };
async function open(look) {
  const context = await browser.newContext({ viewport: { width: look.w, height: look.h }, deviceScaleFactor: look.dpr ?? 1, hasTouch: !!look.touch, isMobile: !!look.touch && look.w < 700, colorScheme: look.dark ? "dark" : "light", javaScriptEnabled: !look.still, reducedMotion: look.reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  page.on("pageerror", (error) => note(`${look.name} PAGE ERROR ${error.message}`));
  page.on("response", (answer) => { if (answer.status() >= 400 && !answer.url().includes("/api/")) note(`${look.name} ${answer.status()} ${answer.url()}`); });
  await page.goto(URL_ + (look.was ? "was.html" : ""), { waitUntil: "load" });
  if (look.site) await page.evaluate(() => document.documentElement.setAttribute("data-larger-text", "true"));
  if (look.large) await page.addStyleTag({ content: ":root { font-size: 130% !important; --text-zoom: 1.3 !important; }" });
  if (!look.still) await page.addStyleTag({ content: ".kv-menubar, .kv-rail, .kv-rail-go { visibility: hidden !important; }" });
  return { context, page };
}
async function reach(page, id) {
  const fig = page.locator(`#${id}`);
  await fig.scrollIntoViewIfNeeded();
  const box = await fig.boundingBox();
  for (let y = 0; y < box.height + 900; y += 600) await page.mouse.wheel(0, 0).catch(() => {});
  await page.waitForTimeout(500);
  await fig.locator("img").evaluateAll((all) => Promise.all(all.map((one) => { one.loading = "eager"; return one.complete && one.naturalWidth ? 0 : new Promise((done) => { one.onload = one.onerror = done; setTimeout(done, 8000); }); }))).catch(() => {});
  const poor = await fig.locator("img").evaluateAll((all) => Promise.all(all.map((one) => one.decode().then(() => "", (error) => `${one.currentSrc.split("/").pop()} ${error.message}`))).then((list) => list.filter(Boolean))).catch(() => []);
  const states = await fig.locator("img").evaluateAll((all) => all.filter((one) => /drawn-/.test(one.currentSrc || one.src)).map((one) => `${(one.currentSrc || "none").split("/").pop()} complete ${one.complete} ${one.naturalWidth}`)).catch(() => []);
  if (states.some((one) => /none|false| 0$/.test(one))) note(`STATE ${id}: ${states.join("; ")}`);
  if (poor.length) note(`NOT DRAWN ${id}: ${poor.join("; ")}`);
  await page.waitForTimeout(1200);
  return fig;
}
const shot = (target, name) => target.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 }).catch((error) => note(`${name} no picture: ${error.message.split("\n")[0]}`));
const said = (page, id) => page.locator(`#${id} [data-fig-status]`).textContent();
const wideNow = (page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth, out = [];
  for (const el of document.querySelectorAll("main *")) {
    const r = el.getBoundingClientRect(); if (!r.width || r.right <= w + 1 || el.closest("svg")?.contains(el) && el.tagName !== "svg") continue;
    let clip = false; for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) if (getComputedStyle(up).overflowX !== "visible") { clip = true; break; }
    if (!clip) out.push(`${el.tagName}.${el.className?.baseVal ?? el.className}#${el.closest("[id]")?.id} ${Math.round(r.right - w)} "${el.textContent.trim().slice(0, 30)}"`);
  }
  return { page: document.documentElement.scrollWidth, w, font: getComputedStyle(document.documentElement).fontSize, out: out.length, list: out.slice(-12) };
});
const SRC = ".src-group { min-width: 0; } .kv-src-li { grid-template-columns: minmax(0, 1fr); } .src small > *, .kv-src-link { min-width: 0; overflow-wrap: anywhere; }";
for (const [w, h] of [[360, 780], [768, 1024], [1440, 900]]) for (const text of ["ordinary", "larger", "130"]) for (const was of [true, false]) {
  const { context, page } = await open({ name: `${w}-${text}`, w, h, touch: w < 1000, was, site: text === "larger", large: text === "130" });
  await page.waitForTimeout(1200);
  const m = await wideNow(page);
  note(`WIDE ${was ? "main" : "now "} ${w} ${text}: page ${m.page} in ${m.w}, root ${m.font}, sticking out in main: ${m.out}${m.out ? " | " + m.list.join(" ; ") : ""}`);
  if (!was && (m.out || m.page > m.w)) { await page.addStyleTag({ content: SRC }); const k = await wideNow(page); note(`WIDE with source rules ${w} ${text}: page ${k.page}, out ${k.out} ${k.list.join(" ; ")}`); }
  if (uday && w === 768) for (const id of ["fig-words", "kv-sources"]) { const t = page.locator(`[id="${id}"]`); if (await t.count()) { await t.scrollIntoViewIfNeeded(); await t.locator("img").evaluateAll((all) => all.forEach((one) => { one.loading = "eager"; })); await page.waitForTimeout(900); await shot(t, `${id}-${was ? "main" : "now"}-${text}`); } }
  await context.close();
}
if (!uday) for (const look of [{ name: "768-larger", w: 768, h: 1024, site: true }, { name: "1024-ordinary", w: 1024, h: 768 }, { name: "1024-larger", w: 1024, h: 768, site: true }, { name: "1024-130", w: 1024, h: 768, large: true }, { name: "1200-130", w: 1200, h: 800, large: true }, { name: "1440-130", w: 1440, h: 900, large: true }]) {
  const { context, page } = await open(look); await shot(await reach(page, "fig-rock-of-years"), `rock-${look.name}`); await context.close();
}
await writeFile(`${OUT}/report.txt`, report.join("\n"));
await browser.close();
server.close();
