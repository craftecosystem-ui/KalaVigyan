import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AuthShell } from "@/components/auth/AuthShell";
import { AuthProvider } from "@/components/AuthProvider";
import { NAV_ITEMS, isNavItemVisible } from "@/components/DynamicIslandNav";
import { DNS_NAMESPACE, curatedClaimId, uuidV5 } from "@/components/landing/curatedClaim";
import { Landing } from "@/components/landing/Landing";
import { landingCollection, type LandingCollection } from "@/components/landing/landingCollection";
import { LANDING_CRAFT_SLUG, emptyLanding, italicParts, landingContent, type LandingContent } from "@/components/landing/landingContent";
import { ACCESS_LINK, fieldsLine } from "@/components/landing/LandingHero";
import { PARTNER_MARKS, PartnersFooter } from "@/components/landing/PartnersFooter";
import { currentHref } from "@/components/nav/Appbar";
import { publicLinks } from "@/components/nav/PublicNav";
import { ReadingBarView } from "@/components/nav/ReadingBar";
import { parseCraftCatalogue } from "@/lib/craftCatalogueContract";
import type { User } from "@/lib/types";

import { rawPage } from "./craftPageFixture";
import { FRONTEND } from "./moduleGraph";

const PAGE = rawPage();
const idOf = (key: string) => curatedClaimId(LANDING_CRAFT_SLUG, key);
const VAT_TEXT = "Cloth lifted from the indigo vat is bright green at first and turns blue as oxygen meets the dye on the fibres.";
const DEMO_TEXT = "In 2001 an earthquake that caused severe damage in Kutch almost destroyed Dhamadka, which lay only 20 km from the epicentre.";
const CATALOGUE = parseCraftCatalogue(JSON.parse(readFileSync(join(FRONTEND, "..", "shared", "craft.catalogue.golden.json"), "utf8")));

const landing = (content: LandingContent, collection: LandingCollection | null = null) =>
  renderToStaticMarkup(createElement(AuthProvider, null, createElement(Landing, { craftCount: 461, content, collection, fields: null })));
const words = (markup: string) => markup.replace(/<[^>]+>/g, " ");

test("a curated claim's id is the backend's uuid5 of its dossier key", () => {
  expect(uuidV5(DNS_NAMESPACE, "python.org")).toBe("886313e1-3b8a-5372-9b90-0c9aee199e5d");
  expect(idOf("C086")).toBe("8b628467-f530-5780-a7f3-c1661ca25abc");
  expect(PAGE.claims.find((claim) => claim.text === VAT_TEXT)?.id).toBe(idOf("C086"));
});

test("the landing reads only its photograph's label and its one worked example from Kutch Ajrakh's stored page", () => {
  const content = landingContent(PAGE, idOf);
  expect([content.name, content.family, content.place, content.craftPath]).toEqual(["Kutch Ajrakh", "Textiles · Hand block printing", "Kachchh, Gujarat", "/crafts/Kutch-Ajrakh"]);
  expect(content.vat?.text).toBe(VAT_TEXT);
  expect(content.gi?.text).toBe("Registered geographical indication, 22 April 2024");
  expect(content.demo?.text).toBe(DEMO_TEXT);
  expect(Object.keys(content).sort()).toEqual(["craftPath", "demo", "family", "gi", "name", "place", "sources", "vat"]);
  const vatSources = [...new Set(content.vat?.citations.map((citation) => citation.sourceId))];
  expect(content.sources.slice(0, vatSources.length).map((source) => source.id).sort()).toEqual(vatSources.sort());
  expect(new Set(content.sources.map((source) => source.id)).size).toBe(content.sources.length);
});

test("a botanical name is set in italic only as a whole word", () => {
  expect(italicParts("The long thin roots of Rubia cordifolia give a dye.", ["Rubia cordifolia"])).toEqual([
    { text: "The long thin roots of ", italic: false },
    { text: "Rubia cordifolia", italic: true },
    { text: " give a dye.", italic: false }
  ]);
  expect(italicParts("Tamarixes grow here.", ["Tamarix"])).toEqual([{ text: "Tamarixes grow here.", italic: false }]);
  expect(italicParts("plain", [])).toEqual([{ text: "plain", italic: false }]);
});

test("a visitor who is not signed in is led into reading, and asking and contributing are named as what access unlocks", () => {
  expect(landingContent(null, idOf)).toEqual(emptyLanding());
  const markup = landing(emptyLanding());
  expect(markup).toContain("The science in India’s crafts, <em>sourced to the sentence.</em>");
  expect(markup).toMatch(/<a [^>]*href="\/crafts"[^>]*>See all the crafts<\/a>/);
  expect(markup).toMatch(/<a [^>]*href="\/login"[^>]*>Sign in<\/a>/);
  expect(markup).toMatch(new RegExp(`<a [^>]*href="/signup"[^>]*>${ACCESS_LINK}</a>`));
  expect(markup).not.toMatch(/data-variant="primary"[^>]*>Request access/);
  expect(markup).toContain(fieldsLine(461));
  expect(markup).not.toContain("For IIT professors");
  expect(markup).not.toContain("Chemistry, history and geography");
  expect(markup.match(/<h1/g)).toHaveLength(1);
  expect(markup).toContain('data-testid="institution-footer"');
  expect(words(markup)).not.toMatch(/loading|coming soon|no data/i);
  const preload = markup.match(/<link rel="preload" as="image"[^>]*>/)?.[0] ?? "";
  expect(preload).toContain("/_next/image?url=%2Flanding%2Fajrakh-print-detail-indigo-ground.jpg&amp;w=960&amp;q=80 960w");
  expect(preload).toContain('imageSizes="100vw"');
  expect(preload).toContain('fetchPriority="high"');
});

