import { mkdirSync, writeFileSync } from "node:fs";

import { expect, test, type Browser, type Page } from "@playwright/test";

import { makingRun } from "@/lib/makingScroll";

import { contextOptions, DESKTOP, SMALL_PHONE, type Scheme, type Width } from "./production/matrix";
import { smokeApiAddress } from "./smokeApi";

const MADE = "/crafts/Kutch-Ajrakh/made";
const STEPS = 16;
const SMOKE_PROJECT = "desktop";
const FIRST_LOAD_LIMIT = 3 * 1024 * 1024;
const FRAME_LIMIT_MS = 30;
const FRAME_PASSES = 3;
const FRAMES_FROM = ["scouring", "drying", "gach", "washing"] as const;
const SHEET_PX = 2400;
const STOPS = ["finished", "bare", "scouring", "myrobalan", "outline", "drying", "iron-black", "alum", "gach", "indigo-vat", "indigo-air", "washing", "red", "second-round", "sun-bleaching", "final-wash"] as const;
const LANDSCAPE_PHONE: Width = { key: "landscape-phone", label: "Phone 740 by 360", device: "Pixel 7", viewport: { width: 740, height: 360 } };
const SHORT_LANDSCAPE: Width = { key: "short-landscape-phone", label: "Phone 640 by 360", device: "Pixel 7", viewport: { width: 640, height: 360 } };
const LONG_LANDSCAPE: Width = { key: "long-landscape-phone", label: "Phone 932 by 430", device: "Pixel 7", viewport: { width: 932, height: 430 } };
const PANEL_STOPS = ["myrobalan", "outline", "iron-black", "alum", "gach", "indigo-vat", "indigo-air", "washing", "red", "second-round", "final-wash"] as const;
const SHEET: Width = { key: "print", label: "A4 sheet", device: "Desktop Chrome", viewport: { width: 794, height: 1123 } };
const LOOKS: readonly { width: Width; scheme: Scheme; stops: readonly string[] }[] = [
  { width: SMALL_PHONE, scheme: "light", stops: STOPS },
  { width: DESKTOP, scheme: "light", stops: STOPS }
];

test.beforeAll(() => {
  test.skip(test.info().project.name !== SMOKE_PROJECT || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
  mkdirSync(test.info().outputDir, { recursive: true });
});

async function drawnAt(page: Page, stop: string): Promise<void> {
  await page.locator(`[data-chapter-rail] a[href="#${stop}"]`).click();
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-beat", stop);
  await expect(page.locator(`[data-chapter-rail] a[href="#${stop}"]`)).toHaveAttribute("aria-current", "location");
  await page.waitForTimeout(900);
}

async function threadShown(page: Page, stop: string): Promise<{ live: string[]; still: string[]; smallest: number }> {
  return page.evaluate((id) => {
    const named = (root: Element | null | undefined) => {
      if (!root || getComputedStyle(root).opacity === "0") return [];
      const parts = Array.from(root.querySelectorAll("[data-mark], [data-label]"));
      const seen = parts.filter((part) => getComputedStyle(part).display !== "none" && getComputedStyle(part).opacity === "1");
      return seen.map((part) => part.getAttribute("data-mark") ?? `label ${part.getAttribute("data-label")}`).sort();
    };
    const live = document.querySelector('[data-testid="making-object"] [data-inner]');
    const still = document.getElementById(id)?.closest("[data-step]")?.querySelector('[data-testid="making-still"] [data-inner]');
    const sizes = Array.from(live?.querySelectorAll(".kv-making-label") ?? []).map((label) => parseFloat(getComputedStyle(label).fontSize));
    return { live: named(live), still: named(still), smallest: Math.min(...sizes) };
  }, stop);
}

async function expectThreadFinished(page: Page, stop: string): Promise<void> {
  const { live, still, smallest } = await threadShown(page, stop);
  expect(live, `${stop}'s thread rests as its still shows it`).toEqual(still);
  if (stop === "red") expect(live).toEqual(expect.arrayContaining(["label alizarin", "label alum", "label tannin"]));
  expect(smallest).toBeGreaterThanOrEqual(12);
}

async function sidewaysRoom(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

const shot = (name: string): { path: string } => ({ path: test.info().outputPath(`made-${name}.png`) });

async function wholePage(page: Page, name: string): Promise<void> {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const { width, height } = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight }));
  for (let y = 0, part = 1; y < height; y += SHEET_PX, part += 1) {
    const clip = { x: 0, y, width, height: Math.min(SHEET_PX, height - y) };
    await page.screenshot({ ...shot(`${name}-${String(part).padStart(2, "0")}`), fullPage: true, scale: "css", clip });
  }
}

