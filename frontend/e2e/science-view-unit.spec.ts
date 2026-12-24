import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { expect, test } from "@playwright/test";

import { isReadingRoute } from "@/lib/readingRoutes";
import {
  IDEA_CRAFTS_MIN,
  SCIENCE_FACTS_PATH,
  choiceStatus,
  chosenCrafts,
  comparedCells,
  ideaCard,
  ideaFactIds,
  ideaRows,
  ideaView,
  ideasByCraft,
  phoneCrafts,
  scienceFactsShape,
  settledIdeas,
  shownCrafts,
  stripView,
  toggledChoice,
  wholeIdeaFactIds,
  type ScienceCraft,
  type ScienceFacts
} from "@/lib/scienceView";
import { HERO_PICTURE } from "@/components/landing/heroPicture";
import { changeStatus, changeViews, coverCitations, coverSummary, laneCaption, restingStep, shownState, stateClaims } from "@/lib/scienceChange";
import { depthLines, depthView, factBatches, inGeneral, named, ofCraft, panel, said, type IdeaDepth } from "@/lib/scienceDepth";
import { strayCraftClaims, type HeldFacts } from "@/lib/scienceCraftSources";
import { IDEA_GROUPS } from "@/lib/scienceGroups";
import { SCIENCE_IDEAS, type ScienceIdea } from "@/lib/scienceViewIdeas";
import { parseShape } from "@/lib/shape";

import { scienceFixture } from "./scienceSmokeApi";

const LABELLED = /\b(?:red|orange|yellow|green|blue|indigo|brown|black|white|grey|\d+)\b/g;
const SCIENCE_FACTS_QUERY_MAX = 60;

const IDEA: ScienceIdea = {
  slug: "heat",
  title: "Heat",
  question: "Why heat?",
  lede: "a2",
  changes: [
    {
      title: "Heat it",
      steps: ["Before", "After"],
      lanes: [
        { craft: "A", states: [{ step: 0, label: "Red", claim: "a1", words: "q" }, { step: 1, label: "Blue", claim: "a2", words: "q" }] },
        { craft: "D", states: [{ step: 1, label: "Black", claim: "d1", words: "q" }] }
      ]
    }
  ],
  crafts: [
    { slug: "A", states: "done", cells: { done: ["a1"], out: ["a2"] } },
    { slug: "B", states: "done", cells: { in: ["b1", "b2"], done: ["b3"] } },
    { slug: "C", states: "out", cells: { out: ["c1"], differs: ["c2"] } },
    { slug: "D", states: "done", cells: { done: ["d1"] } }
  ]
};

const KNOWN = new Map<string, ScienceCraft>(["A", "B", "C", "D"].map((slug) => [slug, { slug, name: `Craft ${slug}` }]));

function read(ids: readonly string[]): ScienceFacts {
  return {
    schemaVersion: 1,
    facts: ids.map((id) => ({
      claimId: id,
      sentence: { id: `fact.${id}`, text: `Text ${id}`, level: "PROVISIONAL", translated: false, terms: [], citations: [{ sourceId: `source-${id}`, quote: "q", locator: "l" }] }
    })),
    sources: ids.map((id) => ({ id: `source-${id}`, kind: "BOOK", title: id, authors: [], year: null, doi: null, url: null, publisher: null, licence: null, attribution: null }))
  } as unknown as ScienceFacts;
}

const ALL = ["a1", "a2", "b1", "b2", "b3", "c1", "c2", "d1"];
const without = (...gone: string[]) => read(ALL.filter((id) => !gone.includes(id)));
const slugsOf = (view: ReturnType<typeof ideaView>) => view?.crafts.map((craft) => craft.slug);

test("an idea shows its crafts in aligned rows and never repeats its opening sentence as a cell", () => {
  const view = ideaView(IDEA, read(ALL), KNOWN);
  expect(slugsOf(view), "the opening's crafts come first").toEqual(["A", "D", "B", "C"]);
  expect(view && ideaRows(view.crafts)).toEqual(["done", "differs"]);
  expect(view?.lede.text).toBe("Text a2");
  expect(view?.crafts[0].cells.out).toBeUndefined();
  expect(view?.crafts[2].cells.differs?.map((sentence) => sentence.text)).toEqual(["Text b1", "Text b2"]);
});

