import { expect, test } from "@playwright/test";

import { decodeRing } from "@/components/map/shapeGeometry";
import { WHOLE_MAP } from "@/components/map/layout";
import { indiaRings, type Polygon } from "@/components/map/indiaGeometry";
import { project } from "@/components/map/projection";
import { trailLandLabels } from "@/lib/server/trailsLand";
import { listedTrails, readTrail, TRAILS_UNAVAILABLE } from "@/lib/trailsServer";
import { GROUND_DATASETS, groundBox, groundFor, groundSteps } from "@/lib/trailsGround";
import { crosses, overlap, placeLabels, type Rect } from "@/lib/trailsLabels";
import { stopKey, trailScene } from "@/lib/trailsScene";
import { cameraBox, frameFor, legPoints, spreadBoxes, spreadSpots, walkFrame, within } from "@/lib/trailsMap";
import { TOWNS } from "@/lib/trailPlaces";
import { TRAILS, type Trail } from "@/lib/trails";
import { MIN_STOPS, kmText, shownKm, straightKm, trailClimate, trailView } from "@/lib/trailsView";
import { climateRows, heatStep, readingText, climateStops, yearFinding } from "@/lib/trailsYear";
import shapes from "@/public/boundaries/district-shapes.json";

import { long, named, reads, withdraw } from "./trailsReads";
import { trailsFixture, type TrailsFixture } from "./trailsSmokeApi";

const printing = named("printing-and-the-rains");
const jaipur = named("jaipur-in-the-sun");

const crafts = (trail: Trail, fixture: TrailsFixture) => trailView(trail, reads(fixture))?.stops.map((stop) => stop.craft.slug) ?? null;

test("every trail holds three to seven stops and no photograph appears twice", () => {
  const photographs = TRAILS.flatMap((trail) => trail.stops.flatMap((stop) => [stop.photo.id, ...(stop.detail ? [stop.detail.id] : [])]));
  expect(new Set(photographs).size).toBe(photographs.length);
  for (const trail of TRAILS) {
    expect(trail.stops.length).toBeGreaterThanOrEqual(MIN_STOPS);
    expect(trail.stops.length).toBeLessThanOrEqual(7);
    expect(trail.stops.map((stop) => stop.craft)).toContain(trail.cover);
  }
});

test("a local trail stays in one district and a trail of ideas changes district at every stop", () => {
  for (const trail of TRAILS) {
    const districts = trail.stops.map((stop) => TOWNS[stop.town].district);
    expect(new Set(districts).size).toBe(trail.kind === "local" ? 1 : trail.stops.length);
  }
});

function inside(longitude: number, latitude: number, ring: readonly (readonly number[])[]): boolean {
  return ring.reduce((odd, [x1, y1], index) => {
    const [x2, y2] = ring[(index + 1) % ring.length];
    return y1 > latitude !== y2 > latitude && longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1 ? !odd : odd;
  }, false);
}

test("every town lies inside the outline of the district it is listed under", () => {
  for (const town of Object.values(TOWNS)) {
    const district = shapes.districts.find((one) => one.lgd === town.district)!;
    const holding = district.rings.filter((ring) => inside(town.longitude, town.latitude, decodeRing(ring)));
    expect(holding.length % 2, town.name).toBe(1);
  }
});

test("a craft keeps its stop when its place has a point of its own instead of its district's", () => {
  const read = reads(trailsFixture());
  const points = read.points.map((point) => (point.key.startsWith("district-") ? { ...point, key: `point-${point.latitude.toFixed(3)},${point.longitude.toFixed(3)}` } : point));
  expect(trailView(long, { ...read, points })?.stops.map((stop) => stop.town)).toEqual(trailView(long, read)?.stops.map((stop) => stop.town));
  expect(trailView(long, { ...read, points: [] })).toBeNull();
});

test("every trail draws every stop with its sentences, its photograph and its climate", () => {
  const fixture = trailsFixture();
  for (const trail of TRAILS) {
    const view = trailView(trail, reads(fixture))!;
    expect(view.stops.map((stop) => stop.craft.slug)).toEqual(trail.stops.map((stop) => stop.craft));
    for (const [index, stop] of view.stops.entries()) {
      expect(stop.see.map((claim) => claim.id)).toEqual(trail.stops[index].see);
      expect(stop.season?.claim.id).toBe(trail.stops[index].season?.claim);
      expect(stop.tell.map((telling) => telling.claims.map((claim) => claim.id))).toEqual(trail.stops[index].tell.map((telling) => telling.claims));
      expect(stop.tell.every((telling) => telling.title !== null)).toBe(true);
      expect(stop.change?.said.map((line) => line.text)).toEqual(trail.stops[index].change?.said.map((line) => line.text));
      expect(stop.picture, `${trail.slug} ${stop.craft.slug}`).not.toBeNull();
      expect(stop.detail === null, `${trail.slug} ${stop.craft.slug} detail`).toBe(!trail.stops[index].detail);
      expect(stop.town).toBe(TOWNS[trail.stops[index].town].name);
      expect(stop.climate).not.toBeNull();
    }
    expect(view.cover).not.toBeNull();
    expect(view.why.map((line) => line.text)).toEqual(trail.why.map((line) => line.text));
    expect(view.asks.map((row) => row.ask)).toEqual(trail.asks.map((row) => row.ask));
    expect(view.leaves.map((line) => line.text)).toEqual(trail.leaves.map((line) => line.text));
  }
});

