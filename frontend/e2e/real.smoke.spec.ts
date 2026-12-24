import { expect, test, type Browser, type BrowserContextOptions, type Locator, type Page } from "@playwright/test";

import { REAL_CRAFTS } from "../lib/real";
import { REAL_GUIDE } from "../lib/realGuide";
import type { RealCraft } from "../lib/realTypes";
import { REAL_PATH, realHref } from "../lib/realView";

import { contextOptions, DESKTOP, SMALL_PHONE, type Width } from "./production/matrix";
import { smokeApiAddress } from "./smokeApi";

const SMOKE_PROJECT = "desktop";
const PICTURE_TIMEOUT_MS = 20_000;
const WIDTHS: readonly Width[] = [SMALL_PHONE, DESKTOP];
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const INDEX_WORDS = 900;
const CRAFT_WORDS = 1400;
const UNLISTED_CRAFT = "Sanganeri-Hand-Block-Printing";
const PRINT_NUMERAL = ".kv-real-shop .kv-cite";

test.beforeAll(() => {
  test.skip(test.info().project.name !== SMOKE_PROJECT || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

type Visit = { page: Page; errors: string[] };

async function visit(browser: Browser, options: BrowserContextOptions, path: string): Promise<Visit> {
  const page = await (await browser.newContext(options)).newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(path, { waitUntil: "networkidle" });
  return { page, errors };
}

async function picturesDrawn(page: Page): Promise<void> {
  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.soft(image).toHaveJSProperty("complete", true, { timeout: PICTURE_TIMEOUT_MS });
    expect.soft(await image.evaluate((node) => (node as HTMLImageElement).naturalWidth), `a picture that did not load: ${await image.getAttribute("src")}`).toBeGreaterThan(0);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

async function noSidewaysScroll(page: Page): Promise<void> {
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), "sideways scroll").toBeLessThanOrEqual(0);
}

async function wordsRead(page: Page, name: string, floor: number): Promise<void> {
  const words = await page.locator("main").evaluate((main) => (main as HTMLElement).innerText.split(/\s+/).filter(Boolean).length);
  console.log(`words on ${name}: ${words}`);
  expect.soft(words, `words on ${name}`).toBeGreaterThanOrEqual(floor);
}

async function anchorsLead(page: Page): Promise<void> {
  for (const link of await page.getByTestId("real-contents").getByRole("link").all()) {
    await expect.soft(page.locator((await link.getAttribute("href"))!), "a contents line that leads nowhere").toHaveCount(1);
  }
}

async function whole(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true, animations: "disabled", scale: "css" });
}

const shot = (page: Page | Locator, name: string) => page.screenshot({ path: test.info().outputPath(`${name}.png`) });

async function readWhole(page: Page): Promise<void> {
  await picturesDrawn(page);
  await noSidewaysScroll(page);
}

async function marksAnswer(page: Page, craft: RealCraft, name: string): Promise<void> {
  const stage = page.getByTestId("real-stage");
  await shot(stage, `${name}-every-mark`);
  for (const detail of await page.getByTestId("real-detail").all()) {
    await detail.scrollIntoViewIfNeeded();
    await expect.soft(detail.locator("img")).toHaveJSProperty("complete", true, { timeout: PICTURE_TIMEOUT_MS });
  }
  for (let number = 1; number <= craft.marks.length; number += 1) {
    await stage.locator(`label.kv-real-pin[for="real-mark-${number}"]`).click();
    await expect(page.locator(`#real-mark-${number}`)).toBeChecked();
    await expect(stage.locator("g[data-mark]:visible")).toHaveAttribute("data-mark", String(number));
    await shot(stage, `${name}-mark-${number}`);
  }
}

async function firstTap(page: Page, name: string): Promise<void> {
  const stage = page.getByTestId("real-stage");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await shot(page, `${name}-first-screen`);
  await stage.scrollIntoViewIfNeeded();
  await stage.locator(`label.kv-real-pin[for="real-mark-1"]`).click();
  await shot(page, `${name}-after-tap`);
  await page.locator("#real-mark-0").check();
}

async function photographBeside(page: Page, name: string): Promise<void> {
  await expect(page.getByTestId("real-mark").first()).toBeInViewport();
  await expect(page.getByTestId("real-stage")).toBeInViewport({ ratio: 1 });
  await shot(page, `${name}-first-screen`);
  for (const [index, mark] of (await page.getByTestId("real-mark").all()).entries()) {
    await mark.evaluate((node) => window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - window.innerHeight / 3, behavior: "instant" }));
    await expect(page.getByTestId("real-stage")).toBeInViewport({ ratio: 0.6 });
    await shot(page, `${name}-beside-${index + 1}`);
  }
  const height = await page.getByTestId("real-figure").evaluate((node) => node.getBoundingClientRect().height);
  expect.soft(height, `${name}: the photograph is taller than the screen`).toBeLessThanOrEqual(DESKTOP.viewport.height);
}

