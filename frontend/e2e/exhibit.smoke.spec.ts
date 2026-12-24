import { expect, test, type Browser, type CDPSession, type Page } from "@playwright/test";

import { MOMENTS } from "../components/landing/moments/momentList";
import { OFFLINE_WORKER_OFF } from "../lib/exhibitOffline";
import { IDLE_MS } from "../lib/exhibitPlayer";
import { REVALIDATE_ROUTE, REVALIDATE_SECRET_HEADER } from "../lib/server/revalidation";

import { SMOKE_REVALIDATE_SECRET } from "./momentFixtures";
import { contextOptions, DESKTOP, SMALL_PHONE, type Scheme, type Width } from "./production/matrix";
import { smokeApiAddress } from "./smokeApi";

const ALL = "/exhibit/all";
const kiosk = (key: string, width: number, height: number): Width => ({ key, label: `Kiosk ${width} by ${height}`, device: "Desktop Chrome", viewport: { width, height } });
const LANDSCAPE = kiosk("kiosk-landscape", 1920, 1080);
const PORTRAIT = kiosk("kiosk-portrait", 1080, 1920);
const LARGE = kiosk("kiosk-4k", 3840, 2160);
const STILL_SIZES: readonly Width[] = [PORTRAIT, LARGE, SMALL_PHONE];
const TURN_MS = 3_200;
const ROUNDS = 4;

test.describe.configure({ timeout: 600_000 });

test.beforeEach(async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop" || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
  const tags = MOMENTS.map((moment) => `craft-page:${moment.slug}`);
  const response = await request.post(REVALIDATE_ROUTE, { headers: { [REVALIDATE_SECRET_HEADER]: SMOKE_REVALIDATE_SECRET }, data: { paths: [], tags } });
  expect(response.status()).toBe(200);
});

const player = (page: Page) => page.getByTestId("exhibit");

async function openedShow(browser: Browser, width: Width, extra: { scheme?: Scheme; reducedMotion?: "reduce" } = {}, path = ALL): Promise<Page> {
  const { scheme = "light", ...options } = extra;
  const context = await browser.newContext({ ...contextOptions(width, scheme), ...options });
  const page = await context.newPage();
  await expect(async () => {
    await page.goto(path);
    await expect(player(page)).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await page.waitForLoadState("load");
  return page;
}

const sceneId = async (page: Page): Promise<string> => (await player(page).getAttribute("data-scene")) ?? "";

async function sceneCount(page: Page): Promise<number> {
  const place = await page.locator(".kv-exhibit-place").textContent();
  return Number(/of (\d+)/.exec(place ?? "")?.[1]);
}

async function stepped(page: Page): Promise<void> {
  const before = await sceneId(page);
  await page.keyboard.press("ArrowRight");
  await expect(player(page)).not.toHaveAttribute("data-scene", before);
}

async function atStart(page: Page): Promise<boolean> {
  return (await page.locator(".kv-exhibit-place").textContent())?.startsWith("1 of ") ?? false;
}

async function problems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const words = document.querySelector(".kv-exhibit-words");
    const scrolls = window.innerWidth >= 640;
    if (scrolls && words && words.scrollHeight > words.clientHeight + 1) found.push(`words cut by ${words.scrollHeight - words.clientHeight}px`);
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) found.push("scrolls sideways");
    if (document.querySelector("a[href]")) found.push("holds a link a visitor could leave by");
    if (!document.querySelector(".kv-exhibit-mark")) found.push("no citation numeral");
    const code = document.querySelector(".kv-exhibit-code svg")?.getBoundingClientRect();
    if (scrolls && (!code || code.bottom > window.innerHeight || code.right > window.innerWidth)) found.push("code off the screen");
    const bar = document.querySelector(".kv-exhibit-controls")?.getBoundingClientRect();
    const low = [...document.querySelectorAll(".kv-exhibit-place, .kv-exhibit-credit")].some((line) => line.getBoundingClientRect().bottom > (bar?.top ?? window.innerHeight) + 1);
    if (scrolls && low) found.push("a line under the controls");
    return found;
  });
}