test("a stop whose sentences are all withdrawn drops by itself and the rest stay in order", () => {
  const fixture = withdraw(trailsFixture(), "Sanganeri-Hand-Block-Printing", jaipur.stops[1].see);
  expect(crafts(long, fixture)).toEqual(["Blue-Pottery-Of-Jaipur", "Bagru-Hand-Block-Print", "Kutch-Ajrakh"]);
});

test("on a trail joined by the rains, a withdrawn season fact takes its stop and here its trail", () => {
  const fixture = withdraw(trailsFixture(), "Kutch-Ajrakh", [printing.stops[0].season!.claim]);
  expect(trailView(printing, reads(fixture))).toBeNull();
});

test("on any other trail, a withdrawn season fact leaves the stop and takes only its season", () => {
  const polished = named("polished-until-it-shines");
  const fixture = withdraw(trailsFixture(), "Mahabalipuram-Stone-Sculpture", [polished.stops[0].season!.claim]);
  const view = trailView(polished, reads(fixture))!;
  expect(view.stops[0].season).toBeNull();
  expect(view.stops).toHaveLength(polished.stops.length);
});

test("a craft that leaves its district on the map drops its stop", () => {
  const fixture = trailsFixture();
  fixture.points = fixture.points.map((point) => (point.key === "district-449" ? { ...point, crafts: [] } : point));
  expect(crafts(long, fixture)).toEqual(jaipur.stops.map((stop) => stop.craft));
});

test("a trail left under three stops is not a trail", () => {
  expect(MIN_STOPS).toBe(3);
  const fixture = trailsFixture();
  delete fixture.pages["Dabu-Hand-Block-Printing"];
  expect(trailView(printing, reads(fixture))).toBeNull();
});

function served(fixture: TrailsFixture, failing: string, status: number) {
  const fetcher = (async (input: RequestInfo | URL) => {
    const path = new URL(String(input)).pathname;
    if (path === failing) return new Response("{}", { status });
    const page = /^\/api\/crafts\/(.+)\/page$/.exec(path);
    const district = /^\/api\/map\/districts\/(\d+)$/.exec(path);
    const body = page ? fixture.pages[page[1]] : district ? fixture.districts[district[1]] : fixture.points;
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { fetcher, env: { API_ORIGIN: "http://127.0.0.1:8000" } };
}

test("a craft page that is gone drops the stop, and a read that fails is not taken for one", async () => {
  const path = "/api/crafts/Sanganeri-Hand-Block-Printing/page";
  const gone = await readTrail(long, served(trailsFixture(), path, 404));
  expect(gone?.stops.map((stop) => stop.craft.slug)).not.toContain("Sanganeri-Hand-Block-Printing");
  expect(gone?.stops).toHaveLength(3);
  await expect(readTrail(long, served(trailsFixture(), path, 500))).rejects.toThrow(TRAILS_UNAVAILABLE);
});

test("a district that cannot be read costs the trail its year and nothing else", async () => {
  const view = await readTrail(jaipur, served(trailsFixture(), "/api/map/districts/102", 500));
  expect(view?.stops.map((stop) => [stop.town, stop.districtName, stop.climate])).toEqual(jaipur.stops.map((stop) => [TOWNS[stop.town].name, "Jaipur", null]));
});

test("the list of crafts on the map must be read", async () => {
  await expect(readTrail(jaipur, served(trailsFixture(), "/api/map/crafts", 500))).rejects.toThrow(TRAILS_UNAVAILABLE);
});

test("the index keeps the trails that read and fails only when none does", async () => {
  const deps = served(trailsFixture(), "/api/crafts/Agra-Marble-Inlay/page", 500);
  const listed = await listedTrails((trail) => readTrail(trail, deps));
  expect(listed.map((view) => view.slug)).toEqual(TRAILS.map((trail) => trail.slug).filter((slug) => slug !== "wheel-and-heat"));
  await expect(listedTrails((trail) => readTrail(trail, served(trailsFixture(), "/api/map/crafts", 500)))).rejects.toThrow(TRAILS_UNAVAILABLE);
});

test("distance is the straight line between the towns", () => {
  expect(straightKm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 })).toBeCloseTo(111.19, 1);
  expect(straightKm({ latitude: 10, longitude: 75 }, { latitude: 11, longitude: 75 })).toBeCloseTo(111.19, 1);
  expect([111.19, 42, 23.9].map((km) => kmText(shownKm(km)))).toEqual(["110 km", "42 km", "24 km"]);
  const view = trailView(jaipur, reads(trailsFixture()))!;
  expect(view.stops[1].legKm).toBe(shownKm(straightKm(TOWNS.jaipur, TOWNS.sanganer)));
  expect(view.totalKm).toBe(view.stops.reduce((total, stop) => total + (stop.legKm ?? 0), 0));
});

