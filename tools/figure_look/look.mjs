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
    let body = await readFile(file);
    if (file.endsWith("index.html")) body = Buffer.from(builtPageWide(SLUG, body.toString("utf8")));
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((done) => server.listen(4100, done));
await mkdir(OUT, { recursive: true });
const URL_ = `http://localhost:4100/monographs/${SLUG}/`;
const uday = SLUG.startsWith("uday");
const IDS = uday ? ["fig-range", "fig-mk-stages", "fig-gr-length", "fig-gr-knot"] : ["fig-upright-blow", "fig-stopped-stone", "fig-one-slice", "fig-record-in-rock"];
const LOOKS = [360, 834, 1024, 1199, 1200, 1536, 1920].flatMap((w) => [true, false].map((large) => ({ name: `${large ? "large-" : ""}${w}`, w, h: 1000, touch: w === 360, dpr: w === 360 ? 2 : 1, large })));
const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
const report = [];
const note = (...parts) => { const line = parts.join(' '); report.push(line); console.log(line); };
async function open(look) {
  const context = await browser.newContext({ viewport: { width: look.w, height: look.h }, deviceScaleFactor: look.dpr ?? 1, hasTouch: !!look.touch, isMobile: !!look.touch && look.w < 700, colorScheme: look.dark ? "dark" : "light", javaScriptEnabled: !look.still, reducedMotion: look.reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  page.on("pageerror", (error) => note(`${look.name} PAGE ERROR ${error.message}`));
  page.on("response", (answer) => { if (answer.status() >= 400 && !answer.url().includes("/api/")) note(`${look.name} ${answer.status()} ${answer.url()}`); });
  await page.goto(URL_, { waitUntil: "load" });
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
for (const look of LOOKS) {
  const { context, page } = await open(look);
  if (!look.still) {
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    if (wide[0] > wide[1]) note(`${look.name} OVERFLOW ${wide}`, await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && getComputedStyle(e).position !== "fixed"; }).slice(0, 6).map((e) => `${e.localName}.${e.className}#${e.id} in ${e.closest("section,header,figure,nav")?.id} ${Math.round(e.getBoundingClientRect().right)}`).join(" | ")));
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
  if (!uday && look.w >= 1200) {
    await page.locator("#history").scrollIntoViewIfNeeded();
    const b = await page.locator("#history .yr-wrap").boundingBox(), y = await page.evaluate(() => scrollY);
    await page.screenshot({ path: `${OUT}/history-${look.name}.jpg`, type: "jpeg", quality: 85, fullPage: true, clip: { x: 0, y: b.y + y - 260, width: look.w, height: b.height + 420 } });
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
if (uday) {
  const { context, page } = await open({ name: "slide", w: 1440, h: 1000 });
  const fig = await reach(page, "fig-gr-knot");
  await fig.locator(".kn-turn input").focus();
  for (let n = 0; n < 11; n += 1) await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  note(`slide: ${await fig.locator(".kn-turn input").getAttribute("aria-valuetext")} | ${await said(page, "fig-gr-knot")}`);
  await context.close();
}
await writeFile(`${OUT}/report.txt`, report.join("\n"));
await browser.close();
server.close();
