import { mkdirSync, writeFileSync } from "node:fs";

import { expect, test, type Browser, type Page } from "@playwright/test";

import { sourcesOfCraft } from "../lib/handmadeSources";
import { handmadeSourceCounts } from "../lib/server/handmadeSourceCounts";
import { builtMonographs, MONOGRAPHS_FOLDER } from "../next.config";

import { nativeComponents } from "./monographNative";
import { anchorPlans, mainLines, markAnchors, markOverlays, OVERLAYS_HIDDEN, pageAnswers, type AnchorPlan, type PageAnswers } from "./monographNativeBrowser";
import { lineDiff, pixelDifference, type PixelDifference } from "./parity/parityMeasure";
import { alignPhase } from "./parity/parityPhase";
import { restingVat } from "./parity/parityRest";
import { selfHostedFaces, servedFaces } from "./parity/parityStyles";
import { openedPage } from "./parity/parityVisit";
import { contextOptions, DESKTOP, SMALL_PHONE, type Scheme, type Width } from "./production/matrix";
import { PageStalled } from "./production/stuckPage";
import { FRAGMENT_VERSION, smokeApiAddress } from "./smokeApi";
import { framesDrawn, roomBelow, tiledCapture, type Unplaced } from "./tiledCapture";

const APPROVED = "/monographs/kutch-ajrakh/index.html";
const NATIVE = "/crafts/Kutch-Ajrakh/monograph";
const FRAGMENTS = `/crafts/Kutch-Ajrakh/v${FRAGMENT_VERSION}`;
const PIXEL_TOLERANCE = 0.02;
const SHOT_TIMEOUT_MS = 10_000;
const RUN_TIMEOUT_MS = 8 * 60_000;
const SMOKE_PROJECT = "desktop";
const REACT_FAILURE = /Minified React error|hydrat/i;
const OPENS_MOST = 2;

type Shot = PixelDifference | Unplaced | "hidden";
type Prepare = (page: Page) => Promise<void> | void;
type Pages = { approved: Page; native: Page; fragments: Page; errors: string[] };
type Run = { key: string; width: Width; scheme: Scheme };

const RUNS: readonly Run[] = [
  { key: `${SMALL_PHONE.key}-light`, width: SMALL_PHONE, scheme: "light" },
  { key: `${DESKTOP.key}-dark`, width: DESKTOP, scheme: "dark" }
];

