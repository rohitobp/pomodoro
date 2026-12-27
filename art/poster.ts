/**
 * Photographs every scene for the parts of the site that cannot run it live:
 * the poster shown while a scene loads, picker thumbnails and social images.
 * Run after `npm run art`: `npm run posters [-- <scene-id>]`
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp, { type Sharp } from "sharp";
import { type Framing, frame } from "../src/engine/frame";
import { framing } from "../src/engine/stage";
import { loaders, type SceneId } from "../src/scenes/registry";
import { openLab } from "./lib/lab";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const INDEX = join(ROOT, "src/scenes/data/index.json");
type Entry = Framing & { v: string; ink: string };
const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex").slice(0, 10);

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ids = (Object.keys(loaders) as SceneId[]).filter((id) => !only.length || only.includes(id));
const index: Record<string, Entry> = JSON.parse(await readFile(INDEX, "utf8").catch(() => "{}"));


async function photograph(lab: Awaited<ReturnType<typeof openLab>>, id: SceneId) {
  const mod = (await loaders[id]()).default;
  const f = framing(mod);
  const webp = (img: Sharp, file: string) => img.webp({ quality: f.smooth ? 74 : 84, effort: 5, smartSubsample: true }).toFile(file);
  const dir = join(ROOT, "public/scenes", id);
  await mkdir(dir, { recursive: true });
  const [W, H] = f.size;
  const [idle, busy, rest] = await lab.shoot(id, W, H, [
    { t: 14, timer: { phase: "focus", state: "idle", progress: 0, done: 0 } },
    { t: 41, timer: { phase: "focus", state: "running", progress: 0.38, done: 2 } },
    { t: 23.4, timer: { phase: "short", state: "running", progress: 0.33, done: 3 } },
  ], true);
  const [social] = await lab.shoot(id, 1200, 630, [{ t: 41, timer: { phase: "focus", state: "running", progress: 0.02, done: 0 } }]);
  const p = frame(f, 1280, 800);
  // a picture of the part that a wide screen shows, without the empty edges
  const small = f.smooth ? 2.2 : 1, tw = Math.round(480 * small), th = Math.round(300 * small);
  const crop = { left: Math.min(W - tw, Math.max(0, Math.round(p.x + p.w / 2 - tw / 2))), top: Math.min(H - th, Math.max(0, Math.round(p.y + p.h / 2 - th / 2))), width: tw, height: th };
  const [{ dominant }, atlas] = await Promise.all([
    sharp(idle).stats(),
    readFile(join(dir, "atlas.webp")),
    webp(sharp(idle), join(dir, "poster.webp")),
    webp(sharp(busy), join(dir, "focus.webp")),
    webp(sharp(rest), join(dir, "break.webp")),
    webp(sharp(busy).extract(crop).resize({ width: 480, kernel: f.smooth ? "lanczos3" : "nearest" }), join(dir, "thumb.webp")),
    sharp(social).jpeg({ quality: 88, mozjpeg: true }).toFile(join(dir, "social.jpg")),
  ]);
  index[id] = { v: hash(atlas), ink: `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`, size: f.size, rows: f.rows, smooth: f.smooth, keep: f.keep, look: f.look, tall: f.tall };
  console.log(id, index[id].v, index[id].ink);
}

// three browsers share the work
const queue = [...ids];
await Promise.all(
  Array.from({ length: Math.min(3, queue.length) }, async () => {
    const lab = await openLab();
    for (let id = queue.shift(); id; id = queue.shift()) await photograph(lab, id);
    await lab.close();
  }),
);
// keep only scenes that exist, in the order of the registry
const all = Object.fromEntries(Object.keys(loaders).filter((id) => index[id]).map((id) => [id, index[id]]));
await writeFile(INDEX, JSON.stringify(all, null, 1).replace(/\[\s+([^\]]+?)\s+\]/g, (_, x: string) => `[${x.replace(/\s+/g, " ")}]`) + "\n");
