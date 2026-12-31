import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

import { contextOptions, DESKTOP, SMALL_PHONE, TABLET, WIDE, type Scheme, type Width } from "../production/matrix";
import { passPreviewProtection } from "../production/preview";

import { setAdditionsAside } from "./parityAdditions";
import { borrowedCases, pagesToVisit, type SubjectPage } from "./parityBorrowed";
import { driftSteps, heightDifferences, sectionHeights, type DriftReport } from "./parityDrift";
import { listedPages, PARITY_CHECK, PARITY_REPORT_DIR, readListing } from "./parityListing";
import { chapterIds, lineDiff, pixelDifference, type PixelDifference } from "./parityMeasure";
import { clearedShot, type ClearedPlace, type ClearedShot } from "./parityOverlays";
import { alignElement, alignPhase } from "./parityPhase";
import { placeBorrows, placeFacts, strayBorrows } from "./parityPlaces";
import { frameLog, repeatedOnDeadlock, repeatLine, type Repeat } from "./parityRepeat";
import { restingVat } from "./parityRest";
import { failures, pagePass, type PassReport } from "./parityRun";
import { ancestorLayers, chapterOffsets, elementStyles, fontReport, selfHostedFaces, servedFaces, styleDifferences, type StyleDifference } from "./parityStyles";
import { PageVisit, STEP_MS } from "./parityVisit";

const STEADY_CAMERA = join(__dirname, "..", "..", "..", ".claude", "craft-memory", "runner", "steady-camera.js");
const APPROVED = "/monographs/kutch-ajrakh/index.html";
const RENDERED = "/crafts/Kutch-Ajrakh/monograph";
const ADDED = [
  { drawing: "cloth", reason: "the printed cloth of the new opening, beside the approved drawings" },
  { drawing: "map kvm-bar", reason: "the buttons that take the approved map of Kachchh from India to the place" },
  { drawing: "map kvm-credit", reason: "the credit of the open land data under the map, for paper" },
  { drawing: "map kvm-hear", reason: "the line that tells a screen reader what the map shows" },
  { drawing: "map kvm-land", reason: "the land of India and its neighbours under the approved map" },
  { drawing: "map kvm-over", reason: "the places and names over the approved map" },
  { drawing: "map kvm-said", reason: "the line that says how the map is moved" },
  { drawing: "river", reason: "the washing in the river, beside the approved drawings" },
  { drawing: "star", reason: "the star of the pattern, beside the approved drawings" },
  { drawing: "vat", reason: "the large vat, beside the approved one" }
];
const ADDITIONS = ADDED.map(({ drawing }) => drawing);
const COUNTED_SINCE = [
  { was: "Rajasthan · 115 sources", now: "Rajasthan · 119 sources", reason: "Bagru Hand Block Print has 119 sources of its own now" },
  { was: "Rajasthan · 138 sources", now: "Rajasthan · 143 sources", reason: "Sanganeri Hand Block Printing has 143 sources of its own now" }
];
const PIXEL_TOLERANCE = 0.02;
const SHOT_TIMEOUT_MS = 10_000;
const CHAPTERS_TIMEOUT_MS = 15 * 60_000;
const BORROWED_PAGE_TIMEOUT_MS = 10 * 60_000;
const BORROWED_ONLY = PARITY_CHECK === "borrowed";
const MONOGRAPH_ONLY = PARITY_CHECK === "monograph";
const LISTING = MONOGRAPH_ONLY ? null : readListing(PARITY_REPORT_DIR);
const LISTED: SubjectPage[] = LISTING && "pages" in LISTING ? LISTING.pages : [];
const CASES = borrowedCases(LISTED);
const VISITS = pagesToVisit(CASES, LISTED);
const LISTING_PROJECT = "parity-desktop-light";

