import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

const TOOL = join(__dirname, "..", "..", "tools", "nothing_lost");

type Loss = { items: { missing: string[]; moved: string[]; added: string[] }; figures: { changed: unknown[]; missing: unknown[] }; fallen: string[] };
type Correction = { page: string; figure: string; was: string; now: string; reason: string };
type Tool = {
  correctedIn: (scope: Element, list: Correction[], side: string) => unknown;
  sortedCorrections: (list: Correction[], onMain: unknown, onPage: unknown) => { made: Correction[]; idle: string[]; faults: string[] };
  correctionsFor: (list: Correction[], name: string) => Correction[];
  comparePages: (was: unknown, is: unknown) => Loss;
  servedItems: (given: unknown) => { corrected: unknown };
  installEyes: (given: { corrections?: Correction[]; side?: string }) => void;
  namesOf: (page: Document) => unknown;
};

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

async function losses(browserPage: Page, now: string, was = MAIN, corrections: Correction[] = []): Promise<string[]> {
  const tool = { ...(await import(join(TOOL, "compare.mjs"))), ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) } as Tool;
  await browserPage.evaluate(`void (window.kvNamesOf = ${tool.namesOf}, window.kvCorrectedIn = ${tool.correctedIn})`);
  const read = async (list: Correction[]) => [await browserPage.evaluate(tool.servedItems, { html: was, corrections: list, side: "was" }), await browserPage.evaluate(tool.servedItems, { html: now, corrections: list, side: "now" })];
  const [onMain, onPage] = await read(corrections);
  const { made, faults } = corrections.length ? tool.sortedCorrections(corrections, onMain.corrected, onPage.corrected) : { made: [], faults: [] };
  const [old, fresh] = await read(made);
  const { items, figures, fallen } = tool.comparePages(old, fresh);
  return [...items.missing, ...items.moved, ...figures.missing.map(() => "figure missing"), ...figures.changed.map(() => "figure changed"), ...fallen, ...faults];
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

test("answers that begin covered are read after their button, and only the named button in the named figure opens them", async ({ page: browserPage }) => {
  const { coversFor, uncoveredIn } = (await import(join(TOOL, "corrections.mjs"))) as { coversFor: (list: unknown[], name: string) => unknown[]; uncoveredIn: (root: Element, covers: unknown[]) => boolean[] };
  const cover = { page: "a-craft", covered: LOOK, by: "Show all the answers", reason: "one guesses first" };
  expect(coversFor([cover], "a-craft")).toEqual([cover]);
  expect(coversFor([cover], "another")).toEqual([]);
  expect(() => coversFor([{ ...cover, by: "" }], "a-craft")).toThrow("by");
  await browserPage.setContent(`<main><figure id="${LOOK}"><button onclick="document.getElementById('answer').hidden = false">Show all  the answers</button><p id="answer" hidden>Oil</p></figure></main>`);
  await browserPage.evaluate(`void (window.uncover = ${uncoveredIn})`);
  const opened = (list: unknown[]) => browserPage.evaluate((covers) => (window as unknown as { uncover: typeof uncoveredIn }).uncover(document.querySelector("main") as Element, covers), list);
  expect(await opened([{ ...cover, covered: "fig-other" }, { ...cover, by: "Show" }])).toEqual([false, false]);
  await expect(browserPage.locator("#answer")).toBeHidden();
  expect(await opened([cover])).toEqual([true]);
  await expect(browserPage.locator("#answer")).toBeVisible();
});

test("a wrong number a button said is excused for that one button, that figure and those words only", async () => {
  const { saidFor, saidRight } = (await import(join(TOOL, "corrections.mjs"))) as { saidFor: (list: unknown[], name: string) => unknown[]; saidRight: (uses: unknown[], now: unknown[], said: unknown[]) => { uses: { words: string }[]; faults: string[] } };
  const entry = { page: "a-craft", said: LOOK, by: "All", was: "45 questions.", now: "14 questions.", reason: "the script counted the source marks as well" };
  expect(saidFor([entry], "a-craft")).toEqual([entry]);
  expect(saidFor([entry], "another")).toEqual([]);
  expect(() => saidFor([{ ...entry, reason: "" }], "a-craft")).toThrow("reason");
  const used = (words: string, figure = LOOK) => ({ name: `${figure}: button All`, words });
  const right = saidRight([used("Clay 45 questions."), used("45 questions.", "fig-other")], [used("Clay 14 questions."), used("45 questions.", "fig-other")], [entry]);
  expect(right.uses.map((one) => one.words)).toEqual(["Clay 14 questions.", "45 questions."]);
  expect(right.faults).toEqual([]);
  expect(saidRight([used("45 questions.")], [used("13 questions.")], [entry]).faults).toHaveLength(1);
  expect(saidRight([used("44 questions.")], [used("14 questions.")], [entry]).faults).toHaveLength(1);
});

