import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
import { deflateSync, inflateSync } from "node:zlib";
import { Worker } from "node:worker_threads";
import { bayer4, clamp } from "./color";
import { Px } from "./px";
import type { Mat, Quality, Strip, World } from "./rt";

export type BakedLayer = {
  /** The layer lit by everything that is always on. */
  base: Px;
  /** Extra light added by each switchable light group, ready to be added on top of `base`. */
  groups: Record<string, Px>;
  /** Reflection seen on wet ground (additive) and its per-group extra. */
  refl?: Px;
  reflGroups: Record<string, Px>;
  depth: Float32Array;
  id: Int32Array;
};
export type Baked = { layers: Record<string, BakedLayer>; glow: Record<string, Px> };

/** Linear light to display value, with a soft shoulder so bright signs keep their colour. */
export function display(v: number) {
  const x = v <= 0.55 ? v : 0.55 + 0.45 * (1 - Math.exp(-(v - 0.55) / 0.45));
  return Math.pow(x < 0 ? 0 : x, 1 / 2.2) * 255;
}

/** Reduce a value to a few steps with ordered dithering, the way limited palettes do. */
export function step(v: number, x: number, y: number, size: number) {
  const q = v / size;
  const f = Math.floor(q);
  return (f + (q - f > bayer4(x, y) * 0.7 + 0.15 ? 1 : 0)) * size;
}

/** Copy of the scene whose textures live in shared memory, so every thread reads the same pixels. */
function shareable(world: World) {
  const images = new Map<Px, Px>();
  const share = (p: Px) => {
    let q = images.get(p);
    if (!q) {
      const d = new Uint8ClampedArray(new SharedArrayBuffer(p.d.length));
      d.set(p.d);
      images.set(p, (q = { w: p.w, h: p.h, d } as Px));
    }
    return q;
  };
  const mats = new Map<Mat, Mat>();
  const mat = (m: Mat) => {
    let q = mats.get(m);
    if (!q) mats.set(m, (q = { ...m, img: m.img && share(m.img), emit: m.emit && typeof m.emit !== "number" ? share(m.emit) : m.emit, wet: m.wet && typeof m.wet !== "number" ? share(m.wet) : m.wet }));
    return q;
  };
  return { ...world, prims: world.prims.map((p) => ({ ...p, mat: mat(p.mat) })) };
}

type BakeOpts = { exposure?: number; glow?: number; outline?: number };
const CACHE = fileURLToPath(new URL("../tmp/cache", import.meta.url));

/** Fingerprint of everything that decides how a render looks, including the tracer's own code. */
function fingerprint(world: World, ...rest: unknown[]) {
  const h = createHash("sha1");
  for (const f of ["bake.ts", "rt.ts"]) h.update(readFileSync(new URL(`./${f}`, import.meta.url)));
  const seen = new Map<Px, number>();
  const plain = (_: string, v: unknown) => {
    if (!(v instanceof Px)) return v;
    let n = seen.get(v);
    if (n === undefined) {
      seen.set(v, (n = seen.size));
      h.update(`${v.w}x${v.h}`).update(v.d);
    }
    return `#${n}`;
  };
  return h.update(JSON.stringify([world, rest], plain)).digest("hex").slice(0, 20);
}

/** Render the scene, or reuse the last render if nothing that affects it has changed. */
export async function bake(world: World, layers: string[], quality: Quality, o: BakeOpts = {}): Promise<Baked> {
  const file = `${CACHE}/${fingerprint(world, layers, quality, o)}.bin`;
  type Flat = { w: number; h: number; d: Uint8ClampedArray };
  try {
    const revive = (v: unknown): unknown => {
      if (!v || typeof v !== "object" || ArrayBuffer.isView(v)) return v;
      const f = v as Flat;
      if (f.d && f.w) {
        const p = new Px(f.w, f.h);
        p.d.set(f.d);
        return p;
      }
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]));
    };
    return revive(deserialize(inflateSync(readFileSync(file)))) as Baked;
  } catch {
    const out = await render(world, layers, quality, o);
    const flat = (v: unknown): unknown => (v instanceof Px ? { w: v.w, h: v.h, d: v.d } : !v || typeof v !== "object" || ArrayBuffer.isView(v) ? v : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, flat(x)])));
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(file, deflateSync(serialize(flat(out)), { level: 1 }));
    return out;
  }
}

