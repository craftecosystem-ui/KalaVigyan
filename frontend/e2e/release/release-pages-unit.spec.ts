import { expect, test } from "@playwright/test";

import { opensAsDocument } from "@/lib/builtMonographs";

import { builtMonographs } from "../../next.config";

import { BUILT_READ, DOCUMENT_READ, HUB_ROOT, RAIL_LINKS, RECORD_ROOT, builtShape, documentShape, hubShape, recordShape } from "../production/pageShapes";

import { CURATED, GENERATED, HANDMADE } from "./controlPlan";
import { KEY_PAGES, auditPaths, expectedStatus, pageProblems, returnsTo, type KeyPage, type PageSeen } from "./keyPages";

const DOCUMENT_PAGE: KeyPage = { name: "Kutch Ajrakh", path: "/crafts/Kutch-Ajrakh", marker: { kind: "document", heading: /Ajrakh/ }, audit: true };
const MISSING_PAGE: KeyPage = { name: "Missing", path: "/no-such-page-e2e", marker: { kind: "not-found" }, audit: false };
const ASK_PAGE: KeyPage = { name: "Ask", path: "/ask", marker: { kind: "shell" }, audit: true };
const LOGIN_PAGE: KeyPage = { name: "Sign in", path: "/login", marker: { kind: "sign-in" }, audit: true };
const BUILT_PAGE: KeyPage = { name: "Blue Pottery of Jaipur", path: "/crafts/Blue-Pottery-Of-Jaipur", marker: { kind: "built", heading: /Blue Pottery/i }, audit: false };

function seen(overrides: Partial<PageSeen> = {}): PageSeen {
  return {
    status: 200,
    finalPath: "/crafts/Kutch-Ajrakh",
    drawn: true,
    heading: "Kutch Ajrakh",
    errorPanels: [],
    shape: { heading: "Kutch Ajrakh", chapters: 9, citations: 120 },
    signInFields: false,
    crashes: [],
    appbars: 1,
    ...overrides
  };
}

test("the key pages are about twenty, each named and reached once", () => {
  expect(KEY_PAGES.length).toBeGreaterThanOrEqual(18);
  expect(new Set(KEY_PAGES.map((page) => page.name)).size).toBe(KEY_PAGES.length);
  expect(new Set(KEY_PAGES.map((page) => page.path)).size).toBe(KEY_PAGES.length);
});

test("the key pages cover the landing, atlas, Kutch Ajrakh, three more curated crafts, a record, a family, a hub, the map, sign-in and the answer page", () => {
  const paths = KEY_PAGES.map((page) => page.path);
  for (const path of ["/", "/crafts", "/crafts/Kutch-Ajrakh", "/crafts/Kasuti-Embroidery", "/crafts/Cane-Bamboo-Craft", "/categories/Textiles-Based-Craft-Category", "/map", "/login", "/ask", "/connect"]) {
    expect(paths).toContain(path);
  }
  const curated = KEY_PAGES.filter((page) => ["document", "built"].includes(page.marker.kind) && page.path !== "/crafts/Kutch-Ajrakh" && page.path !== "/crafts/Cane-Bamboo-Craft");
  expect(curated.length).toBeGreaterThanOrEqual(3);
});

test("a craft served from its built page is checked as built, and generated documents stay checked beside it", () => {
  const built = builtMonographs().join(",");
  const crafts = KEY_PAGES.filter((page) => page.path.startsWith("/crafts/"));
  for (const page of crafts) {
    if (page.marker.kind === "built" || page.marker.kind === "document") expect(page.marker.kind === "built", page.path).toBe(opensAsDocument(page.path, built));
  }
  expect(KEY_PAGES.find((page) => page.path === BUILT_PAGE.path)?.marker).toEqual(BUILT_PAGE.marker);
  expect(crafts.filter((page) => page.marker.kind === "document" && page.path !== "/crafts/Cane-Bamboo-Craft").length).toBeGreaterThanOrEqual(2);
});

test("the controls are operated on a generated document and on a handmade page, and each is what it is called", () => {
  const built = builtMonographs().join(",");
  expect([CURATED, GENERATED, HANDMADE].map(({ path }) => opensAsDocument(path, built))).toEqual([false, false, true]);
});

test("a built monograph that answers 200 and draws its heading, a chapter section and a cited sentence passes", () => {
  expect(expectedStatus(BUILT_PAGE.marker)).toBe(200);
  expect(pageProblems(BUILT_PAGE, seen({ finalPath: BUILT_PAGE.path, heading: "Blue Pottery of Jaipur", shape: { heading: "Blue Pottery of Jaipur", chapters: 19, citations: 401 } }))).toEqual([]);
});