test("a row is drawn when half the crafts fill it, and a lone fact moves to what is particular", () => {
  const cell = (id: string) => [read([id]).facts[0].sentence];
  const craft = (slug: string, cells: Record<string, ReturnType<typeof cell>>) => ({ ...KNOWN.get(slug)!, cells });
  const crafts = [craft("A", { done: cell("a1"), in: cell("a3") }), craft("B", { done: cell("b1") }), craft("C", { out: cell("c1") }), craft("D", { out: cell("d1") })];
  const compared = comparedCells(crafts, read(["x"]).facts[0].sentence);
  expect(ideaRows(compared)).toEqual(["done", "out", "differs"]);
  expect(compared[0].cells.differs?.map((sentence) => sentence.text)).toEqual(["Text a3"]);
});

test("a withdrawn fact drops out by itself and takes its source with it", () => {
  const view = ideaView(IDEA, without("b2", "c2"), KNOWN);
  expect(view?.crafts[2].cells.differs?.map((sentence) => sentence.text)).toEqual(["Text b1"]);
  expect(view?.crafts[3].cells.differs?.map((sentence) => sentence.text)).toEqual(["Text c1"]);
  expect(view?.sources.map((source) => source.id)).toEqual(["source-a1", "source-a2", "source-b1", "source-b3", "source-c1", "source-d1"]);
});

test("a strip draws the crafts whose facts are still held, and nothing for one craft alone", () => {
  const span = (craft: string) => ({ craft, claim: `${craft.toLowerCase()}1`, quote: "q", label: "1 day", low: 1, high: 1 });
  const strip = { form: "range" as const, title: "Days", unit: "days", max: 4, lines: [span("A"), span("B")] };
  const crafts = ideaView(IDEA, read(ALL), KNOWN)!.crafts;
  const sentences = (ids: readonly string[]) => new Map(read(ids).facts.map((fact) => [fact.claimId, fact.sentence]));
  expect(stripView(strip, crafts, sentences(["a1", "b1"]))?.rows.map((row) => row.slug)).toEqual(["A", "B"]);
  expect(stripView(strip, crafts, sentences(["a1"]))).toBeNull();
  const general = { general: "Any wood", claim: "c1", quote: "q", label: "2 days", low: 2, high: 2 };
  expect(stripView({ ...strip, lines: [general, span("A")] }, crafts, sentences(["a1", "c1"]))?.rows.map((row) => row.name)).toEqual(["Craft A", "Any wood"]);
});

test("a craft that loses the fact stating the idea leaves it, and its lane with it", () => {
  const view = ideaView(IDEA, without("d1"), KNOWN);
  expect(slugsOf(view)).toEqual(["A", "B", "C"]);
  expect(view?.changes[0].lanes.map((lane) => lane.slug)).toEqual(["A"]);
});

test("a withdrawn opening fact is replaced by a fact of the first craft", () => {
  expect(ideaView(IDEA, without("a2"), KNOWN)?.lede.text).toBe("Text a1");
});

test("an idea left with two crafts is not shown at all", () => {
  expect(IDEA_CRAFTS_MIN).toBe(3);
  expect(ideaView(IDEA, without("d1", "a1"), KNOWN)).toBeNull();
  expect(ideaView(IDEA, read([]), KNOWN)).toBeNull();
});

test("one idea that cannot be read is left out; none readable is a failure", () => {
  const view = ideaView(IDEA, read(ALL), KNOWN);
  const failed: PromiseRejectedResult = { status: "rejected", reason: new Error("down") };
  expect(settledIdeas([failed, { status: "fulfilled", value: view }, { status: "fulfilled", value: null }])).toEqual([view]);
  expect(() => settledIdeas([failed, failed])).toThrow("down");
  expect(settledIdeas([])).toEqual([]);
});

