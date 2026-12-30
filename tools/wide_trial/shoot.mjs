import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const { OUT, TODAY, TRIAL, NAMES } = process.env;
const PAGES = JSON.parse(readFileSync("../tools/wide_trial/pages.json", "utf8"));
const MODE = JSON.parse(readFileSync("../tools/wide_trial/mode.json", "utf8"));
const HEIGHTS = { 1366: 768, 1440: 900, 1536: 864, 1680: 1050, 1920: 1080, 2560: 1440 };
const LOOKS = { today: TODAY, trial: TRIAL };
const SLICE = 2000;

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
    await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

function measure() {
  const root = document.querySelector("main") ?? document.body;
  const naming = (el) => {
    const parts = [];
    for (let at = el; at && at !== root && parts.length < 5; at = at.parentElement) {
      const cls = typeof at.className === "string" ? at.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      parts.unshift(`${at.tagName.toLowerCase()}${at.id ? `#${at.id}` : ""}${cls ? `.${cls}` : ""}`);
      if (at.id) break;
    }
    return parts.join(">");
  };
  const blockOf = (node) => {
    let el = node.parentElement;
    while (el && getComputedStyle(el).display.startsWith("inline")) el = el.parentElement;
    return el;
  };
  const blocks = new Map();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data.trim()) continue;
    const parent = node.parentElement;
    if (!parent || parent.closest("svg, sup, .kcite, .vh, .sr-only, script, style, button, [hidden], table")) continue;
    const block = blockOf(node);
    if (!block || block.textContent.length < 70) continue;
    if (!blocks.has(block)) blocks.set(block, []);
    blocks.get(block).push(node);
  }
  const lines = [];
  for (const [block, nodes] of blocks) {
    const box = block.getBoundingClientRect();
    if (box.width < 60 || !box.height) continue;
    const size = parseFloat(getComputedStyle(block).fontSize);
    const rows = [];
    for (const node of nodes) {
      const range = document.createRange();
      for (const found of node.data.matchAll(/\S+/g)) {
        range.setStart(node, found.index);
        range.setEnd(node, found.index + found[0].length);
        const rect = range.getClientRects()[0];
        if (!rect || !rect.width) continue;
        const middle = rect.top + rect.height / 2;
        const row = rows.find((one) => Math.abs(one.middle - middle) < rect.height * 0.45);
        if (row) row.chars += found[0].length + 1;
        else rows.push({ middle, chars: found[0].length });
      }
    }
    const most = Math.max(0, ...rows.map((row) => row.chars));
    const long = rows.filter((row) => row.chars > 75).length;
    if (long) lines.push({ at: naming(block), text: block.textContent.replace(/\s+/g, " ").trim().slice(0, 50), most, long, size, width: Math.round(box.width) });
  }
  const stretched = [];
  for (const img of root.querySelectorAll("img")) {
    const box = img.getBoundingClientRect();
    if (!img.naturalWidth || box.width < 40 || box.height < 20) continue;
    const style = getComputedStyle(img);
    if (style.objectFit !== "fill" || style.objectViewBox !== "none") continue;
    const off = box.width / box.height / (img.naturalWidth / img.naturalHeight);
    if (off > 1.03 || off < 0.97) stretched.push(`${naming(img)} ${off.toFixed(2)}`);
  }
  const small = [];
  for (const img of root.querySelectorAll("img")) {
    const box = img.getBoundingClientRect();
    if (img.naturalWidth && box.width > 200 && box.width > img.naturalWidth * 1.35) small.push(`${naming(img)} ${Math.round(box.width)} from ${img.naturalWidth}`);
  }
  const blank = [];
  for (const grid of root.querySelectorAll("*")) {
    const style = getComputedStyle(grid);
    if (style.display !== "grid" && style.display !== "flex") continue;
    const box = grid.getBoundingClientRect();
    if (box.height < 320 || box.width < 500) continue;
    for (const child of grid.children) {
      const own = child.getBoundingClientRect();
      if (own.width < 220 || own.width > box.width * 0.85 || own.height < 1) continue;
      let bottom = own.top;
      for (const el of child.querySelectorAll("img, svg, p, li, h2, h3, h4, dd, dt, button, td, video, canvas, figcaption")) {
        const rect = el.getBoundingClientRect();
        if (rect.width && rect.height) bottom = Math.max(bottom, rect.bottom);
      }
      if (["P", "IMG", "LI"].includes(child.tagName)) bottom = own.bottom;
      const next = [...grid.children].filter((other) => other !== child).map((other) => other.getBoundingClientRect()).filter((other) => other.top >= bottom - 1 && other.left < own.right && other.right > own.left);
      const end = Math.min(box.bottom, ...next.map((other) => other.top));
      if (end - bottom > 260) blank.push({ at: naming(child), high: Math.round(end - bottom), wide: Math.round(own.width) });
    }
  }
  const figures = [...root.querySelectorAll("figure[id], .bx .fig, .kv-figure")].map((el) => { const box = el.getBoundingClientRect(); return `${el.id || el.className} ${Math.round(box.width)}x${Math.round(box.height)}`; });
  const maps = [...root.querySelectorAll(".tl-map")].map((el) => Math.round(el.getBoundingClientRect().width));
  return { lines, stretched, small, blank, figures, maps, height: document.documentElement.scrollHeight, sideways: document.documentElement.scrollWidth - innerWidth };
}

