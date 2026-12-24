import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { nearBlocksLoaded } from "../components/answer/nearBlock";
import { KitFigure } from "../components/artkit/KitFigure";
import { kitIds, paint, partIds } from "../components/artkit/kitIds";
import { KitPartArt } from "../components/artkit/KitPartArt";
import { COMPONENT_VIEWS } from "../components/monograph/componentViews";
import { ART_KIT, depictedToken, KIT_MATERIALS, KIT_PART_NAMES, kitMaterial, statedColour } from "../lib/artKit";
import { kitSheetLayouts } from "../lib/artKitSheet";
import { declaredForm } from "../lib/componentSpecsTimelineMap";
import { kitDiagramShape, movingPart, type KitDiagramSpec, type KitPart } from "../lib/componentSpecsKit";
import type { ComponentView } from "../lib/componentViewContract";
import { parseKindFixtures } from "../lib/kindFixtures";
import { appDrawn } from "../lib/monographScopes";
import { parseShape, ShapeError } from "../lib/shape";

import { FRONTEND } from "./moduleGraph";

test.beforeAll(() => nearBlocksLoaded());
import { primitivesPage } from "./primitivesPage";

const SHARED = join(FRONTEND, "..", "shared");
const BACKEND_DATA = join(FRONTEND, "..", "backend", "app", "data");
const GOLDEN = JSON.parse(readFileSync(join(SHARED, "art-kit.golden.json"), "utf8")) as unknown;
const KIT_CSS = readFileSync(join(FRONTEND, "components", "artkit", "artkit.css"), "utf8");
const [BIDRIWARE] = parseKindFixtures({ fixtures: [JSON.parse(readFileSync(join(BACKEND_DATA, "kind_fixtures", "diagram_kit.json"), "utf8"))] });
const BOREWELL = JSON.parse(readFileSync(join(BACKEND_DATA, "monographs", "Kutch-Ajrakh", "specs", "kutch-ajrakh__geology__ajrakhpur-borewell-depth.json"), "utf8")) as Record<string, unknown>;
const LAYOUTS = kitSheetLayouts();

function viewed(spec: Record<string, unknown>, label = BIDRIWARE.label): string {
  const view = COMPONENT_VIEWS.diagram as ComponentView;
  const component = { label, chapter: "k1", anchor: "#k", kind: "diagram", title: BIDRIWARE.title, description: BIDRIWARE.description, field: BIDRIWARE.field, fields: [], subjects: [] };
  const text = (ref: string) => BIDRIWARE.units[ref]?.text ?? "";
  return renderToStaticMarkup(createElement(() => view({ component, spec, unitRefs: Object.keys(BIDRIWARE.units), renderUnit: text, unitText: text, renderComponent: () => null })));
}

function figure(spec: KitDiagramSpec, texts: Readonly<Record<string, string>>, label: string): string {
  return renderToStaticMarkup(createElement(KitFigure, { spec, label, renderUnit: (ref: string) => texts[ref] ?? "", unitText: (ref: string) => texts[ref] ?? "" }));
}

function partArt(part: KitPart, key: string): string {
  const ids = kitIds(`unit/${key}`);
  return renderToStaticMarkup(createElement("svg", { viewBox: "0 0 120 120" }, createElement(KitPartArt, { part, ids: partIds(ids, key) })));
}

function kitPage(body: string, attributes = ""): string {
  return primitivesPage(`<style>${KIT_CSS}</style><main style="padding-inline:16px">${body}</main>`, attributes);
}

test("the web's kit is the shared golden the backend reads", () => {
  expect(JSON.parse(JSON.stringify(ART_KIT))).toEqual(GOLDEN);
  expect(KIT_PART_NAMES).toEqual(["cloth", "block", "bath", "paste", "heat", "water", "tool", "section", "piece", "species"]);
  expect(KIT_MATERIALS).toHaveLength(41);
  expect(depictedToken("--dye-bidri-white")).toBe(true);
  expect(depictedToken("--dip-4")).toBe(true);
  expect(depictedToken("--dye-ultramarine")).toBe(false);
  expect(depictedToken("--ink-1")).toBe(false);
});

test("a composed diagram is the site's own drawing and Kutch Ajrakh's authored diagram keeps its view", () => {
  expect(declaredForm("diagram", BIDRIWARE.spec)).toBe(true);
  expect(appDrawn("diagram", BIDRIWARE.spec)).toBe(true);
  expect(declaredForm("diagram", BOREWELL)).toBe(false);
  expect(appDrawn("diagram", BOREWELL)).toBe(false);
  const authored = viewed(BOREWELL, "kutch-ajrakh/geology/ajrakhpur-borewell-depth");
  expect(authored).toContain('class="well-svg kv-well"');
  expect(authored).not.toContain('data-testid="kit-diagram"');
});

