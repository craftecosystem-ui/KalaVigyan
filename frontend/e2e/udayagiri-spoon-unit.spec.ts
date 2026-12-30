import { expect, test, type Page } from "@playwright/test";

import { openedBuiltPage } from "./builtPageBrowser";

const FIGURE = "#fig-gr-plank";
const VIEW = { x: 440, y: 0, width: 1000 };

async function told(page: Page): Promise<string> {
  return (await page.locator(`${FIGURE} [data-fig-status]`).textContent()) ?? "";
}

async function opened(page: Page): Promise<void> {
  await openedBuiltPage(page, "udayagiri-wooden-cutlery", 1440);
  await page.locator(`${FIGURE} .kn-stage`).scrollIntoViewIfNeeded();
  await expect(page.locator(`${FIGURE} .kn-turn`)).toBeVisible();
  await page.locator(`${FIGURE} [data-whole]`).click();
  await expect.poll(() => told(page)).toContain("The plank is whole");
}

async function drawn(page: Page, middle: [number, number], degrees: number, long: number): Promise<string> {
  const stage = page.locator(`${FIGURE} .kn-stage`);
  await stage.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const seat = await stage.boundingBox();
  if (!seat) throw new Error("the plank has no place on the page");
  const share = seat.width / VIEW.width;
  const turn = (-degrees * Math.PI) / 180;
  const at = (side: number): [number, number] => [
    seat.x + (middle[0] + (side * long * Math.cos(turn)) / 2 - VIEW.x) * share,
    seat.y + (middle[1] + (side * long * Math.sin(turn)) / 2 - VIEW.y) * share
  ];
  await page.mouse.move(...at(-1));
  await page.mouse.down();
  await page.mouse.move(...at(1), { steps: 6 });
  await page.mouse.up();
  return told(page);
}

test("the spoon is judged by the lowest strength anywhere along its handle", async ({ page }) => {
  await opened(page);
  expect(await drawn(page, [1100, 240], 30, 340)).toMatch(/: 19 per cent of the strength\. The spoon splits/);
  const answers = await page.locator(`${FIGURE} .kn-turn input`).evaluate((slide: HTMLInputElement) => {
    const status = document.querySelector("#fig-gr-plank [data-fig-status]");
    return Array.from({ length: 91 }, (_, angle) => {
      slide.value = String(angle);
      slide.dispatchEvent(new Event("input", { bubbles: true }));
      return status?.textContent ?? "";
    });
  });
  expect(answers[20]).toMatch(/: 32 per cent of the strength\. The spoon splits/);
  for (const [angle, answer] of answers.entries()) {
    const left = Number(/: (\d+) per cent/.exec(answer)?.[1]);
    expect(answer, `${angle} degrees`).toContain(left > 33 ? "The spoon holds." : "The spoon splits");
  }
});

test("a knot under any part of the spoon leaves a hole, and clear of it the spoon holds", async ({ page }) => {
  await opened(page);
  const hole = "lies over the knot: cut there, the wood leaves a hole.";
  expect(await drawn(page, [1003, 300], 180, 300)).toBe(`The bowl ${hole}`);
  expect(await drawn(page, [1003, 300], 0, 300)).toBe(`The pierced end ${hole}`);
  await page.locator(`${FIGURE} [data-at="knot"]`).click();
  await expect.poll(() => told(page)).toBe(`The handle ${hole}`);
  await page.locator(`${FIGURE} [data-at="clear"]`).click();
  await expect.poll(() => told(page)).toContain("The spoon holds.");
});
