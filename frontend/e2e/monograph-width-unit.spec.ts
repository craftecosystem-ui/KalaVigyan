import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { builtMonographs } from "../next.config";
import { openedBuiltPage } from "./builtPageBrowser";
import { steadyVisit, type Step } from "./steadyVisit";

type Cut = { by: number; in: string; part: string; words: string; where: string };

const MEASURE = join(__dirname, "..", "..", "tools", "page_width", "cutWords.mjs");
const WIDTHS = [360, 768, 1024, 1440];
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
  await page.evaluate(
    async ({ larger, share }) => {
      const root = document.documentElement;
      if (larger) root.setAttribute("data-larger-text", "true");
      else root.removeAttribute("data-larger-text");
      root.style.setProperty("font-size", share ? `${share * 100}%` : "");
      root.style.setProperty("--text-zoom", share ? String(share) : "");
      dispatchEvent(new Event("resize"));
      await new Promise((done) => setTimeout(done, 400));
    },
    { larger: text === TEXTS[1], share: text === TEXTS[2] ? 1.3 : 0 }
  );
}

async function cut(page: Page): Promise<Cut[]> {
  const { cutWords } = (await import(MEASURE)) as { cutWords: () => { over: number; cut: Cut[] } };
  const { over, cut: found } = await page.evaluate(cutWords);
  return found.length > 0 || over <= 0 ? found : [{ by: over, in: "", part: "the page", words: (await page.evaluate(pastTheEdge)).join(" ; "), where: "at the window's edge" }];
}

function pastTheEdge(): string[] {
  const wide = document.documentElement.clientWidth;
  const past = [...document.querySelectorAll<HTMLElement>("body *")].filter((el) => el.getBoundingClientRect().right > wide + 1 || el.scrollWidth > wide + 1);
  const last = past.filter((el) => !past.some((other) => other !== el && el.contains(other)));
  return last.slice(0, 4).map((el) => `${el.closest("[id]")?.id ?? ""} ${el.localName}.${el.getAttribute("class") ?? ""}`);
}

type Measured = { sizes: number[]; faults: string[] };

async function measured(page: Page, step: Step, name: string, width: number): Promise<Measured> {
  const found: Measured = { sizes: [], faults: [] };
  await step("opening it", openedBuiltPage(page, name, width));
  await step("reading down it", drawnThrough(page));
  for (const text of TEXTS) {
    await step(text, setText(page, text));
    found.sizes.push(await step("reading its size", page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))));
    const cuts = await step("measuring it", cut(page));
    found.faults.push(...cuts.slice(0, 6).map((one) => `${width}, ${text}: ${one.by} px in #${one.in}, ${one.part} "${one.words}" ${one.where}`));
  }
  return found;
}

for (const name of builtMonographs()) {
  test(`${name} shows every word and control whole inside its window, also with larger text`, async ({ browser }) => {
    test.setTimeout(600_000);
    const faults: string[] = [];
    for (const width of WIDTHS) {
      const found = await steadyVisit(browser, `${name} at ${width} px`, (page, step) => measured(page, step, name, width));
      expect(found.sizes, `${width}: the text really grows`).toEqual([16, 18, 20.8]);
      faults.push(...found.faults);
    }
    expect(faults).toEqual([]);
  });
}

const FULL = '<figure class="kv-fig full" id="fig-planted"><div class="fig-stage bleed"><div class="fig-art" style="--art-w:16;--art-h:9"></div></div></figure>';
const PLANTED: readonly [string, string, string | null][] = [
  ["a full figure alone is no fault", FULL, null],
  ["a word too wide for the page", `${FULL}<p id="planted" style="white-space:nowrap">${"indigo ".repeat(60)}</p>`, "planted"],
  ["a control pushed over the edge", `${FULL}<button id="planted" type="button" style="position:relative;left:100vw">Dip again</button>`, "planted"],
  ["a word cut by the box around it", '<div id="planted" style="width:120px;overflow:hidden"><span style="white-space:nowrap">resist, mordant, indigo, madder</span></div>', "planted"],
  ["a label cut by its drawing", '<svg id="planted" viewBox="0 0 100 20" width="200" height="40"><text x="80" y="12" font-size="10">Dhamadka</text></svg>', "planted"],
  ["a label whole in the spare edge of its drawing", '<svg id="planted" viewBox="0 0 100 20" width="200" height="40" style="overflow:clip;overflow-clip-margin:100px"><text x="80" y="12" font-size="10">Dhamadka</text></svg>', null],
  ["a label past the spare edge of its drawing", '<svg id="planted" viewBox="0 0 100 20" width="200" height="40" style="overflow:clip;overflow-clip-margin:4px"><text x="80" y="12" font-size="10">Dhamadka</text></svg>', "planted"],
  ["a text that scrolls in its own box", `${FULL}<div id="planted" style="width:200px;overflow-x:auto"><p style="white-space:nowrap">${"indigo ".repeat(60)}</p></div>`, null]
];

test("the measure finds a planted fault, also on a page with a full figure", async ({ page }) => {
  const name = builtMonographs()[0];
  for (const [what, html, held] of PLANTED) {
    await openedBuiltPage(page, name, 360, (file) => file.replace(/(<main\b[^>]*>)[\s\S]*<\/main>/, (_, open: string) => `${open}${html}</main>`));
    const found = (await cut(page)).map((one) => one.in);
    if (held) expect(found, what).toContain(held);
    else expect(found, what).toEqual([]);
  }
});

test("the measure refuses a page that stands in a substitute font", async ({ page }) => {
  await page.setContent("<main>Indigo</main>");
  await expect(cut(page)).rejects.toThrow("Newsreader, IBM Plex Sans did not load");
});
