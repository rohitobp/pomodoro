/**
 * Paints the scenes and packs them for the site.
 *   npm run art                      every scene, final quality
 *   npm run art -- tokyo/konbini     one scene
 *   npm run art -- tokyo/konbini --draft
 */
import { fileURLToPath } from "node:url";
import type { SceneArt } from "./lib/atlas";
import { DRAFT, FINAL, type Quality } from "./lib/rt";

const SCENES: Record<string, () => Promise<{ compose: (q: Quality) => Promise<SceneArt> }>> = {
  "tokyo/konbini": () => import("./scenes/tokyo-konbini"),
  "tokyo/last-train": () => import("./scenes/tokyo-train"),
  "tokyo/lantern-house": () => import("./scenes/tokyo-lanterns"),
  "tokyo/classroom": () => import("./scenes/tokyo-classroom"),
  "tokyo/kissaten": () => import("./scenes/tokyo-kissaten"),
  "tokyo/temple": () => import("./scenes/tokyo-temple"),
  "dark-fantasy/knights-rest": () => import("./scenes/fantasy-knight"),
  "dark-fantasy/cathedral": () => import("./scenes/fantasy-cathedral"),
  "dark-fantasy/violet-wood": () => import("./scenes/fantasy-chapel"),
  "dark-fantasy/seer": () => import("./scenes/fantasy-wizards"),
  "dark-fantasy/meadow": () => import("./scenes/fantasy-meadow"),
  "dark-fantasy/tavern": () => import("./scenes/fantasy-tavern"),
  "anime/sunset-rooftop": () => import("./scenes/anime-rooftop"),
  "anime/koi-pond": () => import("./scenes/anime-koi"),
  "anime/seaside": () => import("./scenes/anime-seaside"),
  "anime/classroom": () => import("./scenes/anime-classroom"),
  "anime/cafe": () => import("./scenes/anime-cafe"),
  "anime/temple": () => import("./scenes/anime-temple"),
};

const args = process.argv.slice(2);
const quality = args.includes("--draft") ? DRAFT : FINAL;
const wanted = args.filter((a) => !a.startsWith("--"));
const out = fileURLToPath(new URL("../public/scenes", import.meta.url));
const meta = fileURLToPath(new URL("../src/scenes/data", import.meta.url));

for (const id of wanted.length ? wanted : Object.keys(SCENES)) {
  const load = SCENES[id];
  if (!load) throw new Error(`Unknown scene "${id}". Known: ${Object.keys(SCENES).join(", ")}`);
  const t = performance.now();
  const art = await (await load()).compose(quality);
  const r = await art.write(out, meta);
  console.log(`${id}  ${r.count} images  ${r.W}x${r.H}  ${(r.bytes / 1024).toFixed(0)} KB  ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
