import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const { OUT, TODAY, TRIAL } = process.env;
const MODE = JSON.parse(readFileSync("../tools/wide_trial/mode.json", "utf8"));
const HEIGHTS = { 1366: 768, 1440: 900, 1536: 864, 1680: 1050, 1920: 1080, 2560: 1440 };
const PAGES = {
  crafts: { path: "/crafts", places: { "1-top": null, "2-collection": '[data-testid="atlas-collection"]', "3-further": '[data-testid="collection-shelf"]:nth-of-type(4)' } },
  ajrakh: {
    path: "/crafts/Kutch-Ajrakh/monograph",
    places: { "1-title": null, "2-text-and-sources": "#chem", "3-stages": ".lc-steps", "4-large-figure": "#rp-red", "5-map": ".rs-grid", "6-pair": ".mol-split", "7-land": '[id^="kv-why-here"].grid', "8-photo": ".plate-row.lone", "9-timeline": ".tl-grid", "10-materials": "#materials > .mats", "11-other-crafts": ".kv-results" }
  }
};

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  for (let pass = 0; pass < 2; pass += 1) {
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
        scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 120));
      }
      scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

function outline() {
  const rows = [];
  const walk = (el, depth) => {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || ["SCRIPT", "STYLE", "LINK", "TEMPLATE"].includes(el.tagName) || depth > 16) return;
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 4).join(".") : "";
    const style = getComputedStyle(el);
    const grid = style.display === "grid" ? ` g[${style.gridTemplateColumns}]` : "";
    rows.push(`${" ".repeat(depth)}${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls ? `.${cls}` : ""} x${Math.round(box.x)} y${Math.round(box.y + scrollY)} w${Math.round(box.width)} h${Math.round(box.height)}${grid} f${style.fontSize}`);
    if (el.tagName.toLowerCase() === "svg") return;
    for (const child of el.children) walk(child, depth + 1);
  };
  walk(document.querySelector("main"), 0);
  return rows.join("\n");
}

function lineLengths() {
  const rows = [];
  for (const el of document.querySelectorAll("main p, main li, main dd, main figcaption, main blockquote")) {
    if (el.querySelector("p, li, dd, ul, ol, div, figure")) continue;
    const text = el.textContent.replace(/\s+/g, " ").trim();
    if (text.length < 90 || !el.getBoundingClientRect().width) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = new Map();
    for (const rect of range.getClientRects()) {
      const key = Math.round((rect.y + rect.height / 2) / 9);
      const near = lines.get(key) ?? lines.get(key - 1) ?? lines.get(key + 1);
      if (near) {
        near.from = Math.min(near.from, rect.left);
        near.to = Math.max(near.to, rect.right);
      } else lines.set(key, { from: rect.left, to: rect.right });
    }
    const widths = [...lines.values()].map((line) => line.to - line.from);
    const most = Math.max(...widths);
    const total = widths.reduce((sum, width) => sum + width, 0);
    const chars = Math.round((text.length * most) / total);
    if (chars > 75) rows.push(`${chars} ${getComputedStyle(el).fontSize} w${Math.round(most)} ${el.tagName.toLowerCase()}.${el.className} < ${el.parentElement.className} | ${text.slice(0, 60)}`);
  }
  return rows.join("\n");
}

const browser = await chromium.launch();
for (const [name, { path, places }] of Object.entries(PAGES)) {
  for (const width of MODE.widths) {
    for (const scheme of width === 1920 && MODE.dark ? ["light", "dark"] : ["light"]) {
      for (const [look, base] of [["today", TODAY], ["trial", TRIAL]]) {
        if (!MODE.looks.includes(look)) continue;
        const height = HEIGHTS[width];
        const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", colorScheme: scheme });
        const page = await context.newPage();
        await page.goto(base + path, { waitUntil: "load", timeout: 90000 });
        await settle(page);
        const folder = join(OUT, `${name}-${width}${scheme === "dark" ? "-dark" : ""}-${look}`);
        mkdirSync(folder, { recursive: true });
        for (const [place, selector] of Object.entries(places)) {
          const found = await page.evaluate((target) => {
            const el = target ? document.querySelector(target) : null;
            if (target && !el) return false;
            scrollTo(0, el ? el.getBoundingClientRect().top + scrollY - 90 : 0);
            return true;
          }, selector);
          if (!found) { console.log("missing", name, look, place); continue; }
          await page.waitForTimeout(700);
          writeFileSync(join(folder, `place-${place}.png`), await page.screenshot({ animations: "disabled" }));
        }
        await page.evaluate(() => scrollTo(0, 0));
        const total = await page.evaluate(() => document.documentElement.scrollHeight);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        console.log(name, width, scheme, look, "height", total, "sideways", over);
        writeFileSync(join(folder, "outline.txt"), await page.evaluate(outline));
        writeFileSync(join(folder, "lines.txt"), await page.evaluate(lineLengths));
        const exact = width <= 1440;
        const slice = Math.round(width * 1.5);
        for (let top = 0, at = 0; MODE.whole && top < total; top += slice, at += 1) {
          const clip = { x: 0, y: top, width, height: Math.min(slice, total - top) };
          const kind = exact ? { type: "png" } : { type: "jpeg", quality: 70 };
          writeFileSync(join(folder, `${String(at).padStart(2, "0")}.${exact ? "png" : "jpg"}`), await page.screenshot({ fullPage: true, animations: "disabled", clip, ...kind }));
        }
        await context.close();
      }
    }
  }
}
await browser.close();
