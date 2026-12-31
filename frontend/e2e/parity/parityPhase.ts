import type { Page } from "@playwright/test";

export const PHASE_GRID_PX = 8;

async function shellTop(page: Page): Promise<number> {
  return page.evaluate(() => {
    const shell = document.getElementById("kv-main");
    return shell ? shell.getBoundingClientRect().top + window.scrollY : 0;
  });
}

export function phaseMargin(approvedTop: number, renderedTop: number): number {
  const gap = renderedTop - approvedTop;
  const aligned = Math.ceil(gap / PHASE_GRID_PX) * PHASE_GRID_PX;
  return Math.round((aligned - gap) * 1000) / 1000;
}

export async function alignPhase(approved: Page, rendered: Page): Promise<number> {
  const margin = phaseMargin(await shellTop(approved), await shellTop(rendered));
  if (margin > 0) await rendered.addStyleTag({ content: `#kv-main { margin-block-start: ${margin}px; }` });
  return margin;
}

async function elementTop(page: Page, selector: string): Promise<number> {
  return page.locator(selector).first().evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
}

export async function alignElement(approved: Page, rendered: Page, selector: string): Promise<number> {
  const base = await rendered.evaluate(() => {
    const shell = document.getElementById("kv-main");
    if (!shell) return 0;
    shell.style.removeProperty("margin-block-start");
    return parseFloat(getComputedStyle(shell).marginBlockStart) || 0;
  });
  const margin = phaseMargin(await elementTop(approved, selector), await elementTop(rendered, selector));
  if (margin > 0) await rendered.evaluate((px) => document.getElementById("kv-main")?.style.setProperty("margin-block-start", `${px}px`), base + margin);
  return margin;
}
