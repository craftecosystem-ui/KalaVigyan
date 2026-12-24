import { expect, test, type Page } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AuthProvider } from "../components/AuthProvider";
import { KitMasthead } from "../components/monograph/KitMasthead";
import { MonographPage } from "../components/monograph/MonographPage";
import { ThemeProvider } from "../components/ThemeProvider";
import { swatchCardsShape } from "../lib/componentSpecsPlates";
import type { MonographComponent, MonographDocument, MonographUnit } from "../lib/monographDocument";
import { pagePlan } from "../lib/monographRenderLayout";
import { parseShape, ShapeError } from "../lib/shape";

import { generatedDocument, HERO } from "./generatedMonographFixture";

const KEY = "bagh-print/chemistry/colour-key";
const NAME = "Bagh Print";
const markup = (element: ReactElement) => renderToStaticMarkup(element);
const provided = (element: ReactElement) => markup(createElement(AuthProvider, null, createElement(ThemeProvider, null, element)));

const KEY_COMPONENT: MonographComponent = {
  label: KEY,
  chapter: "chem",
  anchor: "#bagh-print--chemistry--colour-key",
  kind: "swatch_cards",
  title: "Two colours and what gives each",
  description: "The colours the cited facts of Bagh Print name.",
  field: "CHEMISTRY",
  fields: ["CHEMISTRY", "PROCESS"],
  subjects: ["craft:Bagh-Print"]
};

const KEY_SPEC = {
  chapterNo: "u8901",
  title: "u8902",
  titleId: "colour-key-h",
  intro: "u8903",
  weave: "mb-weave",
  colours: [
    { before: { dye: "leuco", caption: "u8904" }, join: "becomes", after: { dye: "indigo", caption: "u8905" }, name: "u8906", agent: "u8907", text: "u8908", why: "u8909" },
    { after: { dye: "harda", caption: "u8910" }, name: "u8911", agent: "u8912", text: "u8913" },
    { name: "u8914", agent: "u8915", text: "u8916" }
  ]
};

test("a key refuses a before swatch without its after swatch, and a join without a before swatch", () => {
  const named = { name: "u8906", agent: "u8907", text: "u8908" };
  const parsed = (colour: Record<string, unknown>) => parseShape(swatchCardsShape, { ...KEY_SPEC, colours: [colour] }, "refuse");
  expect(parsed(named).colours).toEqual([named]);
  expect(() => parsed({ ...named, before: { dye: "leuco", caption: "u8904" }, join: "becomes" })).toThrow(ShapeError);
  expect(() => parsed({ ...named, join: "or", after: { dye: "indigo", caption: "u8905" } })).toThrow(ShapeError);
  expect(() => parsed({ ...named, before: { dye: "leuco", caption: "u8904" }, after: { dye: "indigo", caption: "u8905" } })).toThrow(ShapeError);
  expect(() => parsed({ ...named, after: { dye: "marigold", caption: "u8905" } })).toThrow(ShapeError);
});

const plain = (text: string): MonographUnit => ({ chapter: "chem", tag: "span", field: null, nodes: [text], claimIds: [] });
const cited = (key: string, head: string, last: string, source: string): MonographUnit => ({
  chapter: "chem",
  tag: "span",
  field: "CHEMISTRY",
  nodes: [{ m: "s", c: [head, { m: "cite", key, g: [source], c: [last] }] }],
  claimIds: [`claim-${key}`]
});

function keyedDocument(): MonographDocument {
  const document = generatedDocument();
  const spec = { ...KEY_SPEC, colours: [{ after: { dye: "indigo", caption: "u8904" }, name: "u8905", agent: "u8906", text: "u8907" }, { name: "u8908", agent: "u8909", text: "u8910" }] };
  const units: Record<string, MonographUnit> = {
    u8901: plain("Colour key"),
    u8902: plain("Two colours and what gives each"),
    u8903: plain("Blue and yellow."),
    u8904: plain("Indigo dyeing"),
    u8905: plain("Blue"),
    u8906: plain("Indigo"),
    u8907: cited("u8907", "Blue in the ", "air.", "g2"),
    u8908: plain("Yellow"),
    u8909: plain("Marigold"),
    u8910: cited("u8910", "A bright ", "yellow.", "g1")
  };
  const content = document.content;
  content.units = { ...content.units, ...units };
  content.citations = { ...content.citations, u8907: [{ source: "g2", locator: "p. 4", quote: "turns blue in the air" }], u8910: [{ source: "g1", locator: "p. 5", quote: "gives a bright yellow" }] };
  content.components = [...content.components, KEY_COMPONENT];
  const at = content.layout.findIndex((entry) => entry.ref === "chapter-chem") + 1;
  const held = Object.keys(units).map((ref) => ({ chapter: "chem", kind: "unit" as const, ref, within: KEY }));
  content.layout = [...content.layout.slice(0, at), { chapter: "chem", kind: "component", ref: KEY, within: null }, ...held, ...content.layout.slice(at)];
  document.specs = { ...document.specs, [KEY]: spec };
  return document;
}

test("a generated page draws its colour key at the head of its chemistry chapter, with its citations", () => {
  const html = provided(createElement(MonographPage, { document: keyedDocument() }));
  const chem = html.slice(html.indexOf('<section class="kv-ch" id="chem"'), html.indexOf('<section class="kv-ch" id="sources"'));
  expect(chem.indexOf(`data-component="${KEY}"`)).toBeGreaterThan(chem.indexOf('id="chem-h">The chemistry</h2>'));
  expect(chem.indexOf(`data-component="${KEY}"`)).toBeLessThan(chem.indexOf("Alum fixes the madder"));
  expect(chem).toContain("<h3>Yellow</h3>");
  expect(chem.match(/class="kcite"/g)?.length).toBeGreaterThanOrEqual(3);
});

async function readAloud(page: Page, html: string): Promise<{ shown: number; read: number }> {
  await page.setContent(`<!doctype html><html lang="en"><body>${html}</body></html>`, { waitUntil: "domcontentloaded" });
  return page.evaluate((name) => {
    const hidden = (node: Element | null) => Boolean(node?.closest('[aria-hidden="true"]'));
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let shown = 0;
    let read = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!(node.textContent ?? "").includes(name)) continue;
      shown += 1;
      if (!hidden(node.parentElement)) read += 1;
    }
    read += [...document.querySelectorAll("img")].filter((image) => image.alt.includes(name) && !hidden(image)).length;
    return { shown, read };
  }, NAME);
}

function mastheadOf(document: MonographDocument): string {
  return markup(createElement(KitMasthead, { document, label: pagePlan(document).label! }));
}

function withoutPhotograph(): MonographDocument {
  const document = generatedDocument();
  document.content.layout = document.content.layout.filter((entry) => entry.ref !== HERO && entry.within !== HERO);
  document.content.components = [];
  document.specs = {};
  return document;
}

test("the masthead names the craft once to a screen reader, with or without its photograph, as its title", async ({ page }) => {
  for (const document of [generatedDocument(), withoutPhotograph()]) {
    const html = mastheadOf(document);
    expect(await readAloud(page, html)).toEqual({ shown: 2, read: 1 });
    await expect(page.getByRole("heading", { level: 1, name: NAME })).toHaveCount(1);
  }
});