async function render(world: World, layers: string[], quality: Quality, o: BakeOpts): Promise<Baked> {
  const { w, h } = world;
  const shared = shareable(world);
  const threads = Math.max(2, availableParallelism() - 2);
  const rows = 12;
  const jobs = layers.flatMap((layer) => Array.from({ length: Math.ceil(h / rows) }, (_, i) => ({ layer, y0: i * rows, y1: Math.min(h, (i + 1) * rows) })));
  const strips: Record<string, Strip[]> = Object.fromEntries(layers.map((l) => [l, []]));
  let groups: string[] = [];

  await new Promise<void>((done, fail) => {
    let left = jobs.length;
    let next = 0;
    const pool: Worker[] = [];
    for (let i = 0; i < Math.min(threads, jobs.length); i++) {
      const wk = new Worker(new URL("./bake-worker.ts", import.meta.url), { workerData: { world: shared, quality }, execArgv: ["--import", "tsx"] });
      pool.push(wk);
      wk.on("error", fail);
      wk.on("message", (m: { ready?: boolean; job: (typeof jobs)[number]; strip: Strip; groups: string[] }) => {
        if (!m.ready) {
          strips[m.job.layer].push(m.strip);
          groups = m.groups;
          if (--left === 0) {
            for (const p of pool) void p.terminate();
            done();
            return;
          }
        }
        if (next < jobs.length) wk.postMessage(jobs[next++]);
      });
    }
  });

  const exp = o.exposure ?? 1;
  const n = w * h;
  const out: Baked = { layers: {}, glow: {} };
  const emit = new Map<string, Float32Array>([["static", new Float32Array(n * 3)], ...groups.map((g) => [g, new Float32Array(n * 3)] as const)]);

  for (const name of layers) {
    const rgb = new Float32Array(n * 3);
    const a = new Uint8Array(n);
    const id = new Int32Array(n);
    const depth = new Float32Array(n);
    const nrm = new Int8Array(n * 3);
    const wet = new Float32Array(n);
    const refl = new Float32Array(n * 3);
    const gs = groups.map(() => new Float32Array(n * 3));
    const rs = groups.map(() => new Float32Array(n * 3));
    for (const s of strips[name]) {
      const at = s.y0 * w;
      rgb.set(s.rgb, at * 3); a.set(s.a, at); id.set(s.id, at); depth.set(s.depth, at); nrm.set(s.nrm, at * 3); wet.set(s.wet, at); refl.set(s.refl, at * 3);
      groups.forEach((_, k) => { gs[k].set(s.groups[k], at * 3); rs[k].set(s.reflGroups[k], at * 3); });
      // glow only comes from what is visible: nearer layers hide it
      const put = (target: Float32Array, src: Float32Array) => {
        for (let i = 0; i < s.a.length; i++) if (s.a[i]) for (let c = 0; c < 3; c++) target[(at + i) * 3 + c] = src[i * 3 + c];
      };
      put(emit.get("static")!, s.emit);
      groups.forEach((g, k) => put(emit.get(g)!, s.emitGroups[k]));
    }

    if (wet.some((v) => v > 0)) for (const buf of [refl, ...rs]) smear(buf, wet, w, h);

    // dark line where something nearer ends, light line on the edges of boxes
    const line = new Float32Array(n).fill(1);
    const amount = o.outline ?? 0.5;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!a[i] || !id[i]) continue;
        let k = 1;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (!a[j] || !id[j]) continue;
          if (id[j] !== id[i]) {
            const gap = (depth[i] - depth[j]) / depth[j];
            if (gap > 0.012) k = Math.min(k, 1 - amount);
          } else if (dx + dy > 0 && nrm[i * 3] * nrm[j * 3] + nrm[i * 3 + 1] * nrm[j * 3 + 1] + nrm[i * 3 + 2] * nrm[j * 3 + 2] < 0.6 * 127 * 127) k = Math.max(k, 1.28);
        }
        line[i] = k;
      }

    const px = (fill: (i: number, c: number) => number, alpha: (i: number) => boolean, size: number) => {
      const p = new Px(w, h);
      for (let i = 0; i < n; i++) {
        if (!alpha(i)) continue;
        const x = i % w;
        const y = (i / w) | 0;
        let any = 0;
        for (let c = 0; c < 3; c++) any = Math.max(any, (p.d[i * 4 + c] = clamp(step(fill(i, c), x, y, size), 0, 255)));
        p.d[i * 4 + 3] = 255;
        if (size === 9 && any === 0) p.d[i * 4 + 3] = 0;
      }
      return p;
    };
    const base = (i: number, c: number) => rgb[i * 3 + c] * exp * line[i];
    const hasWet = wet.some((v) => v > 0);
    out.layers[name] = {
      base: px((i, c) => display(base(i, c)), (i) => a[i] > 0, 7),
      groups: Object.fromEntries(groups.map((g, k) => [g, px((i, c) => display(base(i, c) + gs[k][i * 3 + c] * exp * line[i]) - display(base(i, c)), (i) => a[i] > 0, 9)])),
      refl: hasWet ? px((i, c) => display(refl[i * 3 + c] * wet[i] * exp), (i) => wet[i] > 0, 9) : undefined,
      reflGroups: hasWet ? Object.fromEntries(groups.map((g, k) => [g, px((i, c) => display((refl[i * 3 + c] + rs[k][i * 3 + c]) * wet[i] * exp) - display(refl[i * 3 + c] * wet[i] * exp), (i) => wet[i] > 0, 9)])) : {},
      depth, id,
    };
  }

  const strength = o.glow ?? 1;
  for (const [g, src] of emit) if (src.some((v) => v > 0)) out.glow[g] = halo(src, w, h, strength * exp);
  return out;
}

