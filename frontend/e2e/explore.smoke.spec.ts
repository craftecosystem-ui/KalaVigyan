import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Browser, type BrowserContextOptions, type Locator, type Page } from "@playwright/test";

import { craftWays, type CraftWay } from "../lib/craftWays";
import { EXPLORE_DOORS, EXPLORE_PATH } from "../lib/exploreDoors";
import { builtPageWithCard } from "../lib/server/builtPageCard";
import { builtPageInShell } from "../lib/server/builtPageShell";
import { builtPageWide } from "../lib/server/builtPageWide";
import { builtPageWithWays } from "../lib/server/builtPageWays";
import { doorsInBuild } from "../lib/server/exploreRoutes";
import { handmadePicture } from "../lib/server/handmadePictures";
import { BUILT_PAGE_FILE, builtMonographs, MONOGRAPHS_FOLDER } from "../next.config";

import { contextOptions, DESKTOP, SMALL_PHONE, TABLET, type Width } from "./production/matrix";
import { UNREADABLE_IDEA } from "./scienceSmokeApi";
import { smokeApiAddress } from "./smokeApi";

const FIRST_LOAD_LIMIT = 3 * 1024 * 1024;
const TARGET_PX = 44;
const PART_PX = 2400;
const BUILT = doorsInBuild(join(__dirname, "..", "app"));
const DOORS = EXPLORE_DOORS.filter((door) => BUILT.includes(door.key));
const NARROW_TABLET: Width = { key: "narrow-tablet", label: "Tablet 640", device: "Pixel 7", viewport: { width: 640, height: 900 } };
const EDGE_TABLET: Width = { key: "edge-tablet", label: "Tablet 768", device: "Pixel 7", viewport: { width: 768, height: 1024 } };
const NAV_WIDTHS = [SMALL_PHONE, NARROW_TABLET, EDGE_TABLET, TABLET, DESKTOP];
const ONE_ROW_FROM = 768;
const FIRST_SCREENS = [SMALL_PHONE, NARROW_TABLET, TABLET, DESKTOP];
const SAME_AS_THE_FILE = ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"];

const BUILT_PAGE_WIDTHS = [SMALL_PHONE, DESKTOP] as const;

const SCRIPTS = "**/_next/static/chunks/**/*.js*";
const DOOR_CODE = /explore-play|kv-trail-cardmap|science-change/;
const DOOR_PICTURE = "figure, [data-testid=science-change], [data-testid=explore-play]";
const DRAWN = `[data-testid=explore-door]:has(${DOOR_PICTURE})`;