type Visits = { approved: PageVisit; rendered: PageVisit };
type ChapterFindings = {
  differences: Record<string, PixelDifference | "missing">;
  styles: Record<string, StyleDifference[]>;
  layers: Record<string, { approved: string[]; rendered: string[] }>;
  overlays: Record<string, { approved: ClearedPlace | null; rendered: ClearedPlace | null }>;
};

async function mainText(page: Page): Promise<string[]> {
  const text = await page.evaluate(() => (document.querySelector("#kv-main") as HTMLElement | null)?.innerText ?? "");
  return text.split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function report(name: string, body: unknown): void {
  const folder = join(PARITY_REPORT_DIR, test.info().project.name);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, name), Buffer.isBuffer(body) ? body : JSON.stringify(body, null, 1));
}

async function chapterShot(page: Page, selector: string): Promise<ClearedShot> {
  const element = await page.locator(selector).first().elementHandle({ timeout: SHOT_TIMEOUT_MS }).catch(() => null);
  return element ? clearedShot(page, element, { timeout: SHOT_TIMEOUT_MS }) : { image: null, place: null };
}

async function bothPages(context: BrowserContext): Promise<Visits> {
  const rendered = await PageVisit.inNewPage(context, RENDERED);
  await rendered.openSettled();
  const approved = await PageVisit.inNewPage(context, APPROVED);
  await servedFaces(approved.page, await rendered.step("list its self-hosted fonts", () => selfHostedFaces(rendered.page)));
  await approved.openSettled();
  const aside = await rendered.step("set the drawings added since the approval aside", () => setAdditionsAside(rendered.page));
  report("additions.json", aside);
  expect([...aside.drawings].sort(), "the drawings added to the approved page").toEqual(ADDITIONS);
  expect(aside.layoutRules, "the rules that place a chapter's photograph beside its words").toBeGreaterThan(0);
  return { approved, rendered };
}

function onBoth<T>(pages: Visits, what: string, work: () => Promise<T>): Promise<T> {
  return pages.rendered.step(`${what} (with ${APPROVED})`, work, STEP_MS, [pages.approved]);
}

test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ context }) => {
  await passPreviewProtection(context, process.env.E2E_BASE_URL ?? "", process.env.E2E_VERCEL_BYPASS ?? "");
  await context.addInitScript({ path: STEADY_CAMERA });
  await restingVat(context);
});

test("the React page reads exactly as the approved page", async ({ context }) => {
  test.skip(BORROWED_ONLY, "this run checks the borrowed components only");
  test.skip(test.info().project.name.endsWith("-dark"), "the page's text is the same in either scheme, so it is read in light");
  const { approved, rendered } = await bothPages(context);
  const lines = { approved: await approved.step("read its text", () => mainText(approved.page)), rendered: await rendered.step("read its text", () => mainText(rendered.page)) };
  const counted = lines.approved.map((line) => COUNTED_SINCE.find(({ was }) => was === line)?.now ?? line);
  const diff = lineDiff(counted, lines.rendered);
  report("text.json", diff);
  expect(diff.onlyApproved.length + diff.onlyRendered.length, "lines that differ (see text.json)").toBe(0);
});

async function driftReports(approved: Page, rendered: Page, offsets: { approved: Record<string, string>; rendered: Record<string, string> }): Promise<DriftReport[]> {
  const reports: DriftReport[] = [];
  for (const step of driftSteps(offsets.approved, offsets.rendered).slice(0, 6)) {
    const after = heightDifferences(await sectionHeights(approved, step.after), await sectionHeights(rendered, step.after));
    const before = heightDifferences(await sectionHeights(approved, step.before), await sectionHeights(rendered, step.before));
    reports.push({ step, differences: [...before, ...after] });
  }
  return reports;
}

