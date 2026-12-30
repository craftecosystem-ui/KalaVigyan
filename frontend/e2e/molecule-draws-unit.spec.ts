import { expect, test } from "@playwright/test";

import { inTurn, resizesOnlyWhenChanged, withoutDrawing, type DrawnViewer } from "@/lib/moleculeViewer";

function drawnViewer(): { viewer: DrawnViewer; draws: () => number; lose: (lost: boolean) => void } {
  let draws = 0;
  let lost = false;
  class Renderer {
    render(): void {
      draws += 1;
    }
    isLost(): boolean {
      return lost;
    }
  }
  const renderer = new Renderer();
  const viewer = {
    getRenderer: () => renderer,
    resize: () => {
      renderer.render();
      return viewer;
    }
  } as unknown as DrawnViewer;
  return { viewer, draws: () => draws, lose: (now) => (lost = now) };
}

test("a viewer's size notices draw again only when its size changed or its context was lost", () => {
  const { viewer, draws, lose } = drawnViewer();
  let size = "700x525@2.5";
  resizesOnlyWhenChanged(viewer, {} as HTMLElement, () => size);
  viewer.resize();
  viewer.resize();
  expect(draws()).toBe(0);
  size = "500x375@2.5";
  viewer.resize();
  viewer.resize();
  expect(draws()).toBe(1);
  lose(true);
  viewer.resize();
  expect(draws()).toBe(2);
});

test("a change made without drawing leaves the renderer able to draw, also when the change fails", () => {
  const { viewer, draws } = drawnViewer();
  withoutDrawing(viewer, () => viewer.resize());
  expect(draws()).toBe(0);
  viewer.resize();
  expect(draws()).toBe(1);
  expect(() =>
    withoutDrawing(viewer, () => {
      throw new Error("no atoms");
    })
  ).toThrow("no atoms");
  viewer.resize();
  expect(draws()).toBe(2);
  expect(Object.prototype.hasOwnProperty.call(viewer.getRenderer(), "render")).toBe(false);
});

test("molecules are drawn one to a task, in the order asked, and one that fails does not hold the next", async () => {
  const seen: string[] = [];
  const rest = async () => {
    seen.push("rest");
  };
  const first = inTurn(() => seen.push("first"), rest);
  const failing = inTurn(() => {
    throw new Error("not drawn");
  }, rest);
  const last = inTurn(() => seen.push("last"), rest);
  await expect(failing).rejects.toThrow("not drawn");
  await Promise.all([first, last]);
  expect(seen).toEqual(["rest", "first", "rest", "rest", "last"]);
});
