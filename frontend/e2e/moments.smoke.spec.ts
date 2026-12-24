import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";

import { stillFile } from "../components/landing/moments/filmFiles";
import { momentHref } from "../components/landing/moments/momentLinks";
import { MOMENTS } from "../components/landing/moments/momentList";
import { REVALIDATE_ROUTE, REVALIDATE_SECRET_HEADER } from "../lib/server/revalidation";

import { headPreloads } from "./firstScreenFonts";
import { SMOKE_REVALIDATE_SECRET } from "./momentFixtures";
import { contextOptions, DESKTOP, SMALL_PHONE, TABLET, type Scheme, type Width } from "./production/matrix";
import { smokeApiAddress } from "./smokeApi";

const SLUGS = MOMENTS.map((moment) => moment.slug);
const FILMS = MOMENTS.filter((moment) => moment.kind === "film");
const FILM_SLUGS = FILMS.map((moment) => moment.slug);
const CARD = "specimen-label";
const WIDTHS: readonly Width[] = [SMALL_PHONE, DESKTOP];
const LANDSCAPE_TABLET: Width = { key: "landscape-tablet", label: "Tablet 1194", device: "Desktop Chrome", viewport: { width: 1194, height: 834 } };
const LANDSCAPE_PHONE: Width = { key: "landscape-phone", label: "Phone 844", device: "Desktop Chrome", viewport: { width: 844, height: 390 } };
const VIEWS: readonly Width[] = [...WIDTHS, TABLET, LANDSCAPE_TABLET, LANDSCAPE_PHONE];

test.describe.configure({ timeout: 180_000 });

test.beforeEach(async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop" || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
  const tags = SLUGS.map((slug) => `craft-page:${slug}`);
  const response = await request.post(REVALIDATE_ROUTE, { headers: { [REVALIDATE_SECRET_HEADER]: SMOKE_REVALIDATE_SECRET }, data: { paths: [], tags } });
  expect(response.status()).toBe(200);
});

async function opened(browser: Browser, width: Width, scheme: Scheme, extra: { reducedMotion?: "reduce"; javaScriptEnabled?: boolean } = {}): Promise<Page> {
  const context = await browser.newContext({ ...contextOptions(width, scheme), ...extra });
  return context.newPage();
}

async function keep(page: Page, testInfo: TestInfo, name: string): Promise<void> {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
}

const hero = (page: Page) => page.getByTestId("landing-hero");

async function openMoment(page: Page, slug: string): Promise<void> {
  await expect(async () => {
    await page.goto(momentHref(slug));
    await expect(hero(page)).toHaveAttribute("data-moment", slug, { timeout: 3_000 });
  }).toPass();
  await expect(hero(page)).not.toHaveAttribute("data-play", "loading");
}

const rail = (page: Page, width: Width) => hero(page).getByTestId(width.viewport.width >= 1024 ? CARD : "moment-strip");
const stepsOf = (page: Page, width: Width) => rail(page, width).getByRole("list").getByRole("button");
const reel = (page: Page) => hero(page).locator("video");

async function landed(page: Page, at: number): Promise<void> {
  await expect.poll(() => reel(page).evaluate((video: HTMLVideoElement, time) => !video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - time) < 0.1, at)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
}

const photographed = (page: Page) => expect.poll(() => hero(page).getByRole("img").first().evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);

async function hold(page: Page, at: number): Promise<void> {
  await reel(page).evaluate((video: HTMLVideoElement, time) => {
    video.pause();
    video.currentTime = time;
  }, at);
  await landed(page, at);
}

test("a film day's page asks for its last step's still before any face, and loads only the still its screen draws", async ({ browser, request }) => {
  for (const { slug, folder, steps } of FILMS) {
    for (const [width, drawn, other] of [[SMALL_PHONE, "phone", "desktop"], [LANDSCAPE_PHONE, "desktop", "phone"], [TABLET, "desktop", "phone"], [DESKTOP, "desktop", "phone"]] as const) {
      const page = await opened(browser, width, "light", { reducedMotion: "reduce" });
      await openMoment(page, slug);
      await photographed(page);
      const loaded = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => new URL(entry.name).pathname));
      expect(loaded, `${slug} at ${width.viewport.width}`).toContain(stillFile(folder, drawn, steps.length - 1));
      expect(loaded, `${slug} at ${width.viewport.width}`).not.toContain(stillFile(folder, other, steps.length - 1));
      await page.context().close();
    }
    const html = await (await request.get(momentHref(slug))).text();
    expect(headPreloads(html)[0], slug).toBe("photograph");
  }
});

test("each film plays once on its own, without sound, and rests on its last step", async ({ browser }) => {
  for (const slug of FILM_SLUGS) {
    const page = await opened(browser, DESKTOP, "light");
    await openMoment(page, slug);
    await expect(hero(page)).toHaveAttribute("data-play", "playing");
    expect(await reel(page).evaluate((video: HTMLVideoElement) => video.muted)).toBe(true);
    await expect(stepsOf(page, DESKTOP).first()).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => reel(page).evaluate((video: HTMLVideoElement) => video.ended), { timeout: 40_000 }).toBe(true);
    await expect(stepsOf(page, DESKTOP).last()).toHaveAttribute("aria-pressed", "true");
    await expect(hero(page).getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "false");
    await page.context().close();
  }
});

