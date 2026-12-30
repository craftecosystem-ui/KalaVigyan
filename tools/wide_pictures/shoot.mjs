import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

import { emptyArea, longLines } from "../tools/wide_pictures/empty.mjs";

const { OUT, TRIAL, PAGE } = process.env;
const MODE = JSON.parse(readFileSync("../tools/wide_pictures/mode.json", "utf8"));
const HEIGHTS = { 360: 780, 834: 1112, 1194: 834, 1200: 800, 1440: 900, 1536: 864, 1920: 1080, 2560: 1440 };
const STATES = MODE.states ?? [{ name: "", scheme: "light", set: {} }];

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  for (let pass = 0; pass < 2; pass += 1) {
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
        scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 90));
      }
      scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  }
  await page.evaluate(() => document.fonts.ready);
  const unread = await page.evaluate(async () => {
    const late = [];
    for (const img of document.querySelectorAll("img")) {
      if (!img.getClientRects().length) continue;
      await Promise.race([img.decode(), new Promise((_, no) => setTimeout(no, 8000))]).catch(() => late.push(img.currentSrc || img.src));
    }
    return late;
  });
  if (unread.length) console.log("not decoded", unread.join(" "));
  await page.waitForTimeout(800);
}

function measured() {
  const main = document.querySelector("main");
  const chapterOf = (el) => el.closest("section[id]")?.id ?? "";
  const cls = (el) => (typeof el.className === "string" ? el.className.trim() : "");
  const row = (el) => {
    const box = el.getBoundingClientRect();
    return { chapter: chapterOf(el), tag: el.localName, id: el.id, cls: cls(el), x: Math.round(box.x), w: Math.round(box.width), h: Math.round(box.height), y: Math.round(box.y + scrollY) };
  };
  const blocks = [...main.querySelectorAll(".spread > *, .kv-spread > *, section > .kv-wrap > *, section .wrap > *")].map(row).filter((one) => one.w && one.h);
  const figures = [...main.querySelectorAll("figure")].filter((el) => !el.parentElement.closest("figure")).map((el) => {
    let left = Infinity;
    let right = -Infinity;
    for (const part of el.querySelectorAll("svg, img, canvas, table, p, li, button, figcaption, h3, h4")) {
      const box = part.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      left = Math.min(left, box.left);
      right = Math.max(right, box.right);
    }
    const drawings = [...el.querySelectorAll("svg, img, canvas")].map((part) => part.getBoundingClientRect()).filter((box) => box.width > 120).map((box) => `${Math.round(box.width)}x${Math.round(box.height)}`);
    return { ...row(el), parent: cls(el.parentElement), alone: el.parentElement.children.length, inkLeft: Math.round(left), inkRight: Math.round(right), drawings: drawings.slice(0, 6) };
  });
  const words = (sel) => [...main.querySelectorAll(sel)].map((el) => el.textContent.replace(/\s+/g, " ").trim());
  const count = (sel) => main.querySelectorAll(sel).length;
  const lines = [];
  for (const el of main.querySelectorAll("p, li, dd, figcaption, blockquote")) {
    if (el.querySelector("p, li, dd, ul, ol, div, figure")) continue;
    const text = el.textContent.replace(/\s+/g, " ").trim();
    if (text.length < 90 || !el.getBoundingClientRect().width) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const found = new Map();
    for (const rect of range.getClientRects()) {
      const key = Math.round((rect.y + rect.height / 2) / 9);
      const near = found.get(key) ?? found.get(key - 1) ?? found.get(key + 1);
      if (near) {
        near.from = Math.min(near.from, rect.left);
        near.to = Math.max(near.to, rect.right);
      } else found.set(key, { from: rect.left, to: rect.right });
    }
    const widths = [...found.values()].map((line) => line.to - line.from);
    const chars = Math.round((text.length * Math.max(...widths)) / widths.reduce((sum, width) => sum + width, 0));
    if (chars > 78) lines.push(`${chars} ${chapterOf(el)} ${el.localName}.${cls(el)} | ${text.slice(0, 60)}`);
  }
  return {
    counts: { cites: count(".kcite"), sentences: count("span.s"), credits: count(".credit, .op-credit, .photo-credit"), figures: count("figure"), pictures: count("img"), svgs: count("svg"), buttons: count("button"), links: count("a[href]"), tables: count("table") },
    heads: words("h1, h2, h3, h4"),
    figures,
    blocks,
    lines
  };
}

