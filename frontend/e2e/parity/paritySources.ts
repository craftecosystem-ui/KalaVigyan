import type { Page } from "@playwright/test";

export const SOURCE_NUMBERS = "button.kcite";
const EVEN_NUMBER = "00";

export async function evenSourceNumbers(page: Page): Promise<void> {
  await page.evaluate(
    ({ selector, even }) => {
      for (const cite of document.querySelectorAll(selector))
        for (const node of cite.childNodes) if (node instanceof Text) node.data = node.data.replace(/\d+/g, even);
    },
    { selector: SOURCE_NUMBERS, even: EVEN_NUMBER }
  );
}
