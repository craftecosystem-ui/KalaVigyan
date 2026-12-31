export const DEADLOCK_CATEGORIES = ["cc"];
export const DEADLOCK_LEAST_MS = 10_000;

export type TraceEvent = { name: string; ph: string; ts: number; dur?: number; pid: number; tid: number; id?: string; id2?: { local?: string; global?: string }; args?: Record<string, unknown> };
type Held = { from: number; to: number };
export type Deadlock = { pid: number; waitedMs: number };

const MAIN_WAITS = "LayerTreeHost::WaitForCommitCompletion";
const TREE_WAITS = "PendingTree:waiting";
const TILES_SCHEDULED = "TileManager::ScheduleTasks";
const DRAW_TILES_DONE = "TileManager::DidFinishRunningTileTasksRequiredForDraw";
const ACTIVATION_TILES_DONE = "TileManager::DidFinishRunningTileTasksRequiredForActivation";

function held(events: readonly TraceEvent[], name: string, [opens, closes]: readonly [string, string], end: number, same: (one: TraceEvent, other: TraceEvent) => boolean): Held | null {
  const whole = events.filter((event) => event.name === name && event.ph === "X").map((event) => ({ from: event.ts, to: event.ts + (event.dur ?? 0) }));
  const begun = events.filter((event) => event.name === name && event.ph === opens);
  const paired = begun.map((event) => ({ from: event.ts, to: events.find((other) => other.name === name && other.ph === closes && other.ts >= event.ts && same(event, other))?.ts ?? end }));
  return [...whole, ...paired].filter(({ from, to }) => to - from >= DEADLOCK_LEAST_MS * 1000).at(-1) ?? null;
}

const treeId = (event: TraceEvent) => event.id ?? event.id2?.local ?? event.id2?.global ?? "";

function lostSignal(events: readonly TraceEvent[], tree: Held): boolean {
  const after = (name: string, from: number) => events.find((event) => event.name === name && event.ts >= from && event.ts < tree.to);
  const scheduled = after(TILES_SCHEDULED, tree.from);
  return scheduled !== undefined && after(DRAW_TILES_DONE, scheduled.ts) !== undefined && after(ACTIVATION_TILES_DONE, scheduled.ts) === undefined;
}

export function compositorDeadlock(trace: readonly TraceEvent[]): Deadlock | null {
  const end = trace.reduce((latest, event) => Math.max(latest, event.ts), 0);
  for (const pid of new Set(trace.filter((event) => event.name === MAIN_WAITS).map((event) => event.pid))) {
    const events = trace.filter((event) => event.pid === pid).sort((a, b) => a.ts - b.ts);
    const wait = held(events, MAIN_WAITS, ["B", "E"], end, (one, other) => one.tid === other.tid);
    const tree = held(events, TREE_WAITS, ["b", "e"], end, (one, other) => treeId(one) === treeId(other));
    if (wait && tree && tree.from <= wait.from && lostSignal(events, tree)) return { pid, waitedMs: Math.round((wait.to - wait.from) / 1000) };
  }
  return null;
}
