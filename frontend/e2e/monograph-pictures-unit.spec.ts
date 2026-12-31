import { expect, test } from "@playwright/test";

import { openedBuiltPage } from "./builtPageBrowser";

test("a picture scrolled past before it came gives up its place in the line and is asked for again near the reader", async ({ page }) => {
  await openedBuiltPage(page, "agra-marble-inlay", 1440);
  const { address, top } = await page.evaluate(() => {
    const far = [...document.querySelectorAll<HTMLImageElement>("main img[loading=lazy]:not([srcset])")].filter((one) => one.checkVisibility() && one.getBoundingClientRect().top > 12_000);
    const one = far[0];
    one.id = "the-late-picture";
    return { address: new URL(one.src).pathname, top: one.getBoundingClientRect().top };
  });
  let asked = 0;
  await page.route(`**${address}`, (route) => {
    asked += 1;
    return asked === 1 ? undefined : route.fallback();
  });
  const picture = page.locator("#the-late-picture");
  const came = () => picture.evaluate((one: HTMLImageElement) => one.complete && one.naturalWidth > 0);
  const to = (at: number) => page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), at);
  await to(top - 300);
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(() => asked).toBe(1);
  await page.waitForTimeout(300);
  await to(0);
  await page.waitForTimeout(500);
  await expect(picture).toHaveAttribute("src", /./);
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(came).toBe(true);
  expect(asked).toBe(2);
});