test("a source mark hidden on main may stay open in the one named figure, and an open one may not be hidden", async ({ page: browserPage }) => {
  const { freedFor, installEyes, namesOf, correctedIn } = { ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) } as unknown as { freedFor: (list: unknown[], name: string) => unknown[]; installEyes: (given: unknown) => void; namesOf: unknown; correctedIn: unknown };
  const entry = { page: "a-craft", freed: LOOK, reason: "a chapter's button hid them by a fault" };
  expect(freedFor([entry], "a-craft")).toEqual([entry]);
  expect(freedFor([entry], "another")).toEqual([]);
  expect(() => freedFor([{ ...entry, reason: "" }], "a-craft")).toThrow("reason");
  const marks = async (hidden: string, side: string, freed: unknown[], figure = LOOK) => {
    await browserPage.setContent(`<main><figure id="${figure}"><button type="button">Mud</button><button type="button" class="kcite" aria-expanded="false" ${hidden}>1</button></figure></main>`);
    await browserPage.evaluate(`void (window.kvNamesOf = ${namesOf}, window.kvCorrectedIn = ${correctedIn})`);
    await browserPage.evaluate(installEyes, { freed, side });
    return browserPage.evaluate(() => (window as unknown as { kvEyes: { after: (at: number) => { marks: string[] } } }).kvEyes.after(0).marks);
  };
  const open = await marks("", "now", [entry]);
  expect(await marks("hidden", "was", [])).not.toEqual(open);
  expect(await marks("hidden", "was", [entry])).toEqual(open);
  expect(await marks("hidden", "now", [entry])).not.toEqual(open);
  expect(await marks("hidden", "was", [entry], "fig-other")).not.toEqual(open);
});

test("a figure that only gains words, facts and sources has lost nothing, one that loses any of them has", async ({ page: browserPage }) => {
  const richer = MAIN.replace(`data-facts="${LOOK}"`, `data-facts="${LOOK} fact-more"`).replace(`>${LOOK}</h3>`, `>${LOOK}</h3><p>One more thing is known.</p>`).replace("</b> The Gazetteer</p>", "</b> The Gazetteer; <b>2</b> The GI Journal</p>");
  expect(richer).toContain("fact-more");
  expect(richer).toContain("; <b>2</b> The GI Journal</p>");
  expect(await losses(browserPage, richer)).toEqual([]);
  const poorer = await losses(browserPage, MAIN, richer);
  expect(poorer).toContain("figure changed");
  expect(poorer.join("\n")).toContain("fact | fact-more");
  expect(poorer.join("\n")).toContain("One more thing is known.");
});

test("a new control shifts no other, and a control that says or does less is a loss", async () => {
  const { compareUses } = (await import(join(TOOL, "compare.mjs"))) as { compareUses: (before: unknown[], after: unknown[]) => string[] };
  const used = (name: string, words: string, marks: string[] = []) => ({ name, reached: true, words, marks, lit: [], overlays: 0 });
  const was = [used("fig-a: button Next", "stone cut", ["Next true"]), used("fig-a: button Next", "stone ground"), used("fig-b: button Next", "bowl")];
  expect(compareUses(was, [used("fig-a: button New", "more"), used("fig-a: button Next", "stone cut by hand", ["Next true", "New false"]), used("fig-a: button Next", "stone ground"), used("fig-b: button Next", "bowl")])).toEqual([]);
  expect(compareUses(was, was.slice(1)).join("\n")).toContain("not said now: cut");
  expect(compareUses(was, was.slice(0, 2)).join("\n")).toContain("fig-b: button Next\" is gone");
  expect(compareUses([{ ...was[0], heard: [13, 128] }], [{ ...was[0], heard: [14, 137] }])).toEqual([]);
  expect(compareUses([{ ...was[0], heard: [13, 128] }], [{ ...was[0], heard: [14, 120] }]).join("\n")).toContain("reads 14 and 120 aloud, 13 and 128 before");
  expect(compareUses(was, [{ ...was[0], marks: ["Next false"] }, was[1], was[2]]).join("\n")).toContain("not so now: Next true");
});