async function openedMaking(browser: Browser, width: Width, scheme: Scheme): Promise<Page> {
  const page = await (await browser.newContext(contextOptions(width, scheme))).newPage();
  expect((await page.goto(MADE))?.status()).toBe(200);
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-drawn", "true", { timeout: 30_000 });
  return page;
}

async function partWayTo(page: Page, stop: string, share = 0.5): Promise<void> {
  const place = await page.evaluate((id) => {
    const anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-step] > span[id]"));
    const at = anchors.findIndex((anchor) => anchor.id === id);
    const tops = anchors.slice(at - 1, at + 1).map((anchor) => anchor.getBoundingClientRect().top + window.scrollY);
    const held = (anchors[0].parentElement?.getBoundingClientRect().top ?? 0) - anchors[0].getBoundingClientRect().top;
    return { tops, held, line: parseFloat(getComputedStyle(anchors[0]).scrollMarginTop), viewport: window.innerHeight };
  }, stop);
  const [before, next] = place.tops;
  const span = Math.min(next - before, makingRun(place.viewport, place.line, place.held));
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), next - place.line - 1 - span * (1 - share));
  await page.waitForTimeout(900);
}

for (const { width, scheme, stops } of LOOKS) {
  test(`the cloth stays in view and follows the stages at ${width.key} in ${scheme}`, async ({ browser }) => {
    test.setTimeout(150_000);
    const page = await openedMaking(browser, width, scheme);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await expect(page.getByTestId("making-step")).toHaveCount(STEPS);
    await expect(page.locator("[data-chapter-rail]")).toHaveCSS("background-color", /^rgb\(/);
    const whole = await page.getByTestId("making-frame").boundingBox();
    expect((whole?.y ?? 0) + (whole?.height ?? 0), "the finished cloth is whole on the first screen").toBeLessThanOrEqual(width.viewport.height);
    await page.waitForTimeout(1500);
    await page.screenshot(shot(`${width.key}-${scheme}-top-coming-apart`));
    await page.waitForTimeout(4000);
    await page.screenshot(shot(`${width.key}-${scheme}-top`));
    for (const stop of stops) {
      await drawnAt(page, stop);
      await expectThreadFinished(page, stop);
      const heading = await page.locator(`#${stop}-h`).boundingBox();
      const cloth = await page.getByTestId("making-object").boundingBox();
      expect(heading && heading.y >= 0 && heading.y + heading.height <= width.viewport.height, `${stop}'s heading is on the screen`).toBe(true);
      expect(cloth && cloth.y >= 0 && cloth.y < width.viewport.height / 2, `the cloth is in view at ${stop}`).toBe(true);
      if (width === SMALL_PHONE) expect((heading?.y ?? 0) >= (cloth?.y ?? 0) + (cloth?.height ?? 0), `${stop}'s heading is clear of the cloth`).toBe(true);
      await page.screenshot(shot(`${width.key}-${scheme}-${String(STOPS.findIndex((id) => id === stop)).padStart(2, "0")}-${stop}`));
    }
    expect(await sidewaysRoom(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
    await page.context().close();
  });
}

test("half-way between any two stages the cloth is whole, and its caption names the stage the rail marks", async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [width, stops] of [[SMALL_PHONE, STOPS.slice(1)], [DESKTOP, ["bare", "drying", "gach"]]] as const) {
    const page = await openedMaking(browser, width, "light");
    for (const stop of stops) {
      await partWayTo(page, stop);
      const left = STOPS[STOPS.findIndex((id) => id === stop) - 1];
      await expect(page.getByTestId("making-object")).toHaveAttribute("data-beat", left);
      await expect(page.locator(`[data-chapter-rail] a[href="#${left}"]`)).toHaveAttribute("aria-current", "location");
      await page.screenshot(shot(`${width.key}-half-${String(STOPS.findIndex((id) => id === stop)).padStart(2, "0")}-to-${stop}`));
    }
    await page.context().close();
  }
});

test("a quarter and three quarters of the way the cloth is whole too, where it comes apart, is printed and is turned", async ({ browser }) => {
  test.setTimeout(120_000);
  const page = await openedMaking(browser, SMALL_PHONE, "light");
  for (const stop of ["bare", "outline", "drying", "iron-black", "indigo-vat", "indigo-air", "washing", "red", "second-round"]) {
    for (const share of [0.25, 0.75]) {
      await partWayTo(page, stop, share);
      if (stop === "second-round" && share === 0.75) await expect(page.getByTestId("making-frame").locator('[data-label="leuco-again"]')).toBeVisible();
      await page.screenshot(shot(`part-${stop}-${share * 100}`));
    }
  }
  await page.context().close();
});

async function expectPanelBeside(page: Page, stop: string, mostlyBeside: boolean): Promise<void> {
  const frame = await page.getByTestId("making-frame").boundingBox();
  const panel = page.getByTestId("making-frame").locator("[data-inner]");
  const box = await panel.boundingBox();
  const heading = await page.locator(`#${stop}-h`).boundingBox();
  if (!frame || !box || !heading) throw new Error(`${stop} has no cloth, panel or heading`);
  expect(box.x + box.width, `${stop}'s panel is clear of the words`).toBeLessThanOrEqual(heading.x);
  if (mostlyBeside) expect(frame.x + frame.width - box.x, `${stop}'s panel leaves over half the cloth's width`).toBeLessThan(frame.width / 2);
  const cut = await panel.locator("[data-place]").evaluate((line) => line.scrollWidth - line.clientWidth);
  expect(cut, `${stop}'s panel shows its whole caption`).toBeLessThanOrEqual(0);
}

for (const width of [LANDSCAPE_PHONE, SHORT_LANDSCAPE, LONG_LANDSCAPE]) {
  test(`on a phone held sideways the cloth and its thread stand beside the words at ${width.key}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const page = await openedMaking(browser, width, "light");
    for (const stop of PANEL_STOPS) {
      await drawnAt(page, stop);
      await expectThreadFinished(page, stop);
      await expectPanelBeside(page, stop, width !== SHORT_LANDSCAPE);
      const heading = await page.locator(`#${stop}-h`).boundingBox();
      const cloth = await page.getByTestId("making-object").boundingBox();
      expect(heading?.x ?? 0).toBeGreaterThanOrEqual((cloth?.x ?? 0) + (cloth?.width ?? 0));
      expect((cloth?.y ?? 0) + (cloth?.height ?? 0)).toBeLessThanOrEqual(width.viewport.height);
      await page.screenshot(shot(`${width.key}-${stop}`));
    }
    expect(await sidewaysRoom(page)).toBeLessThanOrEqual(0);
    await page.context().close();
  });
}