test("every listed idea states itself in three or more crafts, within one read", () => {
  const facts = scienceFixture().facts;
  expect(new Set(SCIENCE_IDEAS.map((idea) => idea.slug)).size).toBe(SCIENCE_IDEAS.length);
  for (const idea of SCIENCE_IDEAS) {
    const slugs = idea.crafts.map((craft) => craft.slug);
    expect(new Set(slugs).size, idea.slug).toBeGreaterThanOrEqual(3);
    for (const craft of idea.crafts) expect(craft.cells[craft.states]?.length, `${idea.slug} ${craft.slug}`).toBeGreaterThan(0);
    expect(idea.changes.length, `${idea.slug} shows its change`).toBeGreaterThan(0);
    expect(idea.changes.flatMap((change) => change.lanes).length, `${idea.slug} shows two crafts`).toBeGreaterThanOrEqual(2);
    for (const line of idea.strip?.lines ?? []) {
      const quotes = facts[line.claim].citations.map((citation) => citation.quote);
      expect(quotes.some((quote) => quote?.includes(line.quote)), `${idea.slug}: ${line.quote}`).toBe(true);
      if ("craft" in line) expect(slugs, idea.slug).toContain(line.craft);
      else expect(line.general, `${idea.slug} names what it measures`).toBeTruthy();
    }
    const ids = ideaFactIds(idea);
    expect(ids.length, idea.slug).toBeLessThanOrEqual(SCIENCE_FACTS_QUERY_MAX);
    expect(ids.filter((id) => !facts[id]), idea.slug).toEqual([]);
  }
});

test("every state of an opening is stated by its fact's own words", () => {
  const { facts } = scienceFixture();
  for (const idea of SCIENCE_IDEAS) {
    const slugs = idea.crafts.map((craft) => craft.slug);
    for (const change of idea.changes) {
      for (const lane of change.lanes) {
        expect(slugs, `${idea.slug} ${change.title}`).toContain(lane.craft);
        const steps = lane.states.map((state) => state.step);
        expect(steps, `${idea.slug} ${lane.craft}`).toEqual([...new Set(steps)].sort());
        expect(steps[0], `${idea.slug} ${lane.craft} has a state for the first step`).toBe(0);
        if (lane.states.some((state) => state.picture?.tint)) expect(lane.note, `${idea.slug} ${lane.craft} says what is laid over`).toContain("laid over the photograph");
        for (const state of lane.states) {
          expect(change.steps[state.step], `${idea.slug} ${state.label}`).toBeTruthy();
          expect(Boolean(state.picture) !== Boolean(state.drawing), `${idea.slug} ${state.label} is a photograph or a drawing`).toBe(true);
          const quotes = facts[state.claim].citations.map((citation) => citation.quote);
          expect(quotes.some((quote) => quote?.includes(state.words)), `${idea.slug} ${lane.craft}: ${state.words}`).toBe(true);
          const { also } = state;
          if (also) expect(facts[also.claim].citations.some((citation) => citation.quote?.includes(also.words)), `${idea.slug} ${lane.craft}: ${also.words}`).toBe(true);
          const stated = stateClaims(state).flatMap((claim) => facts[claim].citations.map((citation) => citation.quote ?? "")).join(" ").toLowerCase();
          for (const word of state.label.toLowerCase().match(LABELLED) ?? []) expect(stated, `${idea.slug} ${lane.craft}: ${state.label}`).toContain(word);
        }
      }
    }
  }
});

test("every photograph of an opening is on the site with its maker named", () => {
  const states = SCIENCE_IDEAS.flatMap((idea) => idea.changes.flatMap((change) => change.lanes.flatMap((lane) => lane.states)));
  const plates = SCIENCE_IDEAS.flatMap((idea) => idea.depth?.steps.plates ?? []);
  for (const picture of [...states.flatMap((state) => state.picture ?? []), ...plates.map((plate) => plate.picture)]) {
    const file = join(__dirname, "..", "public", picture.src);
    expect(existsSync(file), picture.src).toBe(true);
    if (picture.src === HERO_PICTURE.src) {
      expect(picture.credit).toBe(`Photo: ${HERO_PICTURE.author}, ${HERO_PICTURE.licence}, via Wikimedia Commons`);
      continue;
    }
    if (picture.credit.includes("Field Repository")) expect(picture.credit, picture.src).toContain("Not openly licensed: ask the rights holder before any other use");
    const { pictures } = JSON.parse(readFileSync(join(dirname(file), "credits.json"), "utf8")) as { pictures: Record<string, { files: string[]; author: string; licence: string }> };
    const held = Object.values(pictures).find((entry) => entry.files.includes(basename(file)));
    expect(held, picture.src).toBeTruthy();
    expect(picture.credit, picture.src).toContain(held!.author);
    if (!held!.author.startsWith("a still")) expect(picture.credit, picture.src).toContain(held!.licence);
  }
});