function countEmptyDoors(): void {
  const seen = window as unknown as { emptyDoors: number };
  seen.emptyDoors = 0;
  const look = () => {
    const doors = document.readyState === "loading" ? [] : [...document.querySelectorAll("[data-testid=explore-door]")];
    seen.emptyDoors += doors.filter((door) => !door.querySelector("figure, [data-testid=science-change], [data-testid=explore-play]")).length;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

async function holdScripts(page: Page, wanted: (code: string) => boolean): Promise<{ count: () => number; release: () => Promise<void> }> {
  let count = 0;
  let open: () => void = () => undefined;
  const opening = new Promise<void>((resolve) => {
    open = resolve;
  });
  await page.route(SCRIPTS, async (route) => {
    const response = await route.fetch();
    if (wanted(await response.text())) {
      count += 1;
      await opening;
    }
    await route.fulfill({ response });
  });
  return {
    count: () => count,
    release: async () => {
      open();
      await page.waitForLoadState("load");
    }
  };
}

test.describe.configure({ timeout: 120_000 });

test.beforeAll(() => {
  test.skip(test.info().project.name !== "desktop" || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

async function opened(browser: Browser, options: BrowserContextOptions, path: string): Promise<{ page: Page; errors: string[] }> {
  const page = await (await browser.newContext(options)).newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  expect((await page.goto(path, { waitUntil: "networkidle" }))?.status()).toBe(200);
  return { page, errors };
}

const shot = (page: Page, name: string) => page.screenshot({ path: test.info().outputPath(`${name}.png`) });

async function whole(page: Page, name: string): Promise<void> {
  for (const image of await page.locator("main img").all()) {
    await expect(async () => {
      await image.scrollIntoViewIfNeeded({ timeout: 5000 });
      expect(await image.evaluate((node) => (node as HTMLImageElement).naturalWidth, null, { timeout: 5000 }), "the picture's drawn width").toBeGreaterThan(0);
    }).toPass({ timeout: 30_000 });
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const { width, height } = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight }));
  for (let y = 0, part = 1; y < height; y += PART_PX, part += 1) {
    await page.screenshot({ path: test.info().outputPath(`${name}-${part}.png`), fullPage: true, clip: { x: 0, y, width, height: Math.min(PART_PX, height - y) }, animations: "disabled" });
  }
}

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const width of FIRST_SCREENS) {
  test(`each door leads in turn at ${width.key}, its picture and link on the first screen`, async ({ browser }) => {
    for (const door of DOORS) {
      const { page, errors } = await opened(browser, contextOptions(width, "light"), `${EXPLORE_PATH}?door=${door.key}`);
      const lead = page.locator("[data-lead]");
      await expect(lead).toHaveAttribute("data-door", door.key);
      await expect(page.getByTestId("explore-door")).toHaveCount(DOORS.length);
      await shot(page, `explore-${door.key}-${width.key}`);
      await expect.soft(lead.getByTestId("door-link"), `${door.key}'s link on the first screen`).toBeInViewport({ ratio: 1 });
      await expect.soft(lead.locator("figure, [data-testid=explore-play]").first(), `${door.key}'s picture on the first screen`).toBeInViewport({ ratio: 0.4 });
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      if (door === DOORS[0]) await whole(page, `explore-whole-${width.key}`);
      expect(errors).toEqual([]);
      await page.context().close();
    }
  });
}

test("today's door leads by itself, and every door answers and holds its heading", async ({ browser }) => {
  const { page } = await opened(browser, contextOptions(DESKTOP, "light"), EXPLORE_PATH);
  await expect(page.locator("[data-lead]")).toContainText("Today’s way in");
  const links = await page.getByTestId("door-link").evaluateAll((found) => found.map((link) => link.getAttribute("href")));
  expect([...links].sort()).toEqual(DOORS.map((door) => door.href).sort());
  for (const door of DOORS) {
    expect((await page.goto(door.href))?.status(), door.href).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(door.opens);
    await expect(page.getByTestId("public-nav").getByRole("link", { name: "Explore", exact: true })).toHaveAttribute("aria-current", "page");
  }
  await page.context().close();
});

test("every entry of the bar is in reach with no sideways scroll, with larger text too", async ({ browser }) => {
  for (const width of NAV_WIDTHS) {
    for (const larger of [false, true]) {
      const { page } = await opened(browser, contextOptions(width, "light"), EXPLORE_PATH);
      if (larger) await page.evaluate(() => document.documentElement.setAttribute("data-larger-text", "true"));
      const at = `${width.key}${larger ? " larger" : ""}`;
      const links = page.getByTestId("public-nav").getByRole("link");
      await expect(links).toHaveCount(5);
      for (const link of await links.all()) {
        const box = (await link.boundingBox())!;
        expect.soft(box.x, `${await link.textContent()} at ${at}`).toBeGreaterThanOrEqual(0);
        expect.soft(box.x + box.width, `${await link.textContent()} at ${at}`).toBeLessThanOrEqual(width.viewport.width);
        expect.soft(Math.min(box.width, box.height), `${await link.textContent()}'s target at ${at}`).toBeGreaterThanOrEqual(TARGET_PX);
      }
      expect.soft(await sideways(page), at).toBeLessThanOrEqual(0);
      const [first, last] = [(await links.first().boundingBox())!, (await links.last().boundingBox())!];
      const account = (await page.getByTestId("reading-bar").boundingBox())!;
      const rowOfBrand = (await page.locator(".kv-bar-brand").boundingBox())!;
      expect.soft(Math.abs(account.y + account.height / 2 - rowOfBrand.y - rowOfBrand.height / 2), `Sign in beside the brand at ${at}`).toBeLessThan(TARGET_PX / 2);
      expect.soft(last.y, `one row of entries at ${at}`).toBe(first.y);
      const beside = first.y < rowOfBrand.y + rowOfBrand.height;
      if (!larger) expect.soft(beside, `the entries beside the brand at ${at}`).toBe(width.viewport.width >= ONE_ROW_FROM);
      await shot(page, `explore-bar-${width.key}${larger ? "-larger" : ""}`);
      await page.context().close();
    }
  }
});

test("the page works without script, holds still under either switch, and prints", async ({ browser }) => {
  const phone = contextOptions(SMALL_PHONE, "light");
  const plain = await opened(browser, { ...phone, javaScriptEnabled: false }, EXPLORE_PATH);
  await expect(plain.page.getByTestId("door-link")).toHaveCount(DOORS.length);
  await expect(plain.page.getByTestId("explore-play")).toBeHidden();
  await expect(plain.page.locator("audio")).toBeVisible();
  await expect(plain.page.getByTestId("science-change")).toBeVisible();
  await expect(plain.page.locator(".kv-trail-cardmap")).toBeVisible();
  await whole(plain.page, "explore-no-script");
  await plain.page.context().close();
  const system = await opened(browser, { ...phone, reducedMotion: "reduce" }, EXPLORE_PATH);
  await whole(system.page, "explore-reduced");
  await system.page.context().close();
  const own = await browser.newContext(phone);
  await own.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-reduced-motion", "true")));
  const still = await own.newPage();
  await still.goto(EXPLORE_PATH, { waitUntil: "networkidle" });
  expect(await still.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length)).toBe(0);
  await own.close();
  const paper = await opened(browser, contextOptions({ key: "print", label: "A4", device: "Desktop Chrome", viewport: { width: 794, height: 1123 } }, "light"), EXPLORE_PATH);
  for (const image of await paper.page.locator("main img").all()) await expect(() => image.scrollIntoViewIfNeeded({ timeout: 5000 })).toPass({ timeout: 30_000 });
  await paper.page.emulateMedia({ media: "print" });
  await whole(paper.page, "explore-print");
  await paper.page.context().close();
});

test("a link inside the site brings every door drawn, before any script arrives", async ({ browser }) => {
  const ways: [string, Width, (page: Page) => Locator][] = [
    ["/sounds", SMALL_PHONE, (page) => page.getByTestId("public-nav").getByRole("link", { name: "Explore", exact: true })],
    ["/", SMALL_PHONE, (page) => page.getByTestId("landing-hero").getByRole("link", { name: "Choose your way in" })],
    ["/", DESKTOP, (page) => page.getByTestId("public-nav").getByRole("link", { name: "Explore", exact: true })]
  ];
  for (const [index, [from, width, link]] of ways.entries()) {
    const { page, errors } = await opened(browser, contextOptions(width, "light"), from);
    await page.addInitScript(countEmptyDoors);
    const held = await holdScripts(page, () => true);
    const pressed = Date.now();
    await link(page).click({ noWaitAfter: true });
    await expect(page).toHaveURL(new RegExp(`${EXPLORE_PATH}$`));
    await expect(page.locator(DRAWN)).toHaveCount(DOORS.length);
    console.log(`ARRIVES ${from} ${width.key}: every door drawn ${Date.now() - pressed} ms after the press, ${held.count()} scripts held`);
    for (const door of await page.getByTestId("explore-door").all()) await expect(door.locator(DOOR_PICTURE).first()).toBeVisible();
    expect(held.count()).toBeGreaterThan(0);
    await expect(page.locator("[data-live]")).toHaveCount(0);
    await shot(page, `explore-arrives-${index + 1}-${width.key}`);
    await page.locator('[data-door="sounds"]').scrollIntoViewIfNeeded();
    await held.release();
    await expect(page.locator('[data-door="sounds"] [data-live]')).toHaveCount(1);
    expect(await page.evaluate(() => (window as unknown as { emptyDoors: number }).emptyDoors), "frames with an empty door").toBe(0);
    expect(errors).toEqual([]);
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.context().close();
  }
});

test("coming back to Explore shows no empty door while a door's code is on its way", async ({ browser }) => {
  const context = await browser.newContext(contextOptions(SMALL_PHONE, "light"));
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(countEmptyDoors);
  const held = await holdScripts(page, (code) => DOOR_CODE.test(code));
  await page.goto(`${EXPLORE_PATH}?door=making`, { waitUntil: "domcontentloaded" });
  const sounds = page.locator('[data-door="sounds"]');
  await sounds.scrollIntoViewIfNeeded();
  await expect.poll(held.count).toBeGreaterThan(0);
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  await sounds.getByTestId("door-link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sounds of the workshop");
  await page.evaluate(() => window.history.back());
  await expect(page).toHaveURL(/door=making$/);
  await page.waitForTimeout(1000);
  await shot(page, "explore-back-held");
  await held.release();
  await expect(page.locator(DRAWN)).toHaveCount(DOORS.length);
  await shot(page, "explore-back");
  expect(await page.evaluate(() => (window as unknown as { sameDocument?: boolean }).sameDocument), "the same document").toBe(true);
  expect(await page.evaluate(() => (window as unknown as { emptyDoors: number }).emptyDoors), "frames with an empty door").toBe(0);
  expect(errors).toEqual([]);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await context.close();
});

test("a door whose code does not arrive stays as served, says so, and keeps the keyboard's place when tried again", async ({ browser }) => {
  const page = await (await browser.newContext(contextOptions(DESKTOP, "light"))).newPage();
  let lost = true;
  await page.route(SCRIPTS, async (route) => {
    const response = await route.fetch();
    if (lost && (await response.text()).includes("explore-play")) await route.abort();
    else await route.fulfill({ response });
  });
  await page.goto(`${EXPLORE_PATH}?door=sounds`);
  const sounds = page.locator('[data-door="sounds"]');
  const again = sounds.getByRole("button", { name: "Try again" });
  await expect(again).toBeVisible({ timeout: 30_000 });
  await expect(sounds.getByTestId("explore-play")).toBeVisible();
  await shot(page, "explore-door-failed");
  lost = false;
  await again.press("Enter");
  await expect(sounds.locator("[data-live]")).toHaveCount(1);
  await expect(again).toHaveCount(0);
  await expect(sounds.getByTestId("explore-play")).toBeFocused();
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.context().close();
});

test("the science corner and the sound answer the keyboard", async ({ browser }) => {
  const { page } = await opened(browser, contextOptions(DESKTOP, "light"), EXPLORE_PATH);
  const change = page.getByTestId("science-change");
  const shown = change.locator('[data-shown="true"]');
  const before = await shown.textContent();
  await change.getByRole("button").first().focus();
  await expect(page.locator('[data-door="science"] [data-live]')).toHaveCount(1);
  await expect(change.getByRole("button").first()).toBeFocused();
  await expect(async () => {
    await change.getByRole("button").first().press("Space");
    await expect(shown).not.toHaveText(before ?? "", { timeout: 1000 });
  }).toPass();
  const play = page.getByTestId("explore-play");
  await expect(play).toHaveAccessibleDescription("Recorded");
  await play.scrollIntoViewIfNeeded();
  await expect(async () => {
    await play.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("explore-sound").getByRole("status")).toHaveText(/^Playing /, { timeout: 1000 });
  }).toPass();
  await page.context().close();
});

