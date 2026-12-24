import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { PREFERENCES_BOOT_SCRIPT, THEME_COLOR } from "@/lib/preferences";
import { FRONTEND } from "./moduleGraph";

const read = (...parts: string[]) => readFileSync(join(FRONTEND, ...parts), "utf8");
const TOKENS = read("app", "tokens.css");
const GLOBALS = read("app", "globals.css");
const MOTION = read("app", "motion.css");

const SEMANTIC: Record<string, [string, string, string, string]> = {
  ground: ["#F4F5F1", "#0E121C", "#FFFFFF", "#000000"],
  raised: ["#FBFBF9", "#161B28", "#FFFFFF", "#0E121C"],
  sunk: ["#E8EAE4", "#0A0D15", "#EEF0EA", "#05070C"],
  rule: ["#D2D6CE", "#2A3142", "#8A9088", "#7F889C"],
  "rule-strong": ["#767C74", "#7A849A", "#3D433C", "#C4CBD8"],
  "ink-1": ["#1C1815", "#ECEAE3", "#000000", "#FFFFFF"],
  "ink-2": ["#3A3430", "#CBC8C0", "#1C1815", "#F1EFE9"],
  "ink-3": ["#59534E", "#A5A198", "#2E2925", "#D9D6CE"],
  indigo: ["#243B9C", "#A9BCF3", "#172881", "#C9D5FB"],
  "indigo-hover": ["#162779", "#CBD7FA", "#0C1761", "#E2E9FD"],
  "indigo-wash": ["#DFE6F6", "#1E2849", "#D3DCF4", "#24305A"],
  "on-indigo": ["#FBFBF9", "#0E121C", "#FFFFFF", "#000000"],
  madder: ["#9E2E27", "#EF8E80", "#7A1D18", "#FFAFA3"],
  "madder-wash": ["#F4DFDB", "#3B2124", "#F4DAD5", "#45242A"],
  "on-madder": ["#FBFBF9", "#0E121C", "#FFFFFF", "#000000"],
  turmeric: ["#E6AE2A", "#F0C152", "#E6AE2A", "#FFD166"],
  "turmeric-wash": ["#F8E6A8", "#4A3A12", "#F8E09A", "#5A4614"],
  "turmeric-text": ["#7A5300", "#F0C152", "#5A3D00", "#FFD166"],
  terracotta: ["#B05A36", "#E0916C", "#7D3519", "#F5AE8C"],
  error: ["#9E2E27", "#EF8E80", "#7A1D18", "#FFAFA3"],
  "error-wash": ["#F4DFDB", "#3B2124", "#F4DAD5", "#45242A"],
  warning: ["#8A4A12", "#F0A868", "#6A3608", "#FFC08A"],
  "warning-wash": ["#F6E4D2", "#3D2A17", "#F4DCC4", "#4A3016"],
  info: ["#2F5266", "#84A5B0", "#1F3D4F", "#A1BCCA"],
  "info-wash": ["#DDE7EC", "#16252F", "#D2E1E8", "#1A2C38"],
  success: ["#2E6A41", "#8CC79A", "#1F4F2E", "#AEE0BA"],
  "success-wash": ["#DCEADF", "#16281C", "#D0E6D5", "#173020"]
};

test("the tokens hang off the attributes the preferences boot script writes", () => {
  for (const attribute of ['"data-theme",dark?"dark":"light"', '"data-larger-text","true"', '"data-high-contrast","true"', '"data-reduced-motion","true"']) expect(PREFERENCES_BOOT_SCRIPT).toContain(attribute);
  expect(GLOBALS).toContain('@import "./motion.css";');
  expect(MOTION).toContain(':root[data-reduced-motion="true"] *');
  expect(MOTION).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{\s*animation: none !important;\s*transition: none !important;/);
  expect(THEME_COLOR).toEqual({ light: SEMANTIC.ground[0], dark: SEMANTIC.ground[1] });
});

test("the OS contrast setting gives an app-dark page the high-contrast dark tokens, and Standard opts out", async ({ page }) => {
  const ground = async (attributes: string) => {
    await page.setContent(`<!doctype html><html ${attributes}><head><style>${TOKENS}</style></head><body></body></html>`);
    return page.evaluate(() => ({ ground: getComputedStyle(document.documentElement).getPropertyValue("--c-ground").trim(), scheme: getComputedStyle(document.documentElement).colorScheme }));
  };
  await page.emulateMedia({ colorScheme: "light", contrast: "more" });
  expect(await ground('data-theme="dark"')).toEqual({ ground: "0 0 0", scheme: "dark" });
  expect(await ground('data-theme="dark" data-high-contrast="false"')).toEqual({ ground: "14 18 28", scheme: "dark" });
  expect(await ground('data-theme="light"')).toEqual({ ground: "255 255 255", scheme: "light" });
  await page.emulateMedia({ colorScheme: "dark", contrast: "more" });
  expect(await ground("")).toEqual({ ground: "0 0 0", scheme: "dark" });
  expect(await ground('data-theme="light" data-high-contrast="false"')).toEqual({ ground: "244 245 241", scheme: "light" });
});