test("a local map is drawn close and the land is cut to cover every frame the camera holds", () => {
  const stops = jaipur.stops.map((stop) => TOWNS[stop.town]);
  expect(walkFrame(stops, -1, "local").width).toBeLessThan(WHOLE_MAP.width * 0.06);
  const box = cameraBox(stops, "local");
  for (const current of [-1, 0, 1, 2]) {
    const frame = walkFrame(stops, current, "local");
    expect(frame.x).toBeGreaterThanOrEqual(box.x);
    expect(frame.y).toBeGreaterThanOrEqual(box.y);
    expect(frame.x + frame.width).toBeLessThanOrEqual(box.x + box.width + 1e-9);
    expect(frame.y + frame.height).toBeLessThanOrEqual(box.y + box.height + 1e-9);
  }
});

test("stops in one district share one year", () => {
  const rows = (trail: Trail) => climateRows(climateStops(trailView(trail, reads(trailsFixture()))!.stops)).map((row) => row.length);
  expect(rows(jaipur)).toEqual([3]);
  expect(rows(printing)).toEqual([1, 1, 1]);
});

test("the year is the twelve stored months, and is left out when a month is missing", () => {
  const district = trailsFixture().districts["449"];
  const climate = trailClimate(district)!;
  expect(climate.temperature).toHaveLength(12);
  expect(climate.temperature[4]).toBeCloseTo(31.93, 1);
  expect(climate.rain[6]).toBeCloseTo(181.46, 1);
  district.land!.facets[0].values = district.land!.facets[0].values.filter((value) => !value.period.endsWith("-03"));
  expect(trailClimate(district)).toBeNull();
});

