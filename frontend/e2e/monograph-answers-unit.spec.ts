import { expect, test, type CDPSession, type Page } from "@playwright/test";

import { builtMonographs } from "../next.config";
import { openedBuiltPage } from "./builtPageBrowser";

const WIDTHS = [360, 768, 1440];
const STEP_LIMIT = 45_000;
const ASKS = 8;

async function within<T>(work: Promise<T>, limit: number): Promise<T | "late"> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<"late">((done) => {
    timer = setTimeout(() => done("late"), limit);
  });
  work.catch(() => undefined);
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

async function whereItStands(debug: CDPSession): Promise<string> {
  const paused = new Promise<string>((done) => {
    debug.once("Debugger.paused", ({ callFrames }) => done(callFrames.slice(0, 8).map((frame) => `${frame.functionName || "(no name)"} ${frame.url.split("/").pop()}:${frame.location.lineNumber + 1}`).join(" < ")));
  });
  void debug.send("Debugger.pause").catch(() => undefined);
  const stack = await within(paused, 8000);
  return stack === "late" ? "no script is running: the browser itself is busy" : stack;
}

async function quickest(page: Page): Promise<number> {
  let best = Infinity;
  for (let ask = 0; ask < ASKS && best > 1000; ask += 1) {
    const from = performance.now();
    if ((await within(page.evaluate(() => 1), 5000)) !== "late") best = Math.min(best, performance.now() - from);
  }
  return best;
}

for (const name of builtMonographs()) {
  for (const width of WIDTHS) {
    test(`${name} answers at ${width} px with text at 130 %`, async ({ page }) => {
      test.setTimeout(180_000);
      const debug = await page.context().newCDPSession(page);
      await debug.send("Debugger.enable");
      const step = async (what: string, work: Promise<unknown>) => {
        if ((await within(work, STEP_LIMIT)) === "late") throw new Error(`${what}: no answer in ${STEP_LIMIT / 1000} s. It stands in ${await whereItStands(debug)}`);
        await work;
      };
      await step("opening", openedBuiltPage(page, name, width));
      await step(
        "larger text",
        page.evaluate(async () => {
          document.documentElement.style.setProperty("font-size", "130%");
          document.documentElement.style.setProperty("--text-zoom", "1.3");
          dispatchEvent(new Event("resize"));
          await new Promise((done) => setTimeout(done, 400));
        })
      );
      await step(
        "reading down the page",
        page.evaluate(async () => {
          for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight) {
            scrollTo(0, top);
            await new Promise((done) => setTimeout(done, 30));
          }
          await document.fonts.ready;
        })
      );
      const best = await quickest(page);
      expect(best, best > 1000 ? await whereItStands(debug) : "").toBeLessThan(1000);
    });
  }
}

test("a page that never answers is found, with the place where it stands", async ({ page }) => {
  test.setTimeout(90_000);
  const debug = await page.context().newCDPSession(page);
  await debug.send("Debugger.enable");
  await page.setContent("<main>Indigo</main>");
  await page.evaluate(() => {
    setTimeout(function dipForEver() {
      for (;;) performance.now();
    }, 50);
  });
  await page.waitForTimeout(200);
  expect(await quickest(page)).toBe(Infinity);
  expect(await whereItStands(debug)).toContain("dipForEver");
  await debug.send("Runtime.terminateExecution");
});
