import { SCENES, art, stills } from "@/content/scenes";
import type { World } from "@/content/worlds";
import { type Framing, frame } from "@/engine/frame";

type Entry = Framing & { poster: string; atlas: string };

/**
 * Runs while the page is still loading, before React. It shows the scene this person used last time and
 * lines the poster up with where the live scene will appear, so nothing jumps when the canvas takes over.
 * It also puts the controls of the timer where this person wants them.
 */
function boot(place: typeof frame, world: string | null, all: Record<string, Entry>, first: string) {
  // the poster is the first picture next to this script
  const img = document.currentScript?.parentElement?.querySelector("img");
  const dock = document.currentScript?.parentElement?.querySelector<HTMLElement>("[data-dock]");
  if (!img?.parentElement) return;
  let id = first;
  if (world) try {
    const link = `${world}/${new URLSearchParams(location.search).get("scene")}`;
    const kept = JSON.parse(localStorage.getItem("pomodoro:prefs") || "{}");
    const last = kept?.scenes?.[world];
    id = all[link] ? link : all[last] ? last : first;
    if (dock && kept?.dock) {
      if (["card", "column"].includes(kept.dock.shape)) dock.dataset.dock = kept.dock.shape;
      for (const k of ["x", "y"]) if (kept.dock[k] >= 0 && kept.dock[k] <= 1) dock.style.setProperty(`--${k}`, String(+kept.dock[k]));
    }
  } catch {
    // no storage: show the first scene
  }
  const s = all[id];
  if (id !== first) img.src = s.poster;
  const dpr = window.devicePixelRatio || 1;
  const box = img.parentElement.getBoundingClientRect();
  const f = place(s, Math.round(box.width * dpr), Math.round(box.height * dpr), world ? dpr : 0);
  const k = f.scale / dpr;
  img.style.cssText = `left:${-f.x * k}px;top:${-f.y * k}px;width:${s.size[0] * k}px;height:${s.size[1] * k}px;image-rendering:${s.smooth ? "auto" : "pixelated"}`;
  // the worker that draws the scene will find its picture already downloaded, or on its way
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.href = s.atlas;
  document.head.append(link);
}

/** `only` keeps to one scene, for pages where nobody chooses. */
export function posterScript(world: World, only = false) {
  const mine = SCENES.filter((s) => s.world === world).slice(0, only ? 1 : undefined);
  const all = Object.fromEntries(mine.map(({ id }) => {
    const { size, rows, smooth, keep, look, tall } = stills[id];
    return [id, { size, rows, smooth, keep, look, tall, poster: art(id, "poster.webp"), atlas: art(id, "atlas.webp") }];
  }));
  return `(${boot.toString()})(${frame.toString()},${JSON.stringify(only ? null : world)},${JSON.stringify(all)},${JSON.stringify(mine[0].id)})`.replaceAll("</", "<\\/");
}