test("an opening rests on its last step, and a craft without a step keeps the state it has", () => {
  const states = [{ step: 0 }, { step: 2 }];
  expect([0, 1, 2].map((step) => shownState(states, step))).toEqual([0, 0, 1]);
  expect(shownState([{ step: 1 }], 0), "a later state never stands in for an earlier step").toBe(-1);
  const [change] = changeViews(IDEA.changes, [...KNOWN.values()], new Map(read(ALL).facts.map((fact) => [fact.claimId, fact.sentence])));
  expect(restingStep(change)).toBe(1);
  expect(changeStatus(change, 0)).toBe("Before. Craft A: Red.");
  expect(changeStatus(change, 1)).toBe("After. Craft A: Blue. Craft D: Black.");
});

test("a card's caption says what a drawing or a laid colour is, and cites its states", () => {
  const changes = IDEA.changes.map((change) => ({ ...change, lanes: change.lanes.map((lane) => ({ ...lane, note: "The green is laid over the photograph." })) }));
  const [lane] = ideaView({ ...IDEA, changes }, read(ALL), KNOWN)!.changes[0].lanes;
  expect(coverSummary(lane)).toBe("Craft A: Red, then blue.");
  expect(laneCaption(lane)).toBe("The green is laid over the photograph.");
  expect(coverCitations(lane).map((citation) => citation.sourceId)).toEqual(["source-a1", "source-a2"]);
});

test("a state whose fact is withdrawn takes its lane, and an idea with no lane left is not shown", () => {
  const kept = ideaView(IDEA, without("a1"), KNOWN);
  expect(slugsOf(kept)).toContain("D");
  expect(kept?.changes[0].lanes.map((lane) => lane.slug)).toEqual(["D"]);
  const craftKept: ScienceIdea = { ...IDEA, changes: [{ ...IDEA.changes[0], lanes: [IDEA.changes[0].lanes[0]] }] };
  expect(ideaView(craftKept, read(ALL), KNOWN)?.changes).toHaveLength(1);
  expect(ideaView(craftKept, without("a2"), KNOWN)).toBeNull();
});

test("a worded opening sentence keeps to its quotes, cites each fact and gives way when one is withdrawn", () => {
  const { facts } = scienceFixture();
  for (const { slug, wording } of SCIENCE_IDEAS) {
    for (const quoted of wording?.quoted ?? []) expect(facts[quoted.claim].citations.some((citation) => citation.quote?.includes(quoted.words)), `${slug}: ${quoted.words}`).toBe(true);
  }
  const worded: ScienceIdea = { ...IDEA, wording: { text: "Both.", quoted: [{ claim: "a2", words: "q" }, { claim: "c2", words: "q" }] } };
  const { lede } = ideaView(worded, read(ALL), KNOWN)!;
  expect(lede.text).toBe("Both.");
  expect(lede.citations.map((citation) => citation.sourceId)).toEqual(["source-a2", "source-c2"]);
  expect(ideaView(worded, without("c2"), KNOWN)?.lede.text).toBe("Text a2");
});

const DEPTH: IdeaDepth = {
  happening: { title: "Inside", figure: { title: "Drawn", note: "Not to scale.", keys: [], panels: [panel("heat-iron-dries", "One", "Panel.", "a1"), panel("heat-cobalt-in-glass", "Two", "Lost.", "gone")] }, paragraphs: [[said("Two facts.", "a1", "b1"), said("Half held.", "a1", "gone")], [said("All gone.", "gone")]] },
  steps: { title: "Steps", crafts: [{ craft: "A", steps: [named("First", "Do it.", "a1")] }, { craft: "Unknown", steps: [named("First", "Do it.", "a1")] }, { craft: "B", steps: [named("First", "Gone.", "gone")] }] },
  controls: { title: "Controls", rows: [ofCraft("A", "Time", "Longer.", "a2"), ofCraft("Unknown", "Time", "Longer.", "a2"), inGeneral("Any clay", "Time", "Longer still.", "b1")] },
  faults: { title: "Faults", rows: [] },
  found: { title: "Found", lines: [{ claims: ["b2"] }] },
  differ: { title: "Differ", questions: [{ question: "Kept?", readings: [said("Yes.", "a1"), said("No.", "a2")] }, { question: "One side?", readings: [said("Yes.", "a1"), said("No.", "gone")] }] },
  related: [{ slug: "other", why: "it follows." }, { slug: "missing", why: "it does not." }]
};

