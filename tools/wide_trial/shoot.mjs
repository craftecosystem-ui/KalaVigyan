import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL;
const OUT = process.env.OUT;
const CSS = readFileSync("app/wide.css", "utf8");
const PAGES = { crafts: "/crafts", ajrakh: "/crafts/Kutch-Ajrakh/monograph" };
const SIZES = [[1440, 900], [1920, 1080], [2560, 1440]];
const LOOKS = ["today", "trial"];
const MODE = JSON.parse(readFileSync("../tools/wide_trial/mode.json", "utf8"));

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
  const skip = new Set(["SCRIPT", "STYLE", "LINK", "TEMPLATE", "defs"]);
  const walk = (el, depth) => {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || skip.has(el.tagName) || depth > 16) return;
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 4).join(".") : "";
    const style = getComputedStyle(el);
    const grid = style.display === "grid" ? ` g[${style.gridTemplateColumns}]` : "";
    const text = [...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim().length > 40) ? ` t${style.fontSize}` : "";
    rows.push(`${" ".repeat(depth)}${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls ? `.${cls}` : ""}${el.dataset.component ? `<${el.dataset.component}>` : ""} x${Math.round(box.x)} y${Math.round(box.y + scrollY)} w${Math.round(box.width)} h${Math.round(box.height)}${grid}${text}`);
    if (el.tagName.toLowerCase() === "svg") return;
    for (const child of el.children) walk(child, depth + 1);
  };
  walk(document.querySelector("main"), 0);
  return rows.join("\n");
}

const browser = await chromium.launch();
for (const [name, path] of Object.entries(PAGES)) {
  for (const [width, height] of SIZES.filter(([w]) => MODE.widths.includes(w))) {
    for (const look of LOOKS.filter((each) => MODE.looks.includes(each))) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", colorScheme: "light" });
      const page = await context.newPage();
      await page.goto(BASE + path, { waitUntil: "load", timeout: 90000 });
      if (look === "trial") await page.addStyleTag({ content: CSS });
      await settle(page);
      const folder = join(OUT, `${name}-${width}-${look}`);
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "outline.txt"), await page.evaluate(outline));
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const slice = Math.round(width * 1.5);
      for (let top = 0, at = 0; top < total; top += slice, at += 1) {
        writeFileSync(join(folder, `${String(at).padStart(2, "0")}.jpg`), await page.screenshot({ fullPage: true, animations: "disabled", type: "jpeg", quality: 70, clip: { x: 0, y: top, width, height: Math.min(slice, total - top) } }));
      }
      console.log(name, width, look, total);
      await context.close();
    }
  }
}
await browser.close();