test("heat falls into six steps and the month reads in degrees and millimetres", () => {
  expect([17.9, 18, 25.9, 26, 31.9, 32].map(heatStep)).toEqual([1, 2, 3, 4, 5, 6]);
  const stops = climateStops(trailView(printing, reads(trailsFixture()))!.stops);
  expect(readingText(stops[0], 6)).toBe("30 °C · 181 mm");
  expect(yearFinding(stops)).toMatch(/at least \d+% of the year's rain falls between June and September$/);
});

test("the camera holds the leg being walked and marks never sit on one another", () => {
  expect(legPoints(["a", "b", "c", "d"], -1)).toEqual(["a", "b", "c", "d"]);
  expect(legPoints(["a", "b", "c", "d"], 0)).toEqual(["a"]);
  expect(legPoints(["a", "b", "c", "d"], 2)).toEqual(["b", "c"]);
  const frame = frameFor([{ latitude: 20, longitude: 75 }, { latitude: 22, longitude: 80 }], 0.1, 1000);
  expect(frame.height).toBeCloseTo(frame.width * 0.9, 5);
  const [first, second] = spreadSpots([{ x: 10, y: 10 }, { x: 10, y: 10 }], { x: 0, y: 0, width: 420, height: 378 }, 30);
  expect(Math.hypot(second.x - first.x, second.y - first.y)).toBeCloseTo(30, 1);
});

test("a mark outside the frame is not drawn and two gauges never share a column of the map", () => {
  const frame = { x: 0, y: 0, width: 320, height: 320 };
  expect([{ x: 10, y: 10 }, { x: -1, y: 10 }, { x: 10, y: 321 }].map((spot) => within(spot, frame))).toEqual([true, false, false]);
  const [upper, lower, far] = spreadBoxes([{ x: 100, y: 100 }, { x: 104, y: 160 }, { x: 104, y: 300 }], frame, { width: 40, height: 90 }, 320);
  expect(lower.x - upper.x).toBeCloseTo(40, 1);
  expect([upper.y, lower.y, far.x]).toEqual([100, 160, 104]);
});

const UNITS_PER_KM = 1 / 3.2;

function southShore(longitude: number, south: number): number {
  const crossings = (indiaRings() as Polygon[])
    .flat()
    .flatMap((ring) =>
      ring.slice(1).flatMap(([x2, y2], index) => {
        const [x1, y1] = ring[index];
        return x1 > longitude !== x2 > longitude ? [y1 + ((longitude - x1) / (x2 - x1)) * (y2 - y1)] : [];
      })
    );
  return Math.min(...crossings.filter((latitude) => latitude > south));
}

test("each local trail's ground lies where the map puts the land it shows", () => {
  for (const trail of TRAILS.filter((one) => one.kind === "local")) {
    const picture = groundFor(trail.slug)!;
    const box = groundBox(picture);
    for (const peak of picture.peaks) {
      const summit = { x: box.x + ((peak.column + 0.5) / picture.columns) * box.width, y: box.y + ((peak.row + 0.5) / picture.rows) * box.height };
      const known = project(peak.longitude, peak.latitude);
      expect(Math.hypot(summit.x - known.x, summit.y - known.y), peak.name).toBeLessThan(1 * UNITS_PER_KM);
    }
    expect(picture.peaks.length + picture.coast.length).toBeGreaterThanOrEqual(2);
    for (const point of picture.coast) {
      const drawn = box.y + (point.row / point.rows) * box.height;
      const shore = project(point.longitude, southShore(point.longitude, picture.south)).y;
      expect(Math.abs(drawn - shore), `coast at ${point.longitude}`).toBeLessThan(2 * UNITS_PER_KM);
    }
    const camera = cameraBox(trail.stops.map((stop) => TOWNS[stop.town]), "local");
    expect(camera.x).toBeGreaterThanOrEqual(box.x);
    expect(camera.y).toBeGreaterThanOrEqual(box.y);
    expect(camera.x + camera.width).toBeLessThanOrEqual(box.x + box.width);
    expect(camera.y + camera.height).toBeLessThanOrEqual(box.y + box.height);
    expect(groundSteps(picture)).toHaveLength(picture.classes.length);
    expect(picture.classes.length).toBeGreaterThan(1);
  }
  expect(groundFor("kachchh-keeping-out")!.coast).toHaveLength(2);
  expect(GROUND_DATASETS.map((dataset) => dataset.redistributable)).toEqual([true]);
});

const MAP_WIDTHS = [300, 320, 390, 560, 620];

test("no label on a walking map touches another, a mark or the edge at any stop", () => {
  const fixture = trailsFixture();
  const faults: string[] = [];
  for (const trail of TRAILS) {
    const view = trailView(trail, reads(fixture))!;
    const labels = trailLandLabels(view);
    const stops = view.stops.map((stop) => ({ key: stop.craft.slug, name: stop.town, latitude: stop.latitude, longitude: stop.longitude }));
    const names = { states: view.states, cities: view.cities };
    for (const widthPx of MAP_WIDTHS) {
      for (let current = -1; current < stops.length; current += 1) {
        const frame = walkFrame(stops, current, view.kind);
        const { placements, spots } = trailScene({ stops, frame, widthPx, current, gapPx: 26, named: true, names, labels });
        const boxes = [...placements].map(([key, placement]) => ({ key, box: placement.box }));
        const height = widthPx * (frame.height / frame.width);
        const at = (label: string) => `${trail.slug} ${widthPx}px stop ${current + 1}: ${label}`;
        for (const [index, stop] of stops.entries()) {
          if (within(spots[index], frame) && !placements.has(stopKey(stop.key))) faults.push(at(`${stop.name} has no place`));
        }
        for (const [index, one] of boxes.entries()) {
          const box: Rect = one.box;
          if (box.left < 0 || box.top < 0 || box.right > widthPx || box.bottom > height) faults.push(at(`${one.key} is cut`));
          for (const two of boxes.slice(index + 1)) if (overlap(box, two.box) > 0) faults.push(at(`${one.key} touches ${two.key}`));
        }
      }
    }
  }
  expect(faults).toEqual([]);
});

test("a name is moved to the free side and dropped when there is none", () => {
  const frame = { x: 0, y: 0, width: 300, height: 270 };
  const scene = { frame, widthPx: 300, pins: [], routes: [], areas: [] };
  const right = placeLabels({ ...scene, stops: [{ key: "a", text: "Bagru", at: { x: 280, y: 100 }, pin: 11, current: false }], points: [] });
  expect(right.get("a")!.anchor).toBe("end");
  const crowded = placeLabels({ ...scene, stops: [], points: [{ key: "b", text: "Bhuj", at: { x: 150, y: 135 } }], pins: [{ at: { x: 150, y: 135 }, width: 200, height: 200 }] });
  expect(crowded.has("b")).toBe(false);
  expect(crosses([{ x: 0, y: 0 }, { x: 10, y: 10 }], { left: 4, top: 4, right: 6, bottom: 6 })).toBe(true);
  expect(crosses([{ x: 0, y: 0 }, { x: 10, y: 0 }], { left: 4, top: 4, right: 6, bottom: 6 })).toBe(false);
});
