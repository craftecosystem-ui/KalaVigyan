import { expect, test, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";

import { SCANS, isSized } from "../lib/scans";
import { arPiece } from "../components/scans/useHandoff";
import { factAddresses, pieceReading } from "../lib/pieceReadings";
import { KIT_SCRIPTS } from "../lib/scansKit";
import { SCAN_WAYS } from "../lib/scansWays";
import { contextOptions, DESKTOP, SMALL_PHONE, TABLET, type Width } from "./production/matrix";

const SMOKE_PROJECT = "desktop";
const WIDTHS: readonly Width[] = [SMALL_PHONE, DESKTOP];
const COLLECTION_WIDTHS: readonly Width[] = [SMALL_PHONE, TABLET, DESKTOP];
const PIECES = [
  "miniature-pottery",
  "bankura-horse",
  "twin-clay-ganeshas",
  "bamboo-frame-on-table",
  "sf-longpi-teapot"
];
const MODEL_TIMEOUT_MS = 45_000;

test.beforeAll(() => {
  test.skip(test.info().project.name !== SMOKE_PROJECT, "one project takes the screens");
});

test.afterEach(async ({ browser }) => {
  await Promise.all(browser.contexts().map((context) => context.close()));
});

async function visit(browser: Browser, options: BrowserContextOptions, path: string, before?: () => void) {
  const page = await (await browser.newContext(options)).newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
  });
  if (before) await page.addInitScript(before);
  await page.goto(path, { waitUntil: "networkidle" });
  return { page, errors };
}

async function noSidewaysScroll(page: Page): Promise<void> {
  expect
    .soft(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      "sideways scroll"
    )
    .toBeLessThanOrEqual(0);
}

