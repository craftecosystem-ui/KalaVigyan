import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";

import { expect, test } from "@playwright/test";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import Link from "next/link";
import { renderToStaticMarkup } from "react-dom/server";

import { dynamicParams, generateStaticParams, GET } from "@/app/monographs/[name]/route";
import { CraftWaysList } from "@/components/explore/CraftWays";
import { SiteLink } from "@/components/ui/SiteLink";
import { atlasPlate } from "@/lib/atlasCollection";
import { hasBuiltMonograph, opensAsDocument } from "@/lib/builtMonographs";
import { parseCraftCatalogue, type CatalogueCraft, type CraftCatalogue } from "@/lib/craftCatalogueContract";
import { craftOrder, craftRank, hasCuratedCoverage, isMonograph } from "@/lib/craftOrder";
import { craftWays, type CraftWay } from "@/lib/craftWays";
import { EXPLORE_DOORS } from "@/lib/exploreDoors";
import { BUILT_FOOTER, builtPageWithWays, waysSection } from "@/lib/server/builtPageWays";

import nextConfig, { APPROVED_MONOGRAPHS, BUILT_PAGE_FILE, builtMonographRewrite, builtMonographs, handmadeMonographs, MONOGRAPHS_FOLDER } from "../next.config";

const SANGANERI = "Sanganeri-Hand-Block-Printing";
const FOLDER = "sanganeri-hand-block-printing";
const BUILT_PAGE = `/monographs/${FOLDER}`;
const BUILT_FILE = `${BUILT_PAGE}/${BUILT_PAGE_FILE}`;
const SENSITIVITIES = [false, true];
const SHARED = join(__dirname, "..", "..", "shared");

function matches(source: string, path: string, sensitive: boolean): boolean {
  return getPathMatch(source, { strict: true, sensitive, removeUnnamedParams: true })(path) !== false;
}

function servedAt(path: string): (string | null)[] {
  const rule = builtMonographRewrite(FOLDER);
  return SENSITIVITIES.map((sensitive) => (matches(rule.source, path, sensitive) ? rule.destination : null));
}

function publicTree(): string {
  const root = mkdtempSync(join(tmpdir(), "built-monographs-"));
  const write = (folder: string, file: string) => {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(join(root, folder, file), "<!doctype html><title>A page</title>\n");
  };
  write(FOLDER, BUILT_PAGE_FILE);
  write("bagru-hand-block-printing", "storyboard.md");
  write("kutch-ajrakh", BUILT_PAGE_FILE);
  write("kit", BUILT_PAGE_FILE);
  write("Not_A_Slug", BUILT_PAGE_FILE);
  writeFileSync(join(root, "loose.html"), "<!doctype html>\n");
  return root;
}

function catalogue(): CraftCatalogue {
  return parseCraftCatalogue(JSON.parse(readFileSync(join(SHARED, "craft.catalogue.golden.json"), "utf8")));
}

function linkType(href: string): unknown {
  return SiteLink({ href, children: "Read" }).type;
}

function withEnv<T>(name: string, listed: string, read: () => T): T {
  const before = process.env[name];
  process.env[name] = listed;
  try {
    return read();
  } finally {
    if (before === undefined) delete process.env[name];
    else process.env[name] = before;
  }
}

function withBuilt<T>(listed: string, read: () => T): T {
  return withEnv("NEXT_PUBLIC_BUILT_MONOGRAPHS", listed, () => withEnv("NEXT_PUBLIC_HANDMADE_MONOGRAPHS", listed, read));
}

