import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CraftWithoutMonograph } from "../components/craft/CraftWithoutMonograph";
import type { CraftPage, PagePlace } from "../lib/craftPageContract";
import { craftRecordView } from "../lib/craftRecord";
import { stateMapView } from "../lib/stateMap";
import india from "../public/monographs/kit/india.json";

import { COUNTRY_CRAFT, STATE_CRAFTS, stateCraftPage } from "./stateMapFixture";

const REGISTER = JSON.parse(readFileSync(join(__dirname, "..", "..", "shared", "craft.page.register.golden.json"), "utf8")) as CraftPage;
const [INDIA_LEFT, INDIA_TOP, INDIA_WIDTH] = (stateMapView("A", ["Kerala", "Assam"])?.viewBox ?? "").split(" ").map(Number);

const captioned = (states: string[]) => stateMapView("Resin Craft", states)?.caption;
const pageMarkup = (page: CraftPage) => renderToStaticMarkup(createElement(CraftWithoutMonograph, { record: craftRecordView(page) }));

test("the words say what is recorded: one state, one union territory, several, or both kinds", () => {
  expect(captioned(["Telangana"])).toBe("Resin Craft is recorded for the state, not a district, so Telangana is marked as a whole.");
  expect(captioned(["Delhi"])).toBe("Resin Craft is recorded for the union territory, not a district, so Delhi is marked as a whole.");
  expect(captioned(["Kerala", "Goa"])).toBe("Resin Craft is recorded for these states, not for districts, so each is marked as a whole: Kerala and Goa.");
  expect(captioned(["Kerala", "Goa", "Ladakh"])).toBe("Resin Craft is recorded for these states and union territories, not for districts, so each is marked as a whole: Kerala, Goa and Ladakh.");
});

test("one state opens near with its neighbours, several open on the whole of India, and no point is given", () => {
  const one = stateMapView("A", ["Telangana"]);
  const [, , width] = (one?.viewBox ?? "").split(" ").map(Number);
  expect(width).toBeLessThan(INDIA_WIDTH / 2);
  expect(INDIA_LEFT).toBeLessThan(0);
  expect(INDIA_TOP).toBeLessThan(0);
  expect(one?.zoom).toMatchObject({ states: ["Telangana"], loose: true });
  expect(one?.zoom).not.toHaveProperty("place");
});

test("a union territory in four parts is drawn with all four", () => {
  const [west, south] = india.states.find((state) => state.name === "Puducherry")?.box ?? [];
  expect(india.states.find((state) => state.name === "Puducherry")?.rings).toHaveLength(4);
  expect(west).toBeCloseTo(75.5, 1);
  expect(south).toBeCloseTo(10.8, 1);
});

test("every craft with recorded states gets its map, and one recorded for all of India gets none and no word of it", () => {
  for (const craft of STATE_CRAFTS) {
    const html = pageMarkup(stateCraftPage(REGISTER, craft));
    expect(html.match(/data-testid="state-map"/g)).toHaveLength(1);
    expect(stateMapView(craft.name, craft.states)?.states).toEqual(craft.states);
  }
  const html = pageMarkup(stateCraftPage(REGISTER, COUNTRY_CRAFT));
  expect(html).not.toContain("state-map");
  expect(html).not.toMatch(/\bmap\b/i);
});

test("a craft with a recorded district is never said to have none", () => {
  const page = stateCraftPage(REGISTER, STATE_CRAFTS[0]);
  const place: PagePlace = { key: "L01", name: "Adilabad", kind: "DISTRICT", role: "PRACTISED", district: { lgd: null, name: "Adilabad" }, state: { lgd: null, name: "Telangana" }, country: "India", wikidataId: null, claimIds: [] };
  expect(craftRecordView({ ...page, places: [place] }).states).toEqual([]);
});