test("the Atlas is loaded ahead once a reader comes near its link, and not before", async ({ browser }) => {
  const page = await (await browser.newContext(contextOptions(DESKTOP, "light"))).newPage();
  const ahead: string[] = [];
  page.on("request", (request) => {
    if (request.headers()["next-router-prefetch"] || request.headers()["next-router-segment-prefetch"]) ahead.push(new URL(request.url()).pathname);
  });
  await page.goto(EXPLORE_PATH, { waitUntil: "networkidle" });
  expect(ahead).not.toContain("/crafts");
  await page.getByTestId("public-nav").getByRole("link", { name: "Atlas" }).hover();
  await expect.poll(() => ahead).toContain("/crafts");
  await page.context().close();
});

test("a phone's first load is light whichever door leads", async ({ browser }) => {
  const lines: string[] = [];
  for (const door of DOORS) {
    const page = await (await browser.newContext(contextOptions(SMALL_PHONE, "light"))).newPage();
    const sizes: Promise<{ kind: string; bytes: number }>[] = [];
    page.on("response", (response) => sizes.push(response.body().then((body) => ({ kind: response.request().resourceType(), bytes: body.length }), () => ({ kind: "none", bytes: 0 }))));
    await page.goto(`${EXPLORE_PATH}?door=${door.key}`, { waitUntil: "networkidle" });
    const byKind = new Map<string, number>();
    for (const { kind, bytes } of await Promise.all(sizes)) byKind.set(kind, (byKind.get(kind) ?? 0) + bytes);
    const total = [...byKind.values()].reduce((sum, bytes) => sum + bytes, 0);
    lines.push(`PHONE ${EXPLORE_PATH}?door=${door.key} ${Math.round(total / 1024)} KB decoded (${[...byKind].filter(([, bytes]) => bytes > 0).map(([kind, bytes]) => `${kind} ${Math.round(bytes / 1024)}`).join(", ")})`);
    expect(total).toBeGreaterThan(0);
    expect.soft(total, `${door.key} leading`).toBeLessThan(FIRST_LOAD_LIMIT);
    await page.context().close();
  }
  console.log(lines.join("\n"));
});

