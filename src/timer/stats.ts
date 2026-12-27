import type { Entry } from "./log";

export const RANGES = ["day", "week", "month", "year"] as const;
export type Range = (typeof RANGES)[number];
export type Bar = { /** Where this hour, day or month begins. */ from: number; to: number; minutes: number; sessions: number };
export type Stats = { bars: Bar[]; minutes: number; sessions: number; best: Bar | null; /** Days with some focus in them. */ days: number };

/** The edges of every bar of a range, in local time: hours, days or months. One more edge than bars. */
export function edges(range: Range, now: number): number[] {
  const d = new Date(now);
  const [y, m, day] = [d.getFullYear(), d.getMonth(), d.getDate()];
  if (range === "day") return Array.from({ length: 25 }, (_, h) => new Date(y, m, day, h).getTime());
  if (range === "week") {
    const monday = day - ((d.getDay() + 6) % 7);
    return Array.from({ length: 8 }, (_, i) => new Date(y, m, monday + i).getTime());
  }
  if (range === "month") return Array.from({ length: new Date(y, m + 1, 0).getDate() + 1 }, (_, i) => new Date(y, m, i + 1).getTime());
  return Array.from({ length: 13 }, (_, i) => new Date(y, i, 1).getTime());
}

/** Focus time of a range. A session that crosses an edge is shared out between both sides. */
export function statsOf(log: readonly Entry[], range: Range, now: number): Stats {
  const at = edges(range, now);
  const bars: Bar[] = at.slice(1).map((to, i) => ({ from: at[i], to, minutes: 0, sessions: 0 }));
  const days = new Set<string>();
  for (const e of log) {
    if (e.phase !== "focus" || e.endedAt <= at[0] || e.startedAt >= at[at.length - 1]) continue;
    const length = Math.max(1, e.endedAt - e.startedAt);
    for (const b of bars) {
      const inside = Math.min(b.to, e.endedAt) - Math.max(b.from, e.startedAt);
      if (inside > 0) b.minutes += e.minutes * Math.min(1, inside / length);
      if (e.complete && e.endedAt > b.from && e.endedAt <= b.to) b.sessions++;
    }
    if (e.minutes > 0) days.add(new Date(Math.min(e.endedAt, at[at.length - 1]) - 1).toDateString());
  }
  const best = bars.reduce<Bar | null>((a, b) => (b.minutes > (a?.minutes ?? 0) ? b : a), null);
  return { bars, minutes: bars.reduce((s, b) => s + b.minutes, 0), sessions: bars.reduce((s, b) => s + b.sessions, 0), best, days: days.size };
}

/** Round marks for the side of the chart, in minutes: never more than four, and the last one is above every bar. */
export function ticks(max: number): number[] {
  const step = [5, 10, 15, 30, 60, 120, 180, 300, 600, 1200, 1800, 3000, 6000].find((s) => max / s <= 3) ?? Math.ceil(max / 3 / 6000) * 6000;
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) }, (_, i) => (i + 1) * step);
}
