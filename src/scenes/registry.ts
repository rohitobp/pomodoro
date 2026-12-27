import type { SceneModule } from "@/engine/types";

/** Every animated background. The code of a scene is only downloaded when someone opens it. */
export const loaders = {
  "tokyo/konbini": () => import("./tokyo/konbini"),
  "tokyo/last-train": () => import("./tokyo/last-train"),
  "tokyo/lantern-house": () => import("./tokyo/lantern-house"),
  "tokyo/classroom": () => import("./tokyo/classroom"),
  "tokyo/kissaten": () => import("./tokyo/kissaten"),
  "tokyo/temple": () => import("./tokyo/temple"),
  "dark-fantasy/knights-rest": () => import("./dark-fantasy/knights-rest"),
  "dark-fantasy/cathedral": () => import("./dark-fantasy/cathedral"),
  "dark-fantasy/violet-wood": () => import("./dark-fantasy/violet-wood"),
  "dark-fantasy/tavern": () => import("./dark-fantasy/tavern"),
  "dark-fantasy/meadow": () => import("./dark-fantasy/meadow"),
  "dark-fantasy/seer": () => import("./dark-fantasy/seer"),
  "anime/sunset-rooftop": () => import("./anime/sunset-rooftop"),
  "anime/koi-pond": () => import("./anime/koi-pond"),
  "anime/seaside": () => import("./anime/seaside"),
  "anime/classroom": () => import("./anime/classroom"),
  "anime/temple": () => import("./anime/temple"),
  "anime/cafe": () => import("./anime/cafe"),
} satisfies Record<string, () => Promise<{ default: SceneModule }>>;

export type SceneId = keyof typeof loaders;