for (const name of builtMonographs()) {
  test(`${name}'s built page is served as built, with its links to the features before its footer`, async ({ browser, request }) => {
    const ways = craftWays(name, DOORS);
    const file = await request.get(`/monographs/${name}/${BUILT_PAGE_FILE}`);
    const served = await request.get(`/crafts/${name.toUpperCase()}`);
    expect(served.status()).toBe(200);
    const written = builtPageWithWays(name, builtPageInShell(name, readFileSync(join(MONOGRAPHS_FOLDER, name, BUILT_PAGE_FILE), "utf8")), ways);
    expect((await served.text()) === builtPageWide(name, builtPageWithCard(written, handmadePicture(MONOGRAPHS_FOLDER, name))), "the page is its file, its shell, its links, its share card and its wide layout").toBe(true);
    expect(served.headers()["content-type"].toLowerCase()).toBe(file.headers()["content-type"].toLowerCase());
    expect(served.headers()["cache-control"]).toBe("public, max-age=0, must-revalidate");
    expect(served.headers()["x-robots-tag"]).toBeUndefined();
    for (const header of SAME_AS_THE_FILE) expect(served.headers()[header], header).toBe(file.headers()[header]);
    for (const width of ways.length > 0 ? BUILT_PAGE_WIDTHS : []) {
      const page = await (await browser.newContext({ ...contextOptions(width, "light"), javaScriptEnabled: false })).newPage();
      await page.goto(`/crafts/${name}`, { waitUntil: "domcontentloaded" });
      const section = page.getByTestId("craft-ways");
      await expect(section.getByRole("link")).toHaveText(ways.map((way) => way.label));
      await section.scrollIntoViewIfNeeded();
      const box = (await section.boundingBox())!;
      expect.soft(box.x + box.width, `at ${width.key}`).toBeLessThanOrEqual(width.viewport.width);
      if (width === SMALL_PHONE) for (const link of await section.getByRole("link").all()) expect.soft((await link.boundingBox())!.height, `${await link.textContent()}`).toBeGreaterThanOrEqual(TARGET_PX);
      await section.evaluate((node) => window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 160, behavior: "instant" }));
      await shot(page, `explore-built-${name}-${width.key}`);
      await page.context().close();
    }
  });
}

