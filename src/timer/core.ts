import type { Phase, RunState } from "@/engine/types";

/** Lengths in minutes. */
export type TimerSettings = {
  focus: number;
  short: number;
  long: number;
  /** Focus sessions before a long break. */
  rounds: number;
  autoBreak: boolean;
  autoFocus: boolean;
};

export type TimerState = {
  phase: Phase;
  run: RunState;
  /** Length of the current phase in ms. */
  total: number;
  /** Time left in ms, valid while not running. */
  left: number;
  /** Moment the phase ends, valid while running. Keeps time even if the tab sleeps. */
  endsAt: number | null;
  startedAt: number | null;
  /** Focus sessions finished in this cycle. */
  round: number;
};

export type Finished = { phase: Phase; startedAt: number; endedAt: number; minutes: number; complete: boolean };
export type Change = { state: TimerState; finished?: Finished };

export const DEFAULTS: TimerSettings = { focus: 25, short: 5, long: 15, rounds: 4, autoBreak: true, autoFocus: false };
export const LIMITS = { focus: [1, 180], short: [1, 60], long: [1, 120], rounds: [1, 12] } as const;
export const PRESETS = [
  { id: "classic", focus: 25, short: 5, long: 15 },
  { id: "deep", focus: 50, short: 10, long: 20 },
  { id: "flow", focus: 90, short: 15, long: 30 },
] as const;

const MIN = 60_000;

export const fresh = (phase: Phase, s: TimerSettings, round = 0): TimerState => ({ phase, run: "idle", total: s[phase] * MIN, left: s[phase] * MIN, endsAt: null, startedAt: null, round });

export const remaining = (t: TimerState, now: number) => (t.run === "running" && t.endsAt !== null ? Math.max(0, t.endsAt - now) : t.left);
export const progress = (t: TimerState, now: number) => (t.total ? Math.min(1, Math.max(0, 1 - remaining(t, now) / t.total)) : 0);

export function start(t: TimerState, now: number): TimerState {
  if (t.run === "running") return t;
  return { ...t, run: "running", endsAt: now + t.left, startedAt: t.startedAt ?? now };
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.run !== "running") return t;
  return { ...t, run: "paused", left: remaining(t, now), endsAt: null };
}

export const reset = (t: TimerState, s: TimerSettings): TimerState => fresh(t.phase, s, t.round);

/** What follows the current phase. The round counter restarts after a long break. */
export function following(t: TimerState, s: TimerSettings): { phase: Phase; round: number } {
  if (t.phase !== "focus") return { phase: "focus", round: t.phase === "long" ? 0 : t.round };
  const round = t.round + 1;
  return round >= s.rounds ? { phase: "long", round } : { phase: "short", round };
}

function record(t: TimerState, endedAt: number, complete: boolean): Finished | undefined {
  if (t.startedAt === null) return undefined;
  const minutes = (t.total - (complete ? 0 : remaining(t, endedAt))) / MIN;
  return minutes >= 1 || complete ? { phase: t.phase, startedAt: t.startedAt, endedAt, minutes: Math.round(minutes * 10) / 10, complete } : undefined;
}

/** Jump to the next phase. An unfinished focus session does not count towards the round. */
export function skip(t: TimerState, s: TimerSettings, now: number): Change {
  const next = t.phase === "focus" ? { phase: "short" as Phase, round: t.round } : following(t, s);
  return { state: fresh(next.phase, s, next.round), finished: record(t, now, false) };
}

export function goTo(t: TimerState, phase: Phase, s: TimerSettings, now: number): Change {
  if (phase === t.phase) return { state: t };
  const round = t.phase === "long" ? 0 : t.round;
  return { state: fresh(phase, s, round), finished: record(t, now, false) };
}

/** Advance the clock. Finishes the phase when its time is up, and starts the next one if asked to. */
export function tick(t: TimerState, s: TimerSettings, now: number): Change {
  if (t.run !== "running" || t.endsAt === null || now < t.endsAt) return { state: t };
  const next = following(t, s);
  let state = fresh(next.phase, s, next.round);
  // after the computer wakes from sleep the next phase waits for the person instead of running unseen
  const overslept = now - t.endsAt > 2 * MIN;
  if ((next.phase === "focus" ? s.autoFocus : s.autoBreak) && !overslept) state = start(state, now);
  return { state, finished: record(t, t.endsAt, true) };
}

/** New lengths apply at once to a phase that has not started, and otherwise from the next one. */
export const retime = (t: TimerState, s: TimerSettings): TimerState => (t.startedAt === null ? fresh(t.phase, s, Math.min(t.round, s.rounds)) : t);

export function clean(s: Partial<TimerSettings> | null | undefined): TimerSettings {
  const num = (k: keyof typeof LIMITS) => {
    const v = Math.round(Number(s?.[k]));
    return Number.isFinite(v) && v > 0 ? Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v)) : DEFAULTS[k];
  };
  return { focus: num("focus"), short: num("short"), long: num("long"), rounds: num("rounds"), autoBreak: s?.autoBreak ?? DEFAULTS.autoBreak, autoFocus: s?.autoFocus ?? DEFAULTS.autoFocus };
}

/** A saved state from an earlier visit, or null if it makes no sense. */
export function revive(raw: unknown, s: TimerSettings): TimerState | null {
  const t = raw as Partial<TimerState> | null;
  if (!t || typeof t !== "object") return null;
  const phase = (["focus", "short", "long"] as const).find((p) => p === t.phase);
  const run = (["idle", "running", "paused"] as const).find((r) => r === t.run);
  const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
  if (!phase || !run || !ok(t.total) || !ok(t.left) || t.left > t.total || !ok(t.round)) return null;
  if (run === "running" && !ok(t.endsAt)) return null;
  if (run === "idle") return fresh(phase, s, Math.min(t.round, s.rounds));
  return { phase, run, total: t.total, left: t.left, endsAt: run === "running" ? t.endsAt! : null, startedAt: ok(t.startedAt) ? t.startedAt : null, round: t.round };
}

export function clockText(ms: number): string {
  const sec = Math.ceil(ms / 1000);
  const m = Math.floor(sec / 60);
  return `${String(m).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}