test("the landing's appbar names the atlas, the map and the categories, and the reading bar keeps them at every width", () => {
  const links = publicLinks("/categories/Textiles-Based-Craft-Category");
  expect(links.map((link) => [link.label, link.href, link.current])).toEqual([
    ["Explore", "/explore", false],
    ["Atlas", "/crafts", false],
    ["Map", "/map", false],
    ["Categories", "/crafts#atlas-index", true],
    ["Compare", "/compare", false]
  ]);
  expect(publicLinks("/crafts/Kutch-Ajrakh", "#categories").map((link) => [link.href, link.current])).toEqual([
    ["/explore", false],
    ["/crafts", true],
    ["/map", false],
    ["#categories", false],
    ["/compare", false]
  ]);
  const account = createElement("a", { href: "/login" }, "Sign in");
  const markup = renderToStaticMarkup(createElement(ReadingBarView, { links, account }));
  expect(markup).toMatch(/<nav class="kv-pnav" aria-label="Reading"[^>]*>.*>Explore<.*>Atlas<.*>Map<.*>Categories<.*>Compare<.*<\/nav>/);
  expect(markup).not.toContain("max-md:hidden");
  expect(markup).not.toContain('data-testid="menu-button"');
  expect(markup).toContain('<div class="kv-bar-end" data-testid="reading-bar"><a href="/login">Sign in</a></div>');
  expect(markup).toContain('aria-current="page"');
});

test("the appbar keeps the reading entries inline and moves tools, admin and account into the account menu", () => {
  const professor: User = { id: "p", email: "p@example.org", name: "P", role: "PROFESSOR" };
  const shown = NAV_ITEMS.filter((item) => isNavItemVisible(item, professor, false));
  expect(shown.filter((item) => item.group === null).map((item) => item.label)).toEqual(["Ask", "Crafts", "Map", "Saved"]);
  expect(NAV_ITEMS.find((item) => item.href === "/lessons")?.group).toBe("Tools");
  expect(currentHref(["/admin", "/admin/access", "/ask"], "/admin/access/requests")).toBe("/admin/access");
  expect(currentHref(["/ask"], "/asked")).toBeNull();
});

test("a sign-in screen credits its photograph where it shows: under the photograph on a phone, in the label from 1024px", () => {
  const markup = renderToStaticMarkup(createElement(AuthShell, { title: "Welcome back", subtitle: "Sign in to your account" }));
  expect(markup.match(/SMarndi, CC BY-SA 4.0, via Wikimedia Commons/g)).toHaveLength(2);
  expect(markup).toContain('data-testid="auth-photo-credit"');
  expect(markup.match(/<h1/g)).toHaveLength(1);
});

test("the landing ends on its partners' marks, each named in its alt text and drawn from a web-weight file", () => {
  const markup = renderToStaticMarkup(createElement(PartnersFooter));
  expect(markup).toContain('data-testid="institution-footer"');
  expect(markup.replace(/<[^>]+>/g, "")).toContain("KalaVigyan, from IIT Kharagpur and its Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform.");
  expect(markup).toContain('<span class="whitespace-nowrap">AI-Enabled</span>');
  expect(markup).toContain('alt="Indian Institute of Technology Kharagpur"');
  expect(markup).toContain('alt="Development Commissioner (Handicrafts), Ministry of Textiles, Government of India"');
  expect(markup).toContain('alt="Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform"');
  expect(markup.match(/data-testid="partner-mark"/g)).toHaveLength(3);
  for (const mark of PARTNER_MARKS) {
    const file = join(FRONTEND, "public", mark.src);
    expect(existsSync(file), mark.src).toBe(true);
    expect(readFileSync(file).length, mark.src).toBeLessThan(80_000);
  }
  for (const svgFile of ["iit-kharagpur.svg", "centre-of-excellence.svg"]) {
    expect(readFileSync(join(FRONTEND, "public", "partners", svgFile), "utf8"), svgFile).not.toMatch(/<script|<metadata|on[a-z]+=/i);
  }
  const svg = readFileSync(join(FRONTEND, "public", "partners", "iit-kharagpur.svg"), "utf8");
  expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 267.538 299.737"')).toBe(true);
  expect(readFileSync(join(FRONTEND, "public", "partners", "centre-of-excellence.svg"), "utf8").startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"')).toBe(true);
  expect(readFileSync(join(FRONTEND, "public", "partners", "dc-handicrafts.webp")).subarray(8, 12).toString("latin1")).toBe("WEBP");
});

test("each partner's mark is a link to its own site, named with its address", () => {
  const markup = renderToStaticMarkup(createElement(PartnersFooter));
  const links = [...markup.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener noreferrer" class="kv-partner-link">([\s\S]*?)<\/a>/g)];
  expect(links.map((link) => link[1])).toEqual(["https://www.iitkgp.ac.in/", "https://aicraft.iitkgp.ac.in/", "https://handicrafts.nic.in/"]);
  expect(links.map((link) => link[2].match(/<span class="kv-partner-site">([^<]+)<\/span>/)?.[1])).toEqual(["iitkgp.ac.in", "aicraft.iitkgp.ac.in", "handicrafts.nic.in"]);
  for (const link of links) expect(link[2]).toContain('<span class="sr-only"> (opens in a new tab)</span>');
});

test("the landing's first screen carries the collection's counts once, and the collection section does not repeat them", () => {
  const markup = landing(landingContent(PAGE, idOf), landingCollection(CATALOGUE));
  expect(markup).toMatch(/data-testid="landing-hero"[\s\S]*data-testid="landing-stats"[\s\S]*data-testid="landing-collection"/);
  expect(markup.match(/data-testid="landing-stats"/g)).toHaveLength(1);
});