test("a built craft page's links open the feature they name, one of each kind", async ({ browser }) => {
  const kinds = new Map<string, CraftWay>();
  for (const way of builtMonographs().flatMap((name) => craftWays(name, DOORS))) if (!kinds.has(way.key) && !way.href.endsWith(`/${UNREADABLE_IDEA}`)) kinds.set(way.key, way);
  expect([...kinds.keys()]).toEqual(expect.arrayContaining(["science", "trails", "sounds", "real"]));
  for (const way of kinds.values()) {
    const { page } = await opened(browser, contextOptions(DESKTOP, "light"), way.href);
    const heading = page.getByRole("heading", { level: 1 });
    if (way.key === "real") await expect(heading.locator("xpath=preceding-sibling::p[1]")).toHaveText(way.door);
    if (way.key === "real") await expect(heading).not.toBeEmpty();
    else expect([way.label, way.door]).toContain(await heading.textContent());
    const anchor = new URL(way.href, "http://localhost").hash.slice(1);
    if (anchor) await expect(page.locator(`[id="${anchor}"]`)).toHaveCount(1);
    await page.context().close();
  }
});

test("the home page and a craft page lead here", async ({ browser }) => {
  for (const width of [SMALL_PHONE, DESKTOP]) {
    const { page } = await opened(browser, contextOptions(width, "light"), "/");
    await shot(page, `explore-from-home-${width.key}`);
    await page.getByTestId("landing-hero").getByRole("link", { name: "Choose your way in" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    const craft = await opened(browser, contextOptions(width, "light"), "/crafts/Kutch-Ajrakh");
    const ways = craft.page.getByTestId("craft-ways");
    await expect(ways.getByRole("link", { name: "Watch a cloth being made" })).toHaveAttribute("href", "/crafts/Kutch-Ajrakh/made");
    await ways.scrollIntoViewIfNeeded();
    await ways.screenshot({ path: test.info().outputPath(`explore-craft-ways-${width.key}.png`) });
    await craft.page.context().close();
    await page.context().close();
  }
});