for (const width of WIDTHS) {
  test(`the index at ${width.key}`, async ({ browser }) => {
    const { page, errors } = await visit(browser, contextOptions(width, "light"), REAL_PATH);
    const name = `real-index-${width.key}`;
    await expect(page.getByTestId("real-card")).toHaveCount(REAL_CRAFTS.length);
    await expect(page.getByTestId("real-guide-look")).toHaveCount(REAL_GUIDE.looks.length);
    await expect(page.getByTestId("guide-look").locator("img").first()).toBeInViewport();
    await shot(page, `${name}-first-screen`);
    await anchorsLead(page);
    await wordsRead(page, name, INDEX_WORDS);
    await readWhole(page);
    await whole(page, name);
    expect.soft(errors, "errors the page threw").toEqual([]);
    await page.context().close();
  });
}

for (const craft of REAL_CRAFTS) {
  for (const width of WIDTHS) {
    test(`${craft.slug}, each mark highlighted, at ${width.key}`, async ({ browser }) => {
      const { page, errors } = await visit(browser, contextOptions(width, "light"), realHref(craft.slug));
      const name = `real-${craft.slug}-${width.key}`;
      await readWhole(page);
      await whole(page, name);
      await anchorsLead(page);
      await wordsRead(page, name, CRAFT_WORDS);
      await (width.key === SMALL_PHONE.key ? firstTap(page, name) : photographBeside(page, name));
      await marksAnswer(page, craft, name);
      expect.soft(errors, "errors the page threw").toEqual([]);
      await page.context().close();
    });
  }
}

test("pins and crops keep their places in a right-to-left page", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), realHref(REAL_CRAFTS[0].slug));
  const places = () =>
    page.getByTestId("real-stage").evaluate((stage) => {
      const origin = stage.getBoundingClientRect();
      return [...stage.querySelectorAll(".kv-real-pin, img")].map((node) => {
        const box = node.getBoundingClientRect();
        return [Math.round(box.left - origin.left), Math.round(box.top - origin.top)];
      });
    });
  const before = await places();
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  expect(await places()).toEqual(before);
  await page.context().close();
});

test("a mark is chosen from the keyboard", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), realHref(REAL_CRAFTS[0].slug));
  await page.locator("#real-mark-0").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#real-mark-1")).toBeChecked();
  await expect(page.getByTestId("real-stage").locator("g[data-mark]:visible")).toHaveAttribute("data-mark", "1");
  await page.context().close();
});

test("the marks are drawn and chosen without script", async ({ browser }) => {
  const { page } = await visit(browser, { ...contextOptions(SMALL_PHONE, "light"), javaScriptEnabled: false }, realHref(REAL_CRAFTS[0].slug));
  const drawn = page.getByTestId("real-stage").locator("g[data-mark]:visible");
  await expect(drawn).toHaveCount(REAL_CRAFTS[0].marks.length);
  await page.locator("#real-mark-2").check();
  await expect(drawn).toHaveAttribute("data-mark", "2");
  await picturesDrawn(page);
  await noSidewaysScroll(page);
  await whole(page, "real-no-script");
  await page.context().close();
});

for (const craft of REAL_CRAFTS) {
  test(`the shop list of ${craft.slug} prints alone on one page`, async ({ browser }) => {
    const context = await browser.newContext({ ...contextOptions(DESKTOP, "light"), viewport: { width: A4_WIDTH_PX, height: A4_HEIGHT_PX } });
    const page = await context.newPage();
    await page.goto(realHref(craft.slug), { waitUntil: "networkidle" });
    await page.emulateMedia({ media: "print" });
    await expect(page.getByTestId("real-shop")).toBeVisible();
    await expect(page.getByTestId("real-stage")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
    const pdf = await page.pdf({ format: "A4", path: test.info().outputPath(`real-${craft.slug}-shop.pdf`) });
    expect.soft(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g), `pages printed for ${craft.slug}`).toHaveLength(1);
    const ink = await page.getByTestId("real-shop").evaluate((node) => getComputedStyle(node).getPropertyValue("color"));
    for (const numeral of await page.locator(PRINT_NUMERAL).all()) await expect.soft(numeral).toHaveCSS("color", ink);
    await whole(page, `real-${craft.slug}-print`);
    await context.close();
  });
}

test("a craft without marks is not found", async ({ browser }) => {
  const page = await (await browser.newContext(contextOptions(DESKTOP, "light"))).newPage();
  const response = await page.goto(realHref(UNLISTED_CRAFT), { waitUntil: "networkidle" });
  expect(response?.status()).toBe(404);
  await page.context().close();
});
