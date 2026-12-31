import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, test, type Page } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { GroundMap } from "@/components/map/place-context/GroundMap";
import type { IndiaPlace } from "@/components/map/place-context/useIndiaZoom";
import { frameView, placed } from "@/lib/groundFrame";
import { indiaZoom } from "@/lib/indiaZoom";
import { craftGroundShape } from "@/lib/placeGround";
import { parseShape } from "@/lib/shape";
import { storedGround, storedViewBox } from "@/lib/storedGrounds";

import { goldenDocument } from "./monographNative";

const FRONTEND = process.cwd();
const APP = join(FRONTEND, "app");
const SHEET_IMPORT = /^@import "(\.[^"]+\.css)";$/gm;
const GOLDEN: unknown = JSON.parse(readFileSync(join(FRONTEND, "..", "shared", "place.ground.golden.json"), "utf8"));
const PLACE: IndiaPlace = { name: "Akola", at: [77, 20], state: "Maharashtra", district: true };
const WIDTHS = [1440, 390];
const SCHEMES = ["light", "dark"] as const;
const FILES: Record<string, string> = { "/monographs/kit/map.js": "text/javascript", "/monographs/kit/india.json": "application/json" };
const STATES_DRAWN = 30;

const { frame } = parseShape(craftGroundShape, GOLDEN);
const view = frameView(frame);
const places = [PLACE];

function sheets(): string {
  const views = readFileSync(join(APP, "component-views.css"), "utf8");
  return [join(APP, "tokens.css"), ...[...views.matchAll(SHEET_IMPORT)].map((found) => resolve(APP, found[1]))].map((sheet) => readFileSync(sheet, "utf8")).join("\n");
}

function markup(): string {
  const map = renderToStaticMarkup(createElement(GroundMap, { frame, pins: [], deposits: [], radiusKm: 50, title: "T", description: "D", places }));
  return `<!doctype html><html lang="en"><head><style>${sheets()}\n.bx-mb button { font: inherit; }\nmain { font: 400 19px/1.6 serif; }</style></head><body><main id="kv-main"><div class="bx-mb">${map}</div><p id="drawing" data-drawing="themed">D</p><p id="stage" class="fig-stage" data-drawing="vat">D</p></main></body></html>`;
}

async function opened(page: Page, width: number, scheme: (typeof SCHEMES)[number]): Promise<void> {
  await page.route("**/*", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: markup() });
    const type = FILES[pathname];
    return type ? route.fulfill({ contentType: type, body: readFileSync(join(FRONTEND, "public", pathname)) }) : route.fulfill({ status: 404, body: "" });
  });
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("http://page.test/");
  await page.addScriptTag({ url: "/monographs/kit/map.js" });
  await page.evaluate(async (zoom) => {
    const stage = document.querySelector('[data-testid="ground-map"]');
    if (stage && zoom) await window.KVMap?.attach(stage, zoom);
  }, indiaZoom(frame, view, places));
}

function seenOnMap(page: Page) {
  return page.locator('[data-testid="ground-map"]').evaluate((map) => {
    const edge = map.getBoundingClientRect();
    const seen = (selector: string) =>
      [...map.querySelectorAll(selector)].filter((part) => {
        const box = part.getBoundingClientRect();
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
        return box.width > 0 && box.height > 0 && x > edge.left && x < edge.right && y > edge.top && y < edge.bottom;
      });
    const fill = (selector: string) => getComputedStyle(map.querySelector(selector) ?? map).fill;
    return {
      states: seen(".kvm-land path:not(.kvm-around)").length,
      own: seen(".kvm-land path.is-own").length,
      dots: seen(".kvm-dot").length,
      place: seen(".kvm-names .is-place").map((name) => name.textContent),
      state: seen(".kvm-names .is-own").map((name) => name.textContent),
      fills: new Set([fill(".kvm-sea"), fill(".kvm-land path:not(.kvm-around):not(.is-own)"), fill(".kvm-land path.is-own")]).size
    };
  });
}

for (const width of WIDTHS) {
  for (const scheme of SCHEMES) {
    test(`a generated page's map draws India, the state and the district after the press at ${width} in ${scheme}`, async ({ page }) => {
      await opened(page, width, scheme);
      await page.getByRole("button", { name: "On the map of India", exact: true }).click();
      await expect.poll(async () => (await seenOnMap(page)).place).toEqual(["Akola district"]);
      const seen = await seenOnMap(page);
      expect(seen.states).toBeGreaterThanOrEqual(STATES_DRAWN);
      expect(seen).toMatchObject({ own: 1, dots: 1, state: ["Maharashtra"], fills: 3 });
      await expect(page.getByRole("status")).toHaveText("The map shows India.");
      await expect(page.locator(".kvm-said")).toBeVisible();
    });
  }
}

test("on paper the map keeps the credit of its open data and leaves its keys away", async ({ page }) => {
  await opened(page, WIDTHS[0], SCHEMES[0]);
  await expect(page.locator(".kvm-said")).toBeVisible();
  await expect(page.locator(".kvm-credit")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".kvm-credit")).toBeVisible();
  await expect(page.locator(".kvm-credit")).toContainText("Survey of India");
  await expect(page.locator(".kvm-said")).toBeHidden();
  await expect(page.locator(".kvm-bar")).toBeHidden();
});

test("the site's sheets hide only the stages of a drawing that waits for its page", async ({ page }) => {
  await opened(page, WIDTHS[0], SCHEMES[0]);
  await expect(page.locator("#drawing")).toBeVisible();
  await expect(page.locator("#stage")).toBeHidden();
});

test("the map's keys keep the size of a label where a page sets its buttons in the reading face", async ({ page }) => {
  await opened(page, WIDTHS[0], SCHEMES[0]);
  const key = page.getByRole("button", { name: "On the map of India", exact: true });
  const [size, label] = await key.evaluate((el) => {
    const probe = document.createElement("span");
    probe.style.fontSize = "var(--text-label)";
    el.append(probe);
    const sizes = [getComputedStyle(el).fontSize, getComputedStyle(probe).fontSize];
    probe.remove();
    return sizes;
  });
  expect(size).toBe(label);
  expect(Number.parseFloat(size)).toBeLessThan(16);
});

test("the stored ground of Kutch Ajrakh is placed where its drawing has the middles of its districts", () => {
  const ground = storedGround("Kutch-Ajrakh");
  if (!ground) throw new Error("Kutch Ajrakh holds no stored ground");
  const [, drawing] = (goldenDocument().shell ?? "").split(/(<svg[^>]*data-testid="ground-map"[\s\S]*?<\/svg>)/);
  expect(drawing).toContain(`viewBox="${storedViewBox(ground)}"`);
  const middles = [...drawing.matchAll(/<path d="M[\d.]+ ([\d.]+)H[\d.]+M([\d.]+) [^>]*data-testid="ground-middle"/g)].map((found) => ({ x: Number(found[2]), y: Number(found[1]) }));
  expect(middles).toHaveLength(ground.places.length);
  ground.places.forEach(({ at }, index) => {
    const { x, y } = placed(frameView(ground.frame), at);
    expect(x).toBeCloseTo(middles[index].x, 3);
    expect(y).toBeCloseTo(middles[index].y, 3);
  });
});