test("a mark inside a quotation and the sources beside a passage are read as the sources they name", async ({ page: browserPage }) => {
  const spoken = (html: string, twice = false) =>
    html.replace(/<p>Stone is cut (<button[^>]*>(\d+)<\/button>)/, (_, mark: string, number: string) => {
      const note = `<aside><ul data-notes><li data-g="g${number}"><b>${number}</b><span>The GI Journal</span></li></ul></aside>`;
      return `<blockquote><p>We cut it by hand. ${mark}</p></blockquote>${note}${twice ? note : ""}<p>Stone is cut`;
    });
  expect(spoken(MAIN)).not.toBe(MAIN);
  expect(await losses(browserPage, spoken(page(GROWN), true), spoken(MAIN))).toEqual([]);
  expect((await losses(browserPage, spoken(page(GROWN)).replace("<span>The GI Journal</span>", ""), spoken(MAIN))).join("\n")).toContain("source beside a passage");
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

test("only a named correction passes, and only where both its texts really stand", async ({ page: browserPage }) => {
  const typed = (html: string, words: string) => html.replace(`>${LOOK}</h3>`, `>${LOOK}</h3><p>${words}</p>`);
  const was = "The new stone, Fig. 1";
  const named = [{ page: "a-craft", figure: LOOK, was: `The new stone, Fig. #${LOOK}`, now: "The new stone, Fig. #fig-new", reason: "the new stone is drawn in the new figure" }];
  expect(await losses(browserPage, typed(page(GROWN), was), typed(MAIN, was))).not.toEqual([]);
  expect(await losses(browserPage, typed(page(GROWN), was), typed(MAIN, was), named)).toEqual([]);
  expect((await losses(browserPage, typed(page(GROWN), was), typed(MAIN, "The new stone"), named)).join("\n")).toContain("the old text stands 0 times");
  expect(await losses(browserPage, typed(page(GROWN), "The new stone, Fig. 2"), typed(MAIN, was), named)).toEqual([]);
  expect(await losses(browserPage, typed(page(GROWN), "The old stone"), typed(MAIN, was), named)).not.toEqual([]);
  expect(await losses(browserPage, typed(page(GROWN), was).replace("Stone is cut", "Stone is sawn"), typed(MAIN, was), named)).not.toEqual([]);
  const twice = (html: string) => typed(typed(html, was), was);
  expect(await losses(browserPage, twice(page(GROWN)), twice(MAIN), named)).not.toEqual([]);
  expect(await losses(browserPage, twice(page(GROWN)), twice(MAIN), [...named, ...named])).toEqual([]);
});

test("a correction may name a section, for words that stand in no figure", async ({ page: browserPage }) => {
  const chapter = (html: string, words: string) => html.replace("<main>", `<main><section id="what-if"><p>${words}</p></section>`);
  const named = [{ page: "a-craft", figure: "what-if", was: "the vase of the first figure", now: `the vase of Fig. #${LOOK}`, reason: "a new figure stands before it" }];
  const now = chapter(page(GROWN), "Drawn on the vase of Fig. 2.");
  const was = chapter(MAIN, "Drawn on the vase of the first figure.");
  expect(await losses(browserPage, now, was)).not.toEqual([]);
  expect(await losses(browserPage, now, was, named)).toEqual([]);
});

test("a corrected paragraph is seen again under its correction, and only in the figure that is named", async ({ page: browserPage }) => {
  const { installEyes, namesOf, correctedIn } = { ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) } as Tool;
  const named = [{ page: "a-craft", figure: LOOK, was: "The journal makes a piece", now: "The journal says a piece is made", reason: "it describes the work" }];
  const seen = async (words: string, side: string, figure = LOOK) => {
    await browserPage.setContent(MAIN.replace(`<figure id="${LOOK}"`, `<figure id="${figure}"`).replace("<h3", `<p>${words} in six stages</p><h3`));
    await browserPage.evaluate(`void (window.kvNamesOf = ${namesOf}, window.kvCorrectedIn = ${correctedIn})`);
    await browserPage.evaluate(installEyes, { corrections: named, side });
    return browserPage.evaluate(() => (window as unknown as { kvEyes: { seen: () => { name: string }[] } }).kvEyes.seen().map((one) => one.name).find((name) => name.startsWith("p ") && name.includes("in six stages")));
  };
  const was = await seen(named[0].was, "was");
  expect(was).toBe("p [corrected: it describes the work] in six stages");
  expect(await seen(named[0].now, "now")).toBe(was);
  expect(await seen("The journal sells a piece", "now")).not.toBe(was);
  expect(await seen(named[0].now, "now", "fig-other")).toBe("p The journal says a piece is made in six stages");
});

test("a figure a quoted source names is seen under the same words, whatever stands under that number here", async ({ page: browserPage }) => {
  const { installEyes, namesOf, correctedIn } = { ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) } as Tool;
  const seen = async (html: string) => {
    await browserPage.setContent(html.replace("<main>", "<main><blockquote><p>Rainfall is shown in Fig. 1 of the study.</p></blockquote>"));
    await browserPage.evaluate(`void (window.kvNamesOf = ${namesOf}, window.kvCorrectedIn = ${correctedIn})`);
    await browserPage.evaluate(installEyes, {});
    return browserPage.evaluate(() => (window as unknown as { kvEyes: { seen: () => { name: string }[] } }).kvEyes.seen().map((one) => one.name).find((name) => name.includes("Rainfall")));
  };
  expect(await seen(MAIN)).toBe("p Rainfall is shown in Fig. 1 of the study.");
  expect(await seen(page(GROWN))).toBe("p Rainfall is shown in Fig. 1 of the study.");
});

