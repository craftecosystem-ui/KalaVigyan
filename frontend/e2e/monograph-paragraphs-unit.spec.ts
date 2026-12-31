import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { builtMonographs } from "../next.config";
import { openedBuiltPage } from "./builtPageBrowser";
import { steadyVisit } from "./steadyVisit";

type Split = { in: string; words: string };

const MEASURE = join(__dirname, "..", "..", "tools", "page_width", "splitText.mjs");
const WIDTHS = [360, 768, 1024, 1280, 1440, 1536, 1920, 2560];

async function split(page: Page): Promise<Split[]> {
  const { splitText } = (await import(MEASURE)) as { splitText: () => Split[] };
  return page.evaluate(splitText);
}

for (const name of builtMonographs()) {
  test(`${name} never lets a paragraph beside a drawing begin below its own end`, async ({ browser }) => {
    test.setTimeout(300_000);
    const faults: string[] = [];
    for (const width of WIDTHS) {
      const found = await steadyVisit(browser, `${name} at ${width} px`, async (page, step) => {
        await step("opening it", openedBuiltPage(page, name, width));
        return step("reading beside its drawings", split(page));
      });
      faults.push(...found.map((one) => `${width}: "${one.words}" in #${one.in}`));
    }
    expect(faults).toEqual([]);
  });
}

const PARAGRAPH = `<p id="told" style="break-inside:BREAK">${"The dyer lifts the cloth from the vat and lets the air turn it blue. ".repeat(24)}</p>`;
const planted = (broken: "auto" | "avoid") =>
  `<div class="spread"><figure class="kv-fig wide" id="fig-planted"><div class="fig-body"><div class="fig-dn" style="display:block;columns:2"><div class="fig-drawing" style="height:220px;break-inside:avoid"></div><div class="fig-notes" style="columns:auto;break-inside:auto">${PARAGRAPH.replace("BREAK", `${broken} !important`)}</div></div></div></figure></div>`;

test("the measure finds a planted split at every width, and passes the same paragraph kept whole", async ({ page }) => {
  const name = builtMonographs()[0];
  for (const width of WIDTHS.filter((one) => one >= 1024)) {
    for (const [broken, held] of [["auto", ["fig-planted"]], ["avoid", []]] as const) {
      await openedBuiltPage(page, name, width, (file) => file.replace(/(<main\b[^>]*>)[\s\S]*<\/main>/, (_, open: string) => `${open}${planted(broken)}</main>`));
      expect((await split(page)).map((one) => one.in), `${width}, ${broken}`).toEqual(held);
    }
  }
});
