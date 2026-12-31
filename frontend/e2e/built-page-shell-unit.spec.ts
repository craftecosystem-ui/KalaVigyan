import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { sourcesOfCraft } from "@/lib/handmadeSources";
import { builtPageInShell, EARLIER_EDITIONS, EARLIER_SCRIPT, earlierEdition, FIELD_SCRIPT, makersChapter, PRINT_LABEL, PRINT_SCRIPT } from "@/lib/server/builtPageShell";
import { handmadeSourceCounts } from "@/lib/server/handmadeSourceCounts";

import { builtMonographs, MONOGRAPHS_FOLDER } from "../next.config";

const FIELD = readFileSync(join(MONOGRAPHS_FOLDER, "kit", "field.js"), "utf8");
const EARLIER = readFileSync(join(MONOGRAPHS_FOLDER, "kit", "earlier.js"), "utf8");
const PRINT = readFileSync(join(MONOGRAPHS_FOLDER, "kit", "print.js"), "utf8");
const page = (name: string) => readFileSync(join(MONOGRAPHS_FOLDER, name, "index.html"), "utf8");

const voice = (at: number) => ({ itemId: `v${at}`, quote: `शब्द ${at}`, language: "hi", english: `Word ${at}`, englishSource: "MACHINE", citation: `Recording ${at}`, recordingId: null, audioPath: null, workshop: "a place not shown" });
const photo = (at: number) => ({ itemId: `p${at}`, imageUrl: `https://field.test/${at}.jpg`, width: 4, height: 3, caption: null, alt: `Photo ${at}`, credit: `Credit ${at}`, credited: ["a name not shown"], workshop: "a workshop not shown", takenOn: "2026-01-01", groups: [{ kind: "TOOL", key: "t", label: "Tools" }], statement: "All rights reserved.", rightsHolder: "The Centre", licence: null });

async function opened(browserPage: Page, answers: (kind: string, cursor: string | null) => object | null): Promise<void> {
  await browserPage.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><html><body><main><details><summary>More</summary><p>Folded</p></details><button data-kv-print><span>${PRINT_LABEL}</span></button><div data-kv-field="a-craft" hidden></div></main><script>${FIELD}</script><script>${PRINT}</script></body></html>` });
    if (!url.pathname.startsWith("/api/crafts/a-craft/field-voices")) return route.fulfill({ status: 404, body: "" });
    const answer = answers(url.searchParams.get("kind") ?? "", url.searchParams.get("cursor"));
    return answer ? route.fulfill({ json: answer }) : route.fulfill({ status: 503, body: "" });
  });
  await browserPage.goto("http://page.test/");
}

test("every handmade page has its makers' chapter, and the recorded words, Print and both scripts are written once", () => {
  for (const name of builtMonographs()) {
    const served = builtPageInShell(name, page(name));
    const next = page(name).slice(makersChapter(name, page(name)).end).slice(0, 80);
    expect(served.split(`<div class="kv-field" data-kv-field="${name}" hidden></div>\n${next}`).length - 1, name).toBe(1);
    expect(served.split("data-kv-print").length - 1, name).toBe(1);
    for (const script of [FIELD_SCRIPT, PRINT_SCRIPT]) expect(served.split(script).length - 1, `${name} ${script}`).toBe(1);
    const earlier = EARLIER_EDITIONS[name];
    expect(served.split(EARLIER_SCRIPT).length - 1, name).toBe(earlier ? 1 : 0);
    for (const format of ["pdf", "docx"]) expect(served.split(`data-kv-earlier="/api/crafts/${earlier?.slug}/monograph/${format}"`).length - 1, `${name} ${format}`).toBe(earlier ? 1 : 0);
  }
  for (const [name, { slug }] of Object.entries(EARLIER_EDITIONS)) expect(slug.toLowerCase()).toBe(name);
});

test("the earlier edition's files are asked for on a click only, saved under their own name, and a failure is said", async ({ page: browserPage }) => {
  const asked: string[] = [];
  let answers = true;
  await browserPage.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><html><body><main>${earlierEdition("bidriware")}</main><script>${EARLIER}</script></body></html>` });
    if (url.pathname === "/favicon.ico") return route.fulfill({ status: 404, body: "" });
    asked.push(url.pathname);
    if (url.hostname === "files.test") return route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, body: "the file" });
    return answers ? route.fulfill({ json: { fileName: "Monograph_Bidriware_v36.pdf", url: "https://files.test/one" } }) : route.fulfill({ status: 503, body: "" });
  });
  await browserPage.goto("https://page.test/");
  await expect(browserPage.locator(".kv-earlier")).toContainText("version 36 as of");
  await browserPage.waitForTimeout(300);
  expect(asked).toEqual([]);
  const saved = browserPage.waitForEvent("download");
  await browserPage.getByRole("button", { name: "PDF" }).click();
  expect((await saved).suggestedFilename()).toBe("Monograph_Bidriware_v36.pdf");
  await expect(browserPage.locator(".kv-earlier [role=status]")).toHaveText("Saved as Monograph_Bidriware_v36.pdf");
  expect(asked).toEqual(["/api/crafts/Bidriware/monograph/pdf", "/one"]);
  answers = false;
  await browserPage.getByRole("button", { name: "Word" }).click();
  await expect(browserPage.locator(".kv-earlier [role=status]")).toContainText("could not be made just now");
});

