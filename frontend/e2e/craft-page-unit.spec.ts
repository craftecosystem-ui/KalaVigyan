import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { checkedCraftPage, readingSourceIds, shownSentences } from "@/lib/craftPageChecks";
import { CRAFT_PAGE_PATH, craftEdition, craftPageShape, UNREAD_CHAPTERS, type CraftPage } from "@/lib/craftPageContract";
import { placeRows } from "@/lib/craftPlaces";
import { parseShape, ShapeError } from "@/lib/shape";

import { CRAFT_PAGE_GOLDEN, curatedPage, pageEvidence, rawPage, REGISTER_PAGE_GOLDEN, registerPage } from "./craftPageFixture";
import { eagerModules, FRONTEND } from "./moduleGraph";

const OUTSIDE = "00000000-0000-4000-8000-000000000001";
const PERSONAL_KEYS = /"(userId|answerId|createdFromAnswerId|requestedById|askedBy|email)":/;

function refused(edit: (body: CraftPage) => void): () => CraftPage {
  return () => {
    const body = rawPage();
    edit(body);
    return checkedCraftPage(parseShape(craftPageShape, body));
  };
}

test("the client refuses a page that names a claim or source it does not list", () => {
  expect(refused((body) => (body.overview.keyFacts[0].claimIds = [OUTSIDE]))).toThrow(ShapeError);
  expect(refused((body) => (body.claims[0].citations[0].sourceId = OUTSIDE))).toThrow(/source/);
  expect(refused((body) => body.claims.push({ ...body.claims[0] }))).toThrow(/once/);
});

test("the client refuses a hypothesis among the facts, a fact among the hypotheses, and a claim filed twice", () => {
  expect(refused((body) => (body.overview.lede[0].level = "HYPOTHESIS"))).toThrow(/hypothesis/);
  expect(refused((body) => pageEvidence(body).hypotheses.push(pageEvidence(body).groups[0].subjects[0].entries[0]))).toThrow(ShapeError);
  expect(refused((body) => (pageEvidence(body).hypotheses = []))).toThrow(/filed/);
});

test("the client refuses an equation on an unbalanced reaction and a place or curation off the contract", () => {
  expect(refused((body) => (body.process.stages[4].reactions[0].equation = "Fe -> Fe"))).toThrow(/balanced/);
  expect(refused((body) => (body.places[0] = { ...body.places[0], kind: "PLANET" as never }))).toThrow(ShapeError);
  expect(refused((body) => (body.curation = null))).toThrow(/curated/);
  expect(refused((body) => (body.process.stages[0].order = 0))).toThrow(ShapeError);
});

test("a place with several roles is one row with every role", () => {
  const page = curatedPage();
  const rows = placeRows(page.places);
  expect(rows.map((row) => [row.name, row.roles])).toEqual([
    ["Ajrakhpur", ["PRACTISED", "MIGRATED_TO"]],
    ["Dhamadka", ["PRACTISED", "HISTORIC_CENTRE", "MIGRATED_FROM"]],
    ["Khavda", ["PRACTISED", "HISTORIC_CENTRE"]],
    ["Barmer", ["PRACTISED"]],
    ["Sindh", ["PRACTISED", "ORIGIN"]],
    ["Pethapur", ["MATERIAL_SOURCE"]],
    ["Dhamadka River (Suran)", ["MATERIAL_SOURCE"]]
  ]);
  expect(rows.map((row) => row.where)).toEqual([
    "Kachchh district, Gujarat",
    "Kachchh district, Gujarat",
    "Kachchh district, Gujarat",
    "Rajasthan",
    "Pakistan",
    "Gandhinagar district, Gujarat",
    "Kachchh district, Gujarat"
  ]);
});

test("every reader's page holds All evidence; the client refuses a page served without it", () => {
  const page = curatedPage();
  const filed = [...page.evidence.groups.flatMap((group) => group.subjects.flatMap((subject) => subject.entries)), ...page.evidence.hypotheses];
  expect(filed.flatMap((entry) => [entry.claimId, ...entry.foldedIds]).sort()).toEqual(page.claims.map((claim) => claim.id).sort());
  expect(
    refused((body) => {
      (body as { evidence: unknown }).evidence = null;
    })
  ).toThrow(ShapeError);
});

