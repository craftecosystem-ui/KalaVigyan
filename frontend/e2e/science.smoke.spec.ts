import { writeFileSync } from "node:fs";

import { expect, test, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";

import { scienceHref } from "../lib/scienceView";
import { SCIENCE_IDEAS } from "../lib/scienceViewIdeas";

import { contextOptions, DESKTOP, SMALL_PHONE, type Width } from "./production/matrix";
import { SMOKE_READABLE_PATH, UNREADABLE_IDEA } from "./scienceSmokeApi";
import { smokeApiAddress } from "./smokeApi";

const SMOKE_PROJECT = "desktop";
const PICTURE_TIMEOUT_MS = 15_000;
const AIR = "air-turns-the-dye-blue";
const RESIST = "keeping-colour-out";
const COMPARED = `${scienceHref(AIR)}?compare=Kutch-Ajrakh,Dabu-Hand-Block-Printing`;
const WIDTHS: readonly Width[] = [SMALL_PHONE, DESKTOP];
const PAGES: readonly { name: string; path: string }[] = [
  { name: "index", path: "/science" },
  { name: "air-compared", path: COMPARED },
  ...SCIENCE_IDEAS.map((idea) => ({ name: idea.slug, path: scienceHref(idea.slug) }))
];

test.beforeAll(() => {
  test.skip(test.info().project.name !== SMOKE_PROJECT || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

async function settled(page: Page): Promise<void> {
  for (const image of await page.locator("main img").filter({ visible: true }).all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.soft(image).toHaveJSProperty("complete", true, { timeout: PICTURE_TIMEOUT_MS });
    expect.soft(await image.evaluate((node) => (node as HTMLImageElement).naturalWidth), "a picture that did not load").toBeGreaterThan(0);
  }
  await page.evaluate(() => {
    for (const region of document.querySelectorAll('[data-testid="science-table"]')) region.scrollLeft = 0;
    window.scrollTo(0, 0);
  });
}

async function visit(browser: Browser, options: BrowserContextOptions, path: string): Promise<{ page: Page; errors: string[] }> {
  const page = await (await browser.newContext(options)).newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(path, { waitUntil: "networkidle" });
  return { page, errors };
}

async function still(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true, animations: "disabled" });
}

async function captured(browser: Browser, name: string, path: string, width: Width): Promise<void> {
  const { page, errors } = await visit(browser, contextOptions(width, "light"), path);
  await expect(page.locator('main [data-testid="science-idea"], main [data-testid="science-table"]').first()).toBeVisible();
  await settled(page);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), "sideways scroll").toBeLessThanOrEqual(0);
  await still(page, `science-${name}-${width.key}`);
  expect.soft(errors, "errors the page threw").toEqual([]);
  await page.context().close();
}

test.describe.configure({ mode: "default" });

async function makeReadable(readable: boolean): Promise<void> {
  const answer = await fetch(new URL(`${SMOKE_READABLE_PATH}?readable=${readable}`, smokeApiAddress()!));
  expect(answer.ok).toBe(true);
}

test("one idea that cannot be read leaves the others listed, and returns once it can", async ({ browser }) => {
  await makeReadable(false);
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), "/science");
  await expect(page.getByTestId("science-idea")).toHaveCount(SCIENCE_IDEAS.length - 1);
  await expect(page.locator(`a[href="${scienceHref(UNREADABLE_IDEA)}"]`)).toHaveCount(0);
  await page.goto(scienceHref(UNREADABLE_IDEA), { waitUntil: "networkidle" });
  await expect(page.locator('[data-testid^="error-"]').first()).toBeVisible();
  await expect(page.getByTestId("error-not-found")).toHaveCount(0);
  await makeReadable(true);
  await page.goto("/science", { waitUntil: "networkidle" });
  await expect(page.getByTestId("science-idea")).toHaveCount(SCIENCE_IDEAS.length);
  const words = await page.locator("main").evaluate((main) => (main as HTMLElement).innerText.split(/\s+/).filter(Boolean).length);
  writeFileSync(test.info().outputPath("science-words-index.txt"), String(words));
  await page.context().close();
});

