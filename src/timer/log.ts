import type { Finished } from "./core";

/** One finished or interrupted session, kept on this device. */
export type Entry = Finished & { id: string; scene: string; task?: string };

/** After this only finished focus sessions are kept, because the level is worked out from them. */
const KEEP_DAYS = 400;

export const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Complete focus sessions that ended on the same local day as `now`. */
export const doneToday = (log: readonly Entry[], now: number) => {
  const today = dayKey(now);
  let n = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    if (dayKey(log[i].endedAt) !== today) {
      if (log[i].endedAt < now) break;
      continue;
    }
    if (log[i].phase === "focus" && log[i].complete) n++;
  }
  return n;
};

export const append = (log: readonly Entry[], e: Entry): Entry[] => [...log.filter((x) => (x.phase === "focus" && x.complete) || x.endedAt > e.endedAt - KEEP_DAYS * 86_400_000), e];

/** Two histories put together, each session once, in order. */
export const merge = (a: readonly Entry[], b: readonly Entry[]): Entry[] => [...new Map([...b, ...a].map((e) => [e.id, e])).values()].sort((x, y) => x.endedAt - y.endedAt);

export function reviveLog(raw: unknown): Entry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((e): e is Entry => !!e && typeof e === "object" && typeof e.id === "string" && ["focus", "short", "long"].includes(e.phase) && Number.isFinite(e.startedAt) && Number.isFinite(e.endedAt) && Number.isFinite(e.minutes) && typeof e.complete === "boolean");
}
