import type { BrowserContext, ElementHandle, Page } from "@playwright/test";

import { AUTHORED_PATH, pageKind, type BorrowedCase, type SubjectPage } from "./parityBorrowed";
import { authoredRoot, drawing, gatedDifferences, generatedRoot, sanityProblems, widthAs, type SanityProblem } from "./parityComponent";
import { pixelDifference } from "./parityMeasure";
import { clearedShot } from "./parityOverlays";
import { pageReadiness, READY_TIMEOUT_MS, readinessProblem } from "./parityReady";
import { evenSourceNumbers } from "./paritySources";
import type { StyleDifference } from "./parityStyles";
import { PageVisit, STEP_MS } from "./parityVisit";

export type CaseResult = { label: string; kind: string; page: string; pageKind: string; found: boolean; widths: [number, number]; differences: StyleDifference[]; count: number; pixels: number | null };
export type Shots = (name: string, image: Buffer) => void;

const SETTLE_MS = 1500;
const READY_MARGIN_MS = 15_000;
const SHOWN_DIFFERENCES = 40;
const SHOT_TIMEOUT_MS = 20_000;
const CHAPTER = "#chem";
const CHAPTER_QUALITY = 70;

async function readPage(visit: PageVisit): Promise<SanityProblem[]> {
  await visit.open();
  await visit.scrollThrough();
  const problem = readinessProblem(await visit.step("draw its rest and bind its kit", () => pageReadiness(visit.page), READY_TIMEOUT_MS + READY_MARGIN_MS));
  await visit.scrollThrough();
  await visit.settle();
  return problem === null ? [] : [{ label: `${visit.page.url()} page`, problem }];
}

async function revealed(root: ElementHandle<Element>): Promise<void> {
  await root.evaluate((element) => {
    for (let held = element.closest("[hidden]"); held; held = held.parentElement?.closest("[hidden]") ?? null) held.removeAttribute("hidden");
  });
}

async function inView(page: Page, root: ElementHandle<Element>): Promise<void> {
  await root.scrollIntoViewIfNeeded().catch(() => undefined);
  await page.waitForTimeout(SETTLE_MS);
}

function fileName(label: string): string {
  return label.replace(/[^A-Za-z0-9-]+/g, "_");
}

async function shot(page: Page, root: ElementHandle<Element>, type: "png" | "jpeg" = "png"): Promise<Buffer | null> {
  const quality = type === "jpeg" ? CHAPTER_QUALITY : undefined;
  return (await clearedShot(page, root, { timeout: SHOT_TIMEOUT_MS, scale: "css", type, quality })).image;
}

type Drawn = { page: Page; root: ElementHandle<Element> };

async function pixels(approved: Drawn, rendered: Drawn, name: string, save: Shots): Promise<number | null> {
  const [before, after] = [await shot(approved.page, approved.root), await shot(rendered.page, rendered.root)];
  if (before) save(`${name}.authored.png`, before);
  if (after) save(`${name}.page.png`, after);
  return before && after ? (await pixelDifference(before, after)).ratio : null;
}

function missing(found: BorrowedCase): CaseResult {
  return { label: found.label, kind: found.kind, page: found.page.path, pageKind: pageKind(found.page), found: false, widths: [0, 0], differences: [], count: 1, pixels: null };
}

async function compareCase(authored: Page, rendered: Page, found: BorrowedCase, save: Shots): Promise<CaseResult> {
  await evenSourceNumbers(authored);
  await evenSourceNumbers(rendered);
  const mine = await generatedRoot(rendered, found.label, found.frame, found.root);
  if (!mine || !found.root) return missing(found);
  const text = await mine.evaluate((element) => (element as HTMLElement).innerText ?? "");
  const theirs = await authoredRoot(authored, found.root, text);
  if (!theirs) return missing(found);
  await revealed(theirs);
  await inView(authored, theirs);
  const approved = await drawing(theirs);
  const before = (await drawing(mine)).width;
  if (Math.abs(before - approved.width) > 1) await widthAs(mine, approved.width);
  await inView(rendered, mine);
  const shown = await drawing(mine);
  const differences = gatedDifferences(approved.styles, shown.styles);
  const ratio = await pixels({ page: authored, root: theirs }, { page: rendered, root: mine }, `${fileName(found.page.slug)}--${fileName(found.label)}`, save);
  return { label: found.label, kind: found.kind, page: found.page.path, pageKind: pageKind(found.page), found: true, widths: [approved.width, before], differences: differences.slice(0, SHOWN_DIFFERENCES), count: differences.length, pixels: ratio };
}

async function componentSanity(page: Page, label: string): Promise<SanityProblem[]> {
  const root = await page.$(`[data-component="${label.replace(/"/g, '\\"')}"]`);
  if (!root) return [];
  await inView(page, root);
  return sanityProblems(page, label, root);
}

async function pageSanity(visit: PageVisit, subject: SubjectPage): Promise<SanityProblem[]> {
  const problems: SanityProblem[] = [];
  for (const component of subject.components) problems.push(...(await visit.step(`check the drawing of ${component.label}`, () => componentSanity(visit.page, component.label))));
  return problems;
}

async function chapterShot(page: Page, subject: SubjectPage, save: Shots): Promise<boolean> {
  const chapter = await page.$(CHAPTER);
  if (!chapter) return false;
  const image = await shot(page, chapter, "jpeg");
  if (image) save(`${fileName(subject.slug)}--chemistry.jpg`, image);
  return image !== null;
}

export type PassReport = { results: CaseResult[]; sanity: SanityProblem[]; chapters: string[] };

async function comparedCases(authored: PageVisit, visit: PageVisit, cases: readonly BorrowedCase[], save: Shots): Promise<CaseResult[]> {
  const results: CaseResult[] = [];
  for (const found of cases) results.push(await visit.step(`compare ${found.label} with Kutch Ajrakh's`, () => compareCase(authored.page, visit.page, found, save), STEP_MS, [authored]));
  return results;
}

export async function pagePass(context: BrowserContext, subject: SubjectPage, cases: readonly BorrowedCase[], save: Shots): Promise<PassReport> {
  const authored = cases.length ? await PageVisit.inNewPage(context, AUTHORED_PATH) : null;
  const report: PassReport = { results: [], sanity: authored ? await readPage(authored) : [], chapters: [] };
  const visit = await PageVisit.inNewPage(context, subject.path);
  report.sanity.push(...(await readPage(visit)));
  if (await visit.step("capture its chemistry chapter", () => chapterShot(visit.page, subject, save))) report.chapters.push(subject.path);
  report.sanity.push(...(await pageSanity(visit, subject)));
  if (authored) report.results.push(...(await comparedCases(authored, visit, cases, save)));
  await visit.close();
  await authored?.close();
  return report;
}

export function failures(report: PassReport): string[] {
  const unlike = report.results.filter((result) => !result.found || result.count > 0).map((result) => `${result.label} on ${result.page}: ${result.found ? `${result.count} differences` : "not found"}`);
  return [...unlike, ...report.sanity.map((problem) => `${problem.label}: ${problem.problem}`)];
}