test("a correction names its page, its figure, both texts and its reason", async () => {
  const { correctionsFor } = (await import(join(TOOL, "corrections.mjs"))) as Tool;
  const whole = { page: "a-craft", figure: LOOK, was: "a", now: "b", reason: "c" };
  expect(correctionsFor([whole], "a-craft")).toEqual([whole]);
  expect(correctionsFor([whole], "another")).toEqual([]);
  for (const field of ["page", "figure", "was", "now", "reason"]) expect(() => correctionsFor([{ ...whole, [field]: "" }], "a-craft"), field).toThrow(field);
  expect(() => correctionsFor([{ ...whole, now: "a" }], "a-craft")).toThrow("changes nothing");
});

test("a picture's new credit is no loss, a credit that is gone or changed is one", async ({ page: browserPage }) => {
  const credited = (html: string, lines: string[]) => html.replace('<div class="kv-sources">', `<ul id="kv-credit-list">${lines.map((line) => `<li>${line}</li>`).join("")}</ul><div class="kv-sources">`);
  const [spoon, bowl, saw] = ["A spoon. Photo: One Maker", "A bowl. Photo: Another Maker", "A saw. Photo: A Third Maker"];
  const was = credited(MAIN, [spoon, bowl]);
  expect(await losses(browserPage, credited(page(GROWN), [spoon, saw, bowl]), was)).toEqual([]);
  expect((await losses(browserPage, credited(page(GROWN), [spoon, saw]), was)).join("\n")).toContain(bowl);
  expect((await losses(browserPage, credited(page(GROWN), [spoon, saw, "A bowl. Photo: Nobody"]), was)).join("\n")).toContain(bowl);
});

test("a sentence, a figure or a tally that is smaller than on main is a loss", async ({ page: browserPage }) => {
  expect(await losses(browserPage, page({ ...GROWN, supports: 2 }))).toHaveLength(2);
  expect(await losses(browserPage, page({ ...GROWN, figures: ["fig-new"] }))).toContain("figure missing");
  expect((await losses(browserPage, page(GROWN).replace("Stone is cut", "Stone is sawn"))).join("\n")).toContain("Stone is cut");
});

type Shape = { page: string; reason: string; redrawn?: string; moved?: string };

