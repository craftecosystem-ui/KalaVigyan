import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

const TOOL = join(__dirname, "..", "..", "tools", "nothing_lost");

type Loss = { items: { missing: string[]; moved: string[]; added: string[] }; figures: { changed: unknown[]; missing: unknown[] }; fallen: string[] };
type Tool = { comparePages: (was: unknown, is: unknown) => Loss; servedItems: (html: string) => unknown; namesOf: (page: Document) => unknown };

type Shown = { marks: Record<string, number>; figures: string[]; link?: number; quoteFrom?: string; supports?: number };

const SOURCES: Record<string, string> = { gazetteer: "The Gazetteer", journal: "The GI Journal", census: "The Census" };
const LOOK = "fig-look";

function page({ marks, figures, link, quoteFrom = "journal", supports = 3 }: Shown): string {
  const numbers = Object.fromEntries(Object.entries(marks).map(([name, number]) => [name, number]));
  const figure = (id: string, at: number) => `<figure id="${id}" data-facts="${id}"><p class="fig-no">Fig. <b data-fig-no>${at + 1}</b></p><h3 class="chart-title">${id}</h3><p class="src-line" data-src-line>Source: <b>${numbers.gazetteer}</b> ${SOURCES.gazetteer}</p></figure>`;
  const mark = (name: string) => `<button class="kcite" type="button" data-c="f:${name}" data-g="g${numbers[name]}" aria-label="Source ${numbers[name]}" aria-description="${SOURCES[name]}">${numbers[name]}</button>`;
  const listed = Object.entries(numbers).sort((a, b) => a[1] - b[1]);
  const rows = listed.map(([name, number]) => `<li class="kv-src-li"><button type="button" class="src" data-g="g${number}"><b>${number}</b><span class="src-t">${SOURCES[name]}</span><small>Supports ${supports} sentences and 1 figure here</small></button></li>`).join("");
  const cites = { s: Object.fromEntries(listed.map(([name, number]) => [`g${number}`, [number, SOURCES[name], SOURCES[name], "A maker", 1901, "A", `https://example.org/${name}`, ""]])), c: { "f:journal": [[`g${numbers[quoteFrom]}`, "", "the words themselves"]] } };
  return `<!DOCTYPE html><html><body><main><p>Stone is cut ${mark("journal")} as <a href="#${LOOK}" data-fig-ref>Fig. ${link ?? figures.indexOf(LOOK) + 1}</a> shows.</p>${figures.map(figure).join("")}<div class="kv-sources"><ul>${rows}</ul></div></main><script type="application/json" id="kv-cites">${JSON.stringify(cites)}</script></body></html>`;
}

const MAIN = page({ marks: { gazetteer: 1, journal: 2 }, figures: [LOOK] });
const GROWN: Shown = { marks: { census: 1, gazetteer: 2, journal: 3 }, figures: ["fig-new", LOOK], supports: 4 };

async function losses(browserPage: Page, now: string, was = MAIN): Promise<string[]> {
  const tool = { ...(await import(join(TOOL, "compare.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) } as Tool;
  await browserPage.evaluate(`void (window.kvNamesOf = ${tool.namesOf})`);
  const { items, figures, fallen } = tool.comparePages(await browserPage.evaluate(tool.servedItems, was), await browserPage.evaluate(tool.servedItems, now));
  return [...items.missing, ...items.moved, ...figures.missing.map(() => "figure missing"), ...figures.changed.map(() => "figure changed"), ...fallen];
}

test("a page that gains a cited figure has lost nothing, though its figures and sources are numbered anew", async ({ page: browserPage }) => {
  expect(await losses(browserPage, MAIN)).toEqual([]);
  expect(await losses(browserPage, page(GROWN))).toEqual([]);
});

test("a mark or a quote that now belongs to another source is a loss", async ({ page: browserPage }) => {
  const wrongMark = page(GROWN).replace('aria-label="Source 3" aria-description="The GI Journal">3<', 'aria-label="Source 2" aria-description="The GI Journal">2<');
  expect(wrongMark).not.toBe(page(GROWN));
  expect((await losses(browserPage, wrongMark)).join("\n")).toContain("The GI Journal");
  expect((await losses(browserPage, page({ ...GROWN, quoteFrom: "census" }))).join("\n")).toContain("quote | f:journal");
  const wrongLine = page(GROWN).replaceAll("<b>2</b> The Gazetteer", "<b>1</b> The Gazetteer");
  expect(await losses(browserPage, wrongLine)).toContain("figure changed");
});

test("a figure's number that now names another figure, or a link that leads to one, is a loss", async ({ page: browserPage }) => {
  expect((await losses(browserPage, page({ ...GROWN, link: 1 }))).join("\n")).toContain(`Fig. #${LOOK}`);
  expect((await losses(browserPage, page(GROWN).replace(`href="#${LOOK}"`, 'href="#fig-new"'))).join("\n")).toContain(`link | #${LOOK}`);
});

test("a figure of a quoted paper is compared to the letter, a figure of the page is not", async ({ page: browserPage }) => {
  const quoting = (html: string, number = "2") => html.replace("<p>Stone is cut", `<blockquote><p>The rainfall is shown in Fig. ${number} of the study.</p></blockquote><p>It says “as in Fig. 1”, drawn from the paper’s Fig. 1 and (Jiyas et al. 2023, Reports, Fig. 1).</p><p>The tracing is Fig. ${html === MAIN ? 1 : 2}’s.</p><p>Stone is cut`);
  expect(await losses(browserPage, quoting(page(GROWN)), quoting(MAIN))).toEqual([]);
  expect((await losses(browserPage, quoting(page(GROWN), "3"), quoting(MAIN))).join("\n")).toContain("shown in Fig. 2 of the study");
  expect((await losses(browserPage, quoting(page(GROWN)).replace("The tracing is Fig. 2", "The tracing is Fig. 1"), quoting(MAIN))).join("\n")).toContain(`The tracing is Fig. #${LOOK}`);
});

test("a sentence, a figure or a tally that is smaller than on main is a loss", async ({ page: browserPage }) => {
  expect(await losses(browserPage, page({ ...GROWN, supports: 2 }))).toHaveLength(2);
  expect(await losses(browserPage, page({ ...GROWN, figures: ["fig-new"] }))).toContain("figure missing");
  expect((await losses(browserPage, page(GROWN).replace("Stone is cut", "Stone is sawn"))).join("\n")).toContain("Stone is cut");
});
