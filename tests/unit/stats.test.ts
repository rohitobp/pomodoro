import { describe, expect, it } from "vitest";
import type { Entry } from "@/timer/log";
import { RANGES, edges, statsOf, ticks } from "@/timer/stats";

const at = (...d: [number, number, number, number?, number?]) => new Date(...(d as [number, number, number])).getTime();
const entry = (from: number, minutes: number, more: Partial<Entry> = {}): Entry => ({ id: String(from) + minutes, phase: "focus", scene: "tokyo/konbini", startedAt: from, endedAt: from + minutes * 60_000, minutes, complete: true, ...more });
const NOW = at(2026, 1, 11, 15, 20); // a Wednesday

describe("the statistics", () => {
  it("divides each period where people expect", () => {
    expect(RANGES.map((r) => edges(r, NOW).length - 1)).toEqual([24, 7, 28, 12]);
    expect(new Date(edges("week", NOW)[0]).toDateString()).toBe(new Date(2026, 1, 9).toDateString());
    // on a Sunday the week is the one that is ending
    expect(edges("week", at(2026, 1, 15, 12))[0]).toBe(at(2026, 1, 9));
    expect(edges("month", at(2028, 1, 3)).length - 1).toBe(29);
    expect(edges("year", NOW)[12]).toBe(at(2027, 0, 1));
    for (const r of RANGES) expect(edges(r, NOW)).toEqual([...edges(r, NOW)].sort((a, b) => a - b));
  });

  it("only counts focus, and sessions only when they were finished", () => {
    const s = statsOf([entry(at(2026, 1, 11, 9), 25), entry(at(2026, 1, 11, 10), 5, { phase: "short" }), entry(at(2026, 1, 11, 11), 10, { complete: false })], "day", NOW);
    expect([s.minutes, s.sessions]).toEqual([35, 1]);
    expect([s.bars[9].minutes, s.bars[10].minutes, s.bars[11].minutes]).toEqual([25, 0, 10]);
    expect(s.best).toBe(s.bars[9]);
  });

  it("shares a session out between the hours and the days it crosses", () => {
    const late = entry(at(2026, 1, 10, 23, 40), 50);
    expect(statsOf([late], "day", NOW).minutes).toBeCloseTo(30);
    const week = statsOf([late], "week", NOW);
    expect([week.bars[1].minutes, week.bars[2].minutes]).toEqual([20, 30]);
    expect([week.bars[1].sessions, week.bars[2].sessions]).toEqual([0, 1]);
  });

  it("does not count a pause as work", () => {
    // 25 minutes of work spread over an hour and a half
    const s = statsOf([entry(at(2026, 1, 11, 8, 30), 25, { endedAt: at(2026, 1, 11, 10) })], "day", NOW);
    expect(s.minutes).toBeCloseTo(25);
  });

  it("gives the same time in every period it belongs to, and nothing outside", () => {
    const log = [entry(at(2026, 1, 11, 9), 25), entry(at(2026, 1, 9, 9), 25), entry(at(2026, 1, 1, 9), 25), entry(at(2026, 0, 5, 9), 25), entry(at(2025, 11, 30, 9), 25)];
    expect(RANGES.map((r) => statsOf(log, r, NOW).minutes)).toEqual([25, 50, 75, 100]);
    expect(RANGES.map((r) => statsOf(log, r, NOW).days)).toEqual([1, 2, 3, 4]);
    expect(statsOf([], "year", NOW)).toMatchObject({ minutes: 0, sessions: 0, best: null, days: 0 });
  });

  it("puts few and round marks at the side, with every bar below the last one", () => {
    for (const max of [0, 1, 5, 14, 25, 59, 60, 61, 240, 700, 1439, 9000, 40000]) {
      const t = ticks(max);
      expect(t.length).toBeGreaterThanOrEqual(1);
      expect(t.length).toBeLessThanOrEqual(3);
      expect(t.at(-1)).toBeGreaterThanOrEqual(max);
      expect(t.every((x) => x % 5 === 0)).toBe(true);
    }
  });
});