async function shapeLosses(browserPage: Page, was: string, now: string, shapes: Shape[]): Promise<string[]> {
  const tool = { ...(await import(join(TOOL, "compare.mjs"))), ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) };
  await browserPage.evaluate(`void (window.kvNamesOf = ${tool.namesOf}, window.kvCorrectedIn = ${tool.correctedIn}, window.kvShapedIn = ${tool.shapedIn})`);
  const read = (html: string, side: string) => browserPage.evaluate(tool.servedItems, { html, shapes: tool.shapesFor(shapes, "a"), side }) as Promise<{ shaped: boolean[] }>;
  const [old, fresh] = [await read(was, "was"), await read(now, "now")];
  const { items, figures, fallen } = tool.comparePages(old, fresh);
  return [...items.missing, ...items.moved, ...figures.missing.map(() => "figure missing"), ...figures.changed.map(() => "figure changed"), ...fallen, ...tool.shapeFaults(shapes, old.shaped, fresh.shaped)];
}

const drawnPage = (drawing: string, after = "") => `<!DOCTYPE html><html><body><main><section id="a"><p>The first words of a long paragraph, with <a href="/x">a link</a>.</p><p>Another one.</p><figure id="${LOOK}"><h3>Look</h3><svg viewBox="0 0 9 9">${drawing}</svg><p>Below it.</p></figure></section>${after}</main></body></html>`;

test("a figure named as redrawn may change its drawing, and loses none of its words, numbers or lines", async ({ page: browserPage }) => {
  const was = drawnPage('<path d="M0 0"/><text>Deep pit, 13 m</text><text>Bank</text>');
  const now = drawnPage('<circle r="4"/><text>Bank</text><text><tspan>Deep pit,</tspan><tspan>13 m</tspan></text><text>River</text>');
  const named: Shape = { page: "a", redrawn: LOOK, reason: "drawn as a section" };
  expect(await shapeLosses(browserPage, was, now, [])).toContain("figure changed");
  expect(await shapeLosses(browserPage, was, now, [named])).toEqual([]);
  expect(await shapeLosses(browserPage, was, now.replace("13 m", "12 m"), [named])).toEqual(["drawn word | 13"]);
  expect(await shapeLosses(browserPage, was, now.replace("Below it.", ""), [named])).toEqual(["text | Below it."]);
  expect((await shapeLosses(browserPage, was, now, [named, { ...named, redrawn: "fig-none" }])).join()).toContain("not on main");
});

test("a paragraph named as moved may stand elsewhere, whole", async ({ page: browserPage }) => {
  const was = drawnPage("");
  const block = '<p>The first words of a long paragraph, with <a href="/x">a link</a>.</p>';
  const now = was.replace(block, "").replace("</main>", `<section id="b">${block}</section></main>`);
  const named: Shape = { page: "a", moved: "The first words of a long", reason: "belongs to the next chapter" };
  expect((await shapeLosses(browserPage, was, now, [])).length).toBeGreaterThan(0);
  expect(await shapeLosses(browserPage, was, now, [named])).toEqual([]);
  expect(await shapeLosses(browserPage, was, now.replace('href="/x"', 'href="/y"'), [named])).toEqual(["link | /x"]);
});

