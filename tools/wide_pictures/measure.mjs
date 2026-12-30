import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

import { emptyArea, longLines } from "../tools/wide_pictures/empty.mjs";
import { builtPageWide } from "./lib/server/builtPageWide.ts";

const MODE = JSON.parse(readFileSync("../tools/wide_pictures/measure.json", "utf8"));
const OUT = process.env.OUT;
const PUBLIC = "public";
const BEFORE = readFileSync(process.env.BEFORE, "utf8");
const TYPES = { js: "text/javascript", css: "text/css", svg: "image/svg+xml", json: "application/json", webp: "image/webp", jpg: "image/jpeg", png: "image/png", avif: "image/avif", woff2: "font/woff2" };
const names = readdirSync(join(PUBLIC, "monographs")).filter((name) => existsSync(join(PUBLIC, "monographs", name, "index.html")) && name !== "kutch-ajrakh" && (!MODE.only || MODE.only.some((part) => name.startsWith(part))));

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://x");
  const view = /^\/view\/(\w+)\/([\w-]+)$/.exec(pathname);
  if (view) {
    const html = readFileSync(join(PUBLIC, "monographs", view[2], "index.html"), "utf8");
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(view[1] === "main" ? html : builtPageWide(view[2], html, view[1] === "before" ? BEFORE : undefined));
    return;
  }
  const file = join(PUBLIC, decodeURIComponent(pathname));
  if (!existsSync(file) || !pathname.includes(".")) {
    response.statusCode = 404;
    response.end();
    return;
  }
  response.setHeader("content-type", TYPES[pathname.split(".").pop()] ?? "application/octet-stream");
  response.end(readFileSync(file));
});
await new Promise((done) => server.listen(4100, done));

const browser = await chromium.launch();
const jobs = names.flatMap((name) => MODE.widths.flatMap((width) => MODE.views.map((view) => [name, width, view])));
const table = {};
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [name, width, view] = job;
      const context = await browser.newContext({ viewport: { width, height: Math.round(width * 0.5625) }, reducedMotion: "reduce" });
      const page = await context.newPage();
      page.on("pageerror", (error) => console.log("page error", ...job, String(error).slice(0, 160)));
      try {
        await page.goto(`http://localhost:4100/view/${view}/${name}`, { waitUntil: "load", timeout: 60000 });
        await page.evaluate(async () => {
          for (const img of document.images) img.loading = "eager";
          for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
            scrollTo(0, y);
            await new Promise((done) => setTimeout(done, 40));
          }
          scrollTo(0, 0);
          await document.fonts.ready;
        });
        await page.waitForTimeout(700);
        const found = { ...(await page.evaluate(emptyArea)), long: await page.evaluate(longLines) };
        table[`${name} ${width} ${view}`] = found;
        if (view === "after" && MODE.pictures?.includes(name.split("-")[0]) && MODE.at.includes(width)) {
          const folder = join(OUT, `${name.split("-")[0]}-${width}`);
          mkdirSync(folder, { recursive: true });
          const total = await page.evaluate(() => document.documentElement.scrollHeight);
          const slice = Math.round(width * 1.5);
          for (let top = 0, at = 0; top < total && at < (MODE.slices ?? 0); top += slice, at += 1) writeFileSync(join(folder, `${String(at).padStart(2, "0")}.jpg`), await page.screenshot({ fullPage: true, animations: "disabled", clip: { x: 0, y: top, width, height: Math.min(slice, total - top) }, type: "jpeg", quality: 60 }));
          for (const box of await page.evaluate(() => [...document.querySelectorAll("[data-worst]")].map((el) => { const box = el.getBoundingClientRect(); return { at: Number(el.dataset.worst), y: box.top + scrollY, height: Math.min(box.height, innerWidth * 1.6) }; }))) writeFileSync(join(folder, `w${String(box.at).padStart(2, "0")}.jpg`), await page.screenshot({ fullPage: true, animations: "disabled", clip: { x: 0, y: box.y, width, height: box.height }, type: "jpeg", quality: 60 }));
        }
      } catch (error) {
        console.log("FAILED", ...job, String(error).slice(0, 200));
      }
      await context.close();
    }
  })
);
await browser.close();
server.close();
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "table.json"), JSON.stringify(table, null, 1));
