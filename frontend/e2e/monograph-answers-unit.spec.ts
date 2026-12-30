import { expect, test, type Page } from "@playwright/test";

import { builtMonographs } from "../next.config";
import { openedBuiltPage } from "./builtPageBrowser";
import { answersScript } from "./production/stuckPage";
import { steadyVisit } from "./steadyVisit";

const WIDTHS = [360, 768, 1440];
const ANSWER_MS = 1000;
const ASKS = 8;

async function answersInTime(page: Page): Promise<boolean> {
  for (let ask = 0; ask < ASKS; ask += 1) if (await answersScript(page, ANSWER_MS)) return true;
  return false;
}

async function largerText(page: Page): Promise<void> {
  await page.evaluate(async () => {
    document.documentElement.style.setProperty("font-size", "130%");
    document.documentElement.style.setProperty("--text-zoom", "1.3");
    dispatchEvent(new Event("resize"));
    await new Promise((done) => setTimeout(done, 400));
  });
}

async function readDown(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight) {
      scrollTo(0, top);
      await new Promise((done) => setTimeout(done, 30));
    }
    await document.fonts.ready;
  });
}

for (const name of builtMonographs()) {
  for (const width of WIDTHS) {
    test(`${name} answers within a second at ${width} px with text at 130 %`, async ({ browser }) => {
      test.setTimeout(420_000);
      const quick = await steadyVisit(browser, `${name} at ${width} px`, async (page, step) => {
        await step("opening it", openedBuiltPage(page, name, width));
        await step("larger text", largerText(page));
        await step("reading down it", readDown(page));
        return answersInTime(page);
      });
      expect(quick).toBe(true);
    });
  }
}

test("a page whose script never ends is reported with the place where it stands, and is not visited again", async ({ browser }) => {
  test.setTimeout(180_000);
  let visits = 0;
  const visit = steadyVisit(browser, "a planted page", async (page, step) => {
    visits += 1;
    await page.setContent("<main>Indigo</main>");
    await step(
      "dipping",
      page.evaluate(function dipForEver() {
        for (;;) performance.now();
      })
    );
  });
  await expect(visit).rejects.toThrow("dipForEver");
  expect(visits).toBe(1);
});
