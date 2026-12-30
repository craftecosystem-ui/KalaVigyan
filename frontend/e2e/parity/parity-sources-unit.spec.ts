import { expect, test, type Page } from "@playwright/test";

import { drawing, gatedDifferences } from "./parityComponent";
import { evenSourceNumbers } from "./paritySources";
import type { StyleDifference, StyleRecord } from "./parityStyles";

type Caption = { sources?: string; record?: string; shift?: number };

const APPROVED: Caption = { sources: "36" };

function caption({ sources = "36", record = "6683", shift = 0 }: Caption): string {
  return [
    "<style>body{margin:0;font:16px/1.4 sans-serif}figure{margin:0;width:369px}figcaption{display:grid;justify-content:center}",
    `dl{display:grid;grid-template-columns:auto auto;column-gap:10px;margin:0;position:relative;left:${shift}px}dd{margin:0}.kcite{all:unset;font-size:12px}</style>`,
    `<figure><figcaption><dl><dt>Record</dt><dd>PubChem CID ${record}<span class="nw"><button class="kcite" type="button">${sources}</button></span></dd></dl></figcaption></figure>`
  ].join("");
}

async function drawn(page: Page, shown: Caption, even: boolean): Promise<StyleRecord> {
  await page.setContent(caption(shown));
  if (even) await evenSourceNumbers(page);
  const root = await page.$("figure");
  if (!root) throw new Error("no figure on the fixture page");
  return (await drawing(root)).styles;
}

async function differences(page: Page, shown: Caption, even = true): Promise<StyleDifference[]> {
  return gatedDifferences(await drawn(page, APPROVED, even), await drawn(page, shown, even));
}

test("a source number with more digits moves the caption, and no longer counts once both pages carry equally long numbers", async ({ page }) => {
  expect((await differences(page, { sources: "115" }, false)).map((found) => found.property)).toContain("box-x");
  expect(await differences(page, { sources: "115" })).toEqual([]);
  expect(await differences(page, { sources: "7" })).toEqual([]);
});

test("a caption shifted by 3 px still fails, whatever its source number", async ({ page }) => {
  for (const sources of ["36", "115"]) {
    const found = await differences(page, { sources, shift: 3 });
    expect(found.map((one) => `${one.node.split(":")[1]} ${one.property} ${Number(one.rendered) - Number(one.approved)}`)).toEqual(["dl box-x 3", "dt box-x 3", "dd box-x 3"]);
  }
});

test("another count of sources, and a longer number outside a source number, still fail", async ({ page }) => {
  expect((await differences(page, { sources: "36,37" })).map((found) => found.property)).toContain("box-x");
  expect((await differences(page, { record: "66831" })).map((found) => found.property)).toContain("box-x");
});
