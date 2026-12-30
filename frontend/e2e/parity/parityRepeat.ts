import type { Browser } from "@playwright/test";

import { PageStalled } from "../production/stuckPage";

import { compositorDeadlock, DEADLOCK_CATEGORIES, type TraceEvent } from "./parityDeadlock";

export const MOST_REPEATS = 2;
const TRACE_END_MS = 60_000;

export type FrameLog = { start: () => Promise<void>; stop: () => Promise<TraceEvent[] | null> };
export type Repeat = { what: string; repeat: number; waitedMs: number; stalled: string };

export function frameLog(browser: Browser): FrameLog {
  return {
    start: () => browser.startTracing(undefined, { categories: DEADLOCK_CATEGORIES }),
    stop: async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), TRACE_END_MS);
      });
      const body = await Promise.race([browser.stopTracing().catch(() => null), late]).finally(() => clearTimeout(timer));
      return body && (JSON.parse(body.toString("utf8")) as { traceEvents: TraceEvent[] }).traceEvents;
    }
  };
}

export function repeatLine({ what, repeat, waitedMs, stalled }: Repeat): string {
  return `${what}: repeat ${repeat} of at most ${MOST_REPEATS}. Chrome's compositor lost the signal that a frame's tiles were done and held the page for ${Math.round(waitedMs / 1000)} s (${stalled})`;
}

export async function repeatedOnDeadlock<T>(what: string, log: FrameLog, pass: (repeat: number) => Promise<T>, told: (repeat: Repeat) => void): Promise<T> {
  for (let repeat = 0; ; repeat += 1) {
    await log.start();
    let stalled: unknown;
    try {
      const result = await pass(repeat);
      await log.stop();
      return result;
    } catch (error) {
      stalled = error;
    }
    const events = await log.stop();
    const deadlock = stalled instanceof PageStalled && events ? compositorDeadlock(events) : null;
    if (!deadlock || repeat === MOST_REPEATS) throw stalled;
    told({ what, repeat: repeat + 1, waitedMs: deadlock.waitedMs, stalled: (stalled as PageStalled).message.split(";")[0] });
  }
}
