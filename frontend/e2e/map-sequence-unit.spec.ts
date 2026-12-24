import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MapSequence } from "@/components/monograph/kinds/general/MapSequence";
import { sequenceRest } from "@/components/monograph/kinds/general/useMapSequence";
import type { MapStepSpec } from "@/lib/componentSpecsMapLayer";

import { attribute } from "./explainerRender";

const STEPS: MapStepSpec[] = [
  { text: "u0011", places: [0], routes: [], rings: [], districts: false },
  { text: "u0012", places: [1], routes: [0], rings: [], districts: false },
  { text: "u0013", places: [2], routes: [], rings: [0], districts: false },
  { text: "u0014", places: [3], routes: [], rings: [], districts: true }
];

function drawn(at: number, playing: boolean): string {
  return renderToStaticMarkup(createElement(MapSequence, { steps: STEPS, play: { at, playing, choose: () => undefined, toggle: () => undefined }, renderUnit: (ref: string) => ref }));
}

function playButton(html: string): string {
  return /<button[^>]*data-testid="map-sequence-play"[^>]*>[\s\S]*?<\/button>/.exec(html)?.[0] ?? "";
}

test("a map's sequence rests on its last step, with one Play and the step it shows named", () => {
  const html = drawn(sequenceRest(STEPS.length), false);
  expect(sequenceRest(STEPS.length)).toBe(3);
  expect(sequenceRest(0)).toBe(0);
  expect(attribute(html, "map-step", "aria-pressed")).toEqual(["false", "false", "false", "true"]);
  expect(playButton(html)).toContain("<span>Play</span>");
  expect(html).toMatch(/role="status" aria-live="polite" data-testid="map-sequence-status">Step 4 of 4</);
  expect(attribute(html, "map-sequence", "data-plays")).toEqual(["view"]);
});

test("playing, the sequence reads Pause and says nothing while its steps move", () => {
  const html = drawn(1, true);
  expect(attribute(html, "map-step", "aria-pressed")).toEqual(["false", "true", "false", "false"]);
  expect(playButton(html)).toContain("<span>Pause</span>");
  expect(attribute(html, "map-sequence-status", "aria-live")).toEqual(["off"]);
});