for (const width of VIEWS) {
  test(`pictures of every film moment at ${width.viewport.width}`, async ({ browser }, testInfo) => {
    const page = await opened(browser, width, "light");
    for (const { slug, steps } of FILMS) {
      await openMoment(page, slug);
      await expect(reel(page)).toHaveAttribute("data-uncovered", "");
      const name = `${slug}-${width.viewport.width}`;
      const moments = { start: 0.4, middle: steps[1].still, end: steps[2].still };
      for (const [part, at] of Object.entries(moments)) {
        await hold(page, at);
        await keep(page, testInfo, `${name}-${part}`);
      }
      await expect(stepsOf(page, width).last()).toHaveAttribute("aria-pressed", "true");
      await stepsOf(page, width).first().click();
      await expect(stepsOf(page, width).first()).toHaveAttribute("aria-pressed", "true");
      await landed(page, steps[0].still);
      if (width.viewport.height > 500) await expect(hero(page).getByRole("link", { name: "See all the crafts" })).toBeInViewport({ ratio: 1 });
      if (width.viewport.width >= 1024) await expect(page.getByTestId("moment-days")).toBeInViewport({ ratio: 1 });
      await hero(page).screenshot({ path: testInfo.outputPath(`${name}-whole.png`) });
    }
    await page.context().close();
  });
}

for (const width of WIDTHS) {
  test(`pictures of the vat moment at ${width.viewport.width}`, async ({ browser }, testInfo) => {
    const page = await opened(browser, width, "light", { reducedMotion: "reduce" });
    await expect(async () => {
      await page.goto(momentHref("Kutch-Ajrakh"));
      await expect(hero(page)).toHaveAttribute("data-vat-phase", "rest", { timeout: 3_000 });
    }).toPass();
    await photographed(page);
    const play = hero(page).getByRole("button", { name: "Play again" });
    for (const phase of ["in", "lifted", "air", "rest"]) {
      await play.click();
      await expect(hero(page)).toHaveAttribute("data-vat-phase", phase);
      await page.evaluate(() => window.scrollTo(0, 0));
      await keep(page, testInfo, `Kutch-Ajrakh-${width.viewport.width}-${phase}`);
    }
    await page.context().close();
  });

  test(`pictures at rest under reduced motion and with no script at ${width.viewport.width}`, async ({ browser }, testInfo) => {
    const still = await opened(browser, width, "light", { reducedMotion: "reduce" });
    const bare = await opened(browser, width, "light", { javaScriptEnabled: false });
    for (const slug of FILM_SLUGS) {
      await openMoment(still, slug);
      await expect(hero(still)).toHaveAttribute("data-play", "still");
      await expect(reel(still)).toHaveCount(0);
      await expect(stepsOf(still, width).last()).toHaveAttribute("aria-pressed", "true");
      await keep(still, testInfo, `${slug}-${width.viewport.width}-reduced-motion`);
      await bare.goto(momentHref(slug), { waitUntil: "networkidle" });
      await expect(hero(bare)).toHaveAttribute("data-moment", slug);
      await expect(bare.locator('link[rel="canonical"]')).toHaveAttribute("href", /^(https?:\/\/[^/]+)?\/?$/);
      for (const sentence of await hero(bare).locator(".kv-moment-sentence").all()) await expect(sentence).toBeVisible();
      await keep(bare, testInfo, `${slug}-${width.viewport.width}-no-script`);
      const pictures = hero(still).getByTestId("moment-film").locator("img");
      await expect(pictures).toHaveCount(1);
      await stepsOf(still, width).first().click();
      await expect(pictures).toHaveCount(2);
      await expect(hero(still).getByTestId("moment-film").getByRole("img")).toHaveCount(1);
    }
    await bare.goto(momentHref("Kutch-Ajrakh"), { waitUntil: "networkidle" });
    await expect(hero(bare)).toHaveAttribute("data-vat-phase", /./);
    await photographed(bare);
    await keep(bare, testInfo, `Kutch-Ajrakh-${width.viewport.width}-no-script`);
    await still.context().close();
    const printed = await opened(browser, width, "light");
    await openMoment(printed, FILM_SLUGS[0]);
    await printed.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await printed.emulateMedia({ media: "print" });
    await expect(hero(printed).locator(".kv-hero-label .kv-moment-step").last()).toHaveAttribute("aria-pressed", "true");
    await keep(printed, testInfo, `${FILM_SLUGS[0]}-${width.viewport.width}-print`);
    await printed.context().close();
    await bare.context().close();
    const today = await opened(browser, width, "light", { javaScriptEnabled: false });
    const pictures: string[] = [];
    today.on("request", (request) => {
      if (request.resourceType() === "image") pictures.push(decodeURIComponent(request.url()));
    });
    await today.goto("/", { waitUntil: "networkidle" });
    if (await hero(today).getAttribute("data-moment")) {
      expect(pictures.filter((path) => path.includes("/landing/"))).toEqual([expect.stringMatching(/\/landing\/film\/.+-3\.webp$/)]);
    }
    await keep(today, testInfo, `today-${width.viewport.width}-no-script`);
    await today.context().close();
  });
}