async function photographEach(page: Page, width: Width, settleMs: number): Promise<string[]> {
  const faults: string[] = [];
  let at = 0;
  do {
    expect(at, "the show comes round again").toBeLessThan(200);
    await page.waitForTimeout(settleMs);
    const id = await sceneId(page);
    for (const fault of await problems(page)) faults.push(`${id}: ${fault}`);
    const name = `exhibit-${width.key}-${String(at + 1).padStart(2, "0")}-${id.replace(/\W+/g, "-")}.png`;
    await page.screenshot({ path: test.info().outputPath(name), fullPage: width.viewport.width < 640 });
    await stepped(page);
    at += 1;
  } while (!(await atStart(page)));
  return faults;
}

test("every scene plays on a landscape kiosk, cited, with its code and no link", async ({ browser }) => {
  const page = await openedShow(browser, LANDSCAPE);
  expect(await sceneCount(page)).toBeGreaterThan(20);
  expect(await photographEach(page, LANDSCAPE, TURN_MS)).toEqual([]);
  await page.context().close();
});

test("an upright kiosk gives a sentence several lines, and never leaves a part of one on a single line", async ({ browser }) => {
  const page = await openedShow(browser, PORTRAIT, { reducedMotion: "reduce" });
  const fragments: string[] = [];
  for (let at = 0; at === 0 || !(await atStart(page)); at += 1) {
    expect(at, "the show comes round again").toBeLessThan(200);
    await page.waitForTimeout(300);
    const found = await page.evaluate(() => {
      const room = document.querySelector(".kv-exhibit-words")?.getBoundingClientRect().height ?? 0;
      const short = [...document.querySelectorAll(".kv-exhibit-said")]
        .filter((said) => said.textContent?.includes("…") && said.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(said).lineHeight))
        .map((said) => said.textContent ?? "");
      return room < 0.2 * window.innerHeight ? [...short, `words have ${room}px`] : short;
    });
    fragments.push(...found);
    await stepped(page);
  }
  expect(fragments).toEqual([]);
  await page.context().close();
});

for (const width of STILL_SIZES) {
  test(`with reduced motion every scene is finished and fits at ${width.label}`, async ({ browser }) => {
    const page = await openedShow(browser, width, { reducedMotion: "reduce" });
    const faults = await photographEach(page, width, 500);
    await expect(page.locator("video, canvas")).toHaveCount(0);
    expect(faults).toEqual([]);
    await page.context().close();
  });
}

test("the site's reduced-motion setting stills the exhibit too, and a dark screen keeps a dark-on-light code", async ({ browser }) => {
  const page = await openedShow(browser, DESKTOP, { scheme: "dark" });
  await page.waitForTimeout(1_500);
  await page.screenshot({ path: test.info().outputPath("exhibit-code-dark.png") });
  await page.evaluate(() => document.documentElement.setAttribute("data-reduced-motion", "true"));
  await stepped(page);
  await page.waitForTimeout(500);
  await expect(page.locator("video, canvas")).toHaveCount(0);
  await page.context().close();
});

test("it goes on by itself, a visitor takes it over, and after a minute untouched it starts again", async ({ browser }) => {
  const context = await browser.newContext(contextOptions(DESKTOP, "light"));
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(ALL);
  const first = await sceneId(page);
  const controls = page.getByTestId("exhibit-controls");
  await expect(controls).toHaveCSS("opacity", "0");
  await expect(async () => {
    await page.clock.runFor(15_000);
    expect(await sceneId(page)).not.toBe(first);
  }).toPass();
  await page.mouse.click(4, 4);
  await expect(controls).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  const held = await sceneId(page);
  await page.clock.runFor(IDLE_MS / 2);
  expect(await sceneId(page)).toBe(held);
  await page.screenshot({ path: test.info().outputPath("exhibit-controls.png") });
  const refreshed = page.waitForResponse((response) => response.url().endsWith("/exhibit/all/show"));
  await page.clock.runFor(IDLE_MS / 2 + 1_000);
  await expect(player(page)).toHaveAttribute("data-scene", first);
  await expect(player(page)).toHaveAttribute("data-paused", "false");
  await expect(controls).toHaveCSS("opacity", "0");
  expect((await refreshed).status()).toBe(200);
  await page.screenshot({ path: test.info().outputPath("exhibit-idle-return.png") });
  await context.close();
});