test("on paper every stage is a still with its words and its disagreements open", async ({ browser }) => {
  const page = await openedMaking(browser, SHEET, "light");
  await page.locator(".kv-making-photo").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("making-object")).toBeHidden();
  await expect(page.locator(".kv-differ-body p").first()).toBeVisible();
  await wholePage(page, "print");
  await page.context().close();
});

for (const [name, options] of [
  ["reduced motion", { reducedMotion: "reduce" as const }],
  ["no script", { javaScriptEnabled: false }]
] as const) {
  test(`with ${name} every stage is a still in order with its words`, async ({ browser }) => {
    const context = await browser.newContext({ ...contextOptions(SMALL_PHONE, "light"), ...options });
    const page = await context.newPage();
    await page.goto(MADE);
    await expect(page.getByTestId("making-object")).toBeHidden();
    const stills = page.getByTestId("making-still");
    await expect(stills).toHaveCount(STEPS);
    for (let index = 0; index < STEPS; index += 1) await expect(stills.nth(index)).toBeVisible();
    await page.locator(".kv-making-photo").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await wholePage(page, name.replace(" ", "-"));
    await context.close();
  });
}

test("the site's own reduced-motion switch shows the stills at once, and turning it off brings the cloth back", async ({ browser }) => {
  const context = await browser.newContext(contextOptions(SMALL_PHONE, "dark"));
  const page = await context.newPage();
  await page.goto(MADE);
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-drawn", "true", { timeout: 30_000 });
  await page.evaluate(() => document.documentElement.setAttribute("data-reduced-motion", "true"));
  await expect(page.getByTestId("making-object")).toBeHidden();
  const stills = page.getByTestId("making-still");
  for (let index = 0; index < STEPS; index += 1) await expect(stills.nth(index)).toBeVisible();
  await page.evaluate(() => document.documentElement.removeAttribute("data-reduced-motion"));
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-drawn", "true", { timeout: 30_000 });
  await context.close();
});

