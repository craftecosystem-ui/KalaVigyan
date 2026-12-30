import { expect, test, type Page } from "@playwright/test";

import { builtMonographs } from "../next.config";
import { openedBuiltPage } from "./builtPageBrowser";

const WIDTHS = [360, 768, 1440];
const TEXTS = ["ordinary text", "the site's larger text", "text at 130 %"] as const;

async function drawnThrough(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight) {
      scrollTo(0, top);
      await new Promise((done) => setTimeout(done, 30));
    }
    scrollTo(0, 0);
    await document.fonts.ready;
  });
}

async function setText(page: Page, text: (typeof TEXTS)[number]): Promise<void> {
  await page.evaluate(async ({ larger, share }) => {
    const root = document.documentElement;
    root.toggleAttribute("data-larger-text", false);
    if (larger) root.setAttribute("data-larger-text", "true");
    root.style.setProperty("font-size", share ? `${share * 100}%` : "");
    root.style.setProperty("--text-zoom", share ? String(share) : "");
    dispatchEvent(new Event("resize"));
    await new Promise((done) => setTimeout(done, 300));
  }, { larger: text === TEXTS[1], share: text === TEXTS[2] ? 1.3 : 0 });
}

async function wider(page: Page): Promise<{ over: number; size: number; parts: string[] }> {
  return page.evaluate(() => {
    const root = document.documentElement;
    const over = root.scrollWidth - root.clientWidth;
    const size = parseFloat(getComputedStyle(root).fontSize);
    if (over <= 0) return { over, size, parts: [] };
    const clipped = (part: Element) => {
      for (let around = part.parentElement; around && around !== document.body; around = around.parentElement) if (getComputedStyle(around).overflowX !== "visible") return true;
      return false;
    };
    const out = [...document.body.querySelectorAll("*")].filter((part) => part.getClientRects().length > 0 && part.getBoundingClientRect().right > root.clientWidth + 0.5 && !clipped(part));
    const last = out.filter((part) => !out.some((other) => other !== part && part.contains(other)));
    return { over, size, parts: last.slice(0, 4).map((part) => `#${part.closest("[id]")?.id} ${part.localName}.${part.getAttribute("class") ?? ""} "${part.textContent?.trim().slice(0, 50)}" ${Math.round(part.getBoundingClientRect().right - root.clientWidth)} px`) };
  });
}

for (const name of builtMonographs()) {
  test(`${name} is never wider than its window, also with larger text`, async ({ page }) => {
    test.setTimeout(180_000);
    const faults: string[] = [];
    for (const width of WIDTHS) {
      await openedBuiltPage(page, name, width);
      await drawnThrough(page);
      const sizes: number[] = [];
      for (const text of TEXTS) {
        await setText(page, text);
        const { over, size, parts } = await wider(page);
        sizes.push(size);
        if (over > 0) faults.push(`${width}, ${text}: ${over} px; ${parts.join("; ")}`);
      }
      expect(sizes, `${width}: the text really grows`).toEqual([16, 18, 20.8]);
    }
    expect(faults).toEqual([]);
  });
}
