import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { builtPageWide } from "@/lib/server/builtPageWide";

import { builtMonographs } from "../next.config";

const PUBLIC = join(process.cwd(), "public");
const PROBE = readFileSync(join(process.cwd(), "..", "tools", "wide_pictures", "probe.html"), "utf8");
const CRAFTS = join(process.cwd(), "..", ".claude", "craft-memory", "crafts");
const WIDTHS = [360, 834, 1440, 1920, 2560];
const TYPES: Record<string, string> = { js: "text/javascript", css: "text/css", svg: "image/svg+xml", json: "application/json" };

async function opened(page: Page, name: string, width: number): Promise<void> {
  const file = readFileSync(join(PUBLIC, "monographs", name, "index.html"), "utf8");
  const html = builtPageWide(name, file).replace('<div class="spread">', () => `${PROBE}<div class="spread">`);
  await page.route("**/*", async (route) => {
    const { pathname, hostname } = new URL(route.request().url());
    if (hostname !== "page.test") return route.abort();
    if (pathname === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    try {
      const suffix = pathname.split(".").pop() ?? "";
      return await route.fulfill({ contentType: TYPES[suffix] ?? "application/octet-stream", body: readFileSync(join(PUBLIC, pathname)) });
    } catch {
      return route.fulfill({ status: 404, body: "" });
    }
  });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("http://page.test/", { waitUntil: "domcontentloaded" });
}

test("a full drawing reaches both edges, its words keep the page's margins, and its label is in the page's own face", async ({ page }) => {
  test.setTimeout(120_000);
  const name = builtMonographs()[0];
  for (const width of WIDTHS) {
    await opened(page, name, width);
    const found = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(`#fig-probe ${selector}`)!.getBoundingClientRect();
      const label = getComputedStyle(document.querySelector("#fig-probe .art-lab")!);
      return { stage: box(".fig-stage"), title: box(".chart-title"), line: box(".chart-dek"), caption: box(".fig-cap"), art: box(".fig-art"), family: label.fontFamily, size: parseFloat(label.fontSize), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(found.over, `${width}: sideways`).toBeLessThanOrEqual(0);
    expect(Math.round(found.stage.left), `${width}`).toBe(0);
    expect(Math.round(found.stage.width), `${width}`).toBe(width);
    expect(found.art.height, `${width}`).toBeLessThanOrEqual(1600);
    expect(found.title.left, `${width}`).toBeGreaterThanOrEqual(0);
    expect(found.line.left, `${width}: one left edge`).toBeCloseTo(found.title.left, 0);
    expect(found.caption.left, `${width}: one left edge`).toBeCloseTo(found.title.left, 0);
    for (const words of [found.title, found.line, found.caption]) expect(words.width, `${width}: words have room`).toBeGreaterThanOrEqual(Math.min(300, width - 40));
    expect(found.family, `${width}`).toMatch(/Plex Sans/);
    expect(found.size, `${width}`).toBeGreaterThanOrEqual(14);
  }
});

test("from 1440 a figure alone in its row uses the page's width while the text beside keeps its column", async ({ page }) => {
  test.setTimeout(240_000);
  for (const name of builtMonographs()) {
    for (const [width, share] of [[1440, 0.88], [1920, 0.88], [2560, 0.86]] as const) {
      await opened(page, name, width);
      const found = await page.evaluate(() => {
        document.querySelector("main")!.style.overflowX = "visible";
        const alone = [...document.querySelectorAll<HTMLElement>(".spread > .kv-fig.wide")].filter((figure) => figure.parentElement!.children.length === 1 && figure.getBoundingClientRect().width > 0);
        const text = [...document.querySelectorAll(".spread > .main.prose > p")].flatMap((words) => [...words.getClientRects()].map((part) => part.width)).filter((wide) => wide > 0);
        return { figures: alone.map((figure) => ({ id: figure.id, wide: figure.getBoundingClientRect().width })), text: Math.max(0, ...text), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      expect(found.over, `${name} at ${width}: sideways`).toBeLessThanOrEqual(0);
      expect(found.figures.length, name).toBeGreaterThan(0);
      for (const figure of found.figures) expect(figure.wide / width, `${name} ${figure.id} at ${width}`).toBeGreaterThanOrEqual(share);
      expect(found.text, `${name} at ${width}: the text column`).toBeLessThanOrEqual(700);
    }
  }
});

test("every craft's stitch asks a drawing for its file, its words and its facts", () => {
  for (const craft of readdirSync(CRAFTS)) {
    let stitch = "";
    try {
      stitch = readFileSync(join(CRAFTS, craft, "stitch.mjs"), "utf8");
    } catch {
      continue;
    }
    expect(stitch, craft).toContain("function checkedDrawing(page, match, src)");
    expect(stitch, craft).toContain("checkedDrawing(page, match, src);");
  }
});
