import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { join } from "node:path";

import { CRAFT_PAGE_PATH } from "../lib/craftPageContract";
import { documentLanguagesPath } from "../lib/documentLanguages";
import { FIELD_VOICES_PATH } from "../lib/fieldVoicesContract";
import { MONOGRAPH_DOCUMENT_PATH } from "../lib/monographDocument";
import { MAP_SPOTS_PATH } from "../lib/soundsView";

import { joinedPages, joinedSpots } from "./joinedPages";
import { momentPages } from "./momentFixtures";
import { fragmentDocumentText, goldenText } from "./monographNative";
import { nativeDocumentPath } from "./monographNativeBrowser";
import { PHONE_FIXTURE_CRAFT, phoneFixtureDocument } from "./phoneFixturePage";
import { scansPages } from "./scansSmokeApi";
import { scienceRoutes } from "./scienceSmokeApi";
import { COUNTRY_CRAFT, STATE_CRAFTS, stateCraftPage } from "./stateMapFixture";
import { soundsFixture, soundsPages, soundsRoutes } from "./soundsSmokeApi";
import { templateDocument } from "./templateMonographFixture";
import { realPages } from "./realSmokeApi";
import { trailsFixture, trailsRoutes } from "./trailsSmokeApi";
import { withUnknownFields } from "./unknownFields";

export const FRAGMENT_VERSION = 2;
export const LATER_BACKEND_CRAFT = "Farrukhabad-Prints";
export const LATER_BACKEND_NAME = "Farrukhabad Prints";
export const TEMPLATE_CRAFT = "Bagh-Print";
export const NATIVE_CRAFT = "Kutch-Ajrakh";

const LOCAL_API = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/;
const CRAFT_GOLDEN = join(__dirname, "..", "..", "shared", "craft.page.golden.json");
const REGISTER_GOLDEN = join(__dirname, "..", "..", "shared", "craft.page.register.golden.json");
const JSON_HEADERS = { "content-type": "application/json", "content-language": "en" };

type Answer = { status: number; body: string };
type Route = (query: URLSearchParams) => Answer;

const NOT_FOUND: Route = () => ({ status: 404, body: JSON.stringify({ detail: "Not found" }) });

export function smokeApiAddress(): URL | null {
  const origin = process.env.API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? "";
  return LOCAL_API.test(origin) ? new URL(origin) : null;
}

function laterBackendPage(): string {
  return JSON.stringify(withUnknownFields(JSON.parse(readFileSync(REGISTER_GOLDEN, "utf8"))));
}

function noFieldVoices(query: URLSearchParams): Answer {
  const craft = { slug: LATER_BACKEND_CRAFT, name: LATER_BACKEND_NAME, path: `/crafts/${LATER_BACKEND_CRAFT}` };
  const page = { schemaVersion: 1, craft, kind: query.get("kind"), total: 0, cursor: null, nextCursor: null, quotes: [], images: [] };
  return { status: 200, body: JSON.stringify(page) };
}

export function smokeCraftPages(): ReturnType<typeof joinedPages> {
  const golden = { [NATIVE_CRAFT]: JSON.parse(readFileSync(CRAFT_GOLDEN, "utf8")) };
  return joinedPages([golden, momentPages(), trailsFixture().pages, soundsPages(), realPages(), scansPages()]);
}

function stateCraftRoutes(): [string, Route][] {
  const register = JSON.parse(readFileSync(REGISTER_GOLDEN, "utf8"));
  return [...STATE_CRAFTS, COUNTRY_CRAFT].flatMap((craft): [string, Route][] => {
    const body = JSON.stringify(stateCraftPage(register, craft));
    return [
      [`/api${CRAFT_PAGE_PATH(craft.slug)}`, () => ({ status: 200, body })],
      [`/api${MONOGRAPH_DOCUMENT_PATH(craft.slug)}`, NOT_FOUND],
      [`/api${FIELD_VOICES_PATH(craft.slug, "quotes", null).split("?")[0]}`, NOT_FOUND]
    ];
  });
}

function answers(): Map<string, Route> {
  const native = goldenText();
  const fragments = fragmentDocumentText(FRAGMENT_VERSION);
  const laterPage = laterBackendPage();
  const template = JSON.stringify(templateDocument());
  const phone = JSON.stringify(phoneFixtureDocument());
  const trails = trailsFixture();
  const spots = JSON.stringify(joinedSpots(trails.points, soundsFixture().spots));
  const crafts = [...smokeCraftPages()].map(([slug, page]): [string, Route] => {
    const body = JSON.stringify(page);
    return [`/api${CRAFT_PAGE_PATH(slug)}`, () => ({ status: 200, body })];
  });
  return new Map<string, Route>([
    ...scienceRoutes(),
    ...soundsRoutes(),
    ...trailsRoutes(),
    ...crafts,
    ...stateCraftRoutes(),
    [`/api${MAP_SPOTS_PATH}`, () => ({ status: 200, body: spots })],
    [nativeDocumentPath(), (query) => ({ status: 200, body: query.get("version") === String(FRAGMENT_VERSION) ? fragments : native })],
    [`/api${MONOGRAPH_DOCUMENT_PATH(LATER_BACKEND_CRAFT)}`, () => ({ status: 404, body: JSON.stringify({ detail: "No monograph" }) })],
    [`/api${CRAFT_PAGE_PATH(LATER_BACKEND_CRAFT)}`, () => ({ status: 200, body: laterPage })],
    [`/api${MONOGRAPH_DOCUMENT_PATH(TEMPLATE_CRAFT)}`, () => ({ status: 200, body: template })],
    [`/api${FIELD_VOICES_PATH(LATER_BACKEND_CRAFT, "quotes", null).split("?")[0]}`, noFieldVoices],
    [`/api${MONOGRAPH_DOCUMENT_PATH(PHONE_FIXTURE_CRAFT)}`, () => ({ status: 200, body: phone })],
    [`/api${FIELD_VOICES_PATH(PHONE_FIXTURE_CRAFT, "quotes", null).split("?")[0]}`, NOT_FOUND],
    ...[NATIVE_CRAFT, PHONE_FIXTURE_CRAFT].map((slug): [string, Route] => [`/api${documentLanguagesPath("craft", slug)}`, NOT_FOUND])
  ]);
}

function served(routes: Map<string, Route>) {
  return (request: IncomingMessage, response: ServerResponse) => {
    const [path, query = ""] = (request.url ?? "").split("?");
    const route = request.method === "GET" ? routes.get(path) : undefined;
    if (!route) {
      request.socket.destroy();
      return;
    }
    const answer = route(new URLSearchParams(query));
    response.writeHead(answer.status, JSON_HEADERS);
    response.end(answer.body);
  };
}

export default async function smokeApi(): Promise<(() => Promise<void>) | undefined> {
  const address = smokeApiAddress();
  if (address === null) return undefined;
  const server: Server = createServer(served(answers()));
  await new Promise<void>((resolve, reject) => server.once("error", reject).listen(Number(address.port), address.hostname, resolve));
  return () => new Promise<void>((resolve) => server.close(() => resolve()));
}