async function compareChapter({ approved, rendered }: { approved: Page; rendered: Page }, id: string, found: ChapterFindings): Promise<void> {
  const selector = `[id="${id}"]`;
  if (!(await rendered.locator(selector).count())) {
    found.differences[id] = "missing";
    return;
  }
  if (!(await approved.locator(selector).first().isVisible())) return;
  await alignElement(approved, rendered, selector);
  const shotBefore = await chapterShot(approved, selector);
  const before = shotBefore.image;
  if (!before) return;
  const shotAfter = await chapterShot(rendered, selector);
  const after = shotAfter.image;
  found.overlays[id] = { approved: shotBefore.place, rendered: shotAfter.place };
  if (!after) {
    found.differences[id] = "missing";
    return;
  }
  const difference = await pixelDifference(before, after);
  found.differences[id] = difference;
  if (difference.ratio <= PIXEL_TOLERANCE) return;
  report(`${id}.approved.png`, before);
  report(`${id}.rendered.png`, after);
  found.styles[id] = styleDifferences(await elementStyles(approved, id), await elementStyles(rendered, id));
  found.layers[id] = { approved: await ancestorLayers(approved, id), rendered: await ancestorLayers(rendered, id) };
}

test("every chapter of the React page looks as the approved page does", async ({ context }) => {
  test.skip(BORROWED_ONLY, "this run checks the borrowed components only");
  test.setTimeout(CHAPTERS_TIMEOUT_MS);
  const visits = await bothPages(context);
  const pages = { approved: visits.approved.page, rendered: visits.rendered.page };
  report("phase.json", { marginPx: await onBoth(visits, "align its phase", () => alignPhase(pages.approved, pages.rendered)) });
  const ids = chapterIds(await visits.approved.step("list its chapters", () => pages.approved.evaluate(() => [...document.querySelectorAll("main [id]")].map((element) => element.id))));
  report("fonts.json", await onBoth(visits, "read the fonts", async () => ({ approved: await fontReport(pages.approved), rendered: await fontReport(pages.rendered) })));
  const offsets = await onBoth(visits, "read the chapter offsets", async () => ({ approved: await chapterOffsets(pages.approved), rendered: await chapterOffsets(pages.rendered) }));
  report("offsets.json", offsets);
  report("drift.json", await onBoth(visits, "measure the drift", () => driftReports(pages.approved, pages.rendered, offsets)));
  const found: ChapterFindings = { differences: {}, styles: {}, layers: {}, overlays: {} };
  for (const id of ids) await onBoth(visits, `compare chapter ${id}`, () => compareChapter(pages, id, found));
  report("pixels.json", found.differences);
  report("styles.json", found.styles);
  report("layers.json", found.layers);
  report("overlays.json", found.overlays);
  const failing = Object.entries(found.differences).filter(([, difference]) => difference === "missing" || difference.ratio > PIXEL_TOLERANCE);
  expect(failing.map(([id]) => id), "chapters that differ (see pixels.json)").toEqual([]);
});

async function figureAnswers(page: Page): Promise<Record<string, string | null>> {
  const cite = page.locator("main .kcite").first();
  await cite.scrollIntoViewIfNeeded();
  await cite.click();
  const popover = page.locator("[role='dialog']:visible").first();
  const quote = (await popover.count()) ? await popover.innerText() : null;
  await page.keyboard.press("Escape");
  const dip = page.locator("#fig1 button").first();
  const before = await page.locator("#fig1").getAttribute("data-dips");
  if (await dip.count()) await dip.click();
  const after = await page.locator("#fig1").getAttribute("data-dips");
  return { quote: quote?.replace(/\s+/g, " ").trim() ?? null, dipsBefore: before, dipsAfter: after };
}

test("a citation and the first figure answer as on the approved page", async ({ context }) => {
  test.skip(BORROWED_ONLY, "this run checks the borrowed components only");
  const project = test.info().project.name;
  test.skip(project.endsWith("-dark") || project.includes("-tablet-"), "the answers are the same in either scheme, and the phone's sheet and the desktop's popover hold them");
  const answers: Record<string, Record<string, string | null>> = {};
  for (const [name, path] of Object.entries({ approved: APPROVED, rendered: RENDERED })) {
    const visit = await PageVisit.inNewPage(context, path);
    await visit.openSettled();
    answers[name] = await visit.step("answer a citation and the first figure", () => figureAnswers(visit.page));
  }
  report("interactions.json", answers);
  expect(answers.rendered).toEqual(answers.approved);
});

