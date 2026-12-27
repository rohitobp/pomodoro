import { SCENES, sceneById } from "@/content/scenes";
import { WORLDS, type World } from "@/content/worlds";
import { type TitleId, cleanTitle } from "@/level/titles";
import type { SceneId } from "@/scenes/registry";
import { persisted } from "./persisted";

/** Where the controls of the timer stand: 0 is the left or the top of the free space, 1 the right or the bottom. */
export const SHAPES = ["bar", "card", "column"] as const;
export type DockPlace = { shape: (typeof SHAPES)[number]; x: number; y: number };
export const DOCK: DockPlace = { shape: "bar", x: 0.5, y: 1 };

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
  /** How the time left is written: with seconds, only the minutes, or not at all. */
  clock: "full" | "minutes" | "off";
  /** Show the level, and tell when something is reached. */
  level: boolean;
  /** The title that the person has picked. Empty for the highest of the world on screen. */
  title: TitleId | "";
  dock: DockPlace;
  scenes: Record<World, SceneId>;
};

const first = Object.fromEntries(WORLDS.map((w) => [w, SCENES.find((s) => s.world === w)!.id])) as Record<World, SceneId>;
export const PREFS: Prefs = { hide: true, motion: "auto", notify: false, awake: true, keys: true, clock: "full", level: true, title: "", dock: DOCK, scenes: first };

export function cleanPrefs(raw: unknown): Prefs {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Prefs>;
  const bool = (k: "hide" | "notify" | "awake" | "keys" | "level") => (typeof p[k] === "boolean" ? p[k] : PREFS[k]);
  const part = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : or);
  const dock: DockPlace = { shape: SHAPES.find((s) => s === p.dock?.shape) ?? "bar", x: part(p.dock?.x, DOCK.x), y: part(p.dock?.y, DOCK.y) };
  const scenes = { ...first };
  for (const w of WORLDS) {
    const s = sceneById(String(p.scenes?.[w]));
    if (s?.world === w) scenes[w] = s.id;
  }
  return { hide: bool("hide"), motion: p.motion === "on" || p.motion === "off" ? p.motion : "auto", notify: bool("notify"), awake: bool("awake"), keys: bool("keys"), clock: p.clock === "minutes" || p.clock === "off" ? p.clock : "full", level: bool("level"), title: cleanTitle(p.title), dock, scenes };
}

export const prefs = persisted<Prefs>("prefs", PREFS, cleanPrefs);
export const setPrefs = (patch: Partial<Prefs>) => prefs.set((p) => ({ ...p, ...patch }));
export const setDock = (patch: Partial<DockPlace>) => prefs.set((p) => ({ ...p, dock: { ...p.dock, ...patch } }));
/** A column belongs at a side and a bar at the foot, so each one goes there first. */
export function reshapeDock(shape: DockPlace["shape"]) {
  const now = prefs.get().dock;
  if (shape === now.shape) return;
  if (shape === "column") setDock({ shape, ...(now.x === 0.5 && { x: 1, y: 0.5 }) });
  else setDock(shape === "bar" ? DOCK : { shape });
}
export const pickScene = (id: SceneId) => prefs.set((p) => ({ ...p, scenes: { ...p.scenes, [id.split("/")[0]]: id } }));
