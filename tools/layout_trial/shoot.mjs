import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const { OUT, TRIAL } = process.env;
const MODE = JSON.parse(readFileSync("../tools/layout_trial/mode.json", "utf8"));
const HEIGHTS = { 360: 780, 834: 1112, 1194: 834, 1200: 800, 1440: 900, 1920: 1080, 2560: 1440 };
const PATHS = { ajrakh: "/crafts/Kutch-Ajrakh/monograph", bidriware: "/crafts/Bidriware" };
const STATES = MODE.states ?? [{ name: "", scheme: "light", set: {} }];

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  for (let pass = 0; pass < 2; pass += 1) {
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
        scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 100));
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
    if (!box.width || !box.height || ["SCRIPT", "STYLE", "LINK", "TEMPLATE"].includes(el.tagName) || depth > 18) return;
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

function longLines() {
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
    const chars = Math.round((text.length * most) / widths.reduce((sum, width) => sum + width, 0));
    if (chars > 75) rows.push(`${chars} ${getComputedStyle(el).fontSize} w${Math.round(most)} ${el.tagName.toLowerCase()}.${el.className} | ${text.slice(0, 60)}`);
  }
  return rows.join("\n");
}

function contents() {
  const main = document.querySelector("main");
  const heads = [...main.querySelectorAll("h1, h2, h3")].map((el) => `${el.tagName} ${el.textContent.replace(/\s+/g, " ").trim()}`);
  return { cites: main.querySelectorAll(".kcite").length, credits: main.querySelectorAll(".credit").length, pictures: [...main.querySelectorAll("img")].map((img) => `${img.currentSrc.split("/").pop()} ${img.naturalWidth}>${Math.round(img.getBoundingClientRect().width)}`), heads };
}

const browser = await chromium.launch();
for (const name of MODE.pages) {
  for (const width of MODE.widths) {
    for (const state of STATES) {
      const height = HEIGHTS[width];
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", colorScheme: state.scheme, isMobile: width < 640, hasTouch: width < 640 });
      const page = await context.newPage();
      page.on("pageerror", (error) => console.log("page error", name, width, String(error).slice(0, 200)));
      await page.addInitScript((entries) => { for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value); }, state.set);
      await page.goto(TRIAL + PATHS[name], { waitUntil: "load", timeout: 90000 });
      await settle(page);
      const folder = join(OUT, `${name}-${width}${state.name ? `-${state.name}` : ""}`);
      mkdirSync(folder, { recursive: true });
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      console.log(name, width, state.name || "light", "height", total, "sideways", over);
      writeFileSync(join(folder, "outline.txt"), await page.evaluate(outline));
      writeFileSync(join(folder, "lines.txt"), await page.evaluate(longLines));
      writeFileSync(join(folder, "contents.json"), JSON.stringify(await page.evaluate(contents), null, 1));
      const slice = Math.round(width * (width < 640 ? 4 : 1.5));
      for (let top = 0, at = 0; top < total && at < (MODE.slices ?? 99); top += slice, at += 1) {
        const clip = { x: 0, y: top, width, height: Math.min(slice, total - top) };
        writeFileSync(join(folder, `${String(at).padStart(2, "0")}.jpg`), await page.screenshot({ fullPage: true, animations: "disabled", clip, type: "jpeg", quality: 84 }));
      }
      await context.close();
    }
  }
}
await browser.close();