test.beforeAll(() => {
  test.skip(test.info().project.name !== SMOKE_PROJECT || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

function differs(shot: Shot): boolean {
  return typeof shot === "string" ? shot !== "hidden" : shot.ratio > PIXEL_TOLERANCE;
}

function keep(name: string, body: Buffer | string): void {
  mkdirSync(test.info().outputDir, { recursive: true });
  writeFileSync(test.info().outputPath(name), body);
}

async function componentShot(pages: Pages, plan: AnchorPlan, run: Run): Promise<Shot> {
  const selector = `[data-native-parity="${plan.index}"]`;
  const before = pages.fragments.locator(selector);
  if (!(await before.count()) || !(await before.isVisible())) return "hidden";
  const capture = { style: OVERLAYS_HIDDEN, timeout: SHOT_TIMEOUT_MS };
  const left = await tiledCapture(pages.fragments, selector, capture);
  if (typeof left === "string") return left;
  const right = await tiledCapture(pages.native, selector, capture);
  if (typeof right === "string") return right;
  const shot = await pixelDifference(left, right);
  if (differs(shot)) {
    keep(`${run.key}-${plan.index}.fragment.png`, left);
    keep(`${run.key}-${plan.index}.native.png`, right);
    keep(`${run.key}-${plan.index}.fragment.html`, await before.evaluate((element) => element.outerHTML));
    keep(`${run.key}-${plan.index}.native.html`, await pages.native.locator(selector).evaluate((element) => element.outerHTML));
  }
  return shot;
}

async function freshPage(browser: Browser, run: Run, path: string, prepare: Prepare): Promise<Page> {
  for (let open = 1; ; open += 1) {
    const context = await browser.newContext({ ...contextOptions(run.width, run.scheme), reducedMotion: "reduce" });
    await restingVat(context);
    const page = await context.newPage();
    await prepare(page);
    try {
      await openedPage(page, path);
      return page;
    } catch (error) {
      await context.close();
      if (!(error instanceof PageStalled) || open === OPENS_MOST) throw error;
    }
  }
}

function watched(path: string, errors: string[]): Prepare {
  return (page) => {
    page.on("pageerror", (error) => errors.push(`${path}: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error" && REACT_FAILURE.test(message.text())) errors.push(`${path}: ${message.text()}`);
    });
  };
}

async function countedToday(approved: Page): Promise<void> {
  const counts = handmadeSourceCounts(MONOGRAPHS_FOLDER, builtMonographs());
  for (const card of await approved.locator(".rel-card").all()) {
    const said = card.locator(".tp-foot > span").first();
    const name = (await card.locator(".tp-name").textContent()) ?? "";
    const words = (await said.textContent()) ?? "";
    const now = words.replace(/\d+(?= sources$)/, (held) => String(sourcesOfCraft(name, Number(held), counts)));
    await said.evaluate((element, text) => { element.textContent = text; }, now);
  }
}

async function allPages(browser: Browser, run: Run): Promise<Pages> {
  const errors: string[] = [];
  const native = await freshPage(browser, run, NATIVE, watched(NATIVE, errors));
  const fragments = await freshPage(browser, run, FRAGMENTS, watched(FRAGMENTS, errors));
  for (const page of [native, fragments]) await page.evaluate(() => document.querySelectorAll("[data-drawing]").forEach((added) => added.remove()));
  const faces = await selfHostedFaces(native);
  const approved = await freshPage(browser, run, APPROVED, (page) => servedFaces(page, faces));
  return { approved, native, fragments, errors };
}

async function componentShots(pages: Pages, run: Run): Promise<Record<string, Shot>> {
  const plans = anchorPlans(nativeComponents());
  await markAnchors(pages.fragments, plans);
  await markAnchors(pages.native, plans);
  await markOverlays(pages.fragments);
  await markOverlays(pages.native);
  await roomBelow(pages.fragments);
  await roomBelow(pages.native);
  const shots: Record<string, Shot> = {};
  for (const plan of plans) shots[`${plan.index} ${plan.label}`] = Object.values(shots).includes("stalled") ? "stalled" : await componentShot(pages, plan, run);
  return shots;
}

async function drawnAnswers(page: Page): Promise<PageAnswers | null> {
  return (await framesDrawn(page)) ? pageAnswers(page) : null;
}

async function checkRun(browser: Browser, run: Run): Promise<void> {
  const pages = await allPages(browser, run);
  await countedToday(pages.approved);
  const text = lineDiff(await mainLines(pages.approved), await mainLines(pages.native));
  await alignPhase(pages.native, pages.fragments);
  const shots = await componentShots(pages, run);
  const answers = { approved: await drawnAnswers(pages.approved), native: await drawnAnswers(pages.native) };
  keep(`${run.key}-native-parity.json`, JSON.stringify({ text, shots, answers, errors: pages.errors }, null, 1));
  await pages.approved.context().close();
  await pages.native.context().close();
  await pages.fragments.context().close();
  expect.soft(pages.errors, `${run.key}: errors the React pages threw`).toEqual([]);
  expect.soft(text.onlyApproved.length + text.onlyRendered.length, `${run.key}: lines that differ from the approved page`).toBe(0);
  expect.soft(answers.native, `${run.key}: a citation and the first figure answer as on the approved page`).toEqual(answers.approved);
  expect.soft(Object.keys(shots).filter((key) => differs(shots[key])), `${run.key}: native views that differ from their fragments`).toEqual([]);
}

for (const run of RUNS) {
  test(`Kutch Ajrakh's native views read and answer as the approved page and look as their fragments at ${run.key}`, async ({ browser }) => {
    test.setTimeout(RUN_TIMEOUT_MS);
    await checkRun(browser, run);
  });
}
