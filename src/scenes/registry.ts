import type { SceneModule } from "@/engine/types";

/** Every animated background. The code of a scene is only downloaded when someone opens it. */
export const loaders = {
  "tokyo/konbini": () => import("./tokyo/konbini"),
  "tokyo/last-train": () => import("./tokyo/last-train"),
  "tokyo/lantern-house": () => import("./tokyo/lantern-house"),
  "dark-fantasy/knights-rest": () => import("./dark-fantasy/knights-rest"),
  "dark-fantasy/cathedral": () => import("./dark-fantasy/cathedral"),
  "dark-fantasy/chapel": () => import("./dark-fantasy/chapel"),
  "anime/sunset-rooftop": () => import("./anime/sunset-rooftop"),
  "anime/koi-pond": () => import("./anime/koi-pond"),
  "anime/seaside": () => import("./anime/seaside"),
} satisfies Record<string, () => Promise<{ default: SceneModule }>>;

export type SceneId = keyof typeof loaders;