for (const width of WIDTHS) {
  for (const { name, path } of PAGES) {
    test(`${name} at ${width.key}`, async ({ browser }) => captured(browser, name, path, width));
  }
}

test("an idea that does not exist is not found", async ({ browser }) => {
  const page = await (await browser.newContext(contextOptions(DESKTOP, "light"))).newPage();
  const response = await page.goto(scienceHref("alum"), { waitUntil: "networkidle" });
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId("science-table")).toHaveCount(0);
  await expect(page.getByTestId("error-not-found")).toBeVisible();
  await page.context().close();
});

test("two crafts are chosen with the keyboard", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(SMALL_PHONE, "light"), scienceHref(AIR));
  const columns = page.locator('[data-testid="science-table"] thead th');
  const all = await columns.count();
  expect(all).toBeGreaterThanOrEqual(3);
  const chips = page.getByRole("group", { name: "Choose two crafts to compare" }).getByRole("link", { name: /^(?!Show all)/ });
  await chips.nth(0).press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Choose one more." })).toBeVisible();
  await chips.nth(1).press("Enter");
  await expect(columns).toHaveCount(2);
  await page.context().close();
});

for (const width of WIDTHS) {
  for (const idea of SCIENCE_IDEAS) {
    test(`${idea.slug} opens in the first screen at ${width.key} and shows each step when it is pressed`, async ({ browser }) => {
      const { page, errors } = await visit(browser, contextOptions(width, "light"), scienceHref(idea.slug));
      const change = page.getByTestId("science-change").first();
      const plate = change.locator(".kv-change-plate").first();
      expect.soft(await plate.evaluate((node) => node.getBoundingClientRect().top < window.innerHeight - 140), `${idea.slug} opens in the first screen`).toBe(true);
      await page.screenshot({ path: test.info().outputPath(`science-first-${idea.slug}-${width.key}.png`) });
      const first = change.getByRole("group").getByRole("button").first();
      await first.press("Enter");
      await expect(first).toHaveAttribute("aria-pressed", "true");
      await expect(change.getByRole("status")).toContainText(idea.changes[0].lanes[0].states[0].label);
      await expect(change.locator('.kv-change-panel[data-shown="true"]').first()).toContainText(idea.changes[0].lanes[0].states[0].label);
      await settled(page);
      await page.screenshot({ path: test.info().outputPath(`science-pressed-${idea.slug}-${width.key}.png`), animations: "disabled" });
      for (const [at, { steps }] of idea.changes.entries()) {
        const section = page.getByTestId("science-change").nth(at);
        for (const [step, name] of steps.entries()) {
          if (at === 0 && step === 0) continue;
          const button = section.getByRole("group").getByRole("button", { name, exact: true });
          await button.click();
          await expect(button).toHaveAttribute("aria-pressed", "true");
          await section.screenshot({ path: test.info().outputPath(`science-step-${idea.slug}-${at + 1}-${step + 1}-${width.key}.png`), animations: "disabled" });
        }
      }
      expect.soft(errors, "errors the page threw").toEqual([]);
      await page.context().close();
    });
  }
}

