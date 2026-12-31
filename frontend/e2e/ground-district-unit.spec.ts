import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MarkPanelBody } from "@/components/map/MarkPanel";
import { DISTRICT_KIND, placeMapMarks } from "@/components/map/PlaceMarkers";
import { groundValueCount } from "@/components/map/place-context/GroundCredits";
import { FROM_MIDDLE, LARGE_LAKES, LARGE_RIVERS, OF_DISTRICT } from "@/components/map/place-context/GroundFacts";
import { DISTRICT_LABEL, GroundFigure, mapPins, PLACED_LABEL } from "@/components/map/place-context/GroundFigure";
import { MIDDLE_LABEL } from "@/components/map/place-context/GroundLegend";
import { PlaceGroundView } from "@/components/map/place-context/PlaceGroundPanel";
import { WhyHereView } from "@/components/monograph/kinds/place/WhyHereView";
import { parseWhyHereSpec, WHY_HERE_KIND, type CraftGround, type DistrictOutline, type GroundPlace, type MapPlaceGround } from "@/lib/placeGround";
import { entrySpot, groundDek, groundEntries, groundTitle, outlineRings, placedGroups, reachText, rolesText } from "@/lib/placeGroundEntries";
import { elevationText, km, materialSentence, readingScope, readingValue } from "@/lib/placeGroundView";
import { outlinesOf, withGroundOutlines, type RegisterShape } from "@/lib/server/groundOutlines";
import type { MonographDocument } from "@/lib/monographDocument";

const ROOT = join(__dirname, "..", "..");
const SPEC = JSON.parse(readFileSync(join(ROOT, "backend", "app", "data", "monographs", "Kutch-Ajrakh", "specs", "kutch-ajrakh__geography__why-here.json"), "utf8")) as Record<string, unknown>;
const REGISTER = (JSON.parse(readFileSync(join(ROOT, "frontend", "public", "boundaries", "district-shapes.json"), "utf8")) as { districts: RegisterShape[] }).districts;
const GROUND = (parseWhyHereSpec(SPEC) as { ground: CraftGround }).ground;
const OUTLINES = outlinesOf(GROUND.places, REGISTER);
const [AJRAKHPUR, BARMER, DHAMADKA, KHAVDA] = GROUND.places;
const HEAD = { label: "kutch-ajrakh/geography/why-here", kind: WHY_HERE_KIND };
const DEPOSIT = { depId: 1, name: "Test site", longitude: 69.8, latitude: 23.4, classIndex: 0, status: "Occurrence", commodities: "Bentonite", nearestKm: 7, matched: false };
const MOVED = { longitude: 69.7, latitude: 23.2 };

function pointed(place: GroundPlace): GroundPlace {
  const river = place.ground.river ? { ...place.ground.river, distanceKm: 3.3 } : null;
  return { ...place, ...MOVED, precision: "POINT", ground: { ...place.ground, river } };
}

function drawn(ground: CraftGround, outlines: readonly DistrictOutline[] = OUTLINES): string {
  return renderToStaticMarkup(createElement(GroundFigure, { ground, outlines }));
}