async function shots(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}-first.png`) });
  await page.screenshot({
    path: test.info().outputPath(`${name}-whole.png`),
    fullPage: true,
    animations: "disabled"
  });
}

async function drawn(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
    window.scrollTo(0, 0);
  });
}

test("the served headers let a scan page alone track its surroundings", async ({ request }) => {
  const policy = async (path: string) => (await request.get(path)).headers()["permissions-policy"];
  expect(await policy("/scans/blossom-bowl")).toContain("xr-spatial-tracking=(self)");
  for (const path of ["/", "/scans", "/scans/blossom-bowl"])
    expect(await policy(path)).toContain("camera=()");
  for (const path of ["/", "/scans"]) expect(await policy(path)).toContain("xr-spatial-tracking=()");
});

async function stripEnds(page: Page, name: string): Promise<void> {
  const strips = page.getByTestId("scan-line-up").getByRole("region");
  for (const [at, strip] of (await strips.all()).entries()) {
    await strip.evaluate((node) => node.scrollTo(node.scrollWidth, 0));
    await strip.screenshot({ path: test.info().outputPath(`${name}-strip-${at}-end.png`) });
    await strip.evaluate((node) => node.scrollTo(0, 0));
  }
}

for (const width of COLLECTION_WIDTHS) {
  test(`the collection at ${width.key}`, async ({ browser }) => {
    const { page, errors } = await visit(browser, contextOptions(width, "light"), "/scans");
    await expect(page.getByTestId("scan-shelf").locator("li")).toHaveCount(23);
    await expect(page.getByTestId("scan-ways").locator("ol > li")).toHaveCount(SCAN_WAYS.length);
    await drawn(page);
    await noSidewaysScroll(page);
    await shots(page, `scans-${width.key}`);
    await stripEnds(page, `scans-${width.key}`);
    expect(errors).toEqual([]);
  });
}

for (const width of WIDTHS) {
  for (const piece of PIECES) {
    test(`${piece} at ${width.key}`, async ({ browser }) => {
      test.setTimeout(2 * MODEL_TIMEOUT_MS);
      const { page, errors } = await visit(browser, contextOptions(width, "light"), `/scans/${piece}`);
      const said = piece === "bamboo-frame-on-table" ? "Size not known" : "our estimate";
      await expect(page.getByTestId("scan-size")).toContainText(said);
      await expect
        .soft(page.locator("[data-stage]"))
        .toHaveAttribute("data-gl", "live", { timeout: MODEL_TIMEOUT_MS });
      await expect.soft(page.getByTestId("seen-parts")).toBeVisible();
      await expect.soft(page.getByTestId("scan-fact").first()).toBeVisible();
      const stage = (await page.locator("[data-stage]").boundingBox())!;
      expect.soft(stage.y, "the piece starts on the first screen").toBeLessThan(width.viewport.height);
      await drawn(page);
      await noSidewaysScroll(page);
      await shots(page, `scan-${piece}-${width.key}`);
      expect.soft(errors, piece).toEqual([]);
      await page.context().close();
    });
  }
}

test("without scripts the piece, its size and the drawing to scale are all there", async ({ browser }) => {
  const { page } = await visit(
    browser,
    { ...contextOptions(SMALL_PHONE, "light"), javaScriptEnabled: false },
    "/scans/blossom-bowl"
  );
  await expect(page.getByTestId("scan-size")).toHaveText("About 20 cm long (15 to 25), our estimate");
  await expect(page.getByTestId("to-scale")).toBeVisible();
  await shots(page, "scan-no-script");
});

test("every piece tells its own reading, with all its cited facts, before any script runs", async ({ browser }) => {
  test.setTimeout(4 * MODEL_TIMEOUT_MS);
  const page = await (
    await browser.newContext({ ...contextOptions(DESKTOP, "light"), javaScriptEnabled: false })
  ).newPage();
  const words: string[] = [];
  for (const { piece } of SCANS) {
    await page.request.get(`/scans/${piece}`);
    await page.goto(`/scans/${piece}`);
    await expect.soft(page.getByTestId("seen-parts"), piece).toBeVisible();
    const cited = factAddresses(pieceReading(piece)).length;
    await expect.soft(page.getByTestId("scan-fact"), piece).toHaveCount(cited);
    await expect.soft(page.getByTestId("source-row").first(), piece).toBeVisible({ visible: cited > 0 });
    await page.getByTestId("seen-parts").screenshot({ path: test.info().outputPath(`seen-${piece}.png`) });
    const said = await page.locator("main").innerText();
    words.push(`${piece} ${said.trim().split(/\s+/).length}`);
  }
  for (const path of ["/scans", "/sounds"]) {
    await page.request.get(path);
    await page.goto(path);
    words.push(`${path} ${(await page.locator("main").innerText()).trim().split(/\s+/).length}`);
  }
  console.log(words.join("\n"));
});

test("a desktop piece page carries a code of its own address for a phone", async ({ browser }) => {
  const { page } = await visit(browser, contextOptions(DESKTOP, "dark"), "/scans/sunset-shores");
  await expect(page.getByTestId("phone-code").getByRole("img")).toHaveAttribute(
    "aria-label",
    /sunset-shores/
  );
  await shots(page, "scan-phone-code");
});

test("a phone with WebXR is offered its table, with the size said before the camera opens", async ({
  browser
}) => {
  test.setTimeout(4 * MODEL_TIMEOUT_MS);
  const { page } = await visit(browser, contextOptions(SMALL_PHONE, "light"), "/scans/blossom-bowl", () => {
    Object.defineProperty(navigator, "xr", {
      value: {
        isSessionSupported: async () => true,
        requestSession: async () => Promise.reject(new DOMException("no camera", "NotAllowedError"))
      }
    });
  });
  const button = page.getByRole("button", { name: "Put it on your table" });
  await expect(button).not.toHaveAttribute("aria-busy", "true", { timeout: MODEL_TIMEOUT_MS });
  await shots(page, "scan-webxr-phone");
  await button.click();
  await expect(page.getByRole("alert").filter({ hasText: "did not open" })).toBeVisible();
});

test("a phone with Quick Look gets a plain link to a USDZ served as one", async ({ browser, request }) => {
  const { page, errors } = await visit(
    browser,
    contextOptions(SMALL_PHONE, "light"),
    "/scans/blue-floral-tile",
    () => {
      DOMTokenList.prototype.supports = (token: string) => token === "ar";
    }
  );
  const link = page.locator('a[rel="ar"]');
  await expect(link).toHaveAttribute("href", /blue-floral-tile\.usdz#allowsContentScaling=0$/);
  await expect(link.locator(":scope > *")).toHaveCount(1);
  await expect(link.locator(":scope > img")).toHaveCount(1);
  await shots(page, "scan-quicklook-phone");
  const file = await request.get((await link.getAttribute("href"))!.split("#")[0]);
  expect(file.status()).toBe(200);
  expect(file.headers()["content-type"]).toBe("model/vnd.usdz+zip");
  expect(errors).toEqual([]);
});

const POSED_VIEW = `async (wanted) => {
  const T = window.THREE;
  const model = await window.KVScanAR.posed(wanted);
  const box = new T.Box3().setFromObject(model, true);
  const extent = box.getSize(new T.Vector3());
  if (!window.posedStage) {
    const made = new T.WebGLRenderer({ antialias: true });
    made.setSize(360, 360);
    made.setClearColor(0xd8d8d0);
    window.posedStage = { renderer: made, set: window.KVScan.stage(made) };
  }
  const { renderer, set } = window.posedStage;
  const canvas = renderer.domElement;
  set.scene.children.filter((child) => child.userData.posed).forEach((child) => set.scene.remove(child));
  const far = Math.max(extent.x, extent.y, extent.z) * 3.2;
  const grid = new T.GridHelper(0.6, 12, 0x555555, 0x999999);
  model.userData.posed = true;
  grid.userData.posed = true;
  set.scene.add(model, grid);
  set.camera.aspect = 1;
  set.camera.position.set(far * 0.5, far * 0.7, far * 0.75);
  set.camera.lookAt(0, extent.y / 2, 0);
  set.camera.updateProjectionMatrix();
  renderer.render(set.scene, set.camera);
  canvas.style.cssText = "position:fixed;inset:0 auto auto 0;z-index:9999";
  canvas.id = "posed";
  document.body.appendChild(canvas);
  return [box.min.y, extent.x, extent.y, extent.z];
}`;

test("the lying and hanging pieces lie flat at their recorded size", async ({ browser }) => {
  test.setTimeout(12 * MODEL_TIMEOUT_MS);
  const { page } = await visit(browser, contextOptions(DESKTOP, "light"), "/scans");
  for (const src of KIT_SCRIPTS) await page.addScriptTag({ url: src });
  for (const scan of SCANS.filter(isSized).filter((each) => each.rests !== "stands")) {
    const [base, width, height, depth] = await page.evaluate<number[]>(
      `(${POSED_VIEW})(${JSON.stringify(arPiece(scan))})`
    );
    expect.soft(base, scan.piece).toBeCloseTo(0, 3);
    expect.soft(height, scan.piece).toBeLessThan(Math.min(width, depth));
    expect.soft(depth, scan.piece).toBeCloseTo(scan.size.cm / 100, 3);
    await page.locator("#posed").screenshot({ path: test.info().outputPath(`posed-${scan.piece}.png`) });
  }
});
