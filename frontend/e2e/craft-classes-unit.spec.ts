import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AtlasLists } from "@/components/crafts/AtlasLists";
import { ledSubFamilyShelves } from "@/components/crafts/shelfLead";
import { classShelves, craftHref, familyShelf, readerCrafts, sortedFamilies, subFamilyShelves } from "@/lib/atlasCollection";
import { cardPicture, listedPicture, USED_BY_PERMISSION, type CardPicture, type ListedPicture } from "@/lib/cardPicture";
import { atlasAddress, CRAFT_CLASSES, classCounts, classLabel, craftClass, shownClasses, shownLine } from "@/lib/craftClasses";
import { parseCraftCatalogue, type CatalogueCraft } from "@/lib/craftCatalogueContract";
import listed from "@/lib/craftPictures.json";
import { builtPageWithCard } from "@/lib/server/builtPageCard";
import { handmadePictures, namedPicture, titlePicture } from "@/lib/server/handmadePictures";

import nextConfig, { handmadeMonographs, MONOGRAPHS_FOLDER } from "../next.config";

const FRONTEND = join(__dirname, "..");
const PUBLIC = join(FRONTEND, "public");
const GOLDEN = join(FRONTEND, "..", "shared", "craft.catalogue.golden.json");
const LISTED = Object.entries(listed as Record<string, ListedPicture>);
const OPEN_TERMS = /^(CC0( 1\.0)?|Public domain|CC BY(-SA)? \d\.\d( [a-z]{2})?|Government Open Data License - India \(GODL\))$/;
const UNPROVEN = [
  "Ahmedabad-Sodagari-Block-Print",
  "Hand-Made-Carpet-Of-Bhadohi",
  "Nirmal-Furniture",
  "Sandur-Lambani-Embroidery",
  "Lavancha-Craft",
  "Ganjifa-Cards-Of-Mysore",
  "Kolhapuri-Saj",
  "Tortoise-Shell-Carving",
  "Kallakurichi-Wood-Carving",
  "Screw-Pine-Craft-Of-Kerala",
  "Banaras-Sehnai",
  "Banaras-Tabla",
  "Bodo-Serja",
  "Bodo-Sifung",
  "Narasinghapettai-Nagaswaram",
  "Pokaran-Pottery",
  "Cow-Dung-Craft",
  "Willow-Cricket-Bat",
  "Adilabad-Dokra",
  "Aligarh-Tala",
  "Alleppey-Coir",
  "Amroha-Dholak",
  "Arumbavur-Wood-Carvings",
  "Ayodhya-Khadau",
  "Banaras-Metal-Casting-Craft",
  "Banaras-Mukhote",
  "Bareilly-Cane-Bamboo-Craft",
  "Bareilly-Zari-Zardoji",
  "Bell-Metal-Ware-Of-Datia-And-Tikamgarh",
  "Bhootakola-Craft",
  "Bodo-Gongona",
  "Bodo-Jotha",
  "Budithi-Bell-Brass-Metal-Craft",
  "Chhattisgarh-Teer-Kaman-Craft-Bow-Arrow",
  "Cowrie-Shell-Craft",
  "Dashavatar-Cards",
  "Dotora",
  "Gangor-Idol-Making",
  "Gesso-Painting",
  "Gond-Painting",
  "Hupari-Silver-Craft",
  "Hyderabad-Lac-Bangles",
  "Jalesar-Dhatu-Shilp-Metal-Craft",
  "Kite-Making",
  "Lace",
  "Lahauli-Knitted-Socks-Gloves",
  "Manamadurai-Pottery",
  "Mandar",
  "Metal-Casting",
  "Miraj-Sitar",
  "Mirzapur-Pital-Bartan",
  "Molela-Clay-Work",
  "Nachiarkoil-Kuthuvilakku-Nachiarkoil-Lamp",
  "Narsapur-Crochet-Lace-Products",
  "Nettle-Fibre",
  "Pashmina-Wool-Of-Ladakh",
  "Pilibhit-Bansuri",
  "Raja-Rani-Dolls",
  "Resin-Craft",
  "Rope-Making",
  "Sambhal-Horn-Craft",
  "Santoor-Making",
  "Saura-Painting",
  "Sea-Shell-Craft",
  "Split-Ply-Braiding",
  "Temple-Jewellery-Of-Nagercoil",
  "Terracotta-Jewellery",
  "Thaikkal-Rattan-Craft",
  "Thanka-Painting",
  "Tharu-Embroidery",
  "Tulsi-Kanthi-Mala",
  "Udayagiri-Wooden-Cutlery-2",
  "Veena-Making",
  "Villianur-Terracotta-Works",
  "Yakshagana-Puppetry"
];
const COUNTS = { handmade: 11, compiled: 21, open: 397 };

