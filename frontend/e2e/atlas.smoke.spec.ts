import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

import { readerCrafts } from "../lib/atlasCollection";
import { parseCraftCatalogue } from "../lib/craftCatalogueContract";
import { handmadeMonographs } from "../next.config";

import { contextOptions, DESKTOP, SMALL_PHONE, type Width } from "./production/matrix";
import { smokeApiAddress } from "./smokeApi";

const WIDTHS: readonly Width[] = [SMALL_PHONE, DESKTOP];
const CATALOGUE_TEXT = gunzipSync(readFileSync(join(__dirname, "atlasFixture.json.gz"))).toString("utf8");
const CRAFTS = readerCrafts(parseCraftCatalogue(JSON.parse(CATALOGUE_TEXT)));
const HANDMADE = new Set(handmadeMonographs());
const handmade = CRAFTS.filter((craft) => HANDMADE.has(craft.slug.toLowerCase())).length;
const compiled = CRAFTS.filter((craft) => !HANDMADE.has(craft.slug.toLowerCase()) && craft.depth.coverage !== null).length;
const ALL = CRAFTS.length;
const OUTSIDE = /wikimedia\.org|wikipedia\.org|staticflickr\.com/;
const FILTER = /^Crafts to show/;
const PICTURE_TIMEOUT_MS = 20_000;
const TARGET_PX = 40;

test.beforeAll(() => {
  test.skip(smokeApiAddress() === null, "runs against the local build with its API at a local address");
});

type Visit = { page: Page; outside: string[] };

async function visit(browser: Browser, width: Width, path = "/crafts"): Promise<Visit> {
  const page = await (await browser.newContext(contextOptions(width, "light"))).newPage();
  const outside: string[] = [];
  page.on("request", (request) => {
    if (OUTSIDE.test(new URL(request.url()).hostname)) outside.push(request.url());
  });
  await page.route("**/api/crafts/catalogue", (route) => route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: CATALOGUE_TEXT }));
  await page.goto(path);
  await expect(page.getByTestId("atlas-shown")).toBeVisible();
  return { page, outside };
}

const shown = (page: Page) => page.getByTestId("atlas-shown");
const classes = (page: Page) => page.getByTestId("craft-class").evaluateAll((found) => found.map((one) => one.getAttribute("data-class")));
const cards = (page: Page) => page.getByTestId("atlas-collection").locator('[data-testid="photo-card"], [data-testid="collection-plate"]');

async function picturesDrawn(page: Page): Promise<void> {
  for (const image of await page.getByTestId("atlas-collection").locator("img:visible").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.soft(image).toHaveJSProperty("complete", true, { timeout: PICTURE_TIMEOUT_MS });
    expect.soft(await image.evaluate((node) => (node as HTMLImageElement).naturalWidth), `a picture that did not load: ${await image.getAttribute("src")}`).toBeGreaterThan(0);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

async function noSidewaysScroll(page: Page, width: Width): Promise<void> {
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), "the page is wider than the screen").toBeLessThanOrEqual(width.viewport.width);
}

const whole = (page: Page, name: string) => page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true, animations: "disabled" });

test("the atlas opens with the handmade monographs only, each with its own picture from this site", async ({ browser }) => {
  test.setTimeout(180_000);
  for (const width of WIDTHS) {
    const { page, outside } = await visit(browser, width);
    await expect(shown(page)).toHaveText(`Showing ${handmade} of ${ALL} crafts`);
    expect(await classes(page)).toEqual(["handmade"]);
    await expect(cards(page)).toHaveCount(handmade);
    await expect(page.getByTestId("atlas-collection").getByTestId("photo-card")).toHaveCount(handmade);
    expect(new URL(page.url()).search).toBe("");
    await picturesDrawn(page);
    await noSidewaysScroll(page, width);
    await whole(page, `atlas-opens-${width.key}`);
    expect(outside).toEqual([]);
    await page.context().close();
  }
});

