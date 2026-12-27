import { SCENES, sceneById } from "@/content/scenes";
import { WORLDS, type World } from "@/content/worlds";
import { type TitleId, cleanTitle } from "@/level/titles";
import type { SceneId } from "@/scenes/registry";
import { persisted } from "./persisted";

/** Choices that are not about the timer lengths or the sound. */
export type Prefs = {
  /** Hide the controls while a session runs and nobody touches anything. */
  hide: boolean;
  /** "auto" follows the setting of the device. */
  motion: "auto" | "on" | "off";
  notify: boolean;
  /** Keep the screen from turning off during a session. */
  awake: boolean;
  keys: boolean;
  /** Show the level, and tell when something is reached. */
  level: boolean;
  /** The title that the person has picked. Empty for the highest of the world on screen. */
  title: TitleId | "";
  scenes: Record<World, SceneId>;
};

const first = Object.fromEntries(WORLDS.map((w) => [w, SCENES.find((s) => s.world === w)!.id])) as Record<World, SceneId>;
export const PREFS: Prefs = { hide: true, motion: "auto", notify: false, awake: true, keys: true, level: true, title: "", scenes: first };

export function cleanPrefs(raw: unknown): Prefs {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Prefs>;
  const bool = (k: "hide" | "notify" | "awake" | "keys" | "level") => (typeof p[k] === "boolean" ? p[k] : PREFS[k]);
  const scenes = { ...first };
  for (const w of WORLDS) {
    const s = sceneById(String(p.scenes?.[w]));
    if (s?.world === w) scenes[w] = s.id;
  }
  return { hide: bool("hide"), motion: p.motion === "on" || p.motion === "off" ? p.motion : "auto", notify: bool("notify"), awake: bool("awake"), keys: bool("keys"), level: bool("level"), title: cleanTitle(p.title), scenes };
}

export const prefs = persisted<Prefs>("prefs", PREFS, cleanPrefs);
export const setPrefs = (patch: Partial<Prefs>) => prefs.set((p) => ({ ...p, ...patch }));
export const pickScene = (id: SceneId) => prefs.set((p) => ({ ...p, scenes: { ...p.scenes, [id.split("/")[0]]: id } }));
