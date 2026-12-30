import type { Browser, Page } from "@playwright/test";

import { frameLog, repeatedOnDeadlock, repeatLine } from "./parity/parityRepeat";
import { answered, PageStalled, watchScript, whyStalled, within } from "./production/stuckPage";

const STEP_MS = 45_000;
const CLOSE_MS = 5_000;

export type Step = <T>(what: string, work: Promise<T>) => Promise<T>;

export async function steadyVisit<T>(browser: Browser, what: string, pass: (page: Page, step: Step) => Promise<T>): Promise<T> {
  const visit = async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const debuggerSession = await watchScript(page);
    const step: Step = async (name, work) => {
      try {
        return await answered(work, STEP_MS, name);
      } catch (error) {
        if (!(error instanceof PageStalled)) throw error;
        throw new PageStalled(`${error.message}; ${(await whyStalled(page, debuggerSession)).join(", ")}`);
      }
    };
    try {
      return await pass(page, step);
    } finally {
      await within(context.close(), CLOSE_MS);
    }
  };
  return repeatedOnDeadlock(what, frameLog(browser), visit, (repeat) => console.log(repeatLine(repeat)));
}
