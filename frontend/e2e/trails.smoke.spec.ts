import { expect, test, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";

import { TRAILS, type Trail } from "../lib/trails";
import { trailHref } from "../lib/trailsView";

import { contextOptions, DESKTOP, SMALL_PHONE, type Width } from "./production/matrix";
import { smokeApiAddress } from "./smokeApi";

const SMOKE_PROJECT = "desktop";
const PICTURE_TIMEOUT_MS = 20_000;
const WALKED = TRAILS[0];
const WIDTHS: readonly Width[] = [SMALL_PHONE, DESKTOP];
const SETTLE_MS = 1_200;
const PHONE_LIMIT_KB = 3_600;

test.beforeAll(() => {
  test.skip(test.info().project.name !== SMOKE_PROJECT || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

async function picturesDrawn(page: Page): Promise<void> {
  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.soft(image).toHaveJSProperty("complete", true, { timeout: PICTURE_TIMEOUT_MS });
    expect.soft(await image.evaluate((node) => (node as HTMLImageElement).naturalWidth), `a picture that did not load: ${await image.getAttribute("src")}`).toBeGreaterThan(0);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

async function visit(browser: Browser, options: BrowserContextOptions, path: string): Promise<{ page: Page; errors: string[] }> {
  const page = await (await browser.newContext(options)).newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(path, { waitUntil: "networkidle" });
  return { page, errors };
}

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`) });
}

async function parts(page: Page, name: string): Promise<void> {
  const { height, width, view } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, width: document.documentElement.clientWidth, view: window.innerHeight }));
  const part = view * 3;
  for (let at = 0, number = 1; at < height; at += part, number += 1) {
    await page.screenshot({ path: test.info().outputPath(`${name}-${number}.png`), fullPage: true, clip: { x: 0, y: at, width, height: Math.min(part, height - at) }, animations: "disabled" });
  }
}

async function noSidewaysScroll(page: Page): Promise<void> {
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), "sideways scroll").toBeLessThanOrEqual(0);
}

async function labelsClear(page: Page, at: string): Promise<void> {
  const faults = await page.getByTestId("trail-map").locator('[data-testid="map-label-layer"]').evaluate((layer) => {
    const map = layer.getBoundingClientRect();
    const labels = [...layer.querySelectorAll("[data-map-label]")].map((node) => ({ text: node.textContent ?? "", box: node.getBoundingClientRect() })).filter(({ box }) => box.width > 0);
    const cut = labels.filter(({ box }) => box.left < map.left - 1 || box.right > map.right + 1 || box.top < map.top - 1 || box.bottom > map.bottom + 1).map(({ text }) => `${text} is cut`);
    const touching = labels.flatMap((one, index) =>
      labels
        .slice(index + 1)
        .filter((two) => Math.min(one.box.right, two.box.right) - Math.max(one.box.left, two.box.left) > 1 && Math.min(one.box.bottom, two.box.bottom) - Math.max(one.box.top, two.box.top) > 2)
        .map((two) => `${one.text} touches ${two.text}`)
    );
    return [...cut, ...touching];
  });
  expect.soft(faults, `map labels at ${at}`).toEqual([]);
}

async function toStop(page: Page, index: number): Promise<void> {
  await page.evaluate((at) => {
    const step = document.querySelectorAll('[data-testid="trail-stop"]')[at] as HTMLElement;
    const map = document.querySelector('[data-testid="trail-map"]') as HTMLElement;
    const covered = window.innerWidth < 1024 ? map.getBoundingClientRect().height : 0;
    window.scrollTo({ top: step.getBoundingClientRect().top + window.scrollY - covered, behavior: "instant" });
  }, index);
  await expect(page.getByTestId("trail-map")).toHaveAttribute("data-current", String(index));
  await page.waitForTimeout(SETTLE_MS);
}

async function walked(browser: Browser, width: Width, trail: Trail): Promise<void> {
  const { page, errors } = await visit(browser, contextOptions(width, "light"), trailHref(trail.slug));
  await expect(page.getByTestId("trail-map").first().locator('path[stroke="var(--map-coast)"]').first()).toBeAttached();
  await picturesDrawn(page);
  const name = `trail-${trail.slug}-${width.key}`;
  await page.waitForTimeout(SETTLE_MS);
  await noSidewaysScroll(page);
  await labelsClear(page, `${name} top`);
  await shot(page, `${name}-0-top`);
  for (let index = 0; index < trail.stops.length; index += 1) {
    await toStop(page, index);
    await labelsClear(page, `${name} stop ${index + 1}`);
    await shot(page, `${name}-${index + 1}-stop`);
    if (trail === WALKED && index === 1) {
      await page.evaluate(() => window.scrollBy({ top: window.innerHeight * 0.3, behavior: "instant" }));
      await page.waitForTimeout(SETTLE_MS);
      await shot(page, `${name}-under-the-map`);
    }
  }
  if (trail === WALKED) {
    await page.getByRole("navigation", { name: "Stops" }).getByRole("link").nth(2).press("Enter");
    await page.waitForTimeout(SETTLE_MS);
    await shot(page, `${name}-jumped-3`);
    if (width.key === SMALL_PHONE.key) {
      const pinned = await page.getByTestId("trail-map").boundingBox();
      const first = await page.getByTestId("trail-stop").nth(2).locator(".kicker").first().boundingBox();
      expect.soft(first!.y, "the stop's first line under the pinned map").toBeGreaterThanOrEqual(pinned!.y + pinned!.height);
    }
  }
  await page.getByTestId("trail-year").evaluate((node) => node.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.getByTestId("trail-year").getByRole("button", { name: "July" }).click();
  await page.waitForTimeout(SETTLE_MS);
  await shot(page, `${name}-year-july`);
  await page.getByTestId("trail-year").screenshot({ path: test.info().outputPath(`${name}-year-whole.png`) });
  expect.soft(errors, "errors the page threw").toEqual([]);
  await page.context().close();
}

for (const width of WIDTHS) {
  for (const trail of TRAILS) {
    test(`${trail.slug}, stop by stop, at ${width.key}`, async ({ browser }) => walked(browser, width, trail));
  }

  test(`the index, still, at ${width.key}`, async ({ browser }) => {
    const { page, errors } = await visit(browser, { ...contextOptions(width, "light"), reducedMotion: "reduce" }, "/trails");
    await picturesDrawn(page);
    await noSidewaysScroll(page);
    await parts(page, `trails-index-${width.key}`);
    expect.soft(errors, "errors the page threw").toEqual([]);
    await page.context().close();
  });
}

for (const path of ["/trails", ...TRAILS.map((trail) => trailHref(trail.slug))]) {
  test(`what a phone downloads for ${path}, and how much it says`, async ({ browser }) => {
    const page = await (await browser.newContext(contextOptions(SMALL_PHONE, "light"))).newPage();
    const sizes: Promise<{ type: string; bytes: number }>[] = [];
    page.on("requestfinished", (request) =>
      sizes.push(request.sizes().then((size) => ({ type: request.resourceType(), bytes: size.responseBodySize + size.responseHeadersSize })))
    );
    await page.goto(path, { waitUntil: "networkidle" });
    await picturesDrawn(page);
    await page.waitForLoadState("networkidle");
    const words = await page.locator("main").evaluate((main) => {
      const count = (node: Element | null) => ((node as HTMLElement | null)?.innerText.match(/\S+/g) ?? []).length;
      return { all: count(main), sources: count(main.querySelector('[data-testid="sources-list"]')) };
    });
    const byType = new Map<string, number>();
    for (const { type, bytes } of await Promise.all(sizes)) byType.set(type, (byType.get(type) ?? 0) + bytes);
    const total = [...byType.values()].reduce((sum, bytes) => sum + bytes, 0);
    console.log(`WORDS ${path} ${words.all} in main, ${words.all - words.sources} without the list of sources\nPHONE ${path} ${Math.round(total / 1024)} KB (${[...byType].map(([type, bytes]) => `${type} ${Math.round(bytes / 1024)}`).join(", ")})`);
    expect(total / 1024, `KB a phone downloads for ${path}`).toBeLessThan(PHONE_LIMIT_KB);
    await page.context().close();
  });
}

test("the index puts every trail on one map and leads to each", async ({ browser }) => {
  const { page } = await visit(browser, { ...contextOptions(SMALL_PHONE, "light"), javaScriptEnabled: false }, "/trails");
  const map = page.getByTestId("trails-map");
  await expect(map.getByTestId("trail-pin")).toHaveCount(TRAILS.length);
  await expect(map.getByTestId("trail-all-line")).toHaveCount(TRAILS.length);
  await expect(page.getByTestId("trail-card")).toHaveCount(TRAILS.length);
  await expect(page.getByTestId("trails-numbers").getByRole("row")).toHaveCount(TRAILS.length + 1);
  for (const trail of TRAILS) await expect(page.getByTestId("trails-choose").getByRole("link", { name: trail.title }).first()).toHaveAttribute("href", trailHref(trail.slug));
  await page.context().close();
});

test("the year plays by itself and can be paused from the keyboard", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), trailHref(WALKED.slug));
  await page.getByTestId("trail-year").evaluate((node) => node.scrollIntoView({ block: "start", behavior: "instant" }));
  const month = page.getByTestId("trail-month");
  const first = await month.textContent();
  await expect(month).not.toHaveText(first ?? "", { timeout: 5_000 });
  await page.getByRole("button", { name: "Pause" }).press("Enter");
  const held = await month.textContent();
  await page.waitForTimeout(2_500);
  await expect(month).toHaveText(held ?? "");
  await page.context().close();
});

test("a stop is reached by keyboard and the map follows", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), trailHref(WALKED.slug));
  await page.getByRole("navigation", { name: "Stops" }).getByRole("link").nth(2).press("Enter");
  await expect(page.getByTestId("trail-map")).toHaveAttribute("data-current", "2");
  await page.context().close();
});

test("a trail is complete and still with reduced motion, without script and in print", async ({ browser }) => {
  for (const [name, options] of [
    ["reduced-motion", { ...contextOptions(SMALL_PHONE, "light"), reducedMotion: "reduce" as const }],
    ["no-script", { ...contextOptions(SMALL_PHONE, "light"), javaScriptEnabled: false }],
    ["print", contextOptions(DESKTOP, "light")]
  ] as const) {
    const { page } = await visit(browser, options, trailHref(WALKED.slug));
    await expect(page.getByTestId("trail-stop")).toHaveCount(WALKED.stops.length);
    await expect(page.getByTestId("trail-map")).toHaveCSS("position", name === "print" ? "sticky" : "static");
    await picturesDrawn(page);
    if (name === "no-script") await expect(page.getByTestId("trail-map").getByTestId("trail-ground")).toBeAttached();
    if (name === "print") {
      await page.emulateMedia({ media: "print" });
      await expect(page.getByTestId("trail-map")).toHaveCSS("position", "static");
    }
    await parts(page, `trail-${name}`);
    await page.context().close();
  }
});

test("a trail whose map reaches another country draws it without script", async ({ browser }) => {
  const { page } = await visit(browser, { ...contextOptions(SMALL_PHONE, "light"), javaScriptEnabled: false }, trailHref("printing-and-the-rains"));
  await expect(page.getByTestId("trail-map").getByTestId("still-neighbours")).toBeAttached();
  await picturesDrawn(page);
  await parts(page, "trail-no-script-neighbours");
  await page.context().close();
});

test("a trail that does not exist is not found", async ({ browser }) => {
  const page = await (await browser.newContext(contextOptions(DESKTOP, "light"))).newPage();
  const response = await page.goto(trailHref("the-road-nobody-walks"), { waitUntil: "networkidle" });
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId("error-not-found")).toBeVisible();
  await page.context().close();
});
