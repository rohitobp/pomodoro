import type { SceneInfo } from "./scenes";

/** What someone may use, as the backend says it (its src/access.ts): `account` is true for whoever has signed in, "plus" opens everything, `only` lists single scenes and recordings. */
export type Access = { account: boolean; plus: boolean; only: readonly string[] };
export const FREE: Access = { account: false, plus: false, only: [] };
/** On a site without accounts nobody could open what needs one, so it is open. */
export const NO_ACCOUNTS: Access = { ...FREE, account: true };

/** The one place that decides whether a scene or a recording is open. While it is not known who asks (null), nothing is closed. */
export const canUse = (item: { id: string; tier?: SceneInfo["tier"] }, access: Access | null) =>
  !item.tier || item.tier === "free" || !access || access.plus || (item.tier === "account" && access.account) || access.only.includes(item.id);