test("a mark that still names every source main gave it is seen, one that lost a source is not", async () => {
  const { compareSeen } = (await import(join(TOOL, "compare.mjs"))) as { compareSeen: (before: unknown[], after: unknown[]) => { hidden: string[] } };
  const seen = (full: string, shown = true) => ({ name: full.slice(0, 90), full, shown });
  const [two, three] = ["button Source Dyeing cotton fabrics is an ancient art + The GI Journal", "button Source Alizarin, a web book + Dyeing cotton fabrics is an ancient art + The GI Journal"].map((said) => seen(said));
  const more = seen("p One more sentence stands here.");
  expect(compareSeen([two], [three, more]).hidden).toEqual([]);
  expect(compareSeen([three], [two, more]).hidden).toEqual([three.name]);
  expect(compareSeen([two], [{ ...three, shown: false }, more]).hidden).toEqual([two.name]);
  expect(compareSeen([two, two], [three, more, more]).hidden).toEqual([two.name]);
  expect(compareSeen([seen("p Alizarin is a red dye of madder.")], [seen("p Alizarin is a dye of madder."), more]).hidden).toHaveLength(1);
  const [one, both] = [seen("button Source The Gazetteer of 1884"), seen("button Source The GI Journal + The Gazetteer of 1884")];
  const [oneMore, bothMore] = [seen("button Source A Census + The Gazetteer of 1884"), seen("button Source A Census + The GI Journal + The Gazetteer of 1884")];
  expect(compareSeen([one, both], [bothMore, oneMore, more]).hidden).toEqual([]);
  expect(compareSeen([seen("li Next")], [seen("li Next to it"), more]).hidden).toEqual(["li Next"]);
  const [list, count] = ["summary Sources1, 2, 5, 7, 192", "summary From the Khurja Pottery monograph, counted apart2"].map((said) => seen(said));
  const lost = (was: ReturnType<typeof seen>, now: string) => compareSeen([was], [seen(now), more]).hidden;
  expect(lost(list, "summary Sources1, 2, 5, 7, 133, 192, 193")).toEqual([]);
  expect(lost(list, "summary Sources1, 2, 7, 133, 192, 193")).toEqual([list.name]);
  expect(lost(count, "summary From the Khurja Pottery monograph, counted apart6")).toEqual([]);
  const spaced = seen("summary From the Khurja Pottery monograph, counted apart 2");
  expect(lost(spaced, "summary From the Khurja Pottery monograph, counted apart 6")).toEqual([]);
  expect(lost(spaced, "summary From the Khurja Pottery monograph, counted apart 1")).toEqual([spaced.name]);
  expect(lost(seen("summary Sources 1, 2, 5, 192"), "summary Sources 1, 2, 5, 193")).toHaveLength(1);
  expect(lost(seen("summary Sources 1, 2, 5, 192"), "summary Sources 1, 2, 5, 133, 192, 193")).toEqual([]);
  expect(lost(count, "summary From the Khurja Pottery monograph, counted apart1")).toEqual([count.name]);
  expect(lost(count, "summary From the Khurja Pottery monograph, counted alone6")).toEqual([count.name]);
  expect(lost(seen("p The kiln takes six hours, or apart2"), "p The kiln takes six hours, or apart6")).toHaveLength(1);
});

test("an empty cell may be filled with cited words, in the named figure only and all of them", async ({ page: browserPage }) => {
  const tool = { ...(await import(join(TOOL, "compare.mjs"))), ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) };
  const entry = { page: "a", filled: LOOK, was: "Not told here", reason: "a source tells it now" };
  expect(tool.filledFor([entry], "a")).toEqual([entry]);
  expect(tool.filledFor([entry], "b")).toEqual([]);
  expect(() => tool.filledFor([{ ...entry, reason: "" }], "a")).toThrow("reason");
  await browserPage.evaluate(`void (window.kvNamesOf = ${tool.namesOf}, window.kvFilledIn = ${tool.filledIn})`);
  const table = (...cells: string[]) => `<main><figure id="${LOOK}"><table><tbody><tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr></tbody></table></figure><figure id="fig-rain"><p data-src-line>Source: 1</p></figure><figure id="fig-bare"><p>Rain</p></figure></main>`;
  const [empty, mark] = ["<span>Not told here</span>", '<button class="kcite" type="button">1</button>'];
  const link = (id: string) => `Rain, in <a href="#${id}" data-fig-ref>Fig. 2</a>`;
  const was = table("Quartz", empty, empty);
  const found = async (now: string, list: unknown[] = [entry], old = was) => {
    const read = (html: string, side: string) => browserPage.evaluate(tool.servedItems, { html, filled: list, side }) as Promise<{ cells: unknown[] }>;
    const [before, after] = [await read(old, "was"), await read(now, "now")];
    return [...tool.comparePages(before, after).items.missing, ...tool.filledFaults(list, before.cells, after.cells)].join("\n");
  };
  const now = table("Quartz", `Clay ${mark}`, link("fig-rain"));
  expect(await found(now)).toBe("");
  expect(await found(now, [])).toContain("Not told here");
  expect(await found(table("Quartz", `Clay ${mark}`, "Rain"))).toContain("1 of them");
  expect(await found(table("Quartz", `Clay ${mark}`, link("fig-bare")))).toContain("1 of them");
  expect(await found(table("Quartz", `Clay ${mark}`, empty))).toContain("1 of them");
  expect(await found(table("Quartz", `Clay ${mark}`))).toContain("filled");
  expect(await found(table("Sand", `Clay ${mark}`, link("fig-rain")))).toContain("Quartz");
  expect(await found(now, [{ ...entry, filled: "fig-none" }])).toContain("filled fig-none");
  expect(await found(now, [entry], now)).toBe("");
});

