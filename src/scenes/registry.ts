import type { SceneModule } from "@/engine/types";

/** Every animated background. The code of a scene is only downloaded when someone opens it. */
export const loaders = {
  "tokyo/konbini": () => import("./tokyo/konbini"),
  "dark-fantasy/knights-rest": () => import("./dark-fantasy/knights-rest"),
  "anime/sunset-rooftop": () => import("./anime/sunset-rooftop"),
} satisfies Record<string, () => Promise<{ default: SceneModule }>>;

export type SceneId = keyof typeof loaders;
