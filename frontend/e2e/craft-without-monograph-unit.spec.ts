import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CraftWithoutMonograph } from "../components/craft/CraftWithoutMonograph";
import { checkedCraftPage } from "../lib/craftPageChecks";
import { craftPageShape, type CraftPage, type NativeName } from "../lib/craftPageContract";
import { plateMaterial } from "../lib/craftPlate";
import { craftRecordView, provenanceParts, recordNativeName, recordProvenance, REGISTER_DESCRIPTION_CREDIT } from "../lib/craftRecord";
import { parseShape } from "../lib/shape";

const REGISTER_PAGE = join(__dirname, "..", "..", "shared", "craft.page.register.golden.json");
const KASUTI: NativeName = { text: "ಕಸೂತಿ", lang: "kn", script: "Knda", sourceId: "wikidata-label", sourceKind: "WIKIDATA", reviewed: true };
const GAP_WORDS = /not built yet|coming soon|no data|not enough cited evidence|0 results|not curated|nothing here yet/i;

function registerPage(edit: (page: CraftPage) => void = () => undefined): CraftPage {
  const body = JSON.parse(readFileSync(REGISTER_PAGE, "utf8")) as CraftPage;
  edit(body);
  return checkedCraftPage(parseShape(craftPageShape, body));
}

test("a craft without a monograph reads its label, its record and three questions from the craft list", () => {
  const record = craftRecordView(registerPage());
  expect(record).toMatchObject({
    slug: "Farrukhabad-Prints",
    name: "Farrukhabad Prints",
    nativeName: null,
    family: "Textiles · Hand block printing",
    plateKicker: "Hand block printing",
    material: "textile",
    gi: "Registered geographical indication",
    place: "Uttar Pradesh",
    provenance: ["From the KalaVigyan craft list"],
    start: "Start the research on Farrukhabad Prints"
  });
  expect(record.facts).toEqual([
    { label: "Family", value: "Textiles" },
    { label: "Sub-family", value: "Hand block printing" },
    { label: "Home state", value: "Uttar Pradesh" },
    { label: "Practised in", value: "Uttar Pradesh" }
  ]);
  expect(record.questions.map((question) => question.href)).toEqual([
    "/ask?q=How+do+mordants+and+dyes+fix+the+colours+of+Farrukhabad+Prints+in+the+cloth%3F&craft=Farrukhabad-Prints",
    "/ask?q=What+are+the+stages+of+Farrukhabad+Prints%2C+from+plain+cloth+to+finished+print%3F&craft=Farrukhabad-Prints",
    "/ask?q=What+do+local+water+and+climate+give+to+the+colours+of+Farrukhabad+Prints%3F&craft=Farrukhabad-Prints"
  ]);
});

test("the label names every state the craft list records, as the list and the map below it do", () => {
  const record = craftRecordView(registerPage((page) => (page.craft.stateOfPractice = ["Karnataka", "Maharashtra"])));
  expect(record.place).toBe("Karnataka, Maharashtra");
  expect(record.states).toEqual(["Karnataka", "Maharashtra"]);
});

test("a sourced, reviewed own-script name stands with the English name and names its source; any other is held back", () => {
  expect(recordNativeName(KASUTI)).toEqual({ text: "ಕಸೂತಿ", lang: "kn", script: "Knda", sourceId: "wikidata-label", sourceKind: "wikidata", reviewed: true });
  expect(recordProvenance(KASUTI)).toBe("From the KalaVigyan craft list · Kannada name: Wikidata, CC0");
  expect(provenanceParts(KASUTI)).toEqual(["From the KalaVigyan craft list", "Kannada name: Wikidata, CC0"]);
  expect(recordProvenance({ ...KASUTI, reviewed: false })).toBe("From the KalaVigyan craft list");
  expect(recordNativeName({ ...KASUTI, script: null })).toBeNull();
  const named = craftRecordView(registerPage((page) => (page.masthead.nativeName = KASUTI)));
  const html = renderToStaticMarkup(createElement(CraftWithoutMonograph, { record: named }));
  expect(html).toContain('<span lang="kn" data-script="Knda" dir="ltr">ಕಸೂತಿ</span>');
  expect(html).toContain('<div class="kv-label-prov"><span>From the KalaVigyan craft list</span><span>Kannada name: Wikidata, CC0</span></div>');
});

test("the page is the plate at the masthead, the label as h1, what the list records and research to start, with no rail or citation", () => {
  const html = renderToStaticMarkup(createElement(CraftWithoutMonograph, { record: craftRecordView(registerPage()) }));
  expect(html.match(/<h1/g)).toHaveLength(1);
  expect(html).toContain('lang="en"');
  expect(html.match(/data-testid="typographic-plate"/g)).toHaveLength(2);
  expect(html).toContain('data-size="masthead"');
  expect(html.match(/<dt/g)).toHaveLength(4);
  expect(html.match(/<figure/g)).toHaveLength(1);
  expect(html).toMatch(/<h2[^>]*>Start the research on Farrukhabad Prints<\/h2>/);
  expect(html.match(/href="\/ask\?q=/g)).toHaveLength(3);
  expect(html).toContain("From the KalaVigyan craft list");
  for (const absent of ['data-testid="chapter-rail"', 'data-testid="cite-this"']) expect(html).not.toContain(absent);
  expect(html.replace(/<[^>]+>/g, " ")).not.toMatch(GAP_WORDS);
});

test("each craft family takes its material ground, and painting, instruments and toys their own inside More crafts", () => {
  expect(plateMaterial("Textiles", "Embroidery")).toBe("textile");
  expect(plateMaterial("Natural fibre and grass", "Cane and bamboo")).toBe("fibre");
  expect(plateMaterial("Clay", null)).toBe("clay");
  expect(plateMaterial("More crafts", "Folk painting")).toBe("paint");
  expect(plateMaterial("More crafts", "Musical instruments")).toBe("instr");
  expect(plateMaterial("More crafts", "Figurines and toys")).toBe("toys");
  expect(plateMaterial("More crafts", "Jewellery")).toBe("misc");
  expect(plateMaterial(null, null)).toBe("misc");
});

test("the craft list's own description is shown on the record, marked as the list's, and nothing when the list has none", () => {
  const text = "Farrukhabad prints are hand block printed textiles from Farrukhabad in Uttar Pradesh.";
  const described = craftRecordView(registerPage((page) => (page.craft.registerDescription = text)));
  expect(described.description).toBe(text);
  const html = renderToStaticMarkup(createElement(CraftWithoutMonograph, { record: described }));
  expect(html).toContain('data-testid="craft-register-description"');
  expect(html).toContain(text);
  expect(html).toContain(REGISTER_DESCRIPTION_CREDIT.replace("'", "&#x27;"));
  const bare = craftRecordView(registerPage());
  expect(bare.description).toBeNull();
  expect(renderToStaticMarkup(createElement(CraftWithoutMonograph, { record: bare }))).not.toContain("craft-register-description");
});
