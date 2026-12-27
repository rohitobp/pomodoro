import { FEAT_IDS, type FeatId, type Journey, RANKS } from "./level";
import type { Told } from "./store";

/** `rank`: the level also brought a new title. */
export type News = { kind: "level"; level: number; rank: number | null } | { kind: "feat"; id: FeatId } | { kind: "daily"; points: number; days: number };

/** What there is to tell since the last time, the most important first, and what has then been told. */
export function newsSince(told: Told, j: Pick<Journey, "level" | "feats" | "today" | "streak">, day: string): { news: News[]; told: Told } {
  const feats = FEAT_IDS.filter((id) => j.feats[id].done);
  const fresh = feats.filter((id) => !told.feats.includes(id));
  const news: News[] = [];
  if (j.level > told.level) {
    const rank = RANKS.findLastIndex((r) => r <= j.level);
    news.push({ kind: "level", level: j.level, rank: RANKS[rank] > told.level ? rank : null });
  }
  // a whole history that arrives at once, from an account or an older version, is summed up in the level
  if (fresh.length <= 3) news.push(...fresh.map((id) => ({ kind: "feat" as const, id })));
  // nobody "comes back" the first time
  if (!news.length && told.day && told.day !== day && j.today.visit) news.push({ kind: "daily", points: j.today.visit, days: j.streak });
  const same = j.level <= told.level && !fresh.length && told.day === day;
  return { news, told: same ? told : { level: Math.max(told.level, j.level), feats: FEAT_IDS.filter((id) => feats.includes(id) || told.feats.includes(id)), day } };
}
