import { expect, test, type Page } from "@playwright/test";

import { openedBuiltPage } from "./builtPageBrowser";

const PAGE = "agra-marble-inlay";
const PHONE = 390;
const DESK = 1440;

async function opened(page: Page, width: number): Promise<void> {
  await openedBuiltPage(page, PAGE, width);
  await page.waitForSelector("html[data-kv-phone=ready]", { state: "attached" });
}

for (const width of [PHONE, DESK]) {
  test(`the quiz asks one question at a time and can show them all, at ${width}`, async ({ page }) => {
    await opened(page, width);
    const quiz = page.locator("#fig-quiz");
    const asked = quiz.locator(".qz-list > li");
    const count = await asked.count();
    await expect(asked.filter({ visible: true })).toHaveCount(1);
    await quiz.getByRole("button", { name: "Question after" }).press("Enter");
    await expect(asked.nth(1)).toBeVisible();
    await expect(quiz.locator(".kv-turn-n")).toHaveText(`Question 2 of ${count}`);
    await quiz.getByRole("button", { name: `All ${count} questions` }).click();
    await expect(asked.filter({ visible: true })).toHaveCount(count);
  });
}

test("sources are closed on the phone and open where a link leads into them", async ({ page }) => {
  await opened(page, PHONE);
  const group = page.locator(".kv-sources .kv-fold").nth(1);
  const row = group.locator(".kv-src-li").last();
  await expect(row).toBeHidden();
  await row.evaluate((el) => {
    el.id = "a-source";
    const link = document.createElement("a");
    link.href = "#a-source";
    link.textContent = "there";
    document.querySelector("main")?.prepend(link);
    link.click();
  });
  await expect(row).toBeVisible();
});

test("nothing is closed on a wide window, and print shows what the phone closes", async ({ page }) => {
  await opened(page, DESK);
  await expect(page.locator(".kv-fold")).toHaveCount(0);
  await opened(page, PHONE);
  await page.emulateMedia({ media: "print" });
  const hidden = await page.locator("#fig-quiz .qz-list > li, .kv-fold .src-line").evaluateAll((all) => all.filter((el) => !el.getBoundingClientRect().height).length);
  expect(hidden).toBe(0);
});

test("a window that was narrow and is wide again stands as one opened wide", async ({ page }) => {
  const stands = () =>
    page.evaluate(() => ({
      feet: [...document.querySelectorAll("main .fig-foot")].map((foot) => `${foot.closest("figure")?.id}: ${[...foot.children].map((el) => `${el.localName}.${el.classList[0] ?? ""}`).join(" ")}`),
      sources: [...document.querySelectorAll("main .kv-sources *")].filter((el) => !el.closest("li")).map((el) => el.localName),
      off: document.querySelectorAll(".kv-cr-off").length
    }));
  await opened(page, DESK);
  const wide = await stands();
  expect(wide.feet.length).toBeGreaterThan(10);
  await opened(page, PHONE);
  const folds = await page.locator(".kv-fold").count();
  expect(folds).toBeGreaterThan(10);
  await page.setViewportSize({ width: DESK, height: 900 });
  await expect(page.locator(".kv-fold")).toHaveCount(0);
  expect(await stands()).toEqual(wide);
  await page.setViewportSize({ width: PHONE, height: 844 });
  await expect(page.locator(".kv-fold")).toHaveCount(folds);
});

test("a reader keeps the place, the focus and what was opened when the window grows wide and narrow again", async ({ page }) => {
  await opened(page, PHONE);
  const group = page.locator(".kv-sources .kv-fold").nth(1);
  await group.locator("summary").click();
  const link = group.locator("a[href]").last();
  await link.scrollIntoViewIfNeeded();
  await link.focus();
  const row = await link.evaluateHandle((el) => el);
  await page.setViewportSize({ width: DESK, height: 900 });
  await expect(page.locator(".kv-fold")).toHaveCount(0);
  expect(await row.evaluate((el) => document.activeElement === el)).toBe(true);
  await expect.poll(() => row.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(0);
  expect(await row.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await page.setViewportSize({ width: PHONE, height: 844 });
  await expect(group).toHaveAttribute("open", "");
  await expect(page.locator(".kv-fold[open]")).toHaveCount(1);
});