test("a deeper line is shown only while every fact it rests on is held", () => {
  const sentences = new Map(read(ALL).facts.map((fact) => [fact.claimId, fact.sentence]));
  const view = depthView(DEPTH, { sentences, crafts: [...KNOWN.values()], titles: new Map([["other", "Other idea"]]) });
  expect(view.happening.paragraphs.map((lines) => lines.map((line) => line.text))).toEqual([["Two facts."]]);
  expect(view.happening.paragraphs[0][0].citations.map((citation) => citation.sourceId)).toEqual(["source-a1", "source-b1"]);
  expect(view.happening.figure.panels.map((one) => one.name)).toEqual(["One"]);
  expect(view.steps.crafts.map((craft) => craft.slug)).toEqual(["A"]);
  expect(view.controls.rows.map(({ about, craft }) => [about, craft])).toEqual([["Craft A", "A"], ["Any clay", null]]);
  expect(view.found.lines.map((line) => line.text)).toEqual(["Text b2"]);
  expect(view.differ.questions.map((one) => one.question)).toEqual(["Kept?"]);
  expect(view.related.map((idea) => idea.title)).toEqual(["Other idea"]);
});

test("an idea of many facts is read in batches the server answers", () => {
  expect(factBatches(["1", "2", "3", "4", "5"], 2)).toEqual([["1", "2"], ["3", "4"], ["5"]]);
  expect(factBatches([], 2)).toEqual([]);
  for (const idea of SCIENCE_IDEAS) for (const batch of factBatches(wholeIdeaFactIds(idea), SCIENCE_FACTS_QUERY_MAX)) expect(batch.length, idea.slug).toBeLessThanOrEqual(SCIENCE_FACTS_QUERY_MAX);
});

test("every deeper line rests on held facts, and its numbers and colours are theirs", () => {
  const { facts, sources } = scienceFixture();
  const titleOf = new Map(sources.map((source) => [source.id, source.title]));
  const said = new Set<string>();
  for (const { slug, depth } of SCIENCE_IDEAS) {
    if (!depth) continue;
    for (const line of depthLines(depth)) {
      expect(line.claims.filter((claim) => !facts[claim]), `${slug}: ${line.text}`).toEqual([]);
      const stated = line.claims.flatMap((claim) => [facts[claim].text, ...facts[claim].citations.map(({ quote, sourceId }) => `${quote ?? ""} ${titleOf.get(sourceId)}`)]).join(" ").normalize("NFKC").toLowerCase();
      for (const word of (line.text ?? "").normalize("NFKC").toLowerCase().match(LABELLED) ?? []) expect(stated, `${slug}: ${line.text}`).toContain(word);
      if (line.text) expect(said.has(line.text), `said twice: ${line.text}`).toBe(false);
      if (line.text) said.add(line.text);
    }
  }
});

test("every idea explains itself in all its parts, whatever its length", () => {
  for (const { slug, depth } of SCIENCE_IDEAS) {
    const { happening, steps, controls, faults, found, differ, unknown, related } = depth!;
    expect(happening.figure.panels.length, `${slug} draws what is happening`).toBe(3);
    expect(happening.paragraphs.length, `${slug} says why`).toBeGreaterThanOrEqual(3);
    expect(steps.crafts.length, `${slug} goes step by step in three crafts`).toBeGreaterThanOrEqual(3);
    for (const craft of steps.crafts) expect(craft.steps.length, `${slug}: ${craft.craft}`).toBeGreaterThanOrEqual(3);
    expect(controls.rows.length, `${slug} says what the maker controls`).toBeGreaterThanOrEqual(4);
    expect(faults.rows.length, `${slug} says what goes wrong`).toBeGreaterThanOrEqual(3);
    expect(found.lines.length, `${slug} says how it is known`).toBeGreaterThanOrEqual(3);
    expect((differ?.questions.length ?? 0) + (unknown?.lines.length ?? 0), `${slug} says what is not settled`).toBeGreaterThanOrEqual(1);
    expect(related.length, `${slug} leads on`).toBeGreaterThanOrEqual(3);
  }
});

function heldFacts(): HeldFacts {
  const { facts, sources, heldBy } = scienceFixture();
  return { facts, heldBy, titles: new Map(sources.map((source) => [source.id, source.title])) };
}

test("a fact under a craft's name is held on that craft, and names it or comes from a work about it", () => {
  const held = heldFacts();
  for (const idea of SCIENCE_IDEAS) expect(strayCraftClaims(idea, held), idea.slug).toEqual([]);
});

