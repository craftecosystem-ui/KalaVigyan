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
const { cutWords } = await import("../tools/page_width/cutWords.mjs");
const TEXTS = [["ordinary", false, 0], ["larger", true, 0], ["130", false, 1.3]];
async function setText(page, [, larger, share]) {
  await page.evaluate(async ({ larger, share }) => { const root = document.documentElement; if (larger) root.setAttribute("data-larger-text", "true"); else root.removeAttribute("data-larger-text"); root.style.setProperty("font-size", share ? `${share * 100}%` : ""); root.style.setProperty("--text-zoom", share ? String(share) : ""); dispatchEvent(new Event("resize")); await new Promise((done) => setTimeout(done, 600)); }, { larger, share });
}
for (const [w, h] of [[360, 780], [768, 1024], [1024, 768], [1440, 900]]) for (const was of [true, false]) {
  const { context, page } = await open({ name: `${was ? "main" : "now"}-${w}`, w, h, was });
  await page.addStyleTag({ content: ".kv-menubar, .kv-rail, .kv-rail-go { visibility: visible !important; }" });
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 30)); } scrollTo(0, 0); await document.fonts.ready; });
  for (const text of TEXTS) {
    await setText(page, text);
    const { over, cut } = await page.evaluate(cutWords);
    note(`CUT ${was ? "main" : "now "} ${w} ${text[0]}: page over by ${over}; ${cut.length} faults`);
    for (const one of cut) note(`   ${one.by} px #${one.in} ${one.part} "${one.words}" ${one.where}`);
    const pics = [...new Set(cut.map((one) => one.in).filter(Boolean)), ...(uday ? [] : ["fig-salt-year", "fig-ring", "fig-salt-skin"])];
    if (w === 768) for (const id of [...new Set(pics)].slice(0, 12)) await shot(page.locator(`[id="${id}"]`).first(), `${id}-${was ? "main" : "now"}-${text[0]}`);
  }
  await context.close();
}
for (const look of LOOKS) {
  const { context, page } = await open(look);
  if (!look.still) {
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    if (wide[0] > wide[1]) note(`${look.name} OVERFLOW ${wide}`);
  }
  for (const id of IDS) {
    const fig = await reach(page, id);
    await shot(fig, `${id}-${look.name}`);
    if (!look.still) {
      const faults = await fig.evaluate((el) => {
        const bad = [];
        for (const one of el.querySelectorAll("button, input, label, p, h3, h4, li, b, summary")) {
          const r = one.getBoundingClientRect(), s = getComputedStyle(one);
          if (!r.width || s.visibility === "hidden") continue;
          if (r.right > innerWidth + 1 || r.left < -1) bad.push(`outside ${one.tagName} ${one.className} ${Math.round(r.left)}..${Math.round(r.right)}`);
          if (one.matches("button, input, summary") && r.height < 39.5) bad.push(`low ${one.tagName} ${one.textContent.slice(0, 20)} ${Math.round(r.height)}`);
          if (parseFloat(s.fontSize) < 12) bad.push(`small ${one.textContent.slice(0, 20)} ${s.fontSize}`);
        }
        return [...new Set(bad)].slice(0, 8);
      });
      if (faults.length) note(`${look.name} ${id}: ${faults.join("; ")}`);
    }
  }
  if (look.still && look.w > 700) {
    await page.emulateMedia({ media: "print" });
    for (const id of IDS) await shot(page.locator(`#${id}`), `${id}-print`);
  }
  await context.close();
}
async function finger(page, from, to, steps = 14) {
  const cdp = await page.context().newCDPSession(page);
  const at = (p) => [{ x: p[0], y: p[1] }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
  for (let i = 1; i <= steps; i += 1) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at([from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps]) }); await page.waitForTimeout(16); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