for (const idea of SCIENCE_IDEAS) {
  test(`${idea.slug} is explained in every part its contents line names`, async ({ browser }) => {
    const { page } = await visit(browser, contextOptions(DESKTOP, "light"), scienceHref(idea.slug));
    const words = await page.locator("main").evaluate((main) => (main as HTMLElement).innerText.split(/\s+/).filter(Boolean).length);
    writeFileSync(test.info().outputPath(`science-words-${idea.slug}.txt`), String(words));
    const links = page.getByTestId("science-contents").getByRole("link");
    expect(await links.count()).toBeGreaterThanOrEqual(7);
    for (const href of await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")!))) await expect(page.locator(href)).toBeVisible();
    await expect(page.getByTestId("science-mechanism").locator("svg")).toHaveCount(idea.depth!.happening.figure.panels.length);
    await page.context().close();
  });
}

test("the site's own reduced-motion switch opens a panel at once", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), scienceHref(AIR));
  const panel = page.locator(".kv-change-panel").first();
  const moved = () => panel.evaluate((node) => getComputedStyle(node).transitionProperty);
  expect(await moved()).toBe("flex-grow");
  await page.evaluate(() => document.documentElement.setAttribute("data-reduced-motion", "true"));
  expect(await moved()).toBe("none");
  const narrow = (await panel.boundingBox())!.width;
  await page.getByRole("button", { name: "Just lifted" }).click();
  expect((await panel.boundingBox())!.width).toBeGreaterThan(narrow * 2);
  await page.screenshot({ path: test.info().outputPath("science-switch-reduced-motion.png") });
  await page.context().close();
});

test("a citation opens on a phone", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(SMALL_PHONE, "light"), scienceHref("heat-changes-colour"));
  await page.locator('[data-testid="science-table"] td button').first().click();
  await page.screenshot({ path: test.info().outputPath("science-citation-small-phone-light.png") });
  await page.context().close();
});

test("a phone shows two crafts at a time and nothing to swipe", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(SMALL_PHONE, "light"), scienceHref(AIR));
  const table = page.getByTestId("science-table");
  await expect(table.locator("thead th").filter({ visible: true })).toHaveCount(2);
  expect(await table.evaluate((region) => region.scrollWidth - region.clientWidth)).toBeLessThanOrEqual(0);
  await page.context().close();
});

test("a phone keeps every heading of the marks tables unbroken", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(SMALL_PHONE, "light"), scienceHref(AIR));
  for (const { slug } of SCIENCE_IDEAS) {
    await page.goto(scienceHref(slug), { waitUntil: "networkidle" });
    const broken = await page.locator('[data-testid="science-strip"] thead th').evaluateAll((heads) =>
      heads.flatMap((head) => {
        const text = head.firstChild!;
        return [...text.textContent!.matchAll(/[^\s\u00ad]+/g)].flatMap((word) => {
          const range = document.createRange();
          range.setStart(text, word.index);
          range.setEnd(text, word.index + word[0].length);
          return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1 ? [word[0]] : [];
        });
      })
    );
    expect.soft(broken, `${slug} heads its columns with whole words`).toEqual([]);
  }
  await page.context().close();
});

test("an idea is complete with reduced motion, without script and in print", async ({ browser }) => {
  const still360 = await visit(browser, { ...contextOptions(SMALL_PHONE, "light"), reducedMotion: "reduce" }, scienceHref(AIR));
  await settled(still360.page);
  await still(still360.page, "science-air-reduced-motion");
  await still360.page.context().close();

  const plain = await visit(browser, { ...contextOptions(SMALL_PHONE, "light"), javaScriptEnabled: false }, scienceHref(AIR));
  await expect(plain.page.getByTestId("science-table")).toBeVisible();
  await plain.page.getByRole("group", { name: "Choose two crafts to compare" }).getByRole("link", { name: "Kutch Ajrakh" }).click();
  await expect(plain.page.getByRole("status").filter({ hasText: "Kutch Ajrakh chosen" })).toBeVisible();
  await expect(plain.page.getByTestId("science-opening").getByText("Bright green")).toBeVisible();
  await expect(plain.page.getByTestId("science-opening").getByText("Blue", { exact: false }).first()).toBeVisible();
  await settled(plain.page);
  await still(plain.page, "science-air-no-script");
  await plain.page.context().close();

  const paper = await visit(browser, contextOptions(DESKTOP, "light"), scienceHref("the-mordant-decides-the-colour"));
  await settled(paper.page);
  await paper.page.emulateMedia({ media: "print" });
  await still(paper.page, "science-mordant-print");
  await paper.page.goto(scienceHref(RESIST), { waitUntil: "networkidle" });
  await settled(paper.page);
  await still(paper.page, "science-resist-print");
  await paper.page.context().close();
});
