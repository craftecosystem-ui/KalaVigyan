import { expect, test, type Page } from "@playwright/test";

import { smokeApiAddress } from "./smokeApi";
import { COUNTRY_CRAFT, STATE_CRAFTS } from "./stateMapFixture";

const SIZES = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 }
];
const SCHEMES = ["light", "dark"] as const;
const STATES_DRAWN = 30;
const SETTLE_MS = 1300;
const CREDIT = /Survey of India/;
const LITTLE = new Set(["Delhi", "Puducherry"]);
const MAP_FILES = /\/monographs\/kit\/(map\.js|india\.json)$/;

test.beforeAll(() => {
  test.skip(test.info().project.name !== "desktop" || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

async function widthShown(page: Page): Promise<number> {
  await page.waitForTimeout(SETTLE_MS);
  return page.locator(".kv-state-map > svg").evaluate((map) => Number((map.getAttribute("viewBox") ?? "").split(" ")[2]));
}

function drawn(page: Page) {
  return page.locator(".kv-state-map > svg").evaluate((map) => {
    const edge = map.getBoundingClientRect();
    const within = (part: Element) => {
      const box = part.getBoundingClientRect();
      return box.width > 0 && box.right > edge.left && box.left < edge.right && box.bottom > edge.top && box.top < edge.bottom;
    };
    const seen = (selector: string) => [...map.querySelectorAll(selector)].filter(within);
    return {
      states: seen(".kvm-land path:not(.kvm-around)").length,
      own: seen(".kvm-land path.is-whole").length,
      dots: map.querySelectorAll(".kvm-dot").length,
      names: seen(".kvm-names .is-own")
        .map((name) => [...name.children].map((row) => row.textContent).join(" "))
        .sort()
    };
  });
}

function nameOnState(page: Page): Promise<boolean> {
  return page.locator(".kv-state-map > svg").evaluate((map) => {
    const name = map.querySelector(".kvm-names .is-own")?.getBoundingClientRect();
    const state = map.querySelector<SVGPathElement>(".kvm-land path.is-whole");
    const placed = state?.getScreenCTM();
    if (!name || !state || !placed) return true;
    const middle = new DOMPoint(name.x + name.width / 2, name.y + name.height / 2).matrixTransform(placed.inverse());
    return state.isPointInFill(middle);
  });
}

for (const viewport of SIZES) {
  for (const colorScheme of SCHEMES) {
    test(`a craft recorded for its states marks them whole on the map of India at ${viewport.width} in ${colorScheme}`, async ({ browser }) => {
      test.setTimeout(240_000);
      for (const { slug, states } of STATE_CRAFTS) {
        const page = await (await browser.newContext({ viewport, colorScheme })).newPage();
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const single = states.length === 1;
        await page.goto(`/crafts/${slug}`, { waitUntil: "load" });
        const map = page.locator(".kv-state-map > svg");
        const before = await map.boundingBox();
        await map.scrollIntoViewIfNeeded();
        const bar = page.locator(".kv-state-map .kvm-bar");
        const india = bar.getByRole("button", { name: "On the map of India", exact: true });
        await expect(india).toBeVisible();
        expect((await map.boundingBox())?.height).toBeCloseTo(before?.height ?? 0, 0);
        const home = await widthShown(page);
        await expect.poll(async () => (await drawn(page)).names).toEqual([...states].sort());
        expect(await drawn(page)).toMatchObject({ own: states.length, dots: 0 });
        await page.locator(".kv-state-map").screenshot({ path: test.info().outputPath(`${slug}-start.png`) });
        await india.click();
        const out = await widthShown(page);
        if (single) expect(out).toBeGreaterThan(home * 1.5);
        else expect(out).toBeCloseTo(home, 0);
        await expect.poll(async () => (await drawn(page)).names).toEqual([...states].sort());
        if (LITTLE.has(states[0])) expect(await nameOnState(page)).toBe(false);
        expect((await drawn(page)).states).toBeGreaterThanOrEqual(STATES_DRAWN);
        await page.locator(".kv-state-map").screenshot({ path: test.info().outputPath(`${slug}-india.png`) });
        const last = states[states.length - 1];
        await bar.getByRole("button", { name: last, exact: true }).click();
        const near = await widthShown(page);
        expect(near).toBeLessThan(out);
        await expect(page.locator(".kv-state-map .kvm-hear")).toHaveText(`The map shows ${last}.`);
        await expect(page.locator(".kvm-land path.is-shown")).toHaveCount(single ? 0 : 1);
        await expect.poll(async () => (await drawn(page)).names).toContain(last);
        await page.locator(".kv-state-map").screenshot({ path: test.info().outputPath(`${slug}-state.png`) });
        await bar.getByRole("button", { name: /^Farther/ }).click();
        const farther = await widthShown(page);
        expect(farther).toBeGreaterThan(near);
        await bar.getByRole("button", { name: /^Nearer/ }).click();
        expect(await widthShown(page)).toBeLessThan(farther);
        await bar.getByRole("button", { name: "Back to the start" }).click();
        expect(await widthShown(page)).toBeCloseTo(home, 0);
        await india.focus();
        await page.keyboard.press("Enter");
        expect(await widthShown(page)).toBeCloseTo(out, 0);
        await map.focus();
        await page.keyboard.press("+");
        expect(await widthShown(page)).toBeLessThan(out);
        await page.keyboard.press("0");
        expect(await widthShown(page)).toBeCloseTo(home, 0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        await page.emulateMedia({ media: "print" });
        await expect(page.locator(".kv-state-map .kvm-credit")).toBeVisible();
        await expect(page.locator(".kv-state-map .kvm-credit")).toHaveText(CREDIT);
        await expect(bar).toBeHidden();
        expect(errors).toEqual([]);
        await page.context().close();
      }
    });
  }
}

test("the map's script and outline are asked for only when the map comes near", async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 300 } })).newPage();
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).pathname));
  await page.goto(`/crafts/${STATE_CRAFTS[0].slug}`, { waitUntil: "networkidle" });
  expect(asked.filter((path) => MAP_FILES.test(path))).toEqual([]);
  await page.locator(".kv-state-map").scrollIntoViewIfNeeded();
  await expect(page.locator(".kv-state-map .kvm-bar")).toBeVisible();
  expect(asked.filter((path) => MAP_FILES.test(path)).sort()).toEqual(["/monographs/kit/india.json", "/monographs/kit/map.js"]);
  await page.context().close();
});

test("a craft recorded for all of India shows no map and says nothing of one", async ({ page }) => {
  await page.goto(`/crafts/${COUNTRY_CRAFT.slug}`, { waitUntil: "load" });
  await expect(page.getByTestId("craft-without-monograph")).toBeVisible();
  await expect(page.locator(".kv-state-map, .kvm-bar")).toHaveCount(0);
});
