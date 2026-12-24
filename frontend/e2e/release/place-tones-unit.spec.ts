import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { FRONTEND } from "../moduleGraph";
import { contrastRatio, GRAPHIC_CONTRAST, pairRatio, PLACE_TONE_PAIRS, rgbOf, toneProblems } from "./contrast";

const TOKENS = readFileSync(join(FRONTEND, "app", "tokens.css"), "utf8");
const THEMES = { light: ":root", dark: ':root[data-theme="dark"]' } as const;

function declared(selector: string): Map<string, string> {
  const start = TOKENS.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`tokens.css opens no ${selector} block`);
  const body = TOKENS.slice(start, TOKENS.indexOf("}", start));
  return new Map([...body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((found) => [found[1], found[2].trim()]));
}

test("the contrast formula gives the WCAG ratios worked out by hand", () => {
  expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 9);
  expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 9);
  expect(contrastRatio([119, 119, 119], [119, 119, 119])).toBe(1);
  expect(contrastRatio([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 2);
  expect([rgbOf("#7896A7"), rgbOf("224 145 108"), rgbOf("rgb(120, 150, 167)"), rgbOf("rgba(120, 150, 167, 0.5)")]).toEqual([[120, 150, 167], [224, 145, 108], [120, 150, 167], [120, 150, 167]]);
  expect([rgbOf("var(--map-river)"), rgbOf("300 0 0"), rgbOf("")]).toEqual([null, null, null]);
});

test("every tone the place renderers draw in dark mode stands 3:1 or more off the ground it is drawn on", () => {
  const dark = declared(THEMES.dark);
  expect(toneProblems(dark, "dark")).toEqual([]);
  for (const pair of PLACE_TONE_PAIRS) expect(pairRatio(dark, pair) ?? 0, pair.mark).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
  expect(toneProblems(declared(THEMES.light), "light")).toEqual([]);
  expect(toneProblems(new Map([["--map-river", "#262C3A"], ["--map-land", "#262C3A"]]), "dark")[0]).toBe("dark: the river course (--map-river on --map-land) is 1.00:1, under 3:1");
});
