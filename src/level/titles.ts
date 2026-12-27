import { WORLDS, type World } from "@/content/worlds";
import type { AppText } from "@/i18n";
import { FEATS, type FeatId, type Journey, RANKS } from "./level";

/** What a person can be called: the title of a rank in one of the worlds, or the name of an achievement. */
export type TitleId = `${World}:${number}` | `feat:${FeatId}`;

export function cleanTitle(raw: unknown): TitleId | "" {
  if (typeof raw !== "string") return "";
  const [kind, which] = raw.split(":");
  const good = kind === "feat" ? Object.hasOwn(FEATS, which) : WORLDS.includes(kind as World) && /^\d+$/.test(which) && Number(which) < RANKS.length;
  return good ? (`${kind}:${kind === "feat" ? which : Number(which)}` as TitleId) : "";
}

export const rankAt = (level: number) => RANKS.findLastIndex((r) => r <= level);

export function unlocked(id: TitleId, j: Pick<Journey, "level" | "feats">) {
  const [kind, which] = id.split(":");
  return kind === "feat" ? j.feats[which as FeatId].done : RANKS[Number(which)] <= j.level;
}

export function titleName(id: TitleId, text: AppText) {
  const [kind, which] = id.split(":");
  return kind === "feat" ? text.level.feats[which as FeatId].name : text.level.ranks[kind as World][Number(which)];
}

/** The chosen title or, without one, the highest of the world on screen. */
export function wearing(chosen: TitleId | "", j: Pick<Journey, "level" | "feats">, world: World): TitleId {
  return chosen && unlocked(chosen, j) ? chosen : `${world}:${rankAt(j.level)}`;
}