test("the Bidriware fixture draws its three panels, every part's cited label and one Play", () => {
  const spec = parseShape(kitDiagramShape, BIDRIWARE.spec);
  expect(spec.panels.map((panel) => movingPart(panel))).toEqual([null, 0, null]);
  const html = viewed(BIDRIWARE.spec);
  expect(html).toContain('data-testid="kit-diagram"');
  expect(html.match(/data-kit-panel="/g)).toHaveLength(3);
  expect(html.match(/data-kit-move="1"/g)).toHaveLength(1);
  for (const ref of ["u0002", "u0006", "u0010", "u0014"]) expect(html).toContain(BIDRIWARE.units[ref].text);
  expect(html.match(/>Play</g)).toHaveLength(1);
  expect(html).toContain('role="status" aria-live="polite"></p>');
  expect(html).not.toContain("data-playing");
  expect(html).not.toContain('aria-current="step"');
  expect(html).toContain('data-kit-swatch="--dye-bidri-silver"');
});

test("the shape refuses a spec off the kit, and takes earth only as a layer", () => {
  const panel = (part: Record<string, unknown>) => ({ head: { title: "u0001" }, layout: "steps", alt: "u0002", panels: [{ label: "u0003", parts: [part] }, { label: "u0004", parts: [part] }] });
  expect(() => parseShape(kitDiagramShape, panel({ part: "cloth", form: "swatch", material: "--ink-1", label: "u0005" }))).toThrow(ShapeError);
  expect(() => parseShape(kitDiagramShape, panel({ part: "loom", label: "u0005" }))).toThrow(ShapeError);
  expect(() => parseShape(kitDiagramShape, panel({ part: "cloth", form: "swatch", material: "earth", label: "u0005" }))).toThrow(ShapeError);
  const layers = [{ material: "earth", label: "u0006" }, { material: "--dye-mud", label: "u0007" }];
  expect(parseShape(kitDiagramShape, panel({ part: "section", layers, label: "u0005" })).panels).toHaveLength(2);
});

test("a part takes a material's stated colour written #RRGGBB and paints it as given, textured and edged in ink", () => {
  expect(ART_KIT.statedColour).toBe("^#[0-9A-Fa-f]{6}$");
  for (const colour of ["#8E5E4A", "#1c2cb0"]) expect(statedColour(colour) && kitMaterial(colour), colour).toBe(true);
  for (const wrong of ["#8E5E4", "#8E5E4AFF", "red", "var(--ink-1)", "--dye-ultramarine"]) expect(kitMaterial(wrong), wrong).toBe(false);
  expect(kitMaterial("--dye-river-soil")).toBe(true);
  expect(paint("#8E5E4A")).toBe("#8E5E4A");
  expect(paint("--dye-kut")).toBe("var(--dye-kut)");
  const piece: KitPart = { part: "piece", shape: "lump", material: "#8E5E4A", label: "u0005" };
  const steps = (part: Record<string, unknown>) => ({ head: { title: "u0001" }, layout: "steps", alt: "u0002", panels: [{ label: "u0003", parts: [part] }, { label: "u0004", parts: [part] }] });
  expect(parseShape(kitDiagramShape, steps(piece)).panels[0].parts[0]).toEqual(piece);
  expect(() => parseShape(kitDiagramShape, steps({ ...piece, material: "#8E5E4" }))).toThrow(ShapeError);
  const svg = partArt(piece, "piece-stated");
  expect(svg).toContain('fill="#8E5E4A"');
  expect(svg).not.toContain("var(#8E5E4A)");
  expect(svg).toMatch(/url\(#kit-unit-[\w-]+-(weave|ripple|strata|grain|speckle)\)/);
  expect(svg).toContain('stroke="var(--ink-1)"');
});

test("motion rests on the finished state, plays on the moving part only, and never under either switch", async ({ page }) => {
  const sequence = LAYOUTS.find((layout) => layout.key === "sequence")!;
  const dried: KitDiagramSpec = { head: { title: "u0001" }, layout: "before_after", alt: "u0007", panels: [{ label: "u0002", parts: [{ part: "cloth", form: "swatch", material: "--dye-cloth", label: "u0005" }] }, { label: "u0003", via: "u0006", motion: "dry", parts: [{ part: "paste", form: "spread", material: "--dye-mud-wet", dried: "--dye-mud", label: "u0005" }] }] };
  const body = figure(sequence.spec, sequence.texts, "unit/motion") + figure(dried, sequence.texts, "unit/dried");
  const state = () =>
    page.evaluate(() => {
      const [dip, dry] = [...document.querySelectorAll("[data-kit-move]")];
      return { dip: [getComputedStyle(dip).clipPath, getComputedStyle(dip).animationName], dry: [getComputedStyle(dry).clipPath, getComputedStyle(dry).animationName] };
    });
  const play = () => page.evaluate(() => document.querySelectorAll("[data-kit-move]").forEach((node) => node.setAttribute("data-playing", "")));
  await page.setContent(kitPage(body));
  expect(await state()).toEqual({ dip: ["inset(0px)", "none"], dry: ["inset(100% 0px 0px)", "none"] });
  await play();
  const playing = await state();
  expect([playing.dip[1], playing.dry[1]]).toEqual(["kv-dip", "kv-oxidise"]);
  await page.setContent(kitPage(body, 'data-reduced-motion="true"'));
  await play();
  expect((await state()).dip[1]).toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setContent(kitPage(body));
  await play();
  expect((await state()).dry[1]).toBe("none");
});