test("the keyboard ticks a second class, the address keeps it and the back button takes it away", async ({ browser }) => {
  const { page } = await visit(browser, DESKTOP);
  const filter = page.getByRole("combobox", { name: FILTER });
  await filter.focus();
  await page.keyboard.press("ArrowDown");
  const list = page.getByRole("listbox", { name: "Crafts to show" });
  await expect(list.getByRole("option")).toHaveText([`Handmade monographs (${handmade})`, `Compiled monographs (${compiled})`, `Open for research (${ALL - handmade - compiled})`]);
  await expect(list.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Space");
  await expect(list.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(shown(page)).toHaveText(`Showing ${handmade + compiled} of ${ALL} crafts`);
  expect(new URL(page.url()).search).toBe("?show=handmade,compiled");
  await page.screenshot({ path: test.info().outputPath("atlas-filter-open.png") });
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(filter).toBeFocused();
  expect(await classes(page)).toEqual(["handmade", "compiled"]);
  await page.reload();
  await expect(shown(page)).toHaveText(`Showing ${handmade + compiled} of ${ALL} crafts`);
  await page.goBack();
  await expect(shown(page)).toHaveText(`Showing ${handmade} of ${ALL} crafts`);
  expect(await classes(page)).toEqual(["handmade"]);
  await page.context().close();
});

test("with every class shown each craft can be reached, handmade first, then compiled, then the rest", async ({ browser }) => {
  test.setTimeout(240_000);
  for (const width of WIDTHS) {
    const { page, outside } = await visit(browser, width);
    await page.getByRole("button", { name: "Show all", exact: true }).click();
    await expect(shown(page)).toHaveText(`Showing all ${ALL} crafts`);
    expect(await classes(page)).toEqual(["handmade", "compiled", "open"]);
    await picturesDrawn(page);
    await noSidewaysScroll(page, width);
    await whole(page, `atlas-all-${width.key}`);
    const folded = page.getByTestId("collection-shelf").locator('button[aria-expanded="false"]');
    while ((await folded.count()) > 0) await folded.first().click();
    const last = page.getByTestId("collection-shelf").last();
    await last.scrollIntoViewIfNeeded();
    await last.evaluate((node) => window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY, behavior: "instant" }));
    await page.screenshot({ path: test.info().outputPath(`atlas-shelf-open-${width.key}.png`) });
    expect.soft(await last.locator("[id]").first().evaluate((node) => node.scrollWidth - node.clientWidth), "an opened shelf still runs sideways").toBeLessThanOrEqual(0);
    const reached = await cards(page).evaluateAll((found) => found.map((one) => one.getAttribute("href")));
    expect(new Set(reached).size).toBe(ALL);
    await noSidewaysScroll(page, width);
    expect(outside).toEqual([]);
    await page.getByRole("button", { name: "Show handmade monographs only" }).click();
    await expect(shown(page)).toHaveText(`Showing ${handmade} of ${ALL} crafts`);
    expect(new URL(page.url()).search).toBe("");
    await page.context().close();
  }
});

test("a search looks in every craft whatever is shown, says the class of each and keeps the choice", async ({ browser }) => {
  const { page } = await visit(browser, SMALL_PHONE, "/crafts?show=handmade,compiled");
  await page.getByRole("searchbox").first().fill("Phulkari");
  const row = page.getByTestId("concept-row").filter({ hasText: "Phulkari" }).first();
  await expect(row).toContainText("Open for research");
  await expect(page).toHaveURL(/\?show=handmade,compiled&q=Phulkari$/);
  await expect(shown(page)).toHaveText(`Showing ${handmade + compiled} of ${ALL} crafts`);
  await page.context().close();
});

test("at 360 the filter opens under a finger, its choices are large enough, and axe finds no fault in it", async ({ browser }) => {
  const { page } = await visit(browser, SMALL_PHONE);
  await page.getByRole("combobox", { name: FILTER }).tap();
  const choices = page.getByRole("listbox", { name: "Crafts to show" }).getByRole("option");
  for (const choice of await choices.all()) expect.soft((await choice.boundingBox())!.height, `${await choice.textContent()}`).toBeGreaterThanOrEqual(TARGET_PX);
  await choices.nth(2).tap();
  await expect(shown(page)).toHaveText(`Showing ${ALL - compiled} of ${ALL} crafts`);
  await page.screenshot({ path: test.info().outputPath("atlas-filter-open-360.png") });
  const report = await new AxeBuilder({ page }).include('[data-testid="atlas-filter"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(report.violations.map((violation) => violation.id)).toEqual([]);
  await page.context().close();
});

test("every craft is reached by a plain link, folded away at the foot of the page", async ({ browser }) => {
  const { page } = await visit(browser, DESKTOP);
  const list = page.getByTestId("atlas-all-crafts");
  expect(await list.locator("a").count()).toBe(ALL);
  await expect(list.locator("a").first()).toBeHidden();
  await list.locator("summary").click();
  await expect(list.locator("a").first()).toBeVisible();
  await page.getByTestId("atlas-picture-sources").locator("summary").click();
  await expect(page.getByTestId("atlas-picture-sources").getByRole("link").first()).toBeVisible();
  await page.context().close();
});