test("a chapter's short correction is not made in a drawing whose own words merely sound alike", async ({ page: browserPage }) => {
  const { installEyes, namesOf, correctedIn } = { ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) } as Tool;
  const short = { page: "a-craft", figure: "shops", was: "idols.", now: "gods.", reason: "the source's word" };
  const long = { page: "a-craft", figure: "shops", was: "They sell ready-made idols in the street", now: "They sell idols that are ready in the street", reason: "the source's words" };
  const said = async (words: string, drawn: string, side: string, corrections: Correction[]) => {
    await browserPage.setContent(`<main><section id="shops"><p>${words}</p><figure id="${LOOK}"><button type="button">Next</button><p>${drawn}</p></figure></section></main>`);
    await browserPage.evaluate(`void (window.kvNamesOf = ${namesOf}, window.kvCorrectedIn = ${correctedIn})`);
    await browserPage.evaluate(installEyes, { corrections, side });
    return browserPage.evaluate(() => (window as unknown as { kvEyes: { after: (at: number) => { words: string } } }).kvEyes.after(0).words);
  };
  expect(await said("All buy idols.", "Even temples ask for idols.", "was", [short])).toContain("ask for idols.");
  expect(await said("All buy gods.", "Even temples ask for idols.", "now", [short])).toContain("ask for idols.");
  expect(await said("All buy stone.", "Even temples ask for idols.", "was", [short])).toContain("[corrected: the source's word]");
  const was = await said("Stone.", long.was, "was", [long]);
  expect(was).toContain("[corrected: the source's words]");
  expect(await said("Stone.", long.now.replace("idols", "<i>idols</i>"), "now", [long])).toBe(was);
});

test("what is not seen in one reading but seen in the other is no loss", async () => {
  const { lostTwice } = (await import(join(TOOL, "compare.mjs"))) as { lostTwice: (first: string[], second: string[]) => string[] };
  expect(lostTwice(["p Dip 1 of 4", "p Clay"], ["p Clay", "p Dip 2 of 4"])).toEqual(["p Clay"]);
  expect(lostTwice(["p Clay"], ["p Clay", "p Clay"])).toEqual(["p Clay"]);
  expect(lostTwice([], ["p Clay"])).toEqual([]);
});

test("a figure that takes another's place tells each of its pieces, by the same words or by the ones named", async ({ page: browserPage }) => {
  const tool = { ...(await import(join(TOOL, "compare.mjs"))), ...(await import(join(TOOL, "corrections.mjs"))), ...(await import(join(TOOL, "names.mjs"))), ...(await import(join(TOOL, "page.mjs"))) };
  const entry = { page: "a", replaced: "Map of four places and their rivers", by: "Map of two districts and their rivers", told: [["Nearest river", "Nearest large river"]], reason: "the values are the district's" };
  expect(tool.replacedFor([entry], "a")).toEqual([entry]);
  expect(tool.replacedFor([entry], "b")).toEqual([]);
  expect(() => tool.replacedFor([{ ...entry, told: [["River"]] }], "a")).toThrow("told");
  expect(() => tool.replacedFor([{ ...entry, by: "Map" }], "a")).toThrow("20 letters");
  await browserPage.evaluate(`void (window.kvNamesOf = ${tool.namesOf}, window.kvReplacedIn = ${tool.replacedIn})`);
  const drawn = (title: string, body: string) => `<main><p>Before it.</p><figure><h3>${title}</h3>${body}</figure><p>After it.</p></main>`;
  const was = drawn(entry.replaced, "<p>Nearest river</p><p>192.3 km</p><a href='/x'>Source</a>");
  const found = async (now: string, list: unknown[]) => {
    const read = (html: string, side: string) => browserPage.evaluate(tool.servedItems, { html, replaced: list, side }) as Promise<{ swapped: unknown[] }>;
    const [old, fresh] = [await read(was, "was"), await read(now, "now")];
    const { items, figures } = tool.comparePages(old, fresh);
    return [...items.missing, ...figures.missing.map(() => "figure missing"), ...tool.replacedFaults(list, old.swapped, fresh.swapped)];
  };
  const now = drawn(entry.by, "<p>Nearest large river</p><p>192.3 km</p><a href='/x'>Source</a><p>More</p>");
  expect(await found(now, [])).toContain("figure missing");
  const named = [{ ...entry, told: [...entry.told, [entry.replaced, entry.by]] }];
  expect(await found(now, named)).toEqual([]);
  expect(await found(now, [entry])).toEqual([`${entry.replaced}: text | ${entry.replaced}`]);
  expect(await found(now.replace("192.3", "192.8"), named)).toEqual([`${entry.replaced}: text | 192.3 km`]);
  expect(await found(now.replace("/x", "/y"), named)).toEqual([`${entry.replaced}: link | /x`]);
  expect(await found(now.replace("Before it.", ""), named)).toEqual(["text | Before it."]);
  expect((await found(now.replace(entry.by, "Another map"), named)).join()).toContain("not on this page");
});