test("a built monograph with the wrong heading, no chapter section, no cited sentence or a 404 fails on each", () => {
  const problems = pageProblems(BUILT_PAGE, seen({ status: 404, shape: { heading: "Kutch Ajrakh", chapters: 0, citations: 0 } }));
  expect(problems).toEqual([
    "the page answered 404; it should answer 200",
    'the built monograph is headed "Kutch Ajrakh"; it should match /Blue Pottery/i',
    "the built monograph draws no chapter section",
    "the built monograph draws no cited sentence"
  ]);
  expect(pageProblems(BUILT_PAGE, seen({ shape: { heading: "", chapters: 3, citations: 9 } }))).toEqual(["the built monograph draws no h1"]);
});

test("a craft page that draws no built monograph says so", () => {
  expect(pageProblems(BUILT_PAGE, seen({ shape: null }))).toEqual(["the page draws no built monograph"]);
});

test("a page that should not exist must answer 404 and every other page 200", () => {
  expect(expectedStatus({ kind: "not-found" })).toBe(404);
  expect(expectedStatus({ kind: "document", heading: /x/ })).toBe(200);
  expect(expectedStatus({ kind: "shell" })).toBe(200);
});

test("a monograph that answers 200 and draws its chapters and citations passes", () => {
  expect(pageProblems(DOCUMENT_PAGE, seen())).toEqual([]);
});

test("a server error, a crash and an error panel are each named", () => {
  const problems = pageProblems(DOCUMENT_PAGE, seen({ status: 500, crashes: ["TypeError: x is undefined"], errorPanels: ["error-server"] }));
  expect(problems).toEqual(["the page answered 500; it should answer 200", "the page threw: TypeError: x is undefined", "the page shows the error-server panel"]);
});

test("a monograph with the wrong heading, no chapters and no citations fails on each", () => {
  const problems = pageProblems(DOCUMENT_PAGE, seen({ shape: { heading: "Bagru", chapters: 0, citations: 0 } }));
  expect(problems).toEqual(['the monograph is headed "Bagru"; it should match /Ajrakh/', "the monograph draws no chapter", "the monograph draws no citation"]);
});

test("a craft page that draws no monograph at all says so", () => {
  expect(pageProblems(DOCUMENT_PAGE, seen({ shape: null }))).toEqual(["the page draws no monograph"]);
});

test("a page that should be missing passes only on 404 with the page-not-found panel", () => {
  expect(pageProblems(MISSING_PAGE, seen({ status: 404, errorPanels: ["error-not-found"], shape: null }))).toEqual([]);
  expect(pageProblems(MISSING_PAGE, seen({ status: 200, errorPanels: [], shape: null }))).toEqual(["the page answered 200; it should answer 404", "the page does not show the page-not-found panel"]);
});

test("a page draws at most one app bar, so a missing craft inside the reading shell does not stack a second", () => {
  expect(pageProblems(MISSING_PAGE, seen({ status: 404, errorPanels: ["error-not-found"], shape: null, appbars: 2 }))).toEqual(["the page draws 2 app bars, one above the other"]);
  expect(pageProblems(MISSING_PAGE, seen({ status: 404, errorPanels: ["error-not-found"], shape: null, appbars: 1 }))).toEqual([]);
  expect(pageProblems(LOGIN_PAGE, seen({ signInFields: true, appbars: 0 }))).toEqual([]);
});

test("a page that drew nothing within the wait or answered nothing is named", () => {
  expect(pageProblems(LOGIN_PAGE, seen({ status: null, drawn: false, signInFields: true }))).toEqual(["the page answered nothing", "the page drew nothing within the wait"]);
  expect(pageProblems(LOGIN_PAGE, seen({ signInFields: false }))).toEqual(["the sign-in form draws no Email and Password fields"]);
});

test("a signed-in screen passes when it is drawn or when sign-in will return to it", () => {
  expect(returnsTo("/ask", "/ask")).toBe(true);
  expect(returnsTo("/login?next=%2Fask", "/ask")).toBe(true);
  expect(returnsTo("/login?next=%2Fask%3Fcraft%3DKutch-Ajrakh", "/ask")).toBe(true);
  expect(returnsTo("/login", "/ask")).toBe(false);
  expect(returnsTo("/", "/ask")).toBe(false);
  expect(pageProblems(ASK_PAGE, seen({ finalPath: "/" }))).toEqual(["a signed-out reader ends at /, neither /ask nor sign-in on the way back to it"]);
});

