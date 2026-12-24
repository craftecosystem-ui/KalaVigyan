import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { text } from "node:stream/consumers";
import { createElement } from "react";

import { expect, test } from "@playwright/test";
import { renderToPipeableStream, renderToStaticMarkup } from "react-dom/server";

import { COVER_READS } from "@/app/(reading)/explore/doorCovers";
import { CraftWaysList } from "@/components/explore/CraftWays";
import { ExplorePage } from "@/components/explore/ExplorePage";
import { keptDoor } from "@/components/explore/keptDoor";
import { MAKING_SCRIPTS } from "@/components/making/scripts";
import { publicLinks } from "@/components/nav/PublicNav";
import { craftWays } from "@/lib/craftWays";
import { REAL_CRAFTS } from "@/lib/real";
import { EXPLORE_DOORS, presentDoors, withinExplore, type ExploreDoor } from "@/lib/exploreDoors";
import { exploreView, leadIndex, type CoverRead } from "@/lib/exploreView";
import { doorsInBuild } from "@/lib/server/exploreRoutes";
import type { SourceRef } from "@/lib/types";

import { dynamicImports, reachedModules } from "./clientGraph";
import { FRONTEND } from "./moduleGraph";

const STILL = EXPLORE_DOORS.find((door) => door.still)!.still!;
const found = (sources: readonly SourceRef[] = []): CoverRead => ({ cover: { kind: "still", still: STILL }, sources });
const door = (key: string): ExploreDoor => ({ key, route: `/${key}`, href: `/${key}`, opens: `Opens ${key}`, title: `Title ${key}`, line: `Line ${key}`, action: `Go ${key}`, still: STILL });
const THREE = ["one", "two", "three"].map(door);

function Words({ words }: { words: string }) {
  return createElement("p", null, words);
}

test("a door is in the build only when its page file is, in a route group or outside one", () => {
  const app = mkdtempSync(join(tmpdir(), "explore-"));
  for (const folder of ["(reading)/one", "two", "three"]) mkdirSync(join(app, folder), { recursive: true });
  writeFileSync(join(app, "(reading)", "one", "page.tsx"), "");
  writeFileSync(join(app, "two", "page.tsx"), "");
  expect(doorsInBuild(app, THREE)).toEqual(["one", "two"]);
  rmSync(app, { recursive: true });
});

test("the site's own build offers each door whose page exists and no other", () => {
  const built = doorsInBuild(join(FRONTEND, "app"));
  expect(built).toEqual(expect.arrayContaining(["making", "science", "trails", "sounds"]));
  for (const key of ["scans", "real", "exhibit"]) {
    const { route } = EXPLORE_DOORS.find((one) => one.key === key)!;
    expect(built.includes(key), key).toBe(["(reading)", ""].some((group) => existsSync(join(FRONTEND, "app", group, route, "page.tsx"))));
  }
});

test("a feature missing from the release has no door on the page and no link from a craft", () => {
  expect(presentDoors("one,three", THREE).map((one) => one.key)).toEqual(["one", "three"]);
  expect(presentDoors("", THREE)).toEqual([]);
  expect(craftWays("Nizamabad-Black-Pottery", presentDoors("science")).map((way) => way.key)).not.toContain("scans");
  expect(craftWays("Nizamabad-Black-Pottery", presentDoors("science,scans")).map((way) => way.key)).toContain("scans");
});

test("every door has a picture to draw, its own address and its own words", () => {
  for (const one of EXPLORE_DOORS) {
    expect(Boolean(one.still) || one.key in COVER_READS, one.key).toBe(true);
    if (one.still) expect(existsSync(join(FRONTEND, "public", one.still.src)), one.still.src).toBe(true);
  }
  for (const field of ["key", "href", "title", "action"] as const) expect(new Set(EXPLORE_DOORS.map((one) => one[field])).size).toBe(EXPLORE_DOORS.length);
  expect(EXPLORE_DOORS.find((one) => one.key === "making")!.opens).toBe(MAKING_SCRIPTS["Kutch-Ajrakh"].title);
});

test("the leading door changes at midnight in India, comes round again, and a named door leads when asked", () => {
  const keys = ["one", "two", "three"];
  const lead = (at: string, asked: string | null = null) => leadIndex(keys, new Date(at), asked);
  expect(lead("2026-12-23T18:29:00Z")).toBe(lead("2026-12-23T00:00:00Z"));
  expect(lead("2026-12-23T18:31:00Z")).toBe((lead("2026-12-23T18:29:00Z") + 1) % 3);
  expect(lead("2026-12-26T06:00:00Z")).toBe(lead("2026-12-23T06:00:00Z"));
  expect(lead("2026-12-23T06:00:00Z", "three")).toBe(2);
  expect(lead("2026-12-23T06:00:00Z", "nowhere")).toBe(lead("2026-12-23T06:00:00Z"));
  expect(leadIndex([], new Date(), null)).toBe(-1);
});