test("the masthead names the craft, its family and kind, its GI date as cited, its place and its curation", () => {
  const page = curatedPage();
  const { masthead } = page;
  expect([masthead.name, masthead.kicker]).toEqual(["Kutch Ajrakh", { family: "Textiles", kind: "Hand block printing" }]);
  expect([masthead.place, masthead.palette]).toEqual(["Kachchh, Gujarat", "indigo"]);
  expect(masthead.gi?.status).toBe("REGISTERED");
  expect(masthead.gi?.on).toBe("2024-04-22");
  expect(masthead.gi?.citations.length).toBeGreaterThan(0);
  expect(masthead.provenance.basis).toBe("CURATED");
  expect(masthead.provenance.curatedOn).toBe(page.curation?.curatedAt.slice(0, 10));
  expect(refused((body) => (body.masthead.provenance.curatedOn = null))).toThrow(/curation day/);
  expect(refused((body) => body.masthead.gi && (body.masthead.gi.citations = []))).toThrow(/GI date/);
});

test("Cite this names the lower-case versioned address of the curation the page shows", () => {
  const page = curatedPage();
  const version = page.curation?.version;
  expect(page.cite).toMatchObject({ url: `/crafts/kutch-ajrakh/v${version}`, version, curatedOn: page.masthead.provenance.curatedOn });
  expect(page.cite?.bibtex.startsWith("@misc{")).toBe(true);
  expect(refused((body) => body.cite && (body.cite.url = "/crafts/kutch-ajrakh"))).toThrow(/versioned/);
});

test("sources are listed once in reading order, grouped, borrowed ones naming their monograph, each supporting a sentence the page shows", () => {
  const page = curatedPage();
  const head = new Set(shownSentences(page).flatMap((sentence) => sentence.citations.map((citation) => citation.sourceId)));
  for (const source of page.sources) {
    expect(source.supports >= (head.has(source.id) ? 1 : 0)).toBe(true);
    expect(source.from !== null).toBe(source.group === "FAMILY" || source.group === "KIN");
  }
  const order = readingSourceIds(page);
  expect(page.sources.slice(0, order.length).map((source) => source.id)).toEqual(order);
  expect(refused((body) => (body.sources[0].group = "FAMILY"))).toThrow(/monograph/);
  expect(refused((body) => body.sources.push(body.sources[0]))).toThrow(/once/);
});