test("the audited pages are the ones asked for, else the reader pages marked for audit", () => {
  expect(auditPaths(" /crafts, ,/map ")).toEqual(["/crafts", "/map"]);
  expect(auditPaths("")).toEqual([
    "/",
    "/crafts",
    "/crafts/Kutch-Ajrakh",
    "/crafts/Bastar-Dhokra",
    "/crafts/Kasuti-Embroidery",
    "/categories/Textiles-Based-Craft-Category",
    "/map",
    "/login",
    "/ask"
  ]);
});

test("a document is read from its chapters, its rail and its cited sentences, by their sources or their citation button", async ({ page }) => {
  await page.setContent(
    `<div class="kv-monograph"><nav aria-label="Chapters"><a href="#answer">The answer</a><a href="#made">How it is made</a><a href="#answer">The answer</a></nav>` +
      `<section class="kv-ch" id="answer" data-label="The answer"><h1>Kutch Ajrakh</h1><p><span class="s" data-src="a1">One.</span> <span class="s">Two <span class="nw">words.<button class="kcite">1</button></span></span> <span class="s">Three.</span></p></section>` +
      `<section class="kv-ch" id="cloth" data-label="The cloth"></section></div>`
  );
  expect(await page.evaluate(documentShape, DOCUMENT_READ)).toEqual({
    heading: "Kutch Ajrakh",
    chapters: ["The answer", "The cloth"],
    railTargets: ["answer", "made"],
    missingTargets: ["made"],
    citedSentences: 2,
    restWaiting: false
  });
});

test("a built monograph is read from its own page: its heading, its chapter sections and its cited sentences", async ({ page }) => {
  await page.setContent(
    `<main id="kv-main"><section class="kv-ch kv-mast" id="opening"><h1 class="lc-title">Blue Pottery  of Jaipur</h1></section>` +
      `<section class="kv-ch" id="dough"><p><span class="s" data-src="7ae94119 cdf7a5b7">Quartz.</span> <span class="s">Uncited.</span> <span class="s" data-src="a254ed53">Gum.</span></p></section></main>`
  );
  expect(await page.evaluate(builtShape, BUILT_READ)).toEqual({ heading: "Blue Pottery of Jaipur", chapters: 2, citedSentences: 2 });
  await page.setContent(`<main id="kv-main"><p>Not found</p></main>`);
  expect(await page.evaluate(builtShape, BUILT_READ)).toEqual({ heading: "", chapters: 0, citedSentences: 0 });
});

test("the app's generated document drawn in a built page's place is no built monograph", async ({ page }) => {
  await page.setContent(`<main id="main-content"><div class="kv-monograph"><section class="kv-ch" data-label="The answer"><h1>Blue Pottery of Jaipur</h1><p><span class="s" data-src="a1">One.</span></p></section></div></main>`);
  expect(await page.evaluate(builtShape, BUILT_READ)).toBeNull();
  await page.setContent(`<div><h1>Blue Pottery of Jaipur</h1></div>`);
  expect(await page.evaluate(builtShape, BUILT_READ)).toBeNull();
});

test("a craft record and a hub are read from their markup", async ({ page }) => {
  await page.setContent(
    `<article data-testid="craft-without-monograph"><h1>Kasuti Embroidery</h1><div data-testid="typographic-plate"></div><dl data-testid="fact-grid"><dt>Family</dt><dd>Textiles</dd><dt>Home state</dt><dd>Karnataka</dd></dl>` +
      `<div data-testid="empty-state"><h2>Start the research on Kasuti Embroidery</h2><a href="/ask?q=a">A</a><a href="/ask?q=b">B</a><a href="/crafts">All crafts</a></div></article>`
  );
  expect(await page.evaluate(recordShape, { root: RECORD_ROOT, rail: RAIL_LINKS })).toEqual({ heading: "Kasuti Embroidery", facts: 2, start: "Start the research on Kasuti Embroidery", questions: 2, plate: true, rail: 0, citeThis: false });
  await page.setContent(`<div data-testid="category-hub"><div data-testid="hub-plate"><h1><span>Textiles</span></h1></div><section data-testid="collection-shelf"><a data-testid="collection-plate"></a><a data-testid="photo-card"></a></section></div>`);
  expect(await page.evaluate(hubShape, HUB_ROOT)).toEqual({ heading: "Textiles", plate: true, shelves: 1, plates: 2, chapters: 0 });
});
