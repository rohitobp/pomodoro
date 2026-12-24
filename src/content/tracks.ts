import type { World } from "./worlds";

/** A recording that ships with the site. Every one has its proof of licence in licenses/ledger.json. */
export type Track = { id: string; title: string; artist: string; world: World; file: string; seconds: number };

export const TRACKS: readonly Track[] = [];

export const trackById = (id: string) => TRACKS.find((t) => t.id === id);
export const tracksOf = (w: World) => TRACKS.filter((t) => t.world === w);