test("the craft page loads the monograph or the craft list's record only when it draws it, draws no tabs and mounts no generator", () => {
  const route = readFileSync(join(FRONTEND, "app", "(reading)", "crafts", "[slug]", "page.tsx"), "utf8");
  const lazy = [...route.matchAll(/dynamic\(\(\) => import\("([^"]+)"\)/g)].map((found) => found[1]);
  expect(lazy).toEqual(["@/components/monograph/MonographShellPage", "@/components/monograph/MonographDocumentPage", "@/components/craft/CraftWithoutMonograph"]);
  const eager = [...eagerModules("@/app/(reading)/crafts/[slug]/page")];
  expect(eager.filter((file) => /components\/(monograph|craft)\//.test(file))).toEqual([]);
  const graph = [...new Set([...eager, ...lazy.flatMap((entry) => [...eagerModules(entry)])])];
  const texts = graph.map((file) => readFileSync(join(FRONTEND, file), "utf8"));
  expect(graph).toContain("lib/craftPageContract.ts");
  expect(graph).toContain("lib/monographDocumentShape.ts");
  expect(graph).toContain("components/monograph/MonographShellPage.tsx");
  expect(graph).toContain("components/monograph/MonographDocumentPage.tsx");
  expect(graph).toContain("components/craft/CraftWithoutMonograph.tsx");
  const shellPage = [...eagerModules("@/components/monograph/MonographShellPage")];
  expect(shellPage.filter((file) => /MonographDocumentPage|MonographChapters|ComponentSlot\.tsx/.test(file))).toEqual([]);
  expect([...eagerModules("@/components/answer/ChemEquation")]).not.toContain("lib/chemistry.ts");
  expect(graph).toContain("components/monograph/kinds/blocks/LazyAnswerBlockView.tsx");
  expect(graph.filter((file) => /kinds\/blocks\/AnswerBlockView|components\/answer\/blockRenderers/.test(file))).toEqual([]);
  expect(graph.filter((file) => /CraftScreen|CraftTabs|CraftReference|craftMedia|StageMedia|mediaContract/.test(file))).toEqual([]);
  expect(texts.filter((text) => /\/(profile|process)`/.test(text))).toEqual([]);
});

test("the client drops the chapters no screen draws, and reads a page with or without them (decision 0162)", () => {
  const sent = rawPage() as CraftPage & { chapters?: unknown };
  expect(Array.isArray(sent.chapters)).toBe(true);
  const read = curatedPage();
  expect(UNREAD_CHAPTERS in read).toBe(false);
  const without: Record<string, unknown> = { ...sent };
  delete without[UNREAD_CHAPTERS];
  expect(checkedCraftPage(parseShape(craftPageShape, without))).toEqual(read);
});

test("a versioned address is a monograph edition, and the page route takes no version", () => {
  expect([craftEdition("v2"), craftEdition("v0"), craftEdition("2"), craftEdition("v2x")]).toEqual([2, null, null, null]);
  expect(CRAFT_PAGE_PATH("Kutch-Ajrakh")).toBe("/crafts/Kutch-Ajrakh/page");
  const page = curatedPage();
  const edition = page.cite?.url.split("/").pop() ?? "";
  expect(craftEdition(edition)).toBe(page.curation?.version);
  expect(page.cite?.text.endsWith(page.cite.url)).toBe(true);
});

test("no golden carries a user or an answer id", () => {
  for (const golden of [CRAFT_PAGE_GOLDEN, REGISTER_PAGE_GOLDEN]) expect(readFileSync(golden, "utf8")).not.toMatch(PERSONAL_KEYS);
});

test("the client refuses a page whose new parts do not agree", () => {
  expect(() => curatedPage((body) => body.pictures.forEach((picture) => (picture.role = "HERO")))).toThrow(/one hero/);
  expect(() => curatedPage((body) => (body.process.stages[0].differ = ["differ-99"]))).toThrow(ShapeError);
  expect(() => curatedPage((body) => (body.depth = { ...body.depth, coverage: null }))).toThrow(/coverage class/);
  expect(() => curatedPage((body) => (body.events[0] = { ...body.events[0], date: String(body.events[0].end + 1) }))).toThrow(/inside the event/);
  expect(() => curatedPage((body) => (body.sameFamily[0] = { ...body.sameFamily[0], craft: { ...body.craft } }))).toThrow(ShapeError);
  expect(() => curatedPage((body) => (body.sourcesDiffer[1] = { ...body.sourcesDiffer[1], key: body.sourcesDiffer[0].key }))).toThrow(/own key/);
  expect(() => curatedPage((body) => (body.sourcesDiffer[0] = { ...body.sourcesDiffer[0], weight: 4 }))).toThrow(ShapeError);
  expect(() => curatedPage((body) => (body.communities[0] = { ...body.communities[0], placeKey: "nowhere" }))).toThrow(/not nowhere/);
  expect(() => curatedPage((body) => (body.environment[0] = { ...body.environment[0], place: { key: "nowhere", name: "Nowhere" } }))).toThrow(/not nowhere/);
  expect(() => curatedPage((body) => (body.environment[0] = { ...body.environment[0], factor: "WIND" as never }))).toThrow(ShapeError);
});

test("a craft page lists the local names its dossier states, each on a claim it lists, and none without a dossier", () => {
  const page = curatedPage();
  expect(page.craft.localNames.map((name) => [name.name, name.language, name.script])).toEqual([
    ["اجرڪ", "sd", "Arab"],
    ["ajrak", "sd", "Latn"]
  ]);
  const listed = new Set(page.claims.map((claim) => claim.id));
  expect(page.craft.localNames.flatMap((name) => name.claimIds).every((id) => listed.has(id))).toBe(true);
  const unlisted = "00000000-0000-4000-8000-000000000000";
  expect(() => curatedPage((body) => (body.craft = { ...body.craft, localNames: [{ ...body.craft.localNames[0], claimIds: [unlisted] }] }))).toThrow(/a claim the page lists/);
  expect(registerPage().craft.localNames).toEqual([]);
});