async function open(browser, look, path, width, scheme) {
  const context = await browser.newContext({ viewport: { width, height: HEIGHTS[width] }, reducedMotion: "reduce", colorScheme: scheme });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 160)));
  const answer = await page.goto(LOOKS[look] + path, { waitUntil: "load", timeout: 90000 });
  await settle(page);
  return { context, page, errors, status: answer?.status() };
}

async function slices(page, width) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const out = [];
  for (let top = 0; top < total; top += SLICE) out.push(await page.screenshot({ fullPage: true, animations: "disabled", clip: { x: 0, y: top, width, height: Math.min(SLICE, total - top) } }));
  return { total, out };
}

async function differing(a, b, width) {
  let points = 0;
  let of = 0;
  const where = [];
  if (a.total !== b.total) where.push(`height ${a.total} and ${b.total}`);
  for (let at = 0; at < Math.min(a.out.length, b.out.length); at += 1) {
    const [x, y] = await Promise.all([a.out[at], b.out[at]].map((png) => sharp(png).removeAlpha().raw().toBuffer()));
    const size = Math.min(x.length, y.length);
    let here = 0;
    const box = [1e9, 1e9, 0, 0];
    for (let i = 0; i < size; i += 3) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2]) {
      here += 1;
      const left = (i / 3) % width;
      const top = Math.floor(i / 3 / width);
      box[0] = Math.min(box[0], left);
      box[1] = Math.min(box[1], top);
      box[2] = Math.max(box[2], left);
      box[3] = Math.max(box[3], top);
    }
    points += here;
    of += size / 3;
    if (here) where.push(`slice ${at}: ${here} in ${box}`);
  }
  return { points, of, where };
}

async function contact(shots, width, file) {
  const column = MODE.column ?? 500;
  const tall = 1900;
  const parts = await Promise.all(shots.out.map((png) => sharp(png).resize({ width: column }).toBuffer({ resolveWithObject: true })));
  const height = parts.reduce((sum, part) => sum + part.info.height, 0);
  let top = 0;
  const whole = await sharp({ create: { width: column, height, channels: 3, background: "#f0f" } }).composite(parts.map((part) => { const at = { input: part.data, left: 0, top }; top += part.info.height; return at; })).png().toBuffer();
  const columns = Math.ceil(height / tall);
  for (let sheet = 0; sheet * 5 < columns; sheet += 1) {
    const mine = [...Array(Math.min(5, columns - sheet * 5)).keys()];
    const pieces = await Promise.all(mine.map(async (at) => {
      const from = (sheet * 5 + at) * tall;
      return { input: await sharp(whole).extract({ left: 0, top: from, width: column, height: Math.min(tall, height - from) }).toBuffer(), left: at * (column + 10), top: 0 };
    }));
    await sharp({ create: { width: mine.length * (column + 10), height: Math.min(tall, height), channels: 3, background: "#f0f" } }).composite(pieces).jpeg({ quality: 78, mozjpeg: true }).toFile(`${file}-${sheet}.jpg`);
  }
}

