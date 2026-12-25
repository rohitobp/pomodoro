import { type RefObject, useEffect } from "react";
import type { World } from "@/content/worlds";
import type { Phase } from "@/engine/types";

/**
 * The player of Spotify or YouTube outlives the page of a world, so that the music goes on when you
 * change worlds. Each page tells it here how to dress and where to stand without covering anything.
 */
export type Stand = { world: World; phase: Phase; font: string; dock: number; hidden: boolean; open: boolean };

let now: Stand | null = null;
const subs = new Set<() => void>();
export const stand = {
  get: () => now,
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
};
const put = (p: Partial<Stand>) => {
  const next = { ...(now ?? { world: "tokyo", phase: "focus", font: "", dock: 100, hidden: false, open: false }), ...p } as Stand;
  if (now && Object.entries(p).every(([k, v]) => now![k as keyof Stand] === v)) return;
  now = next;
  subs.forEach((f) => f());
};

export function useStand(view: RefObject<HTMLElement | null>, dock: RefObject<HTMLElement | null>, world: World, phase: Phase, hidden: boolean, open: boolean) {
  useEffect(() => put({ world, phase, hidden, open }), [world, phase, hidden, open]);
  useEffect(() => {
    const el = dock.current;
    if (!el || !view.current) return;
    put({ font: getComputedStyle(view.current).fontFamily });
    const watch = new ResizeObserver(() => put({ dock: el.offsetHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, [view, dock, world]);
}
