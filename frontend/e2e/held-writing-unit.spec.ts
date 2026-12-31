import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { VoiceItem } from "@/components/craft/ArtisanWords";
import { FieldTranscriptView } from "@/components/voices/FieldTranscriptView";
import type { FieldTranscript, PageVoice } from "@/lib/fieldVoicesContract";
import { shownWords } from "@/lib/heldWriting";

import { RECORDING, SOURCE, VOICE } from "./fieldVoicesFixture";

const SIGNS = "º".repeat(100);
const LINE = { id: "l1", position: 0, speakerKey: "s1", locator: "0:06", language: "or", text: SIGNS, english: "The machinery that they use.", englishSource: "MACHINE", quotable: true } as const;
const TRANSCRIPT: FieldTranscript = {
  schemaVersion: 1,
  id: RECORDING,
  origin: "FIELD_REPOSITORY",
  publisher: "Field Repository",
  title: "An interview",
  mediaType: "AUDIO",
  recordedAt: "2026-03-14T09:00:00Z",
  durationMs: null,
  crafts: [],
  workshop: null,
  context: [],
  stage: null,
  speakers: [{ key: "s1", label: "Asha Demo", role: "ARTISAN" }],
  lines: [LINE, { ...LINE, id: "l2", position: 1, text: "અમે ફટકડીને આમલીના બીજ સાથે વાટીએ છીએ." }],
  english: SIGNS,
  englishSource: "MACHINE",
  sourceId: SOURCE,
  citation: "Asha Demo, interview"
};

const item = (voice: Partial<PageVoice>) => renderToStaticMarkup(createElement(VoiceItem, { voice: { ...VOICE, ...voice } }));

test("words are left out only when no letter and no number remains beside long runs of one sign", () => {
  for (const text of [SIGNS, `${SIGNS} … ${SIGNS}`, "… … …", "???", "", "--------", "\uFFFD".repeat(20)]) expect(shownWords(text)).toBeNull();
});

test("short answers, numbers and words of any script are shown as they stand", () => {
  for (const text of ["Hmm", "aaa", "1985", "ହଁ", "हाँ हाँ हाँ हाँ", "अ", VOICE.quote, "[unclear] The machinery", "ajrakh", "100000", "10000000", "haaaaaaaa"]) expect(shownWords(text)).toBe(text);
});

test("a long run of one sign inside a person's words is shown as unclear and the words around it stay", () => {
  expect(shownWords(`${SIGNS} Machinery ଜିନିଷ ଗୁଡାକ`)).toBe("[unclear] Machinery ଜିନିଷ ଗୁଡାକ");
  expect(shownWords(`${SIGNS} ok`)).toBe("[unclear] ok");
  expect(shownWords(null)).toBeNull();
  for (const text of [VOICE.quote, "হ্যাঁ আআআ platform", "1200°C ...................."]) expect(shownWords(text)).toBe(text);
  const html = item({ quote: `${SIGNS} Machinery ଜିନିଷ` });
  expect(html).not.toContain("ºº");
  expect(html).toContain("“[unclear] Machinery ଜିନିଷ”");
});

test("a quotation without writing is left out, its English, its speaker and its interview stay", () => {
  const html = item({ quote: SIGNS });
  expect(html).not.toContain("ºº");
  expect(html).toContain(VOICE.english);
  expect(html).toContain(VOICE.citation);
  expect(html).toContain("Read the full interview");
  const nothing = item({ quote: SIGNS, english: SIGNS });
  expect(nothing).not.toContain("ºº");
  expect(nothing).not.toContain("<blockquote");
  expect(nothing).toContain(VOICE.citation);
});

test("a transcript leaves out a line's signs and keeps its speaker, its English and every other line", () => {
  const html = renderToStaticMarkup(createElement(FieldTranscriptView, { transcript: TRANSCRIPT }));
  expect(html).not.toContain("ºº");
  expect(html.split("The machinery that they use.").length - 1).toBe(2);
  expect(html).toContain("ફટકડીને");
  expect(html.split("Asha Demo</span>").length - 1).toBe(2);
  expect(html).not.toContain("In English");
});
