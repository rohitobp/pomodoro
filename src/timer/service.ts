import type { Phase, TimerSignal } from "@/engine/types";
import { persisted } from "@/state/persisted";
import { prefs } from "@/state/prefs";
import { type Change, DEFAULTS, type Finished, type TimerSettings, type TimerState, clean, clockText, fresh, goTo, pause, progress, remaining, reset, retime, revive, skip, start, tick } from "./core";
import { type Entry, append, doneToday, reviveLog } from "./log";

export const lengths = persisted<TimerSettings>("lengths", DEFAULTS, (raw) => clean(raw as Partial<TimerSettings>));
export const timer = persisted<TimerState>("timer", fresh("focus", DEFAULTS), (raw) => revive(raw, lengths.get()) ?? fresh("focus", lengths.get()));
export const log = persisted<Entry[]>("log", [], reviveLog);
export const task = persisted<string>("task", "", (raw) => (typeof raw === "string" ? raw.slice(0, 120) : ""));

export type FinishEvent = { finished: Finished; next: TimerState };
const listeners = new Set<(e: FinishEvent) => void>();
/** Called once each time a phase runs out (not when it is skipped). */
export const onFinish = (fn: (e: FinishEvent) => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** The scene last on screen. It is stored with each session and lets other pages link back to it. */
export const where = persisted<string>("where", "", (raw) => (typeof raw === "string" ? raw : ""));

function apply(c: Change) {
  if (c.state !== timer.get()) timer.set(c.state);
  const f = c.finished;
  if (!f) return;
  // the id depends only on the session, so two open tabs cannot count it twice
  const id = `${f.phase}-${f.startedAt}`;
  if (!log.get().some((e) => e.id === id)) log.set((l) => append(l, { ...f, id, scene: where.get(), ...(task.get().trim() ? { task: task.get().trim() } : {}) }));
  if (f.complete) listeners.forEach((fn) => fn({ finished: f, next: c.state }));
}

export const actions = {
  start: () => timer.set((t) => start(t, Date.now())),
  pause: () => timer.set((t) => pause(t, Date.now())),
  toggle: () => (timer.get().run === "running" ? actions.pause() : actions.start()),
  reset: () => timer.set((t) => reset(t, lengths.get())),
  skip: () => apply(skip(timer.get(), lengths.get(), Date.now())),
  go: (p: Phase) => apply(goTo(timer.get(), p, lengths.get(), Date.now())),
  lengths(patch: Partial<TimerSettings>) {
    lengths.set((s) => clean({ ...s, ...patch }));
    timer.set((t) => retime(t, lengths.get()));
  },
};

/**
 * Checks the clock while a page is open. Browsers slow down timers of hidden tabs,
 * so a small worker, which they leave alone, gives the wake-up call at the end of a phase.
 */
export function runClock(): () => void {
  const beat = () => apply(tick(timer.get(), lengths.get(), Date.now()));
  beat();
  const every = setInterval(beat, 250);
  let worker: Worker | undefined;
  try {
    const url = URL.createObjectURL(new Blob(["let t;onmessage=e=>{clearTimeout(t);if(e.data!==null)t=setTimeout(()=>postMessage(0),e.data)}"], { type: "text/javascript" }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = beat;
  } catch {
    // no workers here: the interval alone is enough while the tab is visible
  }
  const plan = () => {
    const t = timer.get();
    worker?.postMessage(t.run === "running" && t.endsAt ? Math.max(0, t.endsAt - Date.now()) + 5 : null);
  };
  plan();
  const off = timer.subscribe(plan);
  document.addEventListener("visibilitychange", beat);
  return () => {
    clearInterval(every);
    off();
    worker?.terminate();
    document.removeEventListener("visibilitychange", beat);
  };
}

let counted: { log: readonly Entry[]; minute: number; n: number } | undefined;
export function today(now = Date.now()) {
  const l = log.get();
  const minute = Math.floor(now / 60_000);
  if (counted?.log !== l || counted.minute !== minute) counted = { log: l, minute, n: doneToday(l, now) };
  return counted.n;
}

/** The time left as the scenes write it, the way this person wants to see it. */
function written(ms: number) {
  const how = prefs.get().clock;
  return how === "off" ? "" : how === "full" ? clockText(ms) : `${Math.ceil(ms / 60_000)}m`;
}

/** What the scenery sees. */
export function signal(): TimerSignal {
  const t = timer.get();
  const now = Date.now();
  return { phase: t.phase, state: t.run, progress: progress(t, now), done: today(now), clock: written(remaining(t, now)) };
}
