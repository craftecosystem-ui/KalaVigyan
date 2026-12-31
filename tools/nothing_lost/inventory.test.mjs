import assert from "node:assert/strict";
import { test } from "node:test";

import { exceptionsFor, itemsOf, judged, readPage, struck, taken } from "./inventory.mjs";

const FACT = "11111111-2222-4333-8444-555555555555";
const OTHER = "99999999-2222-4333-8444-555555555555";
const page = (change = (html) => html) => readPage(change(`<main><p><span class="s" data-src="${FACT.slice(0, 8)}">Alum holds the red.</span> <button class="kcite" data-c="f:${FACT}">1</button></p>
<figure id="fig-vat"><h3>The vat</h3><img src="/monographs/x/img/vat-at-work-1440.webp" alt=""></figure>
<table><tr><th>Alwar</th><td>rain 762 mm a year</td><td>+44.3 mm in ten years</td></tr></table>
<p>Ask next</p><a href="https://example.org/data.csv">Data</a>
<script type="application/json" id="kv-cites">{"s":{"g1":["1","A book","A book of dyeing","A. Writer","1900","A","https://example.org/book"]},"c":{"f:${FACT}":[["g1","p. 1","Alum holds red in the cloth"]]}}</script></main>`));
const VALUE = { kind: "value", id: "Alwar: rain in a year", needs: [["Alwar"], ["761.6", "762"], ["44.26", "44.3"]], word: ["rain"], last: "generated v1" };
const DOING = { kind: "doing", id: "vat-player", was: "The vat, dip by dip", at: ["fig-vat"], last: "generated v1" };
const TALK = { kind: "doing", id: "ask-next", was: "Ask next", has: ["Ask next"], last: "generated v1" };
const EITHER = { kind: "doing", id: "kin-table", was: "Kin crafts side by side", any: ["fig-kin-table", "fig-vat"], last: "generated v1" };
const all = [...itemsOf(page(), "handmade a"), VALUE, DOING, TALK, EITHER];
const lost = (change, items = all, list = []) => judged(items, page(change), exceptionsFor(list, "x")).lost.map((one) => one.kind);

test("a page that kept everything is green", () => {
  assert.deepEqual([...new Set(all.map((one) => one.kind))].sort(), ["doing", "fact", "figure", "link", "picture", "source", "value"]);
  assert.deepEqual(lost((html) => html), []);
});

test("a planted loss of each kind is found, and only that one", () => {
  assert.deepEqual(lost((html) => html.replaceAll(FACT, OTHER).replaceAll(FACT.slice(0, 8), OTHER.slice(0, 8))), ["fact"]);
  assert.deepEqual(lost((html) => html.replace("A book of dyeing", "Something else").replace("example.org/book", "example.org/other")), ["source"]);
  assert.deepEqual(lost((html) => html.replace("vat-at-work", "another")), ["picture"]);
  assert.deepEqual(lost((html) => html.replace("data.csv", "other.csv")), ["link"]);
  assert.deepEqual(lost((html) => html.replace("762 mm", "760 mm")), ["value"]);
  assert.deepEqual(lost((html) => html.replace("Ask next", "")), ["doing"]);
  assert.deepEqual(lost((html) => html.replace('id="fig-vat"', 'id="fig-pot"')), ["figure", "doing", "doing"]);
});

test("a fact is told by a passage, and not by its id in a card, a list or an empty place", () => {
  assert.deepEqual(lost((html) => html.replace(/<p><span[\s\S]*?<\/p>/, "")), ["fact"]);
  assert.deepEqual(lost((html) => html.replace("Alum holds the red.</span>", "</span>")), ["fact"]);
  assert.deepEqual(lost((html) => html.replace(/<p><span[\s\S]*?<\/p>/, "").replace("<main>", `<main><script>const at = '<b data-src="${FACT.slice(0, 8)}">Alum</b>';</script>`)), ["fact"]);
  assert.deepEqual(lost((html) => html.replace(/<p><span[\s\S]*?<\/p>/, "").replace('id="fig-vat"', `id="fig-vat" data-facts="${FACT.slice(0, 8)}"`)), []);
});

test("a doing that nobody has put back yet is lost", () => {
  assert.deepEqual(lost((html) => html, [{ kind: "doing", id: "molecule", was: "Alizarin in 3D", last: "generated v1" }]), ["doing"]);
});

test("a quote stands where its words stand", () => {
  const quote = { kind: "quote", id: "Alum holds red in the cloth", last: "generated v1" };
  assert.deepEqual(lost((html) => html, [quote]), []);
  assert.deepEqual(lost((html) => html.replace("Alum holds red in", "Iron holds black in"), [quote]), ["quote"]);
});

test("an exception needs a page, a thing, a reason and a name", () => {
  const good = { page: "x", kind: "fact", id: FACT, reason: "The source was read wrongly in 2026.", by: "the owner" };
  const gone = (html) => html.replaceAll(FACT, OTHER).replaceAll(FACT.slice(0, 8), OTHER.slice(0, 8));
  assert.deepEqual(lost(gone, all, [good]), []);
  for (const field of ["page", "kind", "id", "reason", "by"]) assert.throws(() => exceptionsFor([{ ...good, [field]: " " }], "x"));
  assert.throws(() => exceptionsFor([{ ...good, reason: "not needed" }], "x"));
  assert.throws(() => exceptionsFor([{ ...good, kind: "thing" }], "x"));
});

test("an exception that names another place holds only while the thing stands there", () => {
  const moved = { page: "x", kind: "fact", id: OTHER, reason: "The same is told in other words.", by: "the owner", says: "Alum holds the red" };
  const items = [{ kind: "fact", id: OTHER, last: "generated v1" }];
  const verdict = (change) => judged(items, page(change), exceptionsFor([moved], "x"));
  assert.equal(verdict((html) => html).elsewhere.length, 1);
  assert.equal(verdict((html) => html.replace("Alum holds the red", "Nothing")).broken.length, 1);
});

test("the inventory only grows, and a line struck from it is found", () => {
  const grown = taken(structuredClone(all), page((html) => html.replaceAll(FACT, OTHER)), "handmade b");
  assert.deepEqual(struck(all, grown), []);
  assert.equal(grown.length, all.length + 1);
  assert.deepEqual(struck(grown, all).map((one) => one.id), [OTHER]);
});
