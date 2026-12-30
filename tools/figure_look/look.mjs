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
const { createHash } = await import("node:crypto");
const plain = (el) => {
  const copy = el.cloneNode(true);
  for (const one of copy.querySelectorAll("[data-fig-no], .kv-figref")) one.textContent = one.textContent.replace(/\d+/g, "N");
  for (const one of copy.querySelectorAll("img")) one.removeAttribute("loading");
  return copy.outerHTML.replace(/ (style|data-seen)=""/g, "").replace(/Fig\. \d+/g, "Fig. N");
};
async function quiet(page) {
  await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; } [data-fig-no], .kv-figref { visibility: hidden !important; } .kv-menubar, .kv-rail, .kv-rail-go, header { visibility: hidden !important; }" });
  await page.locator("img").evaluateAll((all) => Promise.all(all.map((one) => { one.loading = "eager"; one.decoding = "sync"; return one.complete ? 0 : new Promise((done) => { one.onload = one.onerror = done; setTimeout(done, 15000); }); })));
  for (let y = 0, end = await page.evaluate(() => document.documentElement.scrollHeight); y < end; y += 900) { await page.evaluate((to) => window.scrollTo(0, to), y); await page.waitForTimeout(25); }
  await page.waitForTimeout(1500);
}
const blank = await (await browser.newContext()).newPage();
const apart = async (a, b) => { const [p, q] = [await a.screenshot({ type: "png" }), await b.screenshot({ type: "png" })]; if (p.equals(q)) return null; const seen = await blank.evaluate(async (two) => { const [m, n] = await Promise.all(two.map(async (s) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); })); if (m.width !== n.width || m.height !== n.height) return `size ${m.width}x${m.height} ${n.width}x${n.height}`; let count = 0, most = 0; for (let i = 0; i < m.data.length; i += 4) { const d = Math.max(Math.abs(m.data[i] - n.data[i]), Math.abs(m.data[i + 1] - n.data[i + 1]), Math.abs(m.data[i + 2] - n.data[i + 2])); if (d) count += 1; if (d > most) most = d; } return `${count} of ${m.width * m.height} pixels, at most ${most} of 255`; }, [p.toString("base64"), q.toString("base64")]); return { seen, p, q }; };
const print = async (fig) => createHash("sha1").update(await fig.screenshot({ type: "png" })).digest("hex");
for (const look of [{ w: 390, h: 844 }, { w: 1440, h: 900 }, { w: 1440, h: 900, control: true }, { w: 390, h: 844, control: true }]) {
  const name = `${look.control ? "CONTROL main against itself " : ""}${look.w}`;
  const now = await open({ ...look, name: `same-${name}`, reduced: true, was: !!look.control }), was = await open({ ...look, name: `was-${name}`, reduced: true, was: true });
  await quiet(now.page); await quiet(was.page);
  const mine = uday ? ["fig-spoon-twice", "fig-mk-boards", "fig-gr-length", "fig-gr-plank"] : ["fig-great-eye", "fig-stopped-stone", "fig-six-stages", "fig-rock-of-years"];
  const ids = await was.page.locator("main figure[id]").evaluateAll((all) => all.map((one) => one.id));
  let alike = 0, pixels = 0, pressed = 0; const markup = [], size = [], seen = [], work = [];
  for (const id of ids) {
    const a = was.page.locator(`[id="${id}"]`), b = now.page.locator(`[id="${id}"]`);
    if (!(await b.count())) { markup.push(`GONE ${id}`); continue; }
    if ((await a.evaluate(plain)) !== (await b.evaluate(plain))) markup.push(id); else alike += 1;
    const p = await a.boundingBox(), q = await b.boundingBox();
    if (!p || !q) continue;
    if (Math.abs(p.width - q.width) > 0.6 || Math.abs(p.height - q.height) > 0.6) { size.push(`${id} ${Math.round(p.width)}x${Math.round(p.height)} now ${Math.round(q.width)}x${Math.round(q.height)}`); continue; }
  }
  await now.page.evaluate((list) => list.forEach((id) => document.getElementById(id)?.parentElement.remove()), mine);
  await now.page.waitForTimeout(800);
  for (const id of ids) {
    const a = was.page.locator(`[id="${id}"]`), b = now.page.locator(`[id="${id}"]`);
    if (!(await b.count()) || !(await a.boundingBox())) continue;
    try { const d = await apart(a, b); if (!d) pixels += 1; else { seen.push(`${id}: ${d.seen}`); if (seen.length < 6) { await writeFile(`${OUT}/${id}-${look.w}-${look.control ? "control" : "now"}-a.png`, d.p); await writeFile(`${OUT}/${id}-${look.w}-${look.control ? "control" : "now"}-b.png`, d.q); } } } catch (error) { seen.push(`${id} ${error.message.slice(0, 60)}`); }
  }
  note(`MAIN ${name}: ${ids.length} figures, same markup ${alike}, same size and picture ${pixels}`);
  note(`MAIN ${name} other markup: ${markup.join(", ") || "none"}`); note(`MAIN ${name} other size: ${size.join(", ") || "none"}`); note(`MAIN ${name} other picture: ${seen.join(", ") || "none"}`);
  if (false) {
    for (const id of ids) {
      if (await was.page.locator(`[id="${id}"]`).evaluate((el) => !!el.parentElement.closest("figure[id]"))) continue;
      const go = (page) => page.locator(`[id="${id}"]`).evaluate(async (el) => { const out = []; for (const one of [...el.querySelectorAll("button:not(.kcite)")].filter((x) => !x.closest("[hidden]"))) { one.click(); await new Promise((done) => setTimeout(done, 40)); out.push(one.textContent.slice(0, 30)); } return out; });
      try {
        const x = await go(was.page), y = await go(now.page); pressed += x.length;
        await was.page.waitForTimeout(60);
        const m = await was.page.locator(`[id="${id}"]`).evaluate(plain), n = await now.page.locator(`[id="${id}"]`).evaluate(plain);
        if (x.join("|") !== y.join("|") || m !== n) { let i = 0; while (m[i] === n[i] && i < m.length) i += 1; work.push(`${id} [${m.slice(Math.max(0, i - 40), i + 50)}] [${n.slice(Math.max(0, i - 40), i + 50)}]`); }
      } catch (error) { work.push(`${id} ${error.message.slice(0, 80)}`); }
    }
    note(`MAIN ${name}: ${pressed} buttons of main pressed on both pages, other end state: ${work.join(" ;; ") || "none"}`);
  }
  await now.context.close(); await was.context.close();
}
await writeFile(`${OUT}/report.txt`, report.join("\n"));
await browser.close();
server.close();
