import { expect, test, type Page } from "@playwright/test";

import { builtMonographs } from "../next.config";
import { openedBuiltPage } from "./builtPageBrowser";
import { steadyVisit } from "./steadyVisit";

const WIDTHS = [1024, 1440, 1920];

async function closed(page: Page): Promise<{ moved: number; faults: string[] }> {
  return page.evaluate(async () => {
    for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight) {
      scrollTo(0, top);
      await new Promise((done) => setTimeout(done, 60));
    }
    await document.fonts.ready;
    await new Promise((done) => setTimeout(done, 600));
    const inner = (text: Element) => {
      const box = text.getBoundingClientRect();
      return { left: box.left + 1, right: box.right - 1, top: box.top + box.height * 0.25, bottom: box.bottom - box.height * 0.25 };
    };
    const over = (a: ReturnType<typeof inner>, b: ReturnType<typeof inner>) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const drawings = [...document.querySelectorAll("svg[data-fit]")].filter((svg) => svg.querySelector("text[data-line]"));
    const lying = () => {
      const found = new Set<string>();
      for (const svg of drawings) {
        const texts = [...svg.querySelectorAll("text")].filter((text) => text.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && text.getBoundingClientRect().width > 0);
        for (const text of texts.filter((one) => one.hasAttribute("data-line"))) {
          for (const other of texts) if (other !== text && over(inner(text), inner(other))) found.add(`#${svg.closest("[id]")?.id}: "${text.textContent}" lies over "${other.textContent}"`);
        }
      }
      return found;
    };
    const moved = document.querySelectorAll("svg text[data-line]").length;
    const now = lying();
    for (const text of document.querySelectorAll("svg text[data-line]")) text.setAttribute("dy", "0");
    const before = lying();
    return { moved, faults: [...now].filter((fault) => !before.has(fault)) };
  });
}

for (const name of builtMonographs()) {
  test(`${name} keeps the lines of a label together in a wide drawing, and none over another`, async ({ browser }) => {
    test.setTimeout(420_000);
    for (const width of WIDTHS) {
      const { moved, faults } = await steadyVisit(browser, `${name} at ${width} px`, async (page, step) => {
        await step("opening it", openedBuiltPage(page, name, width));
        return step("reading its labels", closed(page));
      });
      test.info().annotations.push({ type: "moved", description: `${width}: ${moved} lines` });
      expect(faults, `${width} px`).toEqual([]);
    }
  });
}

const DRAWING = (marks: string) => `<svg id="planted" data-fit viewBox="0 0 100 100" width="400" height="400" style="--k:0.25"><g font-size="3.25">${marks}</g></svg>`;

test("lines of one label close up, rows beside their own marks and lines at rest stay", async ({ browser }) => {
  const read = await steadyVisit(browser, "three drawings", async (page, step) => {
    await step("opening it", openedBuiltPage(page, "konark-stone-carving", 1440));
    return step(
      "reading three drawings",
      page.evaluate(
        (drawings) =>
          drawings.map((drawing) => {
            const room = document.createElement("div");
            room.innerHTML = drawing;
            document.querySelector("main")?.prepend(room);
            const svg = room.querySelector("svg") as SVGSVGElement;
            (window as unknown as { KV: { lines: (svg: SVGSVGElement) => void } }).KV.lines(svg);
            const tops = [...svg.querySelectorAll("text")].map((text) => (text.getBoundingClientRect().top - svg.getBoundingClientRect().top) / 4);
            room.remove();
            return tops[1] - tops[0];
          }),
        [
          DRAWING('<text x="10" y="40">in an</text><text x="10" y="54">okhli</text>'),
          DRAWING('<text x="10" y="40">clay</text><text x="10" y="54">loam</text><rect x="30" y="35" width="20" height="6"/><rect x="30" y="49" width="12" height="6"/>'),
          DRAWING('<text x="10" y="40">Clay</text><text x="10" y="70">Loam</text>')
        ]
      )
    );
  });
  expect(read[0]).toBeCloseTo(4.23, 1);
  expect(read[1]).toBeCloseTo(14, 1);
  expect(read[2]).toBeCloseTo(30, 1);
});
