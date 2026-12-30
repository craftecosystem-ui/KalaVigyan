export const DEADLOCK_CATEGORIES = ["cc"];
export const DEADLOCK_LEAST_MS = 10_000;

export type TraceEvent = { name: string; ph: string; ts: number; pid: number; tid: number; id?: string; id2?: { local?: string; global?: string }; args?: Record<string, unknown> };
export type Deadlock = { pid: number; waitedMs: number };

const MAIN_WAITS = "LayerTreeHost::WaitForCommitCompletion";
const TREE_WAITS = "PendingTree:waiting";
const TILES_SCHEDULED = "TileManager::ScheduleTasks";
const DRAW_TILES_DONE = "TileManager::DidFinishRunningTileTasksRequiredForDraw";
const ACTIVATION_TILES_DONE = "TileManager::DidFinishRunningTileTasksRequiredForActivation";

function openWait(events: readonly TraceEvent[]): TraceEvent | null {
  const begun = events.filter((event) => event.name === MAIN_WAITS && event.ph === "B").at(-1);
  if (!begun) return null;
  return events.some((event) => event.tid === begun.tid && event.ph === "E" && event.ts >= begun.ts) ? null : begun;
}

function openTree(events: readonly TraceEvent[]): TraceEvent | null {
  const key = (event: TraceEvent) => event.id ?? event.id2?.local ?? event.id2?.global ?? "";
  const begun = events.filter((event) => event.name === TREE_WAITS && event.ph === "b").at(-1);
  if (!begun) return null;
  return events.some((event) => event.name === TREE_WAITS && event.ph === "e" && key(event) === key(begun) && event.ts >= begun.ts) ? null : begun;
}

function lostSignal(events: readonly TraceEvent[], tree: TraceEvent): boolean {
  const after = (name: string, from: number) => events.find((event) => event.name === name && event.ts >= from);
  const scheduled = after(TILES_SCHEDULED, tree.ts);
  return scheduled !== undefined && after(DRAW_TILES_DONE, scheduled.ts) !== undefined && after(ACTIVATION_TILES_DONE, scheduled.ts) === undefined;
}

export function compositorDeadlock(trace: readonly TraceEvent[]): Deadlock | null {
  const end = trace.reduce((latest, event) => Math.max(latest, event.ts), 0);
  for (const pid of new Set(trace.filter((event) => event.name === MAIN_WAITS).map((event) => event.pid))) {
    const events = trace.filter((event) => event.pid === pid).sort((a, b) => a.ts - b.ts);
    const wait = openWait(events);
    const tree = openTree(events);
    if (!wait || !tree || tree.ts > wait.ts || !lostSignal(events, tree)) continue;
    const waitedMs = Math.round((end - wait.ts) / 1000);
    if (waitedMs >= DEADLOCK_LEAST_MS) return { pid, waitedMs };
  }
  return null;
}
