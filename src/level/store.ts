import { useSyncExternalStore } from "react";
import { persisted } from "@/state/persisted";
import { dayKey } from "@/timer/log";
import { log } from "@/timer/service";
import { FEAT_IDS, type FeatId, type Journey, journey } from "./level";

const isDay = (v: unknown): v is string => typeof v === "string" && /^20\d\d-[01]\d-[0-3]\d$/.test(v) && Number.isFinite(Date.parse(v));
export const cleanDays = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.filter(isDay))].sort() : []);

/** Local days on which a world was opened. */
export const visits = persisted<string[]>("visits", [], cleanDays);

export function addDays(days: readonly string[]) {
  visits.set((now) => {
    const all = cleanDays([...now, ...days]);
    return all.length === now.length ? now : all;
  });
}

/** What this browser has already announced. */
export type Told = { level: number; feats: FeatId[]; day: string };
export const told = persisted<Told>("told", { level: 1, feats: [], day: "" }, (raw) => {
  const t = (raw && typeof raw === "object" ? raw : {}) as Partial<Told>;
  return { level: Number.isInteger(t.level) && t.level! > 0 ? t.level! : 1, feats: FEAT_IDS.filter((id) => Array.isArray(t.feats) && t.feats.includes(id)), day: typeof t.day === "string" ? t.day : "" };
});

let last: { log: unknown; visits: unknown; day: string; j: Journey } | undefined;
export function now(): Journey {
  const l = log.get();
  const v = visits.get();
  const day = dayKey(Date.now());
  if (last?.log !== l || last.visits !== v || last.day !== day) last = { log: l, visits: v, day, j: journey(l, v, Date.now()) };
  return last.j;
}

const subscribe = (fn: () => void) => {
  const offs = [log.subscribe(fn), visits.subscribe(fn)];
  return () => offs.forEach((f) => f());
};
const NEW = journey([], [], 0);
export const useJourney = () => useSyncExternalStore(subscribe, now, () => NEW);
