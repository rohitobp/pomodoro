import { describe, expect, it } from "vitest";
import { DEFAULTS, type TimerState, clean, clockText, following, fresh, goTo, pause, progress, remaining, reset, retime, revive, skip, start, tick } from "@/timer/core";
import { type Entry, append, doneToday, reviveLog } from "@/timer/log";

const T0 = new Date(2026, 5, 10, 9, 0, 0).getTime();
const MIN = 60_000;
const S = DEFAULTS;

describe("running and pausing", () => {
  it("counts down from the end time, not from ticks", () => {
    const t = start(fresh("focus", S), T0);
    expect(remaining(t, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(progress(t, T0 + 5 * MIN)).toBeCloseTo(0.2);
  });

  it("keeps the time left while paused and continues from there", () => {
    let t = start(fresh("focus", S), T0);
    t = pause(t, T0 + 4 * MIN);
    expect(t.run).toBe("paused");
    expect(remaining(t, T0 + 60 * MIN)).toBe(21 * MIN);
    t = start(t, T0 + 60 * MIN);
    expect(t.endsAt).toBe(T0 + 81 * MIN);
    expect(t.startedAt).toBe(T0);
  });

  it("ignores a second start and a pause while idle", () => {
    const t = start(fresh("focus", S), T0);
    expect(start(t, T0 + MIN)).toBe(t);
    const idle = fresh("focus", S);
    expect(pause(idle, T0)).toBe(idle);
  });

  it("reset returns to the full length and keeps the round", () => {
    const t = reset({ ...start(fresh("focus", S, 2), T0) }, S);
    expect(t).toMatchObject({ run: "idle", left: 25 * MIN, round: 2, startedAt: null });
  });
});

describe("the cycle", () => {
  it("goes focus, short break, ... and a long break after the last round", () => {
    const seen: string[] = [];
    let t = fresh("focus", S);
    let now = T0;
    for (let i = 0; i < 9; i++) {
      t = start(t, now);
      now = t.endsAt!;
      seen.push(t.phase);
      t = tick(t, { ...S, autoBreak: false }, now).state;
    }
    expect(seen).toEqual(["focus", "short", "focus", "short", "focus", "short", "focus", "long", "focus"]);
    expect(t.round).toBe(1);
  });

  it("starts the break by itself but waits for you before focusing", () => {
    const a = tick(start(fresh("focus", S), T0), S, T0 + 25 * MIN);
    expect(a.state).toMatchObject({ phase: "short", run: "running", round: 1 });
    expect(a.finished).toEqual({ phase: "focus", startedAt: T0, endedAt: T0 + 25 * MIN, minutes: 25, complete: true });
    const b = tick(a.state, S, T0 + 30 * MIN);
    expect(b.state).toMatchObject({ phase: "focus", run: "idle" });
  });

  it("does not run a break unseen after the computer wakes from sleep", () => {
    const r = tick(start(fresh("focus", S), T0), S, T0 + 3 * 60 * MIN);
    expect(r.finished).toMatchObject({ complete: true, endedAt: T0 + 25 * MIN });
    expect(r.state).toMatchObject({ phase: "short", run: "idle" });
  });

  it("a skipped focus session is recorded but does not count towards the round", () => {
    const r = skip(start(fresh("focus", S, 1), T0), S, T0 + 10 * MIN);
    expect(r.state).toMatchObject({ phase: "short", round: 1, run: "idle" });
    expect(r.finished).toMatchObject({ complete: false, minutes: 10 });
  });

  it("does not record skips under a minute", () => {
    expect(skip(start(fresh("focus", S), T0), S, T0 + 30_000).finished).toBeUndefined();
    expect(skip(fresh("focus", S), S, T0).finished).toBeUndefined();
  });

  it("the round restarts after a long break", () => {
    expect(following(fresh("long", S, 4), S)).toEqual({ phase: "focus", round: 0 });
    expect(goTo(fresh("long", S, 4), "focus", S, T0).state.round).toBe(0);
  });

  it("supports a single round", () => {
    expect(following(fresh("focus", { ...S, rounds: 1 }), { ...S, rounds: 1 })).toEqual({ phase: "long", round: 1 });
  });
});

describe("settings", () => {
  it("apply at once when idle, and later when a session is under way", () => {
    const s = { ...S, focus: 50 };
    expect(retime(fresh("focus", S), s).total).toBe(50 * MIN);
    const going = start(fresh("focus", S), T0);
    expect(retime(going, s)).toBe(going);
  });

  it("repairs nonsense", () => {
    expect(clean({ focus: -3, short: 999, long: Number.NaN, rounds: 2.6 })).toEqual({ ...S, short: 60, rounds: 3 });
    expect(clean(null)).toEqual(S);
  });
});

describe("coming back after a reload", () => {
  it("restores a running session exactly", () => {
    const t = start(fresh("focus", S), T0);
    expect(revive(JSON.parse(JSON.stringify(t)), S)).toEqual(t);
  });

  it("rejects broken data", () => {
    const bad: unknown[] = [null, 3, "x", {}, { phase: "nap", run: "idle", total: 1, left: 1, round: 0 }, { ...fresh("focus", S), left: -1 }, { ...fresh("focus", S), run: "running", endsAt: null }, { ...fresh("focus", S), left: 1e12 }];
    for (const b of bad) expect(revive(b, S)).toBeNull();
  });

  it("uses the current settings if the phase had not started", () => {
    expect(revive(fresh("focus", S), { ...S, focus: 40 })!.total).toBe(40 * MIN);
  });
});

describe("clock text", () => {
  it.each([[25 * MIN, "25:00"], [25 * MIN - 1, "25:00"], [24 * MIN + 59_000, "24:59"], [1, "00:01"], [0, "00:00"], [120 * MIN, "120:00"]])("%d ms reads %s", (ms, s) => expect(clockText(ms)).toBe(s));
});

describe("log", () => {
  const e = (endedAt: number, over: Partial<Entry> = {}): Entry => ({ id: String(endedAt), scene: "tokyo/konbini", phase: "focus", startedAt: endedAt - 25 * MIN, endedAt, minutes: 25, complete: true, ...over });
  it("counts complete focus sessions of the local day", () => {
    const log = [e(T0 - 26 * 60 * MIN), e(T0 - 60 * MIN), e(T0 - 30 * MIN, { phase: "short" }), e(T0 - 20 * MIN, { complete: false }), e(T0)];
    expect(doneToday(log, T0)).toBe(2);
    expect(doneToday(log, T0 + 24 * 60 * MIN)).toBe(0);
  });
  it("drops very old entries, except the finished sessions that the level counts, and invalid data", () => {
    const old = T0 - 500 * 86_400_000;
    expect(append([e(old), e(old + 1, { phase: "short" }), e(old + 2, { complete: false }), e(T0 - MIN)], e(T0)).map((x) => x.endedAt)).toEqual([old, T0 - MIN, T0]);
    expect(reviveLog([e(T0), { nope: 1 }, null])).toHaveLength(1);
    expect(reviveLog("x")).toEqual([]);
  });
});

it("never gets stuck: any order of actions keeps a valid state", () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let t: TimerState = fresh("focus", S);
  let now = T0;
  for (let i = 0; i < 4000; i++) {
    now += rnd() * 9 * MIN;
    const s = { ...S, autoFocus: rnd() > 0.5, autoBreak: rnd() > 0.5 };
    const k = Math.floor(rnd() * 6);
    t = [() => start(t, now), () => pause(t, now), () => reset(t, s), () => skip(t, s, now).state, () => tick(t, s, now).state, () => goTo(t, (["focus", "short", "long"] as const)[Math.floor(rnd() * 3)], s, now).state][k]();
    expect(remaining(t, now)).toBeGreaterThanOrEqual(0);
    expect(remaining(t, now)).toBeLessThanOrEqual(t.total);
    expect(t.round).toBeLessThanOrEqual(S.rounds);
    expect(revive(t, S)).not.toBeNull();
  }
});