function crafts(): CatalogueCraft[] {
  return parseCraftCatalogue(JSON.parse(readFileSync(GOLDEN, "utf8"))).crafts;
}

function withPictures<T>(pictures: Record<string, CardPicture>, read: () => T): T {
  const before = process.env.NEXT_PUBLIC_HANDMADE_PICTURES;
  process.env.NEXT_PUBLIC_HANDMADE_PICTURES = JSON.stringify(pictures);
  try {
    return read();
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_HANDMADE_PICTURES;
    else process.env.NEXT_PUBLIC_HANDMADE_PICTURES = before;
  }
}

test("the address says which classes are shown, always in their order, and nothing ticked means the first one", () => {
  expect(shownClasses(null)).toEqual(["handmade"]);
  expect(shownClasses("")).toEqual(["handmade"]);
  expect(shownClasses("elsewhere")).toEqual(["handmade"]);
  expect(shownClasses("open,handmade")).toEqual(["handmade", "open"]);
  expect(shownClasses("compiled")).toEqual(["compiled"]);
});

test("a class or a search is written into the address without losing the other", () => {
  expect(atlasAddress("/crafts", "", { classes: ["open", "handmade"] })).toBe("/crafts?show=handmade,open");
  expect(atlasAddress("/crafts", "?q=indigo", { classes: ["compiled"] })).toBe("/crafts?q=indigo&show=compiled");
  expect(atlasAddress("/crafts", "?q=indigo&show=compiled", { classes: ["handmade"] })).toBe("/crafts?q=indigo");
  expect(atlasAddress("/crafts", "?show=compiled", { classes: [] })).toBe("/crafts");
  expect(atlasAddress("/crafts", "?show=handmade,open", { query: "lost wax" })).toBe("/crafts?show=handmade,open&q=lost+wax");
  expect(atlasAddress("/crafts", "?show=open&q=indigo", { query: "" })).toBe("/crafts?show=open");
});

test("the counts are counted from the crafts, and the line says how many of all are shown", () => {
  const found = crafts();
  const counts = classCounts(found);
  expect(counts.handmade + counts.compiled + counts.open).toBe(found.length);
  expect(counts.compiled).toBe(found.filter((craft) => craft.depth.coverage !== null).length);
  expect(classLabel("open", COUNTS)).toBe("Open for research (397)");
  expect(shownLine(["handmade"], COUNTS)).toBe("Showing 11 of 429 crafts");
  expect(shownLine(["handmade", "compiled", "open"], COUNTS)).toBe("Showing all 429 crafts");
});

test("a craft that only gains a picture stays open for research", () => {
  const pictured = crafts().filter((craft) => craft.depth.coverage === null && cardPicture(craft) !== null);
  expect(pictured.map((craft) => craft.slug)).toContain("Phulkari");
  for (const craft of pictured) expect(craftClass(craft), craft.slug).toBe("open");
});

