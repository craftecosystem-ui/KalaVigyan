import { expect, test } from "@playwright/test";

import { PageStalled } from "../production/stuckPage";

import { compositorDeadlock, type TraceEvent } from "./parityDeadlock";
import { MOST_REPEATS, repeatedOnDeadlock, repeatLine, type FrameLog, type Repeat } from "./parityRepeat";

const MAIN = 1;
const COMPOSITOR = 2;
const SECOND = 1_000_000;

function event(name: string, ph: string, ts: number, tid: number, more: Partial<TraceEvent> = {}): TraceEvent {
  return { name, ph, ts, tid, pid: 7, ...more };
}

const TREE = { id2: { local: "0x3c" } };
const LOCKED: TraceEvent[] = [
  event("TileManager::ScheduleTasks", "X", 900, COMPOSITOR),
  event("TileManager::DidFinishRunningTileTasksRequiredForActivation", "X", 950, COMPOSITOR),
  event("PendingTree:waiting", "b", 1000, COMPOSITOR, TREE),
  event("TileManager::ScheduleTasks", "X", 1100, COMPOSITOR),
  event("TileManager::DidFinishRunningTileTasksRequiredForDraw", "X", 1200, COMPOSITOR),
  event("LayerTreeHost::WaitForCommitCompletion", "B", 2000, MAIN),
  event("Scheduler::BeginFrame", "X", 2000 + 16 * SECOND, COMPOSITOR)
];

test("a page held by a frame whose tiles were done without the signal is the compositor's deadlock", () => {
  expect(compositorDeadlock(LOCKED)).toEqual({ pid: 7, waitedMs: 16_000 });
});

test("the deadlock is known by how long it held, also when closing the page ended the wait and the frame before the log did", () => {
  const closed = event("PendingTree:waiting", "e", 2000 + 16 * SECOND, COMPOSITOR, TREE);
  const lastTiles = event("TileManager::DidFinishRunningTileTasksRequiredForActivation", "X", 2001 + 16 * SECOND, COMPOSITOR);
  const whole = event("LayerTreeHost::WaitForCommitCompletion", "X", 2000, MAIN, { dur: 16 * SECOND });
  expect(compositorDeadlock([...LOCKED, closed, lastTiles, event("LayerTreeHost::WaitForCommitCompletion", "E", 2000 + 16 * SECOND, MAIN)])).toEqual({ pid: 7, waitedMs: 16_000 });
  expect(compositorDeadlock([...LOCKED.filter((one) => one.name !== whole.name), whole, closed, lastTiles])).toEqual({ pid: 7, waitedMs: 16_000 });
});

test("a wait that ended, a frame that was shown, a signal that came and a short wait are not the deadlock", () => {
  const last = LOCKED.at(-1) as TraceEvent;
  expect(compositorDeadlock([])).toBeNull();
  expect(compositorDeadlock([...LOCKED, event("LayerTreeHost::WaitForCommitCompletion", "E", 3000, MAIN)])).toBeNull();
  expect(compositorDeadlock([...LOCKED, event("PendingTree:waiting", "e", 1300, COMPOSITOR, TREE)])).toBeNull();
  expect(compositorDeadlock([...LOCKED, event("TileManager::DidFinishRunningTileTasksRequiredForActivation", "X", 1150, COMPOSITOR)])).toBeNull();
  expect(compositorDeadlock(LOCKED.filter((one) => one.name !== "TileManager::DidFinishRunningTileTasksRequiredForDraw"))).toBeNull();
  expect(compositorDeadlock([...LOCKED.slice(0, -1), { ...last, ts: 2000 + 5 * SECOND }])).toBeNull();
});

function logged(events: TraceEvent[] | null): FrameLog {
  return { start: async () => undefined, stop: async () => events };
}

async function repeated(events: TraceEvent[] | null, failures: number, error: Error): Promise<{ passes: number; told: Repeat[]; failed: unknown }> {
  let passes = 0;
  const told: Repeat[] = [];
  const pass = async () => {
    passes += 1;
    if (passes <= failures) throw error;
    return "drawn";
  };
  const failed = await repeatedOnDeadlock("/crafts/A at 834 px", logged(events), pass, (repeat) => told.push(repeat)).then(
    () => null,
    (thrown: unknown) => thrown
  );
  return { passes, told, failed };
}

test("a page is repeated on that deadlock only, each repeat is told, and one that keeps locking fails", async () => {
  const stall = new PageStalled("/crafts/A: scroll to 1194 px did not finish within 15 s; stopped running script");
  const once = await repeated(LOCKED, 1, stall);
  expect(once).toMatchObject({ passes: 2, failed: null });
  expect(once.told.map(repeatLine)).toEqual(["/crafts/A at 834 px: repeat 1 of at most 2. Chrome's compositor lost the signal that a frame's tiles were done and held the page for 16 s (/crafts/A: scroll to 1194 px did not finish within 15 s)"]);
  const always = await repeated(LOCKED, 99, stall);
  expect(always).toMatchObject({ passes: MOST_REPEATS + 1, failed: stall });
});

test("a stall without that deadlock, a stall without a log and any other error fail at once", async () => {
  const stall = new PageStalled("stalled");
  const other = new Error("not drawn");
  expect(await repeated([], 1, stall)).toEqual({ passes: 1, told: [], failed: stall });
  expect(await repeated(null, 1, stall)).toEqual({ passes: 1, told: [], failed: stall });
  expect(await repeated(LOCKED, 1, other)).toEqual({ passes: 1, told: [], failed: other });
});