async function places(page, chosen) {
  const shots = [await page.screenshot({ animations: "disabled" })];
  for (const place of chosen) {
    if (!place) continue;
    await page.evaluate((target) => {
      const all = [...document.querySelectorAll("main .kv-ch, main .bx .screen, main section, main .kv-fig, main .bx .fig, main figure, main .kv-wall, main .kv-shelf")];
      const el = all[target.nth];
      if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - 70);
    }, place);
    await page.waitForTimeout(500);
    shots.push(await page.screenshot({ animations: "disabled" }));
  }
  await page.evaluate(() => scrollTo(0, 0));
  return shots;
}

function choose() {
  const all = [...document.querySelectorAll("main .kv-ch, main .bx .screen, main section, main .kv-fig, main .bx .fig, main figure, main .kv-wall, main .kv-shelf")];
  const chapters = [...document.querySelectorAll("main .kv-ch, main .bx .screen, main section")].filter((el) => el.getBoundingClientRect().height > 500);
  const figures = [...document.querySelectorAll("main .kv-fig, main .bx .fig, main figure, main .kv-wall, main .kv-shelf")].filter((el) => { const box = el.getBoundingClientRect(); return box.height > 260 && box.width > 500; });
  const pick = (list, share) => list[Math.min(list.length - 1, Math.floor(list.length * share))];
  return [chapters[1], pick(figures, 0.2), pick(figures, 0.45), pick(figures, 0.7), pick(figures, 0.92)].filter(Boolean).map((el) => ({ nth: all.indexOf(el) }));
}

async function pairs(today, trial, width, file) {
  const W = 1500;
  const G = 24;
  const H = 64;
  for (let at = 0; at < Math.min(today.length, trial.length); at += 1) {
    const [a, b] = await Promise.all([today[at], trial[at]].map((png) => sharp(png).resize({ width: W }).toBuffer({ resolveWithObject: true })));
    const w = 2 * W + 3 * G;
    const label = (x, text) => `<text x="${x}" y="44" font-family="sans-serif" font-weight="600" font-size="32" fill="#fff">${text}</text>`;
    const head = Buffer.from(`<svg width="${w}" height="${H}" xmlns="http://www.w3.org/2000/svg">${label(G, "before")}${label(2 * G + W, "after")}<text x="${w - G}" y="42" text-anchor="end" font-family="sans-serif" font-size="22" fill="#ccc">window ${width} wide</text></svg>`);
    await sharp({ create: { width: w, height: H + a.info.height + G, channels: 3, background: "#333" } }).composite([{ input: head, left: 0, top: 0 }, { input: a.data, left: G, top: H }, { input: b.data, left: 2 * G + W, top: H }]).jpeg({ quality: 80, mozjpeg: true }).toFile(`${file}-${at + 1}.jpg`);
  }
}

const count = (list) => list.reduce((sum, one) => sum + one.long, 0);
const key = (line) => `${line.text}`;