/** Wet asphalt drags reflections up and down: average each pixel with its wet neighbours above and below. */
function smear(buf: Float32Array, wet: Float32Array, w: number, h: number) {
  const src = buf.slice();
  // a few very bright samples would read as static, so cap them against their surroundings
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!wet[i]) continue;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        let k = 0;
        for (let dy = -4; dy <= 4; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            const j = yy * w + xx;
            if (!wet[j]) continue;
            const g = (5 - Math.abs(dy)) * (dx ? 1 : 2);
            sum += src[j * 3 + c] * g;
            k += g;
          }
        }
        buf[i * 3 + c] = sum / k;
      }
    }
}

/** Light bleeding into damp air around bright things, in stepped dithered rings. */
export function halo(src: Float32Array, w: number, h: number, k: number): Px {
  const sum = new Float32Array(src.length);
  for (const [r, amt] of [[2, 0.2], [6, 0.16], [15, 0.13], [34, 0.1]] as const) {
    const b = blur(src, w, h, r);
    for (let i = 0; i < sum.length; i++) sum[i] += b[i] * amt;
  }
  const p = new Px(w, h);
  for (let i = 0; i < w * h; i++) {
    const x = i % w;
    const y = (i / w) | 0;
    let any = 0;
    // the lamp itself already has its colour, so it gets little extra
    const own = 1 - 0.8 * Math.min(1, Math.max(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]) * 1.6);
    for (let c = 0; c < 3; c++) {
      const v = Math.pow(sum[i * 3 + c] * k, 1 / 1.5) * 150 * own;
      any = Math.max(any, (p.d[i * 4 + c] = clamp(step(Math.min(v, 190), x, y, 10), 0, 255)));
    }
    p.d[i * 4 + 3] = any ? 255 : 0;
  }
  return p;
}

/** Three box blurs in each direction: close to a Gaussian and fast. */
export function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = src.slice();
  let b = new Float32Array(src.length);
  const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 3; pass++) {
    for (let c = 0; c < 3; c++)
      for (let y = 0; y < h; y++) {
        let s = 0;
        const row = y * w;
        for (let x = -r; x <= r; x++) s += a[(row + clamp(x, 0, w - 1)) * 3 + c];
        for (let x = 0; x < w; x++) {
          b[(row + x) * 3 + c] = s * k;
          s += a[(row + Math.min(w - 1, x + r + 1)) * 3 + c] - a[(row + Math.max(0, x - r)) * 3 + c];
        }
      }
    [a, b] = [b, a];
    for (let c = 0; c < 3; c++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let y = -r; y <= r; y++) s += a[(clamp(y, 0, h - 1) * w + x) * 3 + c];
        for (let y = 0; y < h; y++) {
          b[(y * w + x) * 3 + c] = s * k;
          s += a[(Math.min(h - 1, y + r + 1) * w + x) * 3 + c] - a[(Math.max(0, y - r) * w + x) * 3 + c];
        }
      }
    [a, b] = [b, a];
  }
  return a;
}