test("a craft whose page is built in its own folder is listed, and no other folder is", () => {
  const root = publicTree();
  try {
    expect(builtMonographs(root)).toEqual([FOLDER]);
    expect(handmadeMonographs(root)).toEqual(["kutch-ajrakh", FOLDER]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  expect(builtMonographs(join(tmpdir(), "no-such-monographs-folder"))).toEqual([]);
});

test("a built page is served at its craft's address in any case, by Next's router and by a case-sensitive one alike", () => {
  for (const path of [`/crafts/${SANGANERI}`, `/crafts/${FOLDER}`, `/crafts/${SANGANERI.toUpperCase()}`]) {
    expect(servedAt(path), path).toEqual([BUILT_PAGE, BUILT_PAGE]);
  }
});

test("a craft without a built page, an edition, a language and the other routes keep the app's own page", () => {
  const kept = ["/crafts/Bagru-Hand-Block-Printing", `/crafts/${SANGANERI}-Revival`, `/crafts/${SANGANERI}/v2`, `/crafts/${SANGANERI}/hi`, `/crafts/${SANGANERI}/monograph`, "/crafts", `/categories/${SANGANERI}`];
  for (const path of kept) expect(servedAt(path), path).toEqual([null, null]);
});

test("the configuration serves exactly the built folders the repository holds and tells the client which they are", async () => {
  const rewrites = await nextConfig.rewrites!();
  if (Array.isArray(rewrites)) throw new Error("the rewrites are not phased");
  expect(rewrites.beforeFiles).toEqual(builtMonographs().map(builtMonographRewrite));
  expect(rewrites.afterFiles).toEqual([]);
  expect(rewrites.fallback).toEqual([]);
  expect(nextConfig.env?.NEXT_PUBLIC_BUILT_MONOGRAPHS).toBe(builtMonographs().join(","));
  expect(nextConfig.env?.NEXT_PUBLIC_HANDMADE_MONOGRAPHS).toBe(handmadeMonographs().join(","));
  expect(handmadeMonographs()).toEqual([...builtMonographs(), "kutch-ajrakh"].sort());
});

test("a built page's craft address stays open to search while its file's own address is kept out of it", async () => {
  const rules = await nextConfig.headers!();
  const hidden = rules.filter((rule) => rule.headers.some((header) => header.key === "X-Robots-Tag"));
  expect(hidden.map((rule) => rule.source)).toEqual([APPROVED_MONOGRAPHS]);
  for (const own of [BUILT_PAGE, BUILT_FILE]) expect(matches(APPROVED_MONOGRAPHS, own, false), own).toBe(true);
  expect(matches(APPROVED_MONOGRAPHS, `/crafts/${SANGANERI}`, false)).toBe(false);
});

test("a craft with a built page wears the Monograph badge, and a craft with neither page nor coverage does not", () => {
  const crafts = catalogue();
  const plain = crafts.crafts.find((craft) => craft.depth.coverage === null);
  const curated = crafts.crafts.find((craft) => craft.depth.coverage !== null);
  if (!plain || !curated) throw new Error("the golden catalogue holds a craft with coverage and one without");
  const family = crafts.categories.find((category) => category.id === plain.categoryId) ?? crafts.categories[0];
  const folder = plain.slug.toLowerCase();
  expect(withBuilt("", () => [isMonograph(plain), isMonograph(curated)])).toEqual([false, true]);
  expect(withBuilt(`other-craft,${folder}`, () => [isMonograph(plain), atlasPlate(family, plain).monograph, isMonograph(curated)])).toEqual([true, true, true]);
  expect(hasBuiltMonograph(plain.slug, folder)).toBe(true);
  expect(hasBuiltMonograph(plain.slug, `${folder}-revival`)).toBe(false);
  expect(hasBuiltMonograph("Kutch-Ajrakh", "")).toBe(false);
});

test("handmade pages come first, then populated crafts, then the rest with GI crafts ahead, each by name", () => {
  const [base] = catalogue().crafts;
  const craft = (slug: string, coverage: "FULL" | null, giStatus: "GI" | "NON_GI"): CatalogueCraft => ({ ...base, id: slug, slug, displayName: slug, giStatus, depth: { ...base.depth, coverage } });
  const crafts = [craft("Akin", null, "NON_GI"), craft("Zari", null, "GI"), craft("Beads", "FULL", "NON_GI"), craft("Yarn", null, "NON_GI"), craft("Clay", "FULL", "GI"), craft("Drum", null, "GI")];
  withBuilt("yarn,clay", () => {
    expect([...crafts].sort(craftOrder).map((one) => one.slug)).toEqual(["Clay", "Yarn", "Beads", "Drum", "Zari", "Akin"]);
    expect(crafts.map(craftRank)).toEqual([2, 2, 1, 0, 0, 2]);
  });
});

test("the landing's field counts read only crafts with curated coverage, never a built page alone", () => {
  const plain: CatalogueCraft | undefined = catalogue().crafts.find((craft) => craft.depth.coverage === null);
  if (!plain) throw new Error("the golden catalogue holds a craft without coverage");
  expect(withBuilt(plain.slug.toLowerCase(), () => [isMonograph(plain), hasCuratedCoverage(plain)])).toEqual([true, false]);
});

test("a link to a craft with a built page is a plain anchor that loads the page as a document, and a link to any other craft stays the client router's", () => {
  withBuilt(`other-craft,${FOLDER}`, () => {
    for (const href of [`/crafts/${SANGANERI}`, `/crafts/${FOLDER}`, `/crafts/${SANGANERI}#dough`, `/crafts/${SANGANERI}?tab=region`, `/crafts/${SANGANERI}/`]) expect(linkType(href), href).toBe("a");
    for (const href of ["/crafts/Bagru-Hand-Block-Printing", `/crafts/${SANGANERI}-Revival`, `/crafts/${SANGANERI}/hi`, `/crafts/${SANGANERI}/monograph`, "/crafts", `/categories/${SANGANERI}`, "/ask"]) expect(linkType(href), href).toBe(Link);
  });
  withBuilt("", () => expect(linkType(`/crafts/${SANGANERI}`)).toBe(Link));
});

test("a link to Explore loads the document, whose doors the server has drawn, and no other page's link does", () => {
  withBuilt("", () => {
    for (const href of ["/explore", "/explore/", "/explore?door=sounds", "/explore#explore-source-1"]) expect(linkType(href), href).toBe("a");
    for (const href of ["/explored", "/science", "/crafts/explore", "https://example.org/explore"]) expect(linkType(href), href).toBe(Link);
  });
});

test("only an address on this site opens as a document; another site's never does", () => {
  expect(opensAsDocument(`/crafts/${SANGANERI}`, FOLDER)).toBe(true);
  expect(opensAsDocument(`/crafts/${encodeURIComponent(SANGANERI)}`, FOLDER)).toBe(true);
  expect(opensAsDocument(`//example.org/crafts/${SANGANERI}`, FOLDER)).toBe(false);
  expect(opensAsDocument(`https://example.org/crafts/${SANGANERI}`, FOLDER)).toBe(false);
  expect(opensAsDocument(`crafts/${SANGANERI}`, FOLDER)).toBe(false);
});

const builtFile = (name: string) => readFileSync(join(MONOGRAPHS_FOLDER, name, BUILT_PAGE_FILE), "utf8");
const way = (label: string): CraftWay => ({ key: "k", door: `Door of ${label}`, label, href: `/to?a=1&b=${label}` });

test("every built page takes its craft's links just before its footer and keeps every other byte", () => {
  for (const name of builtMonographs()) {
    const file = builtFile(name);
    const ways = craftWays(name, EXPLORE_DOORS);
    const section = waysSection(ways);
    const served = builtPageWithWays(name, file, ways);
    for (const one of ways) expect(section, name).toContain(`href="${one.href}"`);
    expect(served.includes(`${section}${BUILT_FOOTER}`), name).toBe(true);
    expect(served.replace(section, "") === file, name).toBe(true);
    expect(builtPageWithWays(name, file, []) === file, `${name} with no feature`).toBe(true);
  }
  expect(craftWays(FOLDER, EXPLORE_DOORS).map((one) => one.key)).toEqual(expect.arrayContaining(["science", "trails", "sounds"]));
});

test("a built page and a generated page say the same links in the same order", () => {
  const read = (markup: string) => [...markup.matchAll(/<h2[^>]*>([^<]*)<|<span class="kicker">([^<]*)<|<a [^>]*href="([^"]*)"[^>]*>([^<]*)</g)].map((found) => found.slice(1).filter(Boolean));
  for (const name of builtMonographs()) {
    const ways = craftWays(name, EXPLORE_DOORS);
    const generated = read(renderToStaticMarkup(createElement(CraftWaysList, { ways })));
    expect(generated, name).toHaveLength(1 + 2 * ways.length);
    expect(read(waysSection(ways)), name).toEqual(generated);
  }
});

test("the links on a built page print their words as text, and a page without its one footer fails the build by name", () => {
  const section = waysSection([way(`<img src=x onerror="a('b')">`)]);
  expect(section).not.toContain("<img");
  expect(section).toContain("&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;</a>");
  expect(section).toContain('href="/to?a=1&amp;b=');
  expect(waysSection([])).toBe("");
  for (const page of ["<main></main>", `${BUILT_FOOTER}></footer>${BUILT_FOOTER}></footer>`]) expect(() => builtPageWithWays(FOLDER, page, [])).toThrow(new RegExp(`${FOLDER}/index\\.html must hold`));
});

test("each built page is made once, with the build, and answers as the file did", async () => {
  const [name] = builtMonographs();
  expect(withBuilt(builtMonographs().join(","), generateStaticParams)).toEqual(builtMonographs().map((one) => ({ name: one })));
  expect(withBuilt("", generateStaticParams)).toEqual([]);
  expect(dynamicParams).toBe(false);
  const answer = await GET(new Request("http://localhost/"), { params: Promise.resolve({ name }) });
  expect(answer.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(answer.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  expect(answer.headers.get("etag")).toMatch(/^"[0-9a-f]{32}"$/);
});