async function mouse(page, from, to) { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to, { steps: 24 }); await page.mouse.up(); }
async function centre(page, stage) { await stage.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - Math.max(60, (innerHeight - el.getBoundingClientRect().height) / 2), behavior: "instant" })); await page.waitForTimeout(300); const b = await stage.boundingBox(); return (x, y) => [b.x + b.width * x, b.y + b.height * y]; }
for (const look of [{ name: "mouse", w: 1440, h: 1000 }, { name: "big", w: 2560, h: 1300 }, { name: "touch", w: 390, h: 844, touch: true, dpr: 2 }, { name: "calm", w: 1440, h: 1000, reduced: true }]) {
  const { context, page } = await open(look);
  const drag = look.touch ? finger : mouse;
  const press = async (target) => { await target.scrollIntoViewIfNeeded(); await (look.touch ? target.tap() : target.click()); };
  if (uday) {
    const id = "fig-gr-plank", fig = await reach(page, id), stage = fig.locator(".kn-stage");
    let n = 0;
    const keep = async (what) => { await page.waitForTimeout(look.reduced ? 100 : 1400); n += 1; await shot(stage, `work-${look.name}-${n}-${what}`); note(`${look.name} ${what}: ${await said(page, id)}`); };
    let p = await centre(page, stage);
    await drag(page, p(0.1, 0.72), p(0.85, 0.8)); await keep("along");
    p = await centre(page, stage);
    await drag(page, p(0.2, 0.2), p(0.62, look.touch ? 0.62 : 0.9)); await keep("slanting");
    p = await centre(page, stage);
    await drag(page, p(0.4, 0.5), p(0.42, 0.5)); await keep("too-short");
    await press(fig.locator('[data-at="knot"]')); await keep("knot");
    await press(fig.locator('[data-at="clear"]')); await keep("clear");
    await fig.locator('[data-at="clear"]').focus(); await page.keyboard.press("ArrowLeft"); await keep("key-knot");
    await fig.locator(".kn-turn input").focus(); for (let i = 0; i < 11; i += 1) await page.keyboard.press("ArrowRight"); await keep("turn-11");
    for (let i = 0; i < 34; i += 1) await page.keyboard.press("ArrowRight"); await keep("turn-45");
    await press(fig.locator("[data-whole]")); await keep("whole");
    if (look.touch) { p = await centre(page, stage); const y = await page.evaluate(() => scrollY); await finger(page, p(0.5, 0.9), p(0.5, 0.1)); await page.waitForTimeout(500); note(`touch: a finger up the plank scrolls the page by ${await page.evaluate(() => scrollY) - y}`); }
    await shot(fig, `work-${look.name}-end`);
  } else {
    const id = "fig-great-eye", fig = await reach(page, id), stage = fig.locator(".ub-stage");
    let n = 0;
    const keep = async (what) => { await page.waitForTimeout(300); n += 1; await shot(stage, `work-${look.name}-${n}-${what}`); note(`${look.name} ${what}: ${await said(page, id)}`); };
    let p = await centre(page, stage);
    const start = Date.now();
    await drag(page, p(0.8, 0.3), p(0.95, 0.32));
    await stage.locator("canvas").waitFor({ state: "visible", timeout: 60000 });
    note(`${look.name} the stone is ready after ${Date.now() - start} ms`);
    await drag(page, p(0.78, 0.36), p(0.95, 0.38)); await drag(page, p(0.78, 0.42), p(0.95, 0.44)); await keep("point");
    await press(fig.locator('[data-tool-hand="rub"]')); p = await centre(page, stage);
    for (const y of [0.3, 0.34, 0.38, 0.42, 0.3, 0.36]) await drag(page, p(0.5, y), p(0.92, y + 0.02)); await keep("rub");
    await press(fig.locator('[data-tool-hand="fine"]')); p = await centre(page, stage);
    await drag(page, p(0.1, 0.62), p(0.45, 0.8)); await keep("fine");
    await fig.locator('[data-tool-hand="fine"]').focus(); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Enter"); await keep("key-point");
    await press(fig.locator("[data-raw]")); await keep("raw");
    await fig.locator(".ub-across input").focus(); for (let i = 0; i < 30; i += 1) await page.keyboard.press("ArrowRight"); await keep("carry-point");
    await press(fig.locator('[data-tool-hand="rub"]')); await fig.locator(".ub-across input").focus(); for (let i = 0; i < 25; i += 1) await page.keyboard.press("ArrowRight"); await keep("carry-rub");
    await press(fig.locator("[data-half]")); await keep("half");
    if (look.touch) { p = await centre(page, stage); const y = await page.evaluate(() => scrollY); await finger(page, p(0.5, 0.9), p(0.5, 0.1)); await page.waitForTimeout(500); note(`touch: a finger up the stone scrolls the page by ${await page.evaluate(() => scrollY) - y}`); }
    await shot(fig, `work-${look.name}-blow-end`);
    const slice = await reach(page, "fig-six-stages");
    for (const k of ["2", "turned", "6"]) { await press(slice.locator(`.os-keys [data-k="${k}"]`)); await page.waitForTimeout(200); await shot(slice.locator(".os-stage"), `work-${look.name}-slice-${k}`); note(`${look.name} slice ${k}: ${await said(page, "fig-six-stages")}`); }
    await page.keyboard.press("Enter"); note(`${look.name} slice again: ${await said(page, "fig-six-stages")}`);
    const rock = await reach(page, "fig-rock-of-years");
    for (const v of ["dated", "said", "raw", "all"]) { await press(rock.locator(`button[data-v="${v}"]`)); await page.waitForTimeout(200); await shot(rock.locator(".stage"), `work-${look.name}-rock-${v}`); note(`${look.name} rock ${v}: ${await said(page, "fig-rock-of-years")}`); }
  }
  await context.close();
}
if (uday) for (const [name, w, dpr] of [["wide", 1440, 2.2], ["near", 600, 2]]) {
  const { context, page } = await open({ name: `rest-${name}`, w, h: 1000, dpr }); const fig = await reach(page, "fig-gr-plank"), stage = fig.locator(".kn-stage"); const p = await centre(page, stage);
  await mouse(page, p(0.5, 0.5), p(0.51, 0.5)); await page.waitForTimeout(1500);
  const data = await stage.locator("canvas").evaluate((one) => one.toDataURL("image/png")); await writeFile(`${OUT}/rest-${name}.png`, Buffer.from(data.split(",")[1], "base64")); await context.close();
}
await writeFile(`${OUT}/report.txt`, report.join("\n"));
await browser.close();
server.close();
