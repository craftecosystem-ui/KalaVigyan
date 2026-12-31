import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { BUILT_BODY, BUILT_HEAD_END, builtPageWide, WIDE_CLASS, wholeCrumb, wideSizes, wideStyles } from "@/lib/server/builtPageWide";

import { builtMonographs } from "../next.config";

const WIDE = join(process.cwd(), "app", "monographs", "wide");
const pageOf = (name: string) => readFileSync(join(process.cwd(), "public", "monographs", name, "index.html"), "utf8");

test("every handmade page is served with the wide layout after its own styles, and with nothing else changed", () => {
  expect(builtMonographs().length).toBeGreaterThan(0);
  for (const name of builtMonographs()) {
    const file = pageOf(name);
    const styles = wideStyles(name);
    const served = builtPageWide(name, file, styles);
    const sheet = `<style id="${WIDE_CLASS}">\n${styles}\n</style>\n`;
    expect(served.includes(`${sheet}${BUILT_HEAD_END}`), name).toBe(true);
    const plain = served.replace(sheet, "").replace(`<body class="${WIDE_CLASS}">`, BUILT_BODY).replace(" ·\u00a0", " · ").replace(/\(min-width: 2200px\) \d+px, \(min-width: 1536px\) \d+px, /g, "");
    expect(plain === file, name).toBe(true);
  }
});

test("a wide window is told the wider place of each photograph, and a narrower one is told what it was", () => {
  expect(wideSizes('<img sizes="(min-width: 1200px) 480px, 100vw">')).toBe('<img sizes="(min-width: 2200px) 768px, (min-width: 1536px) 648px, (min-width: 1200px) 480px, 100vw">');
  expect(wideSizes('<img sizes="200px">')).toBe('<img sizes="(min-width: 2200px) 320px, (min-width: 1536px) 270px, 200px">');
  expect(wideSizes('<img sizes="100vw">')).toBe('<img sizes="100vw">');
});

test("the header's second word goes with the dot before it, so it stands whole or not at all", () => {
  expect(wholeCrumb('<p class="kv-crumb">Bidriware · Monograph</p><p>Iron · zinc</p>')).toBe('<p class="kv-crumb">Bidriware ·\u00a0Monograph</p><p>Iron · zinc</p>');
  for (const name of builtMonographs()) expect(builtPageWide(name, pageOf(name), ""), name).toMatch(/<p class="kv-crumb">[^<]+ ·\u00a0Monograph<\/p>/);
});

test("a page without one place for the wide layout is refused", () => {
  for (const page of ["<body></body>", "<head></head>", "<head></head></head><body>"]) expect(() => builtPageWide("a-craft", page, "")).toThrow(/a-craft\/index\.html must hold/);
});

test("a page's own wide sheet belongs to a handmade page, and no sheet touches a window of 1440 or less", () => {
  const sheets = readdirSync(WIDE);
  for (const sheet of sheets.filter((one) => one !== "built.css")) expect(builtMonographs(), sheet).toContain(sheet.replace(/\.css$/, ""));
  for (const sheet of [...sheets.map((one) => join(WIDE, one)), join(process.cwd(), "app", "wide.css")]) {
    expect(existsSync(sheet)).toBe(true);
    const rules = readFileSync(sheet, "utf8").replace(/\n@media \(min-width: 1536px\) \{\n[\s\S]*?\n\}(?=\n|$)/g, "\n").replace(/^@media \(min-width: 1536px\) \{\n[\s\S]*?\n\}(?=\n|$)/, "");
    expect(rules.replace(/\.kv-shelf-wide \{\s*display: none;\s*\}/, "").trim(), sheet).toBe("");
  }
});

test("inside an enlarged figure each size that follows the window keeps the value it has at 1440", () => {
  const sizes = [...readFileSync(join(process.cwd(), "app", "tokens.css"), "utf8").matchAll(/(--text-[a-z0-9-]+): (clamp\([^;]*vw[^;]*\));/g)];
  expect(sizes.length).toBeGreaterThan(5);
  const held = readFileSync(join(WIDE, "built.css"), "utf8");
  for (const [, name, value] of sizes) expect(held, name).toContain(`${name}: ${value.replace(/([\d.]+)vw/g, "$1 * 14.4px")};`);
});