test("new words that stand elsewhere before them are named or after them are named with how many stand there", async ({ page: browserPage }) => {
  const chapter = (words: string) => MAIN.replace("<main>", `<main><section id="steps">${words}</section>`);
  const was = chapter("<p><b>Plate 3</b> shows it</p><p><b>Plate 4</b>, step 1</p>");
  const now = chapter("<p><b>Plate 3</b> shows it</p><p><b>Plate 3</b>, step 1</p>");
  const named = { page: "a-craft", figure: "steps", was: "Plate 4", now: "Plate 3", reason: "the step is of the third" };
  expect(await losses(browserPage, now, was, [named])).not.toEqual([]);
  expect(await losses(browserPage, now, was, [{ ...named, others: [1, 0] } as Correction])).toEqual([]);
  expect(await losses(browserPage, now, was, [{ ...named, others: [0, 1] } as Correction])).not.toEqual([]);
  expect(await losses(browserPage, now, was, [{ ...named, others: [2, 0] } as Correction])).not.toEqual([]);
  const twice = "<p><b>Plate 4</b>, step 1</p><p><b>Plate 4</b>, step 3</p><p><b>Plate 3</b> shows it</p>";
  const both = { ...named, reason: "the steps are of the plate before", others: [0, 1] } as Correction;
  expect(await losses(browserPage, chapter(twice.replaceAll("Plate 4", "Plate 3")), chapter(twice), [both, both])).toEqual([]);
});

test("the plate whose own number is written in two parts keeps it when the steps before it are corrected", async ({ page: browserPage }) => {
  const { namesOf } = (await import(join(TOOL, "names.mjs"))) as { namesOf: unknown };
  const { correctedIn } = (await import(join(TOOL, "corrections.mjs"))) as { correctedIn: unknown };
  const { installEyes } = (await import(join(TOOL, "page.mjs"))) as { installEyes: (given: object) => void };
  const { compareSeen } = (await import(join(TOOL, "compare.mjs"))) as { compareSeen: (before: unknown[], after: unknown[]) => { hidden: string[] } };
  const both = { page: "a-craft", figure: "steps", was: "Plate 4", now: "Plate 3", others: [0, 1], reason: "the steps are of the plate before" };
  const drawn = (step: string, own: string) => `<main><section id="steps"><p><b>${step}</b>, step 1</p><p><b>${step}</b>, step 3</p><p><b>Plate 3</b> shows it</p><figure><p>Plate <span>${own}</span></p><h3>Three molecules</h3></figure></section></main>`;
  const seen = async (html: string, side: string) => {
    await browserPage.setContent(html);
    await browserPage.evaluate(`void (window.kvNamesOf = ${namesOf}, window.kvCorrectedIn = ${correctedIn})`);
    await browserPage.evaluate(installEyes, { corrections: [both, both], side });
    return browserPage.evaluate(() => (window as unknown as { kvEyes: { seen: () => unknown[] } }).kvEyes.seen());
  };
  const was = await seen(drawn("Plate 4", "4"), "was");
  expect(compareSeen(was, [...(await seen(drawn("Plate 3", "4"), "now")), { name: "p More", shown: true }]).hidden).toEqual([]);
  expect(compareSeen(was, [...(await seen(drawn("Plate 3", "5"), "now")), { name: "p More", shown: true }]).hidden).toHaveLength(2);
});
