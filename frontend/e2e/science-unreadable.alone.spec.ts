import { writeFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { scienceHref } from "../lib/scienceView";
import { SCIENCE_IDEAS } from "../lib/scienceViewIdeas";

import { contextOptions, DESKTOP } from "./production/matrix";
import { SMOKE_READABLE_PATH, UNREADABLE_IDEA } from "./scienceSmokeApi";
import { smokeApiAddress } from "./smokeApi";

test.beforeAll(() => {
  test.skip(smokeApiAddress() === null, "runs against the local build with its API at a local address");
});

async function makeReadable(readable: boolean): Promise<void> {
  const answer = await fetch(new URL(`${SMOKE_READABLE_PATH}?readable=${readable}`, smokeApiAddress()!));
  expect(answer.ok).toBe(true);
}

test("one idea that cannot be read leaves the others listed, and returns once it can", async ({ browser }) => {
  await makeReadable(false);
  const page = await (await browser.newContext(contextOptions(DESKTOP, "light"))).newPage();
  await page.goto("/science", { waitUntil: "networkidle" });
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
