import type { SceneInfo } from "./scenes";

/** What someone may use: "plus" opens everything, `only` lists single scenes and recordings. */
export type Access = { plus: boolean; only: readonly string[] };
export const FREE: Access = { plus: false, only: [] };

/** The one place that decides whether a scene or a recording is open. While it is not known who asks (null), nothing is closed. */
export const canUse = (item: { id: string; tier?: SceneInfo["tier"] }, access: Access | null) => item.tier !== "plus" || !access || access.plus || access.only.includes(item.id);
