import { expect, test, type Page } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { motionAllowedNow, useMotionAllowed } from "@/components/motion/useMotionAllowed";
import { motionReduced, motionSwitches } from "@/lib/motion";

import { scannedFiles } from "./designGuard";
import { FRONTEND } from "./moduleGraph";
import { primitivesPage } from "./primitivesPage";

const SCRIPT = /\.tsx?$/;
const SMOOTH = /"smooth"/g;
const GATED_SMOOTH = /\?\s*"smooth"\s*:\s*"auto"|\?\s*"auto"\s*:\s*"smooth"/g;

const DEMO = [
  '<div class="motion-dip" id="dip" style="width:120px;height:80px;background:var(--dye-harda)"></div>',
  '<div class="motion-oxidise" id="oxidise" style="width:120px;height:80px;background:var(--dye-leuco)"></div>',
  '<button class="motion-press kv-switch" id="press" role="switch" aria-checked="true"></button>',
  '<div id="vat" data-vat-phase="in"><div class="vat-tint" id="tint" style="width:120px;height:80px;background:var(--dye-leuco)"></div></div>'
].join("");

async function playEverything(page: Page) {
  await page.evaluate(() => document.querySelectorAll(".motion-dip, .motion-oxidise, .motion-press").forEach((node) => node.setAttribute("data-playing", "")));
  return page.evaluate(() => {
    const style = (id: string) => getComputedStyle(document.getElementById(id)!);
    return {
      dip: style("dip").animationName,
      oxidise: style("oxidise").animationName,
      press: style("press").animationName,
      switch: style("press").transitionDuration,
      vat: style("tint").transitionDuration
    };
  });
}

test("motion is reduced when either switch is on: the system setting or the reader's own", () => {
  expect(motionReduced({ system: false, setting: false })).toBe(false);
  expect(motionReduced({ system: true, setting: false })).toBe(true);
  expect(motionReduced({ system: false, setting: true })).toBe(true);
  expect(motionSwitches({ dataset: { reducedMotion: "true" } }, { matches: false })).toEqual({ system: false, setting: true });
  expect(motionSwitches({ dataset: {} }, { matches: true })).toEqual({ system: true, setting: false });
  expect(motionSwitches(null, null)).toEqual({ system: false, setting: false });
});

test("the server and the first client render move nothing, so markup never depends on motion", () => {
  function Probe() {
    return createElement("span", null, String(useMotionAllowed()));
  }
  expect(renderToStaticMarkup(createElement(Probe))).toBe("<span>false</span>");
  expect(motionAllowedNow()).toBe(false);
});

test("each named motion rests in its end state and plays only while neither switch is on", async ({ page }) => {
  await page.setContent(primitivesPage(DEMO));
  const resting = await page.evaluate(() => ({ dip: getComputedStyle(document.getElementById("dip")!).clipPath, oxidise: getComputedStyle(document.getElementById("oxidise")!).clipPath }));
  expect(resting).toEqual({ dip: "inset(0px)", oxidise: "inset(100% 0px 0px)" });
  expect(await playEverything(page)).toEqual({ dip: "kv-dip", oxidise: "kv-oxidise", press: "kv-press", switch: "0.2s, 0.2s", vat: "0.6s" });

  await page.setContent(primitivesPage(DEMO, 'data-reduced-motion="true"'));
  expect(await playEverything(page)).toEqual({ dip: "none", oxidise: "none", press: "none", switch: "0s", vat: "0s" });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setContent(primitivesPage(DEMO));
  expect(await playEverything(page)).toEqual({ dip: "none", oxidise: "none", press: "none", switch: "0s", vat: "0s" });
});

test("every scripted smooth scroll has an instant side, which either reduced-motion switch chooses", () => {
  const scripts = scannedFiles(FRONTEND).filter(({ key }) => SCRIPT.test(key));
  const ungated = scripts.filter(({ text }) => (text.match(SMOOTH)?.length ?? 0) > (text.match(GATED_SMOOTH)?.length ?? 0)).map(({ key }) => key);
  expect(ungated).toEqual([]);
  const roster = scripts.find(({ key }) => key === "app/(protected)/admin/access/page.tsx")?.text ?? "";
  expect(roster).toContain('scrollIntoView({ block: "start", behavior: motionAllowedNow() ? "smooth" : "auto" })');
});