test("a handbook's general fact set under a craft's name is reported", () => {
  const held = heldFacts();
  const firing = SCIENCE_IDEAS.find((idea) => idea.slug === "fire-turns-clay-to-pottery")!;
  const temper = "74a88adb-10f0-46a1-9a62-6cc48f9c70c5";
  const faults = { title: "Faults", rows: [ofCraft("Nizamabad-Black-Pottery", "Temper", "Too much.", temper)] };
  expect(strayCraftClaims({ ...firing, depth: { ...firing.depth!, faults } }, held)).toEqual([{ craft: "Nizamabad-Black-Pottery", claim: temper }]);
  expect(strayCraftClaims(firing, { ...held, heldBy: {} }).length).toBeGreaterThan(0);
});

test("every idea is in one group of the index, and every craft leads to its ideas", () => {
  const grouped = IDEA_GROUPS.flatMap((group) => group.ideas);
  expect(new Set(grouped).size).toBe(grouped.length);
  expect(SCIENCE_IDEAS.map((idea) => idea.slug).filter((slug) => !grouped.includes(slug))).toEqual([]);
  const card = ideaCard(ideaView(IDEA, read(ALL), KNOWN)!, IDEA.question);
  expect(card.sources.map((source) => source.id)).toEqual(["source-a1", "source-a2"]);
  expect(ideasByCraft([card, { ...card, slug: "cold", title: "Cold", crafts: [card.crafts[0]] }]).map((craft) => [craft.name, craft.ideas.map((idea) => idea.title)])).toEqual([
    ["Craft A", ["Heat", "Cold"]],
    ["Craft B", ["Heat"]],
    ["Craft C", ["Heat"]],
    ["Craft D", ["Heat"]]
  ]);
});

test("no picture opens two cards of the index", () => {
  const covers = SCIENCE_IDEAS.flatMap((idea) => [...new Set(idea.changes[0].lanes[0].states.flatMap((state) => state.picture?.src ?? []))]);
  expect(covers.filter((src, at) => covers.indexOf(src) !== at)).toEqual([]);
});

const COUNT_WORDS: Readonly<Record<number, string>> = { 3: "Three", 4: "Four", 5: "Five", 12: "Twelve" };

test("an idea leads only to other ideas on the site, and the index counts what it lists", () => {
  const slugs = SCIENCE_IDEAS.map((idea) => idea.slug);
  for (const { slug, depth } of SCIENCE_IDEAS) for (const other of depth?.related ?? []) expect(slugs.filter((one) => one !== slug), `${slug} leads to ${other.slug}`).toContain(other.slug);
  for (const { key, says, ideas } of IDEA_GROUPS) expect(says.startsWith(`${COUNT_WORDS[ideas.length]} ideas`), key).toBe(true);
});

test("the facts of an idea are asked for by id", () => {
  expect(SCIENCE_FACTS_PATH(["x", "y"])).toBe("/science/facts?id=x&id=y");
});

test("choosing two crafts shows those two, and a third choice replaces the oldest", () => {
  const crafts = [{ slug: "A" }, { slug: "B" }, { slug: "C" }];
  expect(chosenCrafts("A,Z,A,C", crafts)).toEqual(["A", "C"]);
  expect(chosenCrafts(null, crafts)).toEqual([]);
  expect(toggledChoice(["A", "B"], "C")).toEqual(["B", "C"]);
  expect(toggledChoice(["A", "B"], "A")).toEqual(["B"]);
  expect(shownCrafts(crafts, ["A"])).toEqual(crafts);
  expect(shownCrafts(crafts, ["C", "A"])).toEqual([{ slug: "A" }, { slug: "C" }]);
  expect(choiceStatus(["Kutch Ajrakh"], 4)).toBe("Kutch Ajrakh chosen. Choose one more.");
  expect(choiceStatus([], 4)).toBe("Showing all 4 crafts");
  expect([...phoneCrafts(crafts, [])]).toEqual(["A", "B"]);
  expect([...phoneCrafts(crafts, ["C"])]).toEqual(["C", "A"]);
});

test("the answer the backend writes is the one the pages read", () => {
  const golden = JSON.parse(readFileSync(join(__dirname, "..", "..", "shared", "science.view.golden.json"), "utf8"));
  expect(parseShape(scienceFactsShape, golden, "refuse")).toEqual(golden);
});

test("a signed-out reader may open the science pages", () => {
  expect(isReadingRoute("/science")).toBe(true);
  expect(isReadingRoute("/science/air-turns-the-dye-blue")).toBe(true);
});
