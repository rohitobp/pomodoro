import { sceneById } from "@/content/scenes";
import { type Entry, dayKey } from "@/timer/log";

/**
 * Experience, levels and achievements. Nothing of this is stored: it is worked out from the finished
 * sessions and the days of visit, so two devices that know the same history always agree on the level.
 */

/** Every full minute of focus is one point. */
export const XP = { visit: 10, streak: 5, streakDays: 6, first: 15 } as const;

/** Points given for opening the site on the `n`th day in a row. */
export const visitXp = (n: number) => XP.visit + Math.min(n - 1, XP.streakDays) * XP.streak;

/** Points needed to go from level `n` to the next one. */
export const needed = (n: number) => 60 + 30 * (n - 1);

export function levelOf(xp: number) {
  let level = 1;
  let into = xp;
  while (into >= needed(level)) into -= needed(level++);
  return { level, into, need: needed(level) };
}

/** Levels that bring a new title in each of the three worlds. */
export const RANKS = [1, 3, 6, 10, 15, 20, 26, 33, 41, 50] as const;

/** Never lower a goal or a prize: people would lose points that they already have. */
export const FEATS = {
  first: { of: 1, xp: 25 },
  round: { of: 4, xp: 40 },
  iron: { of: 8, xp: 80 },
  deep: { of: 50, xp: 50 },
  early: { of: 1, xp: 40 },
  owl: { of: 1, xp: 40 },
  weekend: { of: 1, xp: 40 },
  rested: { of: 10, xp: 40 },
  back: { of: 1, xp: 30 },
  streak3: { of: 3, xp: 30 },
  streak7: { of: 7, xp: 70 },
  streak30: { of: 30, xp: 300 },
  worlds: { of: 3, xp: 50 },
  local: { of: 6, xp: 75 },
  scenes: { of: 18, xp: 250 },
  hundred: { of: 100, xp: 150 },
  hours10: { of: 10, xp: 100 },
  hours50: { of: 50, xp: 250 },
  hours100: { of: 100, xp: 500 },
} as const;
export type FeatId = keyof typeof FEATS;
export const FEAT_IDS = Object.keys(FEATS) as FeatId[];

export type Journey = {
  xp: number;
  level: number;
  /** Points inside this level, and how many the level takes. */
  into: number;
  need: number;
  /** Days in a row up to today. Yesterday still counts until today is over. */
  streak: number;
  /** The last seven days, today last. */
  week: { day: number; here: boolean; sessions: number }[];
  /** Points of today, by where they come from. */
  today: { visit: number; first: number; focus: number };
  feats: Record<FeatId, { n: number; done: boolean }>;
};

const DAY = 86_400_000;
/** A calendar day as a whole number, so that days in a row are numbers in a row. */
export const dayNumber = (key: string) => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);
/** 0 is Sunday. The first day of 1970 was a Thursday. */
const weekday = (n: number) => (n + 4) % 7;

export function journey(log: readonly Entry[], visits: readonly string[], now: number): Journey {
  const today = dayNumber(dayKey(now));
  /** Full focus sessions of each day that has any trace. */
  const days = new Map<number, number>();
  for (const v of visits) {
    const n = dayNumber(v);
    if (n <= today) days.set(n, 0);
  }

  let sessions = 0, minutes = 0, points = 0, pointsToday = 0, longest = 0, breaks = 0, early = 0, owl = 0, back = 0, last = 0;
  const scenes = new Map<string, Set<string>>();
  for (const e of log) {
    if (!e.complete) continue;
    if (e.phase !== "focus") {
      breaks++;
      continue;
    }
    const day = dayNumber(dayKey(e.endedAt));
    const mine = Math.floor(e.minutes);
    sessions++;
    minutes += e.minutes;
    points += mine;
    if (day === today) pointsToday += mine;
    longest = Math.max(longest, e.minutes);
    days.set(day, (days.get(day) ?? 0) + 1);
    const hour = new Date(e.startedAt).getHours();
    if (hour >= 4 && hour < 8) early = 1;
    if (hour < 4) owl = 1;
    if (last && e.startedAt - last >= 7 * DAY) back = 1;
    last = e.endedAt;
    const scene = sceneById(e.scene);
    if (scene) scenes.set(scene.world, (scenes.get(scene.world) ?? new Set()).add(scene.id));
  }

  let run = 0, best = 0, before = NaN, visitPoints = 0, firsts = 0, most = 0, weekend = 0, visitToday = 0;
  for (const [day, n] of [...days].sort((a, b) => a[0] - b[0])) {
    run = day === before + 1 ? run + 1 : 1;
    before = day;
    best = Math.max(best, run);
    visitPoints += visitXp(run);
    if (day === today) visitToday = visitXp(run);
    if (n) firsts++;
    most = Math.max(most, n);
    if (n && weekday(day) === 0 && days.get(day - 1)) weekend = 1;
  }

  const perWorld = [...scenes.values()].map((s) => s.size);
  const hours = minutes / 60;
  const count: Record<FeatId, number> = {
    first: sessions,
    round: most,
    iron: most,
    deep: longest,
    early,
    owl,
    weekend,
    rested: breaks,
    back,
    streak3: best,
    streak7: best,
    streak30: best,
    worlds: scenes.size,
    local: Math.max(0, ...perWorld),
    scenes: perWorld.reduce((a, b) => a + b, 0),
    hundred: sessions,
    hours10: hours,
    hours50: hours,
    hours100: hours,
  };
  const feats = Object.fromEntries(FEAT_IDS.map((id) => [id, { n: Math.min(FEATS[id].of, Math.floor(count[id])), done: count[id] >= FEATS[id].of }])) as Journey["feats"];
  const prizes = FEAT_IDS.reduce((sum, id) => sum + (feats[id].done ? FEATS[id].xp : 0), 0);
  const xp = points + visitPoints + firsts * XP.first + prizes;
  return {
    xp,
    ...levelOf(xp),
    streak: before >= today - 1 ? run : 0,
    week: Array.from({ length: 7 }, (_, i) => ({ day: today - 6 + i, here: days.has(today - 6 + i), sessions: days.get(today - 6 + i) ?? 0 })),
    today: { visit: visitToday, first: days.get(today) ? XP.first : 0, focus: pointsToday },
    feats,
  };
}