test("with the network gone what has loaded keeps playing", async ({ browser }) => {
  const page = await openedShow(browser, LANDSCAPE);
  await page.waitForTimeout(TURN_MS);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.context().setOffline(true);
  const kinds = new Set<string>();
  do {
    await stepped(page);
    const kind = (await player(page).getAttribute("data-kind")) ?? "";
    if (kinds.has(kind)) continue;
    kinds.add(kind);
    await page.waitForTimeout(TURN_MS);
    if (kind === "film") await expect.poll(() => page.locator(".kv-exhibit-film img").first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({ path: test.info().outputPath(`exhibit-offline-${kind}.png`) });
  } while (!(await atStart(page)));
  expect([...kinds].sort()).toEqual(["film", "made", "vat"]);
  await expect(player(page)).toBeVisible();
  expect(errors).toEqual([]);
  await page.context().close();
});

async function reloadsWithoutNetwork(page: Page, picture: string): Promise<void> {
  const context = page.context();
  await context.setOffline(true);
  for (const worker of context.serviceWorkers()) await worker.evaluate(() => Object.assign(self, { fetch: () => Promise.reject(new TypeError("offline")) }));
  await page.reload();
  await expect(player(page)).toBeVisible();
  const first = await sceneId(page);
  await stepped(page);
  expect(await sceneId(page)).not.toBe(first);
  await expect.poll(async () => (await player(page).getAttribute("data-kind")) ?? "").toBe("film");
  await expect.poll(() => page.locator(".kv-exhibit-film img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => page.locator(".kv-exhibit-reel").evaluate((video: HTMLVideoElement) => video.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
  await page.screenshot({ path: test.info().outputPath(picture) });
}

test("with a worker keeping it, a reload with the network gone plays on", async ({ browser }) => {
  const page = await openedShow(browser, LANDSCAPE);
  const context = page.context();
  const keptFilms = () => page.evaluate(async () => (await (await caches.open("kv-exhibit")).keys()).map((request) => new URL(request.url).pathname));
  await expect.poll(keptFilms, { timeout: 60_000 }).toEqual(expect.arrayContaining(["/exhibit/all", "/exhibit/all/show", "/exhibit-release"]));
  expect((await keptFilms()).filter((path) => path.startsWith("/exhibit/film/")).length).toBeGreaterThan(8);
  await reloadsWithoutNetwork(page, "exhibit-offline-reload.png");
  await context.close();
});

const controlled = (page: Page) => page.evaluate(() => navigator.serviceWorker.controller !== null);
const caching = (page: Page) => page.evaluate(() => caches.has("kv-exhibit"));

async function keptShow(browser: Browser): Promise<Page> {
  const page = await openedShow(browser, DESKTOP);
  await expect.poll(() => page.evaluate(async () => (await caches.match("/exhibit-release")) !== undefined), { timeout: 60_000 }).toBe(true);
  expect(await controlled(page)).toBe(true);
  return page;
}

test("after a player page the setup page is not controlled, and opens the show without loading a page", async ({ browser }) => {
  const page = await keptShow(browser);
  await page.goto("/exhibit");
  expect(await controlled(page)).toBe(false);
  await page.evaluate(() => caches.delete("kv-exhibit"));
  await page.evaluate(() => Object.assign(window, { stayed: true }));
  await page.getByRole("link", { name: "Open full screen" }).click();
  await expect(player(page)).toBeVisible();
  expect(await page.evaluate(() => "stayed" in window)).toBe(true);
  await expect.poll(() => page.evaluate(async () => (await caches.match("/exhibit-release")) !== undefined), { timeout: 60_000 }).toBe(true);
  await page.context().close();
});

test("with the switch off a controlled page reloads once and keeps nothing", async ({ browser }) => {
  const page = await keptShow(browser);
  const context = page.context();
  const off = (body: string) => body.replace(/offline(\\?)":true/g, 'offline$1":false');
  await context.route(/\/exhibit\/all(\/show)?$/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: off(await response.text()) });
  });
  for (const worker of context.serviceWorkers())
    await worker.evaluate(() => {
      const real = self.fetch.bind(self);
      Object.assign(self, {
        fetch: async (request: Request, init?: RequestInit) => {
          const response = await real(request, init);
          return request.url.endsWith("/show") ? new Response((await response.text()).replace('"offline":true', '"offline":false'), { headers: { "Content-Type": "application/json" } }) : response;
        }
      });
    });
  let loads = 0;
  page.on("load", () => (loads += 1));
  await page.keyboard.press("Home");
  await expect.poll(() => loads).toBe(1);
  await expect(player(page)).toBeVisible();
  await page.keyboard.press("Home");
  await page.waitForTimeout(TURN_MS);
  expect(loads).toBe(1);
  expect(await controlled(page)).toBe(false);
  expect(await caching(page)).toBe(false);
  await context.close();
});

test("the worker served with the switch off clears its cache and unregisters itself", async ({ browser }) => {
  const page = await keptShow(browser);
  await page.goto("/exhibit");
  await page.evaluate((worker) => navigator.serviceWorker.register(worker, { scope: "/exhibit/" }), OFFLINE_WORKER_OFF);
  await expect.poll(() => caching(page)).toBe(false);
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await page.context().close();
});

test("a show opened from the setup page by its link plays on after a reload with the network gone", async ({ browser }) => {
  const context = await browser.newContext(contextOptions(LANDSCAPE, "light"));
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/exhibit");
  await page.evaluate(() => Object.assign(window, { stayed: true }));
  await page.getByRole("link", { name: "Open full screen" }).click();
  await expect(player(page)).toBeVisible();
  expect(await page.evaluate(() => "stayed" in window)).toBe(true);
  await expect.poll(() => page.evaluate(async () => (await caches.match("/exhibit-release")) !== undefined), { timeout: 60_000 }).toBe(true);
  await reloadsWithoutNetwork(page, "exhibit-offline-from-setup.png");
  expect(errors).toEqual([]);
  await context.close();
});

async function held(session: CDPSession): Promise<Record<string, number>> {
  await session.send("HeapProfiler.collectGarbage");
  const { metrics } = await session.send("Performance.getMetrics");
  return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
}

async function round(page: Page): Promise<void> {
  do {
    await stepped(page);
    await page.waitForTimeout(150);
  } while (!(await atStart(page)));
}

test("round after round it holds no more than it did", async ({ browser }) => {
  const page = await openedShow(browser, DESKTOP);
  const session = await page.context().newCDPSession(page);
  await session.send("Performance.enable");
  await round(page);
  const before = await held(session);
  for (let at = 1; at < ROUNDS; at += 1) await round(page);
  const after = await held(session);
  console.log(JSON.stringify({ before, after }));
  expect(after.Nodes).toBeLessThan(before.Nodes * 1.5);
  expect(after.JSEventListeners).toBeLessThan(before.JSEventListeners + 60);
  expect(after.JSHeapUsedSize).toBeLessThan(before.JSHeapUsedSize * 1.3 + 8_000_000);
  expect(await page.locator("video").count()).toBeLessThanOrEqual(1);
  await page.context().close();
});

test("the setup page offers all crafts or one and says what will play", async ({ browser }) => {
  const context = await browser.newContext(contextOptions(SMALL_PHONE, "light"));
  const page = await context.newPage();
  await page.goto("/exhibit");
  await expect(page.getByRole("radio")).toHaveCount(6);
  await page.getByRole("radio", { name: "Agra Marble Inlay" }).check();
  await expect(page.getByTestId("exhibit-plays")).toContainText("Grooves cut");
  await expect(page.getByRole("link", { name: "Open full screen" })).toHaveAttribute("href", "/exhibit/Agra-Marble-Inlay");
  await expect(page.getByTestId("copy-address")).toContainText("/exhibit/Agra-Marble-Inlay");
  await page.screenshot({ path: test.info().outputPath("exhibit-setup.png"), fullPage: true });
  await page.getByRole("link", { name: "Open full screen" }).click();
  await expect(player(page)).toHaveAttribute("data-kind", "film");
  await context.close();
});
