import type { AmbienceId } from "@/audio/ambience";
import type { StyleId } from "@/audio/styles";
import type { Framing } from "@/engine/frame";
import type { SceneId } from "@/scenes/registry";
import index from "@/scenes/data/index.json";
import type { World } from "./worlds";

/** What plays during one kind of phase. Volumes go from 0 to 1. */
export type Mix = { music: MusicId; volume: number; ambience: Partial<Record<AmbienceId, number>> };
export type Mixes = { focus: Mix; rest: Mix };
/** "gen:…" is composed live, "rec:…" is a recording from src/content/tracks.ts */
export type MusicId = `gen:${StyleId}` | `rec:${string}` | "none";

/**
 * "free" scenes are open to everyone and "account" ones to whoever signs in, which is free too. "plus" is ready for the future subscription:
 * change the tier here and `canUse` in src/content/access.ts does the rest.
 */
export type Tier = "free" | "account" | "plus";

export type SceneInfo = {
  id: SceneId;
  world: World;
  /** Short name used in links: /tokyo?scene=konbini */
  slug: string;
  tier: Tier;
  mix: Mixes;
};

/**
 * Background sounds start low, under the music, and whoever wants more turns them up. The numbers in the
 * list below say how much of each one there is next to the others; this decides how loud they are.
 */
const low = (mix: Mix): Mix => ({ ...mix, ambience: Object.fromEntries(Object.entries(mix.ambience).map(([id, v]) => [id, Math.max(0.08, Math.round(v * 40) / 100)])) });
const scene = (id: SceneId, focus: Mix, rest: Mix, tier: Tier = "free"): SceneInfo => {
  const [world, slug] = id.split("/") as [World, string];
  return { id, world, slug, tier, mix: { focus: low(focus), rest: low(rest) } };
};

/**
 * The first scene of each world is the one people see first. The music of its focus mix is the theme of the scene:
 * no two scenes of a world share it, so changing scene always changes the music.
 */
export const SCENES: readonly SceneInfo[] = [
  scene("tokyo/konbini", { music: "rec:soft-as-a-dry-pillow", volume: 0.6, ambience: { rain: 0.55, street: 0.2 } }, { music: "gen:kissaten", volume: 0.55, ambience: { rain: 0.3, cafe: 0.3 } }),
  scene("tokyo/last-train", { music: "rec:crying-those-tears", volume: 0.55, ambience: { train: 0.5 } }, { music: "gen:kissaten", volume: 0.5, ambience: { crowd: 0.2 } }),
  scene("tokyo/lantern-house", { music: "gen:last-loop", volume: 0.5, ambience: { street: 0.3, cafe: 0.35 } }, { music: "gen:kissaten", volume: 0.5, ambience: { cafe: 0.55, chimes: 0.2 } }),
  scene("tokyo/temple", { music: "gen:garden", volume: 0.5, ambience: { night: 0.35, chimes: 0.2 } }, { music: "gen:last-loop", volume: 0.45, ambience: { crowd: 0.35, chimes: 0.35 } }),
  scene("tokyo/kissaten", { music: "rec:sugar-and-coffee", volume: 0.55, ambience: { rain: 0.35, cafe: 0.3 } }, { music: "gen:last-loop", volume: 0.55, ambience: { cafe: 0.45, rain: 0.15 } }, "account"),
  scene("tokyo/classroom", { music: "gen:before-dawn", volume: 0.55, ambience: { keyboard: 0.15, street: 0.2 } }, { music: "gen:tokyo-night", volume: 0.55, ambience: { street: 0.3 } }, "account"),
  scene("dark-fantasy/knights-rest", { music: "rec:the-bards-tale", volume: 0.55, ambience: { wind: 0.45, cicadas: 0.15 } }, { music: "gen:wanderer", volume: 0.45, ambience: { night: 0.5, wind: 0.2 } }),
  scene("dark-fantasy/cathedral", { music: "gen:cathedral", volume: 0.6, ambience: { wind: 0.35 } }, { music: "gen:wanderer", volume: 0.45, ambience: { bells: 0.45, wind: 0.2 } }),
  scene("dark-fantasy/violet-wood", { music: "rec:exploration", volume: 0.5, ambience: { wind: 0.35, stream: 0.25 } }, { music: "gen:hearth", volume: 0.5, ambience: { night: 0.4, stream: 0.3 } }),
  scene("dark-fantasy/seer", { music: "gen:music-box", volume: 0.5, ambience: { library: 0.35, wind: 0.15 } }, { music: "gen:hearth", volume: 0.5, ambience: { chimes: 0.35, library: 0.2 } }),
  scene("dark-fantasy/tavern", { music: "rec:the-old-tower-inn", volume: 0.5, ambience: { wind: 0.4, cafe: 0.2 } }, { music: "gen:wanderer", volume: 0.55, ambience: { cafe: 0.45, wind: 0.25 } }, "account"),
  scene("dark-fantasy/meadow", { music: "gen:wanderer", volume: 0.5, ambience: { wind: 0.35, cicadas: 0.25 } }, { music: "gen:music-box", volume: 0.45, ambience: { wind: 0.5, chimes: 0.2 } }, "account"),
  scene("anime/sunset-rooftop", { music: "gen:sunset", volume: 0.6, ambience: { cicadas: 0.35, wind: 0.15 } }, { music: "gen:dream", volume: 0.55, ambience: { night: 0.4, chimes: 0.35 } }),
  scene("anime/koi-pond", { music: "rec:play-the-guitar-while-i-pick-up-some-flowers", volume: 0.55, ambience: { stream: 0.5, cicadas: 0.12 } }, { music: "gen:dream", volume: 0.5, ambience: { stream: 0.35, night: 0.35 } }),
  scene("anime/seaside", { music: "rec:sunset-on-the-beach", volume: 0.55, ambience: { waves: 0.45, cicadas: 0.25 } }, { music: "gen:sunset", volume: 0.5, ambience: { waves: 0.45, chimes: 0.3 } }),
  scene("anime/classroom", { music: "rec:quiet-saturday", volume: 0.55, ambience: { cicadas: 0.2, wind: 0.15 } }, { music: "gen:sunset", volume: 0.5, ambience: { chimes: 0.3, wind: 0.2 } }),
  scene("anime/cafe", { music: "rec:duet-guitar-to-chill", volume: 0.5, ambience: { cafe: 0.35, street: 0.12 } }, { music: "gen:piano", volume: 0.5, ambience: { cafe: 0.4, chimes: 0.2 } }, "account"),
  scene("anime/temple", { music: "gen:garden", volume: 0.55, ambience: { wind: 0.3, chimes: 0.2 } }, { music: "gen:dream", volume: 0.5, ambience: { wind: 0.4, bells: 0.2 } }, "account"),
];

export const scenesOf = (w: World) => SCENES.filter((s) => s.world === w);
/** Scenes that were drawn again as another place. Links, choices and histories with the old name still work. */
const RENAMED: Record<string, SceneId> = { "dark-fantasy/chapel": "dark-fantasy/violet-wood", "dark-fantasy/wizards": "dark-fantasy/seer" };
export const sceneById = (id: string) => SCENES.find((s) => s.id === (RENAMED[id] ?? id));

type Still = Framing & { v: string; ink: string };
export const stills = index as unknown as Record<SceneId, Still>;
/** Address of a file of a scene. The version makes browsers fetch it again after the art changes. */
export type SceneFile = "atlas.webp" | "poster.webp" | "focus.webp" | "break.webp" | "thumb.webp" | "social.jpg";
export const art = (id: SceneId, file: SceneFile) => `/scenes/${id}/${file}?v=${stills[id].v}`;