function words(html: string): string {
  return html.replace(/<(svg|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
}

function cards(html: string): string[] {
  return html.split(/(?=<article )/).slice(1).map((card) => words(card.split("</article>")[0]));
}

function count(html: string, mark: string): number {
  return html.split(`data-testid="${mark}"`).length - 1;
}

test("places known by their district are one entry per district, and none is lost", () => {
  const entries = groundEntries(GROUND.places);
  expect(entries.map((entry) => [entry.name, entry.places.map((place) => place.name)])).toEqual([
    ["Kachchh district", ["Ajrakhpur", "Dhamadka", "Khavda"]],
    ["Barmer district", ["Barmer"]]
  ]);
  expect(entries.flatMap((entry) => entry.places)).toHaveLength(GROUND.places.length);
  expect(new Set(entries.flatMap((entry) => entry.places))).toEqual(new Set(GROUND.places));
  expect(entries.map(entrySpot)).toEqual(["the middle of Kachchh district", "the middle of Barmer district"]);
});

test("no two entries share a point and all values, whatever mix of places the craft has", () => {
  for (const places of [GROUND.places, [...GROUND.places, ...GROUND.places.map((place) => ({ ...place, key: `${place.key}-b`, name: `${place.name} b` }))], [pointed(AJRAKHPUR), BARMER, DHAMADKA, KHAVDA]]) {
    const seen = groundEntries(places).map((entry) => JSON.stringify([entry.longitude, entry.latitude, entry.ground, entry.materials]));
    expect(new Set(seen).size).toBe(seen.length);
  }
});

test("values that differ are never folded together, and a district of the same name in another state stays its own", () => {
  const other = { ...DHAMADKA, ground: { ...DHAMADKA.ground, elevation: { lowM: 1000, highM: 2000 } } };
  expect(groundEntries([AJRAKHPUR, other]).map((entry) => entry.places.length)).toEqual([1, 1]);
  expect(groundEntries([AJRAKHPUR, { ...DHAMADKA, state: "Elsewhere" }])).toHaveLength(2);
});

test("a place leaves its district's entry by itself as soon as it has a point of its own", () => {
  const entries = groundEntries([pointed(AJRAKHPUR), BARMER, DHAMADKA, KHAVDA]);
  expect(entries.map((entry) => [entry.name, entry.middle, entry.places.map((place) => place.name)])).toEqual([
    ["Ajrakhpur", false, ["Ajrakhpur"]],
    ["Barmer district", true, ["Barmer"]],
    ["Kachchh district", true, ["Dhamadka", "Khavda"]]
  ]);
  const html = drawn({ ...GROUND, deposits: [DEPOSIT], places: [pointed(AJRAKHPUR), BARMER, DHAMADKA, KHAVDA] });
  expect([count(html, "ground-pin"), count(html, "ground-middle")]).toEqual([1, 2]);
  const [own, , district] = cards(html);
  expect(own).toContain("3.3 km");
  expect(own).not.toContain(FROM_MIDDLE);
  expect(own).toContain("Mean over the district");
  expect(district).toContain(FROM_MIDDLE);
  expect(district).not.toContain("Ajrakhpur");
  for (const text of [PLACED_LABEL, DISTRICT_LABEL, MIDDLE_LABEL, "Place or district", "Nearest place or middle of a district, km"]) expect(words(html)).toContain(text);
  const all = groundEntries(GROUND.places.map((place, at) => ({ ...pointed(place), longitude: 69 + at })));
  expect(all.map((entry) => [entry.name, entry.middle])).toEqual(GROUND.places.map((place) => [place.name, false]));
});

test("a place that bears its district's name is listed inside the district", () => {
  const [kachchh, barmer] = cards(drawn(GROUND));
  expect(kachchh).toContain("Kachchh district");
  expect(barmer).toMatch(/Barmer district .*Rajasthan .*\bBarmer Practised/);
  const twin = groundEntries([{ ...DHAMADKA, name: "Kachchh" }, KHAVDA])[0];
  expect(placedGroups(twin.places).flatMap((group) => group.names)).toEqual(["Kachchh", "Khavda"]);
});

test("a town listed under two names is shown once with both its roles and both its sources", () => {
  const plain = { ...DHAMADKA, name: "Machilipatnam" };
  const fuller = { ...KHAVDA, name: "Machilipatnam (Masulipatnam)" };
  const places = [AJRAKHPUR, plain, fuller];
  const [entry] = groundEntries(places);
  expect(entry.places).toEqual(places);
  const town = placedGroups(places).find((group) => group.names.includes(fuller.name));
  expect(town?.names).toEqual([fuller.name]);
  expect(town?.records).toEqual([plain, fuller].map((place) => ({ roles: rolesText(place), sourceId: place.sourceId })));
  expect(groundTitle(places, [entry])).toBe("Ajrakhpur and Machilipatnam (Masulipatnam), in Kachchh district");
  expect(groundDek(50, [entry])).toContain("The 2 places are known here");
  const [card] = cards(drawn({ ...GROUND, places }));
  for (const place of [plain, fuller]) expect(card).toContain(GROUND.sources.find((source) => source.id === place.sourceId)?.title);
  const own = groundEntries([pointed(plain), { ...pointed(fuller), ground: pointed(plain).ground }]);
  expect(own.map((found) => [found.name, found.places.length])).toEqual([[fuller.name, 2]]);
  expect(placedGroups([plain, plain]).map((group) => group.records.length)).toEqual([1]);
  const apart = [{ ...plain, name: "Bhainskot (Malla)" }, { ...fuller, name: "Bhainskot (Talla)" }];
  expect(placedGroups(apart).flatMap((group) => group.names)).toEqual(["Bhainskot (Malla)", "Bhainskot (Talla)"]);
  expect(placedGroups([plain, { ...fuller, district: "Elsewhere" }]).flatMap((group) => group.names)).toEqual([plain.name, fuller.name]);
});

test("every name, role, source and value of the data stands in the figure", () => {
  const html = drawn(GROUND);
  const text = words(html);
  const entries = groundEntries(GROUND.places);
  const found = cards(html);
  entries.forEach((entry, at) => {
    for (const place of entry.places) {
      expect(found[at]).toContain(place.name);
      expect(found[at]).toContain(rolesText(place));
      expect(found[at]).toContain(GROUND.sources.find((source) => source.id === place.sourceId)?.title ?? "no source");
      expect(found[at]).toContain(elevationText(place.ground.elevation));
      for (const water of [place.ground.river, place.ground.lake]) if (water) expect(found[at]).toContain(km(water.distanceKm));
      for (const reading of place.ground.readings) expect(found[at]).toContain(readingValue(reading));
      for (const match of place.materials) expect(found[at]).toContain(materialSentence(match, GROUND.radiusKm, entrySpot(entry)));
    }
    expect([found[at].split(FROM_MIDDLE).length, found[at].split(OF_DISTRICT).length]).toEqual([2, 2]);
  });
  expect(placedGroups(entries[0].places).map((group) => [group.names, group.records.map((record) => record.roles)])).toEqual(entries[0].places.map((place) => [[place.name], [rolesText(place)]]));
  expect(text).toContain(`All ${groundValueCount(GROUND, entries)} values`);
  expect(words(drawn({ ...GROUND, places: [BARMER] }))).toContain("The values in a table");
});

test("the water is named as the large water it is, since the source leaves smaller rivers and lakes out", () => {
  const text = words(drawn(GROUND));
  for (const said of ["Nearest large river", "Nearest large lake or reservoir", LARGE_RIVERS, LARGE_LAKES, "Large river, km", "Large lake, km"]) expect(text).toContain(said);
  expect(text).not.toMatch(/Nearest (river|lake)/);
});

test("the title and the dek count places and districts", () => {
  const entries = groundEntries(GROUND.places);
  expect(groundTitle(GROUND.places, entries)).toBe("Ajrakhpur, Barmer and 2 more places, in 2 districts");
  expect(groundDek(50, entries)).toBe(
    "Relief in elevation bands, large rivers and lakes, and every mineral deposit on record within 50 km of the middle of each of the 2 districts where the craft is practised. The 4 places are known here by the district only, not by points of their own."
  );
  const one = [AJRAKHPUR, DHAMADKA, KHAVDA];
  expect(groundTitle(one, groundEntries(one))).toBe("Ajrakhpur, Dhamadka and Khavda, in Kachchh district");
  expect(groundTitle([BARMER], groundEntries([BARMER]))).toBe("Barmer, in Barmer district");
  expect(groundDek(50, groundEntries([BARMER]))).toContain("the middle of the district where the craft is practised. The place is known here by the district only, not by a point of its own.");
  const mixed = [pointed(AJRAKHPUR), BARMER, DHAMADKA, KHAVDA];
  expect(groundTitle(mixed, groundEntries(mixed))).toBe("Ajrakhpur, Barmer and 2 more places");
  expect(groundDek(50, groundEntries(mixed))).toContain("1 place has a point of its own; 3 places in 2 districts are known here by the district only.");
  const points = [pointed(AJRAKHPUR), { ...pointed(DHAMADKA), longitude: 70 }];
  expect(groundTitle(points, groundEntries(points))).toBe("Ajrakhpur and Dhamadka");
  expect(groundDek(50, groundEntries(points))).toBe("Relief in elevation bands, large rivers and lakes, and every mineral deposit on record within 50 km of each of the 2 places where the craft is practised.");
  expect([reachText(50, entries), reachText(50, groundEntries(one)), reachText(50, groundEntries(mixed)), reachText(50, groundEntries(points))]).toEqual([
    "50 km around the middle of each district",
    "50 km around the middle of the district",
    "50 km around each place, or the middle of its district",
    "50 km around each place"
  ]);
});

test("the map draws the district from the register, with a cross at its middle and no village's dot", () => {
  expect(OUTLINES).toHaveLength(2);
  const entries = groundEntries(GROUND.places);
  for (const entry of entries) expect(outlineRings(entry, OUTLINES).length).toBeGreaterThan(0);
  expect(outlineRings(groundEntries([pointed(AJRAKHPUR)])[0], OUTLINES)).toEqual([]);
  expect(mapPins(entries, OUTLINES).map((pin) => pin.label)).toEqual(["1", "2"]);
  const html = drawn(GROUND);
  expect([count(html, "ground-pin"), count(html, "ground-middle"), count(html, "ground-districts")]).toEqual([0, 2, 1]);
  const text = words(html);
  expect(text).toContain(DISTRICT_LABEL);
  expect(text).not.toContain(PLACED_LABEL);
  expect(html).toContain("<desc");
  expect(/<desc[^>]*>([^<]*)</.exec(html)?.[1]).toBe(groundDek(GROUND.radiusKm, entries));
});

test("a district whose outline did not come has a hatched square, still no dot", () => {
  const html = drawn(GROUND, []);
  expect([count(html, "ground-pin"), count(html, "ground-middle"), count(html, "ground-districts")]).toEqual([0, 2, 1]);
  expect(html).toMatch(/d="M[\d.-]+ [\d.-]+h18v18h-18ZM[\d.-]+ [\d.-]+h18v18h-18Z"/);
});

test("the tables name the districts, the places in them and what each figure is measured from", () => {
  const html = drawn({ ...GROUND, deposits: [DEPOSIT] });
  for (const text of ["The ground at the middle of each district, measured from", "Places in it", "Ajrakhpur, Dhamadka, Khavda", ">District<"]) expect(html).toContain(text);
  expect(html).toContain("Mineral deposits within 50 km of the middle of a district");
  expect(html).not.toContain("Nearest place, km");
});

test("a reading says what it was taken over by its stat, and an unknown stat says nothing", () => {
  expect(readingScope({ stat: "DISTRICT_MEAN", unit: "%" })).toBe("Mean over the district");
  expect(readingScope({ stat: "SHARE", unit: "fraction" })).toBe("Share of the district’s mapped area");
  expect(readingScope({ stat: "NORMAL", unit: "mm/year" })).toBe("Climate normal of the district");
  expect(readingScope({ stat: "SHARE", unit: "fraction of land" })).toBeNull();
  expect(readingScope({ stat: "SOMETHING", unit: "%" })).toBeNull();
});

test("more than four districts rest folded on the screen and stand whole in print", () => {
  const places = REGISTER.slice(0, 6).map((shape, at): GroundPlace => ({ ...BARMER, key: `d${at}`, name: `Village ${at}`, district: `District ${at}`, longitude: shape.centroid[0], latitude: shape.centroid[1] }));
  const html = drawn({ ...GROUND, places }, []);
  expect(words(html)).toContain("Show all 6 districts");
  expect(html.match(/<article class="hidden min-w-0 gap-3 print:grid"/g)).toHaveLength(2);
  for (const place of places) expect(cards(html).join(" ")).toContain(place.name);
});

test("the server sends only the outlines a figure needs, and a page without the figure is left as it was", async () => {
  const document = { content: { components: [HEAD] }, specs: { [HEAD.label]: { ...SPEC, outlines: "stale" } } } as unknown as MonographDocument;
  const spec = (await withGroundOutlines(document)).specs[HEAD.label];
  expect(spec.outlines).toEqual(OUTLINES);
  expect({ ...spec, outlines: undefined }).toEqual({ ...SPEC, outlines: undefined });
  expect(JSON.stringify(OUTLINES).length).toBeLessThan(6_000);
  expect(parseWhyHereSpec(spec)?.outlines).toEqual(OUTLINES);
  expect(parseWhyHereSpec({ ...SPEC, outlines: [{ ...OUTLINES[0], rings: ['"/><script>'] }] })).toBeNull();
  const plain = { content: { components: [] }, specs: {} } as unknown as MonographDocument;
  expect(await withGroundOutlines(plain)).toBe(plain);
  const props = { component: { ...HEAD, chapter: "why", anchor: "#c", title: "T", description: "D", field: "GEOGRAPHY", fields: [], subjects: [] }, spec, unitRefs: [], renderUnit: () => null, renderComponent: () => null };
  expect(renderToStaticMarkup(createElement(() => WhyHereView(props)))).not.toContain("h18v18");
});

test("the map's panel says the ground was measured from the middle, and its mark names the district and its places", () => {
  const ground: MapPlaceGround = { schemaVersion: 1, district: "Kachchh", precision: "DISTRICT", longitude: 69.843, latitude: 23.464, radiusKm: 50, ground: AJRAKHPUR.ground, classes: GROUND.classes, layers: GROUND.layers, datasets: GROUND.datasets };
  const panel = renderToStaticMarkup(createElement(PlaceGroundView, { ground, headingId: "g" }));
  expect(panel).toContain(FROM_MIDDLE);
  expect(renderToStaticMarkup(createElement(PlaceGroundView, { ground: { ...ground, precision: "POINT" }, headingId: "g" }))).not.toContain(FROM_MIDDLE);
  const marker = { key: "district-449", name: "Kachchh", longitude: 69.843, latitude: 23.464, total: 1, family: null, href: "/crafts", crafts: [], places: ["Ajrakhpur", "Dhamadka"] };
  const [mark] = placeMapMarks([marker], 1);
  expect([mark.name, mark.kind]).toEqual(["Kachchh district", DISTRICT_KIND]);
  const body = renderToStaticMarkup(createElement(MarkPanelBody, { mark: { ...mark, place: undefined }, headingId: "h", onClose: () => undefined }));
  expect(words(body)).toContain("Marked at the middle of the district, for Ajrakhpur and Dhamadka");
});