type FramePass = { medianMs: number; slowTenthMs: number };

async function scrolledFrames(page: Page, from: string): Promise<FramePass> {
  const gaps = await page.evaluate(async (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" });
    const found: number[] = [];
    let before = performance.now();
    for (let frame = 0; frame < 90; frame += 1) {
      window.scrollBy({ top: 24, behavior: "instant" });
      const now = await new Promise<number>((resolve) => requestAnimationFrame(() => resolve(performance.now())));
      found.push(now - before);
      before = now;
    }
    return found.sort((a, b) => a - b);
  }, from);
  return { medianMs: gaps[45], slowTenthMs: gaps[81] };
}

test("on a phone slowed four times a scrolled frame stays under the limit", async ({ browser }) => {
  test.setTimeout(180_000);
  const page = await openedMaking(browser, SMALL_PHONE, "dark");
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const passes: Record<string, FramePass[]> = {};
  for (const from of FRAMES_FROM) {
    passes[from] = [];
    for (let pass = 0; pass < FRAME_PASSES; pass += 1) passes[from].push(await scrolledFrames(page, from));
  }
  await page.reload();
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-drawn", "true", { timeout: 60_000 });
  const drawnMs = await page.evaluate(() => performance.now());
  writeFileSync(test.info().outputPath("made-frames.json"), JSON.stringify({ passes, drawnMs }));
  for (const from of FRAMES_FROM) expect(Math.min(...passes[from].map((pass) => pass.medianMs)), `scrolling on from ${from}`).toBeLessThan(FRAME_LIMIT_MS);
  await page.context().close();
});

test("a stage's own link opens on that stage, by keyboard too, and the first load is light", async ({ browser }) => {
  const context = await browser.newContext(contextOptions(DESKTOP, "light"));
  const page = await context.newPage();
  let bytes = 0;
  page.on("response", async (response) => {
    bytes += (await response.body().catch(() => Buffer.alloc(0))).length;
  });
  await page.goto(`${MADE}#washing`, { waitUntil: "networkidle" });
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-beat", "washing");
  await page.waitForTimeout(900);
  await expectThreadFinished(page, "washing");
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThan(FIRST_LOAD_LIMIT);
  await page.locator('[data-chapter-rail] a[href="#red"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("making-object")).toHaveAttribute("data-beat", "red");
  const reading = page.locator(".kv-differ-body p").first();
  await expect(reading).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(reading).toBeVisible();
  await expect(page.getByTestId("making-object")).toBeHidden();
  await expect(page.getByTestId("making-still").first()).toBeVisible();
  await context.close();
});

test("a craft with no scene has no such page", async ({ request }) => {
  expect((await request.get("/crafts/Bagh-Print/made")).status()).toBe(404);
});