test("each handmade page brings the picture of its title, or the one it names, with its own words and credit", () => {
  const pictures = handmadePictures(MONOGRAPHS_FOLDER, handmadeMonographs());
  expect(Object.keys(pictures)).toEqual(handmadeMonographs());
  for (const [name, picture] of Object.entries(pictures)) {
    expect(existsSync(join(PUBLIC, picture.src)), name).toBe(true);
    expect(picture.src, name).toContain(`/monographs/${name}/img/`);
    expect(picture.alt.length, name).toBeGreaterThan(20);
    expect(picture.credit, name).toMatch(/^Photo: /);
    expect(picture.pageUrl, name).toMatch(/^https:\/\//);
    expect((picture.width ?? 0) > 0 && (picture.height ?? 0) > 0, name).toBe(true);
  }
  expect(pictures["bidriware"].src).toContain("hookah-bowl-roses-cleveland");
  expect(pictures["nizamabad-black-pottery"].src).toContain("nizamabad-black-clay-pottery-commons");
  expect(pictures["konark-stone-carving"].src).toContain("card-buddha-head-on-dark-ground");
  expect(JSON.parse(nextConfig.env?.NEXT_PUBLIC_HANDMADE_PICTURES ?? "")).toEqual(pictures);
});

test("a page without a whole title picture, or naming one its credits do not hold, fails the build by name", () => {
  expect(() => titlePicture("a-craft", "<body><p>No picture</p></body>", null)).toThrow(/a-craft\/index\.html holds no title picture/);
  expect(() => titlePicture("a-craft", '<body><figure><img src="/x.jpg" width="9" height="9" alt="A pot"></figure></body>', null)).toThrow(/a-craft/);
  expect(() => namedPicture("a-craft", "lost", {}, null)).toThrow(/names lost/);
});

test("a handmade page's own picture stands before any other its craft has", () => {
  const craft = crafts().find((one) => one.slug === "Kutch-Ajrakh")!;
  const own: CardPicture = { src: "/own.jpg", width: 960, height: 720, alt: "Its own", credit: "Photo: The Centre", pageUrl: "https://example.org/", focus: null };
  expect(cardPicture(craft)?.src).toBe(craft.hero?.url);
  expect(withPictures({ "kutch-ajrakh": own }, () => cardPicture(craft))).toEqual(own);
});

test("every listed picture is a small copy on this site under terms the site may show, with its maker, its page and its words", () => {
  for (const [slug, picture] of LISTED) {
    const file = join(PUBLIC, "craft-pictures", picture.file);
    expect(existsSync(file), slug).toBe(true);
    expect(readFileSync(file).byteLength, `${slug} weighs too much`).toBeLessThan(260_000);
    expect(picture.width, slug).toBeLessThanOrEqual(960);
    expect(picture.author.trim(), slug).not.toBe("");
    expect(picture.alt.length, slug).toBeGreaterThan(20);
    if (picture.licence === USED_BY_PERMISSION) continue;
    expect(picture.licence, slug).toMatch(OPEN_TERMS);
    if (picture.licence.includes("GODL")) expect([picture.author, picture.licenceUrl].join(" "), slug).toMatch(/Government of India.* https:\/\/data\.gov\.in\//);
    expect(picture.pageUrl, slug).toMatch(/^https:\/\/(commons\.wikimedia\.org\/wiki\/File:|www\.flickr\.com\/photos\/|clevelandart\.org\/art\/|www\.metmuseum\.org\/art\/collection\/search\/|archive\.org\/details\/|www\.frontiersin\.org\/articles\/)/);
    expect(listedPicture(picture).credit, slug).toMatch(/, via (Wikimedia Commons|Flickr|clevelandart\.org|metmuseum\.org|Internet Archive|Frontiers in Plant Science)(, (converted from PNG to JPEG, )?(cropped and )?resized|, compressed)?$/);
  }
});

test("a museum's picture used by permission says so with its object number, is never called a licence, and names its artist (decision 0310)", () => {
  const permitted = LISTED.filter(([, picture]) => picture.licence === USED_BY_PERMISSION);
  expect(permitted).toHaveLength(58);
  for (const [slug, picture] of permitted) {
    expect(picture.licenceUrl, slug).toBeNull();
    expect(picture.pageUrl, slug).toMatch(/^https:\/\/collections\.vam\.ac\.uk\/item\/O\d+\/$/);
    expect(picture.objectNumber, slug).toBeTruthy();
    expect(listedPicture(picture).credit, slug).toContain(`Photo: © Victoria and Albert Museum, London, used by permission, ${picture.objectNumber}`);
  }
  const credit = (slug: string) => listedPicture((listed as Record<string, ListedPicture>)[slug]).credit;
  expect(credit("Ganjifa-Cards-Of-Mysore")).toMatch(/^Work: Raghupathi Bhat\. Photo: /);
  expect(credit("Srikalahasthi-Kalamkari")).toMatch(/^Work: Sri Jonnalagadda Gurappa Chetty\. Photo: /);
  expect(credit("Sujini-Embroidery-Work-Of-Bihar")).toMatch(/^Work: Swati Kalsi for Jiyo!, /);
});

test("a picture that is not proven to show its craft says on the card what it shows", () => {
  const notes = listed as Record<string, ListedPicture>;
  for (const slug of UNPROVEN) expect(notes[slug]?.note?.length ?? 0, slug).toBeGreaterThan(20);
});

test("a built page is shared with the picture of its card, at its full address", () => {
  const picture: CardPicture = { src: "/monographs/a/img/b.jpg", width: 960, height: 720, alt: 'A "good" pot', credit: "Photo: A, CC0", pageUrl: "https://example.org/", focus: null };
  const page = builtPageWithCard('<head><title>KalaVigyan · A</title>\n<meta name="description" content="About A.">\n</head><body></body>', picture);
  expect(page).toContain('<meta property="og:image" content="https://kalavigyan.vercel.app/monographs/a/img/b.jpg">');
  expect(page).toContain('<meta property="og:title" content="KalaVigyan · A">');
  expect(page).toContain("A &quot;good&quot; pot Photo: A, CC0");
  expect(page.indexOf("og:image")).toBeLessThan(page.indexOf("</head>"));
  expect(() => builtPageWithCard("<body></body>", picture)).toThrow(/share card/);
});

test("a picture under non-commercial terms does not leave the site in a share card (decision 0258)", () => {
  const picture: CardPicture = { src: "/a.jpg", width: 960, height: 720, alt: "A bead", credit: "Photo: © Victoria and Albert Museum, London, V&A non-commercial terms", pageUrl: "https://example.org/", focus: null };
  const page = builtPageWithCard("<head><title>A</title></head>", picture);
  expect(page).toContain('property="og:title"');
  expect(page).not.toContain("og:image");
  expect(page).toContain('<meta name="twitter:card" content="summary">');
});

test("a picture used by permission does not leave the site in a share card", () => {
  const picture: CardPicture = { src: "/a.jpg", width: 960, height: 720, alt: "A bead", credit: "Photo: © Victoria and Albert Museum, London, used by permission, IS.1-1983", pageUrl: "https://example.org/", focus: null };
  expect(builtPageWithCard("<head><title>A</title></head>", picture)).not.toContain("og:image");
});

test("a shelf's large first card never holds a picture that carries a doubt: the next craft with a sure picture leads", () => {
  const body = parseCraftCatalogue(JSON.parse(readFileSync(GOLDEN, "utf8")));
  const [family] = sortedFamilies(body);
  const open = crafts().find((craft) => craft.slug === "Phulkari")!;
  const named = (slug: string): CatalogueCraft => ({ ...open, id: slug, slug, hero: null });
  const doubtful = named("Ahmedabad-Sodagari-Block-Print");
  const plain = named("Malerkotla-Zari-Works");
  const shelf = familyShelf(family, [doubtful, plain, named("Banaras-Zardozi")], 0);
  expect(shelf.lead?.craft.slug).toBe("Banaras-Zardozi");
  expect(shelf.plates.map((plate) => plate.craft.slug)).toEqual([doubtful.slug, plain.slug]);
  expect(shelf.plates[0].picture?.note).toContain("Sodagari");
  expect(familyShelf(family, [doubtful, plain], 0).lead?.craft.slug).toBe(plain.slug);
  expect(familyShelf(family, [doubtful], 0)).toMatchObject({ lead: null, plates: [{ craft: { slug: doubtful.slug } }] });
});

test("no shelf of the whole atlas or of a family's page is led by a picture that carries a doubt", () => {
  const body = parseCraftCatalogue(JSON.parse(gunzipSync(readFileSync(join(__dirname, "atlasFixture.json.gz"))).toString("utf8")));
  const shelves = [...CRAFT_CLASSES.flatMap((one) => classShelves(body, one)), ...sortedFamilies(body).flatMap((family) => ledSubFamilyShelves(subFamilyShelves(body, family)))];
  expect(shelves.length).toBeGreaterThan(20);
  for (const shelf of shelves) expect(shelf.lead?.picture?.note ?? null, shelf.name).toBeNull();
});

test("the page as the server writes it links every craft by its address, whatever is shown", () => {
  const body = parseCraftCatalogue(JSON.parse(readFileSync(GOLDEN, "utf8")));
  const html = renderToStaticMarkup(createElement(AtlasLists, { catalogue: body }));
  for (const craft of readerCrafts(body)) expect(html, craft.slug).toContain(`href="${craftHref(craft)}"`);
  expect(html).toContain("https://creativecommons.org/licenses/");
});
