import { expect, test, type Page } from "@playwright/test";

import { NATIVE_CRAFT, smokeApiAddress } from "./smokeApi";

const PATH = `/crafts/${NATIVE_CRAFT}/monograph`;
const SIZES = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 }
];
const SCHEMES = ["light", "dark"] as const;
const STATES_DRAWN = 30;
const SETTLE_MS = 1500;
const SCROLL_PAUSE_MS = 60;

test.beforeAll(() => {
  test.skip(test.info().project.name !== "desktop" || smokeApiAddress() === null, "runs once, against the local build with its API at a local address");
});

async function toTheMap(page: Page): Promise<void> {
  await page.goto(PATH, { waitUntil: "load" });
  const map = page.getByTestId("ground-map");
  await page.evaluate(() => window.scrollTo(0, 600));
  await map.waitFor({ state: "attached", timeout: 30_000 });
  await map.evaluate(async (drawing, pause) => {
    for (let turn = 0; turn < 40; turn += 1) {
      window.scrollTo({ top: drawing.getBoundingClientRect().top + window.scrollY - 70, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }, SCROLL_PAUSE_MS);
}

async function widthShown(page: Page): Promise<number> {
  await page.waitForTimeout(SETTLE_MS);
  return page.getByTestId("ground-map").evaluate((map) => Number((map.getAttribute("viewBox") ?? "").split(" ")[2]));
}

function drawnOnIndia(page: Page) {
  return page.getByTestId("ground-map").evaluate((map) => {
    const edge = map.getBoundingClientRect();
    const seen = (selector: string) =>
      [...map.querySelectorAll(selector)].filter((part) => {
        const box = part.getBoundingClientRect();
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
        return box.width > 0 && box.height > 0 && x > edge.left && x < edge.right && y > edge.top && y < edge.bottom;
      });
    return { states: seen(".kvm-land path:not(.kvm-around)").length, own: seen(".kvm-land path.is-own").length, dots: seen(".kvm-dot").length, names: seen(".kvm-names .is-place").map((name) => name.textContent) };
  });
}

for (const viewport of SIZES) {
  for (const colorScheme of SCHEMES) {
    test(`Kutch Ajrakh's ground map goes out to India and back at ${viewport.width} in ${colorScheme}`, async ({ browser }) => {
      const page = await (await browser.newContext({ viewport, colorScheme })).newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await toTheMap(page);
      const bar = page.locator(".kvm-bar");
      const india = bar.getByRole("button", { name: "On the map of India", exact: true });
      await expect(bar).toHaveCount(1);
      await expect(india).toBeVisible();
      await expect(bar.getByRole("button", { name: /^Nearer/ })).toBeVisible();
      await expect(bar.getByRole("button", { name: /^Farther/ })).toBeVisible();
      const home = await widthShown(page);
      await page.screenshot({ path: test.info().outputPath("home.png") });
      await india.click();
      const out = await widthShown(page);
      expect(out).toBeGreaterThan(home * 4);
      const drawn = await drawnOnIndia(page);
      await page.screenshot({ path: test.info().outputPath("india.png") });
      expect(drawn.states).toBeGreaterThanOrEqual(STATES_DRAWN);
      expect(drawn).toMatchObject({ own: 2, dots: 2 });
      expect([...drawn.names].sort()).toEqual(["Barmer district", "Kachchh district"]);
      await bar.getByRole("button", { name: /^Nearer/ }).click();
      const near = await widthShown(page);
      expect(near).toBeLessThan(out);
      await bar.getByRole("button", { name: /^Farther/ }).click();
      expect(await widthShown(page)).toBeGreaterThan(near);
      await bar.getByRole("button", { name: "Back to the start" }).click();
      expect(await widthShown(page)).toBeCloseTo(home, 0);
      await india.focus();
      await page.keyboard.press("Enter");
      expect(await widthShown(page)).toBeCloseTo(out, 0);
      await page.getByTestId("ground-map").focus();
      await page.keyboard.press("0");
      expect(await widthShown(page)).toBeCloseTo(home, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
      await page.context().close();
    });
  }
}
