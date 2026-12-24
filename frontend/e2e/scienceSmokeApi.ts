import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { CRAFT_CATALOGUE_PATH } from "../lib/craftCatalogueContract";
import type { ExplainerSentence } from "../lib/explainerBlockBase";
import { SCIENCE_IDEAS } from "../lib/scienceViewIdeas";
import type { SourceRef } from "../lib/types";

export type ScienceFixture = {
  catalogue: unknown;
  facts: Record<string, ExplainerSentence>;
  sources: SourceRef[];
  heldBy: Record<string, string[]>;
};

export const UNREADABLE_IDEA = "melted-metal-takes-the-mould";
export const SMOKE_READABLE_PATH = "/science-smoke/readable";

export function scienceFixture(): ScienceFixture {
  return JSON.parse(gunzipSync(readFileSync(join(__dirname, "scienceFixture.json.gz"))).toString("utf8"));
}

type Answer = { status: number; body: string };
type Route = (query: URLSearchParams) => Answer;

export function scienceRoutes(): [string, Route][] {
  const fixture = scienceFixture();
  const unreadable = SCIENCE_IDEAS.find((idea) => idea.slug === UNREADABLE_IDEA)?.lede;
  let readable = true;
  const facts: Route = (query) => {
    const asked = query.getAll("id");
    if (!readable && asked.includes(unreadable ?? "")) return { status: 500, body: JSON.stringify({ detail: "Unavailable" }) };
    const found = asked.flatMap((claimId) => (fixture.facts[claimId] ? [{ claimId, sentence: fixture.facts[claimId] }] : []));
    return { status: 200, body: JSON.stringify({ schemaVersion: 1, facts: found, sources: fixture.sources }) };
  };
  const stored = (body: unknown): Route => () => ({ status: 200, body: JSON.stringify(body) });
  const switched: Route = (query) => {
    readable = query.get("readable") === "true";
    return { status: 200, body: JSON.stringify({ readable }) };
  };
  return [
    [SMOKE_READABLE_PATH, switched],
    ["/api/science/facts", facts],
    [`/api${CRAFT_CATALOGUE_PATH}`, stored(fixture.catalogue)]
  ];
}