async function visit(browser, name, width, state) {
  const context = await browser.newContext({ viewport: { width, height: HEIGHTS[width] }, reducedMotion: state.moving ? "no-preference" : "reduce", colorScheme: state.scheme, isMobile: width < 640, hasTouch: width < 640 });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.log("page error", name, width, String(error).slice(0, 200)));
  await page.addInitScript((entries) => { for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value); }, state.set);
  await page.goto(`${TRIAL}${MODE.pages[name]}`, { waitUntil: "load", timeout: 90000 });
  if (MODE.probe === name) {
    await page.evaluate((html) => document.querySelectorAll("section.kv-ch .spread")[4].insertAdjacentHTML("afterend", html), readFileSync("../tools/wide_pictures/probe.html", "utf8"));
  }
  await settle(page);
  const folder = join(OUT, `${name}-${width}${state.name ? `-${state.name}` : ""}`);
  mkdirSync(folder, { recursive: true });
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(name, width, state.name || "light", "height", total, "sideways", over);
  writeFileSync(join(folder, "measured.json"), JSON.stringify(await page.evaluate(measured), null, 1));
  if (MODE.text) writeFileSync(join(folder, "text.txt"), await page.evaluate(() => document.querySelector("main").innerText));
  if (state.media) await page.emulateMedia({ media: state.media });
  for (const id of MODE.shots ?? []) {
    const target = page.locator(id).first();
    if (await target.count()) await target.screenshot({ path: join(folder, `${id.replace(/[^a-z0-9]+/gi, "_")}.jpg`), type: "jpeg", quality: 88 }).catch((error) => console.log("no shot", id, String(error).slice(0, 120)));
  }
  for (const { click, drag, wait, shot, name: called } of MODE.presses ?? []) {
    if (click) await page.locator(click).first().click({ timeout: 8000 }).catch((error) => console.log("no press", click, String(error).slice(0, 160)));
    if (drag) {
      const held = page.locator(drag.on).first();
      await held.scrollIntoViewIfNeeded();
      const box = await held.boundingBox();
      const [x, y] = [box.x + box.width / 2, Math.max(120, box.y + 60)];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + drag.by[0], y + drag.by[1], { steps: 8 });
      if (!drag.hold) await page.mouse.up();
    }
    await page.waitForTimeout(wait ?? 400);
    await page.locator(shot).first().screenshot({ path: join(folder, `_${called}.jpg`), type: "jpeg", quality: 88 }).catch((error) => console.log("no shot", shot, String(error).slice(0, 120)));
    if (drag?.hold) await page.mouse.up();
  }
  if (MODE.slices !== 0) {
    const slice = Math.round(width * (width < 640 ? 4 : 1.5));
    for (let top = 0, at = 0; top < total && at < (MODE.slices ?? 99); top += slice, at += 1) {
      const clip = { x: 0, y: top, width, height: Math.min(slice, total - top) };
      writeFileSync(join(folder, `${String(at).padStart(2, "0")}.jpg`), await page.screenshot({ fullPage: true, animations: "disabled", clip, type: "jpeg", quality: 70 }));
    }
  }
  if (MODE.compare && !state.name) {
    for (const [view, base] of [["live", MODE.compare], ["after", TRIAL]]) {
      const plain = await context.newPage();
      await plain.goto(`${base}${MODE.pages[name]}`, { waitUntil: "load", timeout: 90000 });
      await settle(plain);
      const found = { ...(await plain.evaluate(emptyArea)), long: (await plain.evaluate(longLines)).length };
      console.log("EMPTY", name, width, view, found.empty.toFixed(1), "share", found.share.toFixed(2), "height", found.height, "long", found.long);
      await plain.close();
    }
  }
  await context.close();
}

const browser = await chromium.launch();
const visits = [PAGE].flatMap((name) => MODE.widths.flatMap((width) => STATES.map((state) => [name, width, state])));
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let next = visits.shift(); next; next = visits.shift()) await visit(browser, ...next).catch((error) => console.log("FAILED", next[0], next[1], String(error).slice(0, 300)));
  })
);
await browser.close();
