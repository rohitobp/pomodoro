/** The worlds, in the order they appear on the site. Each one is a page: /tokyo, /dark-fantasy, /anime. */
export const WORLDS = ["tokyo", "dark-fantasy", "anime"] as const;
export type World = (typeof WORLDS)[number];
export const isWorld = (s: string): s is World => (WORLDS as readonly string[]).includes(s);