test("a press before the page has loaded is kept: the step stands, and Play starts the film from it", async ({ browser }) => {
  const page = await opened(browser, DESKTOP, "light");
  const { slug, steps } = FILMS[0];
  await openMoment(page, slug);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/desktop-3.webp", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(momentHref(slug), { waitUntil: "commit" });
  await expect(async () => {
    await stepsOf(page, DESKTOP).first().click();
    await expect(stepsOf(page, DESKTOP).first()).toHaveAttribute("aria-pressed", "true", { timeout: 1_000 });
  }).toPass();
  await expect(hero(page)).toHaveAttribute("data-play", "loading");
  release();
  await expect(reel(page)).toHaveAttribute("data-uncovered", "");
  await landed(page, steps[0].still);
  await hero(page).getByRole("button", { name: "Play" }).click();
  await expect(hero(page)).toHaveAttribute("data-play", "playing");
  await page.context().close();
});

test("previous and next keep focus on the pressed control and announce the moment", async ({ browser }) => {
  const page = await opened(browser, DESKTOP, "light");
  await openMoment(page, FILM_SLUGS[0]);
  for (const name of ["Next moment", "Next moment", "Previous moment", "Next moment", "Next moment"]) {
    const shown = await hero(page).getByTestId("specimen-label").getByRole("paragraph").nth(1).textContent();
    const control = page.getByRole("button", { name });
    await control.focus();
    await page.keyboard.press("Enter");
    await expect(hero(page).getByTestId("specimen-label").getByRole("paragraph").nth(1)).not.toHaveText(shown ?? "");
    await expect(control).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "Showing the moment of" })).toHaveCount(1);
  }
  await page.context().close();
});

test("Back shows the craft its address names: a moment at its own address, today's at the front page", async ({ browser }) => {
  const page = await opened(browser, DESKTOP, "light");
  const name = hero(page).getByTestId("specimen-label").getByRole("paragraph").nth(1);
  const away = async () => {
    await hero(page).getByRole("link", { name: "See all the crafts" }).click();
    await expect(hero(page)).toHaveCount(0);
    await page.goBack();
  };
  await expect(async () => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByTestId("moment-days")).toBeVisible({ timeout: 3_000 });
  }).toPass();
  const today = (await name.textContent()) ?? "";
  await page.getByRole("button", { name: "Next moment" }).click();
  await expect(name).not.toHaveText(today);
  const next = (await name.textContent()) ?? "";
  const address = new URL(page.url()).pathname;
  expect(address).toMatch(/^\/moment\/./);
  await away();
  await expect(page).toHaveURL(address);
  await expect(name).toHaveText(next);
  await page.goto(address, { waitUntil: "networkidle" });
  await expect(name).toHaveText(next);
  await page.getByRole("button", { name: "Back to Today" }).click();
  await expect(name).toHaveText(today);
  await away();
  await expect(page).toHaveURL("/");
  await expect(name).toHaveText(today);
  await page.context().close();
});

type Largest = { ms: number; element: string };

async function largestPaint(browser: Browser, markup: string): Promise<Largest> {
  const page = await opened(browser, SMALL_PHONE, "light");
  const network = await page.context().newCDPSession(page);
  await network.send("Network.enable");
  await network.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 });
  await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: markup }), { times: 1 });
  await page.goto("/", { waitUntil: "networkidle" });
  const largest = await page.evaluate(
    () =>
      new Promise<{ ms: number; element: string }>((resolve) => {
        new PerformanceObserver((list) => {
          const entry = list.getEntries().at(-1) as PerformanceEntry & { url?: string; element?: Element };
          resolve({ ms: Math.round(entry.startTime), element: entry.url || entry.element?.tagName || "" });
        }).observe({ type: "largest-contentful-paint", buffered: true });
      })
  );
  await page.context().close();
  return largest;
}

test("a film day's first screen paints its largest element about as soon as the Ajrakh day's", async ({ browser }) => {
  const medians: Record<string, number> = {};
  for (const slug of SLUGS) {
    const source = await opened(browser, SMALL_PHONE, "light", { reducedMotion: "reduce" });
    if (FILM_SLUGS.includes(slug)) await openMoment(source, slug);
    else {
      await source.goto(momentHref(slug));
      await expect(hero(source).locator("#landing-specimen")).toHaveText(slug.replaceAll("-", " "));
    }
    const markup = (await source.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    await source.context().close();
    const paints: Largest[] = [];
    for (let load = 0; load < 3; load += 1) paints.push(await largestPaint(browser, markup));
    paints.sort((one, other) => one.ms - other.ms);
    medians[slug] = paints[1].ms;
    console.log(`largest paint ${slug} ${paints.map((paint) => paint.ms).join(" ")} ms, ${paints[1].element}`);
  }
  for (const slug of FILM_SLUGS) expect(medians[slug]).toBeLessThan(medians[SLUGS[0]] * 1.5 + 500);
});