test("the first recorded words and pictures stand in the page, the rest open on request, and nothing the old page left out is shown", async ({ page: browserPage }) => {
  await opened(browserPage, (kind, cursor) => {
    const from = cursor ? 25 : 0;
    if (kind === "quotes") return { total: 30, nextCursor: cursor ? null : "25", quotes: Array.from({ length: cursor ? 5 : 25 }, (_, at) => voice(from + at)), images: [] };
    return { total: 2, nextCursor: null, quotes: [], images: [photo(1), photo(2)] };
  });
  await expect(browserPage.locator("[data-field-voice]")).toHaveCount(4);
  await expect(browserPage.locator("[data-field-photo]")).toHaveCount(2);
  await expect(browserPage.locator("[data-field-voice]").first()).toContainText("Machine translation");
  await expect(browserPage.locator("[data-kv-field] audio")).toHaveCount(0);
  await browserPage.getByRole("button", { name: "Show all 30 quotes" }).click();
  await expect(browserPage.locator("[data-field-voice]")).toHaveCount(30);
  await browserPage.getByRole("button", { name: "Show fewer" }).click();
  await expect(browserPage.locator("[data-field-voice]")).toHaveCount(4);
  expect(await browserPage.locator("[data-kv-field]").textContent()).not.toContain("not shown");
});

test("a craft without recordings shows nothing, and an endpoint that does not answer is said in one line", async ({ page: browserPage }) => {
  await opened(browserPage, (kind) => ({ total: 0, nextCursor: null, quotes: [], images: [], kind }));
  await browserPage.waitForTimeout(500);
  await expect(browserPage.locator("[data-kv-field]")).toBeHidden();
  await browserPage.unrouteAll();
  await opened(browserPage, () => null);
  await expect(browserPage.locator("[data-kv-field] [role=status]")).toContainText("could not be read just now");
  await expect(browserPage.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("Print opens what is folded and prints in light, then puts the page back", async ({ page: browserPage }) => {
  await browserPage.addInitScript(() => {
    window.print = () => {
      const folded = document.querySelector("details");
      document.body.dataset.printed = `${document.documentElement.getAttribute("data-theme")} ${folded?.open}`;
    };
  });
  await opened(browserPage, () => null);
  await browserPage.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await browserPage.locator("[data-kv-print]").click();
  await expect(browserPage.locator("body")).toHaveAttribute("data-printed", "light true");
  await expect(browserPage.locator("[data-kv-print]")).toHaveText(PRINT_LABEL);
  expect(await browserPage.evaluate(() => [document.documentElement.getAttribute("data-theme"), document.querySelector("details")?.open])).toEqual(["dark", false]);
});

test("a card that names a handmade page's sources takes the number from that page", () => {
  const counts = handmadeSourceCounts(MONOGRAPHS_FOLDER, builtMonographs());
  for (const name of builtMonographs()) expect(counts[name], name).toBeGreaterThan(0);
  expect(sourcesOfCraft("Sanganeri Hand Block Printing", 18, counts)).toBe(counts["sanganeri-hand-block-printing"]);
  expect(sourcesOfCraft("Another Craft", 7, counts)).toBe(7);
});