async function ownContext(browser: Browser, width: Width, scheme: Scheme): Promise<BrowserContext> {
  const base = process.env.E2E_BASE_URL ?? "";
  const context = await browser.newContext({ ...contextOptions(width, scheme), baseURL: base || undefined, reducedMotion: "reduce" });
  await passPreviewProtection(context, base, process.env.E2E_VERCEL_BYPASS ?? "");
  await restingVat(context);
  return context;
}

test("the components borrowed from Kutch Ajrakh and the pages that place them are listed", () => {
  test.skip(MONOGRAPH_ONLY, "this run checks the Kutch Ajrakh page only");
  test.skip(test.info().project.name !== LISTING_PROJECT, "the listing is the same for every project, so it is read once");
  const pages = listedPages(LISTING);
  const cases = borrowedCases(pages);
  report("borrowed-pages.json", { pages: pages.map(({ components, ...page }) => ({ ...page, components: components.map((found) => `${found.kind} ${found.label}`) })), cases: cases.map((found) => `${found.label} on ${found.page.path}`), visits: pagesToVisit(cases, pages).map((page) => page.path) });
  expect(cases.length, "components borrowed from Kutch Ajrakh (see borrowed-pages.json)").toBeGreaterThan(0);
});

for (const visit of VISITS) {
  test(`every component borrowed from Kutch Ajrakh draws on ${visit.path} as on Kutch Ajrakh's page`, async ({ browser, context, viewport }) => {
    test.setTimeout(BORROWED_PAGE_TIMEOUT_MS);
    const cases = CASES.filter((found) => found.page.path === visit.path);
    const scheme: Scheme = test.info().project.use.colorScheme === "dark" ? "dark" : "light";
    const width = [SMALL_PHONE, TABLET, DESKTOP].find((known) => known.viewport.width === viewport?.width) ?? DESKTOP;
    const reports: Record<string, PassReport> = {};
    const repeats: Repeat[] = [];
    const told = (repeat: Repeat) => {
      repeats.push(repeat);
      console.log(`::warning title=Chrome deadlock, page repeated::${repeatLine(repeat)}`);
    };
    for (const drawn of width === DESKTOP ? [DESKTOP, WIDE] : [width]) {
      const pass = async (repeat: number) => {
        const own = drawn === width && repeat === 0 ? null : await ownContext(browser, drawn, scheme);
        try {
          return await pagePass(own ?? context, visit, cases, (name, image) => report(`${drawn.viewport.width}-${name}`, image));
        } finally {
          await own?.close();
        }
      };
      reports[String(drawn.viewport.width)] = await repeatedOnDeadlock(`${visit.path} at ${drawn.viewport.width} px`, frameLog(browser), pass, told);
    }
    report(`repeats-${visit.slug}.json`, repeats);
    report(`borrowed-${visit.slug}.json`, reports);
    expect(Object.values(reports).flatMap(failures), `borrowed components on ${visit.path} that draw unlike their home (see borrowed-${visit.slug}.json)`).toEqual([]);
  });
}

test("no page draws a borrowed figure of a place it is not about", async ({ context, page }) => {
  test.skip(MONOGRAPH_ONLY, "this run checks the Kutch Ajrakh page only");
  test.skip(page.viewportSize()?.width !== DESKTOP.viewport.width || test.info().project.use.colorScheme === "dark", "one project reads the documents' places");
  const site = process.env.E2E_BASE_URL ?? "";
  const borrows = placeBorrows(listedPages(LISTING));
  const stray = strayBorrows(borrows, await placeFacts(context.request, site, borrows));
  report("places.json", { borrows, stray });
  expect(stray, "borrowed figures of a place the page is not about (see places.json)").toEqual([]);
});