test("a picture under a licence that asks for its author links the page the picture comes from", () => {
  for (const { key, still } of EXPLORE_DOORS) if (still?.credit.includes("CC BY")) expect(still.creditHref, key).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  const real = EXPLORE_DOORS.find((one) => one.key === "real")!;
  const view = exploreView([{ door: real, found: { cover: { kind: "still", still: real.still! }, sources: [] } }], new Date(), null);
  expect(renderToStaticMarkup(createElement(ExplorePage, { view }))).toContain(`href="${real.still!.creditHref}"`);
});

test("a door whose picture cannot be read is left out, and the page still offers a way on with none", () => {
  const at = new Date("2026-12-23T06:00:00Z");
  const some = exploreView([{ door: THREE[0], found: found() }, { door: THREE[1], found: null }, { door: THREE[2], found: found() }], at, null);
  expect([some.lead!, ...some.rest].map((view) => view.door.key).sort()).toEqual(["one", "three"]);
  const none = renderToStaticMarkup(createElement(ExplorePage, { view: exploreView([{ door: THREE[0], found: null }], at, null) }));
  expect(none).toContain('href="/crafts"');
  expect(none).not.toContain("explore-door");
});

test("the page has one heading, one leading door, each door's link and each picture's credit", () => {
  const view = exploreView(THREE.map((one) => ({ door: one, found: found() })), new Date("2026-12-23T06:00:00Z"), "two");
  const markup = renderToStaticMarkup(createElement(ExplorePage, { view }));
  expect(markup.match(/<h1/g)).toHaveLength(1);
  expect(markup.match(/data-lead=""/g)).toHaveLength(1);
  expect(markup.match(/data-variant="primary"/g)).toHaveLength(1);
  for (const one of THREE) expect(markup).toMatch(new RegExp(`<a [^>]*href="${one.href}"[^>]*>${one.action}</a>`));
  expect(markup.split(STILL.credit)).toHaveLength(4);
  expect(markup).not.toContain("Today’s way in");
});

test("Explore is current on its page and on each feature's own pages, and Atlas gives way on a making page", () => {
  const current = (path: string) => publicLinks(path).filter((link) => link.current).map((link) => link.label);
  for (const path of ["/explore", "/science/heat-changes-colour", "/sounds", "/trails/jaipur-in-the-sun", "/scans/black-elephant", "/crafts/Kutch-Ajrakh/made"]) {
    expect(withinExplore(path), path).toBe(true);
    expect(current(path), path).toEqual(["Explore"]);
  }
  expect(current("/crafts/Kutch-Ajrakh")).toEqual(["Atlas"]);
  expect(withinExplore("/soundscape")).toBe(false);
});

test("a craft page links each feature that serves the craft, whatever the case of its address, and draws nothing for one none serves", () => {
  const all = [...EXPLORE_DOORS];
  const ajrakh = craftWays("kutch-ajrakh", all);
  expect([...new Set(ajrakh.map((way) => way.key))]).toEqual(["making", "science", "trails", "sounds", "real"]);
  expect(ajrakh[0].href).toBe("/crafts/Kutch-Ajrakh/made");
  expect(craftWays("Nizamabad-Black-Pottery", all).map((way) => way.href)).toEqual(expect.arrayContaining(["/sounds#place-nizamabad", "/scans"]));
  for (const craft of REAL_CRAFTS) expect(craftWays(craft.slug, all).map((way) => way.href), craft.slug).toContain(`/real/${craft.slug}`);
  expect(renderToStaticMarkup(createElement(CraftWaysList, { ways: ajrakh }))).toContain('href="/science/air-turns-the-dye-blue"');
  expect(renderToStaticMarkup(createElement(CraftWaysList, { ways: craftWays("No-Such-Craft", all) }))).toBe("");
});

test("each door's own client code is asked for as the door comes near, never by the page itself", () => {
  const heavy = ["components/science/ChangeOpening.tsx", "components/explore/TrailCover.tsx", "components/explore/DoorSound.tsx"];
  const reached = reachedModules("components/explore/ExplorePage.tsx");
  expect(reached.has("components/explore/nearDoors.tsx")).toBe(true);
  expect(heavy.filter((module) => reached.has(module))).toEqual([]);
  expect(dynamicImports("components/explore/nearDoors.tsx").sort()).toEqual([...heavy].sort());
});

test("the server writes a door in its place however long the page is, so a reader without script has it", async () => {
  const Long = keptDoor(async () => Words, "worked");
  const written = new PassThrough();
  const drawn = renderToPipeableStream(createElement("main", null, createElement("p", null, "x".repeat(40_000)), createElement(Long, { words: "y".repeat(40_000) })), { onAllReady: () => drawn.pipe(written) });
  const page = await text(written);
  expect(page).toMatch(/y{40000}<\/p><\/div><\/div><\/main>/);
  expect(page).not.toContain("hidden");
});