function report(name, width, today, trial, errors) {
  const before = new Map(today.lines.map((line) => [key(line), line]));
  const worse = trial.lines.filter((line) => line.long > (before.get(key(line))?.long ?? 0)).sort((a, b) => b.most - a.most);
  const sum = (list) => list.reduce((all, one) => all + one.high * one.wide, 0) / 1e6;
  const rows = [`${name} ${width}: lines over 75 ${count(today.lines)} -> ${count(trial.lines)}; sideways ${today.sideways} -> ${trial.sideways}; height ${today.height} -> ${trial.height}; blank ${sum(today.blank).toFixed(2)} -> ${sum(trial.blank).toFixed(2)} Mpx; stretched ${today.stretched.length} -> ${trial.stretched.length}; enlarged ${today.small.length} -> ${trial.small.length}; maps ${today.maps} -> ${trial.maps}; errors ${errors.today.length} -> ${errors.trial.length}`];
  for (const line of worse) rows.push(`   line ${before.get(key(line))?.most ?? "-"}/${before.get(key(line))?.long ?? 0} -> ${line.most}/${line.long} ${line.size.toFixed(1)}px w${line.width} ${line.at} | ${line.text}`);
  for (const one of trial.stretched) if (!today.stretched.includes(one)) rows.push(`   stretched ${one}`);
  for (const one of trial.small) if (!today.small.some((was) => was.split(" ")[0] === one.split(" ")[0])) rows.push(`   enlarged ${one}`);
  for (const one of trial.blank) { const was = today.blank.find((other) => other.at === one.at); if (!was || one.high * one.wide > was.high * was.wide * 1.9) rows.push(`   blank ${was ? `${was.wide}x${was.high}` : "-"} -> ${one.wide}x${one.high} ${one.at}`); }
  for (const one of new Set(errors.trial)) if (!errors.today.includes(one)) rows.push(`   error ${one}`);
  return rows.join("\n");
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const name of NAMES.split(" ")) {
  const { path } = PAGES[name];
  const folder = join(OUT, name);
  mkdirSync(folder, { recursive: true });
  const rows = [];
  const say = (text) => { rows.push(text); console.log(text); };
  try {
    for (const width of MODE.proof) {
      const take = async (look) => {
        const { context, page } = await open(browser, look, path, width, "light");
        const shots = await slices(page, width);
        await context.close();
        return shots;
      };
      for (let round = 1; round <= 3; round += 1) {
        const before = await take("today");
        const after = await take("trial");
        const { points, of, where } = await differing(before, after, width);
        if (points === 0 && before.total === after.total) {
          say(`${name} ${width}: PROOF 0 of ${of} points differ${round > 1 ? ` in round ${round}` : ""}`);
          break;
        }
        const itself = await differing(before, await take("today"), width);
        say(`${name} ${width}: PROOF ${points} of ${of} points differ in round ${round} ${where.slice(0, 6).join("; ")} | the page before against itself: ${itself.points} ${itself.where.slice(0, 6).join("; ")}`);
      }
    }
    for (const width of MODE.widths) {
      const found = {};
      const errors = {};
      const shown = {};
      let chosen = null;
      for (const look of ["today", "trial"]) {
        const opened = await open(browser, look, path, width, "light");
        const { page } = opened;
        if (opened.status !== 200) say(`${name} ${width} ${look}: status ${opened.status}`);
        found[look] = await page.evaluate(measure);
        errors[look] = opened.errors;
        if (width === 2560) writeFileSync(join(folder, `kin-${look}.txt`), await page.evaluate(() => { const head = [...document.querySelectorAll("h2, h3")].find((one) => /same family/.test(one.textContent)); if (!head) return ""; const home = head.parentElement; return `${home.outerHTML}\n${[...home.querySelectorAll("li, li > *")].slice(0, 8).map((one) => { const css = getComputedStyle(one); return `${one.tagName} ${css.display} ${css.gridTemplateColumns} ${css.position} ${css.gridColumnStart}`; }).join("\n")}`; }));
        if (MODE.sheets.includes(width)) {
          chosen ??= await page.evaluate(choose);
          shown[look] = await places(page, chosen);
        }
        if (MODE.strips.includes(width) && look === "trial") await contact(await slices(page, width), width, join(folder, `strip-${width}`));
        await opened.context.close();
      }
      say(report(name, width, found.today, found.trial, errors));
      writeFileSync(join(folder, `measures-${width}.json`), JSON.stringify(found));
      if (shown.today) await pairs(shown.today, shown.trial, width, join(folder, `sheet-${name.slice(2)}-${width}`));
    }
    for (const width of MODE.dark) {
      const { context, page } = await open(browser, "trial", path, width, "dark");
      await contact(await slices(page, width), width, join(folder, `strip-${width}-dark`));
      await context.close();
    }
  } catch (error) {
    say(`${name}: FAILED ${error.message.slice(0, 300)}`);
  }
  writeFileSync(join(folder, "report.txt"), `${rows.join("\n")}\n`);
}
await browser.close();
