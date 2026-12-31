import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

const KIT = join(process.cwd(), "public", "monographs", "kit");
const WIDTHS = [1440, 390];
const FOLDS = 12;
const NEAR_PX = 2;
const LATE_MS = 150;

declare global {
  interface Window {
    kvPrinted?: number;
  }
}

function markup(): string {
  const fold = '<details><summary>More</summary><div style="height:900px">Told</div></details><p style="height:200px">Text</p>';
  const row = '<button type="button" data-kv-print=""><span>Print or save as PDF</span></button>';
  return `<!doctype html><html lang="en"><body><main>${fold.repeat(FOLDS)}${row}${fold.repeat(FOLDS)}</main></body></html>`;
}

async function opened(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await page.setContent(markup());
  await page.evaluate(() => {
    window.kvPrinted = 0;
    window.print = () => {
      window.kvPrinted = (window.kvPrinted ?? 0) + 1;
    };
  });
  await page.addScriptTag({ content: readFileSync(join(KIT, "print.js"), "utf8") });
}

for (const width of WIDTHS) {
  test(`after printing the reader stands where the button was pressed at ${width}`, async ({ page }) => {
    await opened(page, width);
    const button = page.locator("[data-kv-print]");
    await button.scrollIntoViewIfNeeded();
    const before = await button.evaluate((el) => el.getBoundingClientRect().top);
    await button.click();
    await expect.poll(() => page.evaluate(() => window.kvPrinted)).toBe(1);
    await expect(button).not.toHaveAttribute("aria-disabled", "true");
    const after = await button.evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(after - before)).toBeLessThanOrEqual(NEAR_PX);
    expect(await page.locator("details[open]").count()).toBe(0);
  });
}

for (const width of WIDTHS) {
  test(`a fold built late is open when print is asked for, and heights that change late do not move the reader at ${width}`, async ({ page }) => {
    await opened(page, width);
    await page.evaluate((late) => {
      const first = document.querySelector("main p");
      const near = new IntersectionObserver((seen) => {
        if (!seen.some((one) => one.isIntersecting)) return;
        near.disconnect();
        setTimeout(() => first?.insertAdjacentHTML("afterend", '<details class="late"><summary>i</summary>The credit</details>'), late);
      });
      const last = document.querySelectorAll("main p");
      near.observe(last[last.length - 1]);
      window.print = () => {
        window.kvPrinted = document.querySelectorAll("details:not([open])").length;
        setTimeout(() => first?.insertAdjacentHTML("afterend", '<div style="height:3000px"></div>'), late);
      };
      window.kvPrinted = -1;
      document.documentElement.style.overflowAnchor = "none";
    }, LATE_MS);
    const button = page.locator("[data-kv-print]");
    await button.scrollIntoViewIfNeeded();
    const before = await button.evaluate((el) => el.getBoundingClientRect().top);
    await button.click();
    await expect.poll(() => page.evaluate(() => window.kvPrinted)).toBe(0);
    await expect(page.locator("details.late[open]")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.querySelectorAll('main div[style="height:3000px"]').length)).toBe(1);
    await expect.poll(async () => Math.abs((await button.evaluate((el) => el.getBoundingClientRect().top)) - before)).toBeLessThanOrEqual(NEAR_PX);
  });
}
