import { type RGB, bayer4, clamp, mix, mul, shade, smooth } from "./color";
import { fbm, hash2, rng } from "./noise";
import { Px } from "./px";

/** Vertical gradient sky with dithered steps between the colours. */
export function skyGradient(w: number, h: number, colors: RGB[], o: { soft?: number; curve?: number } = {}): Px {
  const p = new Px(w, h);
  return p.rect(0, 0, w, h, (x, y) => shade(colors, Math.pow(y / (h - 1), o.curve ?? 1), x, y, o.soft ?? 1));
}

/** Takes away the specks that do not belong to any cloud. The picture wraps from side to side. */
function sweep(p: Px, least: number) {
  const seen = new Uint8Array(p.w * p.h);
  for (let first = 0; first < seen.length; first++) {
    if (seen[first] || !p.d[first * 4 + 3]) continue;
    seen[first] = 1;
    const found = [first];
    for (let k = 0; k < found.length; k++) {
      const x = found[k] % p.w;
      const y = (found[k] - x) / p.w;
      for (let b = Math.max(0, y - 1); b <= Math.min(p.h - 1, y + 1); b++)
        for (let a = x - 1; a <= x + 1; a++) {
          const i = b * p.w + ((a + p.w) % p.w);
          if (seen[i] || !p.d[i * 4 + 3]) continue;
          seen[i] = 1;
          found.push(i);
        }
    }
    if (found.length < least) for (const i of found) p.d[i * 4 + 3] = 0;
  }
}

/**
 * Flat-shaded cloud bank: noise cut into a few tones, lit from one side, like cel animation.
 * Returned image wraps horizontally so it can drift forever. `least` is the size in pixels of the
 * smallest piece of cloud that stays.
 */
export function cloudBank(w: number, h: number, tones: RGB[], o: { seed: number; cover?: number; sx?: number; sy?: number; lx?: number; ly?: number; top?: number; bottom?: number; grain?: number; least?: number }): Px {
  const p = new Px(w, h);
  const sx = o.sx ?? 90;
  const sy = o.sy ?? 34;
  const per = Math.max(1, Math.round(w / sx));
  const kx = per / w;
  const f = (x: number, y: number) => fbm(x * kx, y / sy, 5, o.seed, per);
  const lx = o.lx ?? -3;
  const ly = o.ly ?? -4;
  p.each((x, y) => {
    const v = y / h;
    const edge = smooth(0, o.top ?? 0.2, v) * (1 - smooth(1 - (o.bottom ?? 0.25), 1, v));
    const d = f(x, y) - (1 - (o.cover ?? 0.5)) - (1 - edge) * 0.5;
    if (d < 0) return;
    const light = clamp(0.45 + (f(x, y) - f(x + lx * 2.2, y + ly * 2.2)) * 5 + (hash2(x >> 1, y, o.seed) - 0.5) * (o.grain ?? 0.12));
    const t = clamp(light * smooth(0, 0.05, d) + 0.12);
    p.set(x, y, tones[Math.min(tones.length - 1, Math.floor(t * tones.length))]);
  });
  if (o.least) sweep(p, o.least);
  return p;
}

/** Star field. Each star keeps its brightness in the colour, so it can twinkle later. */
export function stars(w: number, h: number, n: number, colors: RGB[], seed: number, o: { big?: number; until?: number } = {}): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r.int(0, w - 1);
    const y = Math.floor(Math.pow(r(), 1.25) * h * (o.until ?? 1));
    const c = mul(r.pick(colors), r.range(0.35, 1));
    p.set(x, y, c);
    if (r.chance(o.big ?? 0.04)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.set(x + a, y + b, mul(c, 0.45));
  }
  return p;
}

/** Moon disc with soft maria and a lit rim. `phase` -1..1 shifts a shadow across it for crescents. */
export function moon(r: number, tones: RGB[], o: { seed?: number; phase?: number; dark?: RGB } = {}): Px {
  const s = Math.ceil(r) * 2 + 1;
  const p = new Px(s, s);
  const c = s / 2;
  p.each((x, y) => {
    const dx = (x + 0.5 - c) / r;
    const dy = (y + 0.5 - c) / r;
    const d = dx * dx + dy * dy;
    if (d > 1) return;
    if (o.phase !== undefined) {
      const ex = dx - o.phase;
      if (ex * ex + dy * dy < 0.94) return;
    }
    const n = fbm(x / (r * 0.42) + 3, y / (r * 0.42), 4, o.seed ?? 5);
    const t = clamp(0.98 - smooth(0.46, 0.66, n) * 0.55 - Math.max(0, dx * 0.55 + dy * 0.35) * 0.35 + (bayer4(x, y) - 0.5) * 0.08);
    p.set(x, y, tones[Math.min(tones.length - 1, Math.floor(t * tones.length))]);
  });
  return p;
}

/**
 * Cumulus towers built from overlapping puffs with a crisp light side and shadow side.
 * `puffs` are [x, y, radius]. Light comes from (lx, ly).
 */
export function cumulus(w: number, h: number, puffs: readonly (readonly [number, number, number])[], tones: RGB[], o: { seed: number; lx?: number; ly?: number; rough?: number; base?: number } ): Px {
  const p = new Px(w, h);
  const l = Math.hypot(o.lx ?? -0.6, o.ly ?? -0.8, 0.35);
  const lx = (o.lx ?? -0.6) / l;
  const ly = (o.ly ?? -0.8) / l;
  const lz = 0.35 / l;
  const rough = o.rough ?? 0.34;
  const base = o.base ?? h;
  p.each((x, y) => {
    if (y > base) return;
    const nx = fbm(x / 13, y / 13, 3, o.seed) - 0.5;
    const ny = fbm(x / 13 + 40, y / 13, 3, o.seed + 5) - 0.5;
    let best = 0;
    let bx = 0;
    let by = 0;
    let br = 1;
    for (const [cx, cy, r] of puffs) {
      const dx = x + 0.5 - cx + nx * r * rough * 2.4;
      const dy = y + 0.5 - cy + ny * r * rough * 2.4;
      const q = r * r - dx * dx - dy * dy;
      if (q <= 0) continue;
      const z = Math.sqrt(q) + (cy / h) * 6;
      if (z > best) { best = z; bx = dx / r; by = dy / r; br = r; }
    }
    if (!best) return;
    const bz = Math.sqrt(Math.max(0, 1 - bx * bx - by * by));
    const fine = (fbm(x / 6, y / 6, 2, o.seed + 9) - 0.5) * 0.5;
    const lum = bx * lx + by * ly + bz * lz + fine;
    const sink = smooth(0.35, 1, y / base) * 0.42;
    const t = clamp(0.5 + lum * 0.55 - sink + Math.min(0.12, br / 400));
    p.set(x, y, tones[Math.min(tones.length - 1, Math.floor(t * tones.length))]);
  });
  return p;
}

export { mix };

/**
 * Billowing summer cloud. `peaks` are [centre, width, height] in 0..1 and shape the skyline; the
 * light comes from (lx, ly). Big rounded masses carry medium ones, and small ones break the edge.
 */
export function billow(w: number, h: number, o: { seed: number; peaks: readonly (readonly [number, number, number])[]; tones: RGB[]; lx: number; ly: number; size?: number; flat?: boolean; sink?: number }): Px {
  const r = rng(o.seed);
  const k = o.size ?? 1;
  const top = (u: number) => h * (1 - Math.max(...o.peaks.map(([c, wd, t]) => t * Math.exp(-(((u - c) / wd) ** 2)))));
  type Puff = [x: number, y: number, r: number, z: number, big: number];
  const puffs: Puff[] = [];
  const spread = (n: number, r0: number, r1: number, edge: number, big: number) => {
    for (let i = 0; i < n; i++) {
      const u = r();
      const t = top(u);
      if (h - t < r0 * 0.8) continue;
      const rad = r.range(r0, r1) * k;
      const v = Math.pow(r(), edge);
      const y = t + rad * 0.72 + v * (h - t);
      puffs.push([u * w, y, rad * (0.75 + 0.35 * v), y * 0.5 + (big ? 0 : 7) + r() * 9, big]);
    }
  };
  const area = w / 100;
  spread(Math.round(26 * area), 20, 34, 0.75, 1);
  spread(Math.round(54 * area), 9, 16, 1.5, 0);
  spread(Math.round(70 * area), 4, 8, 4.5, 0);
  const l = Math.hypot(o.lx, o.ly, 0.5);
  const L = [o.lx / l, o.ly / l, 0.5 / l];
  const p = new Px(w, h);
  const n = o.tones.length;
  return p.each((x, y) => {
    const wx = x + (fbm(x / 9, y / 9, 3, o.seed) - 0.5) * 9;
    const wy = y + (fbm(x / 9 + 50, y / 9, 3, o.seed + 4) - 0.5) * 9;
    let best = -1e9;
    let next = -1e9;
    let a = [0, 0, 1];
    let gz = -1e9;
    let g = [0, 0, 1];
    for (const [cx, cy, rad, z, big] of puffs) {
      const dx = (wx - cx) / rad;
      const dy = (wy - cy) / rad;
      const d = dx * dx + dy * dy;
      if (d >= 1) continue;
      const nz = Math.sqrt(1 - d);
      const q = z + nz * rad;
      if (q > best) { next = best; best = q; a = [dx, dy, nz]; } else if (q > next) next = q;
      if (big && q > gz) { gz = q; g = [dx, dy, nz]; }
    }
    if (best < -1e8) return;
    const small = a[0] * L[0] + a[1] * L[1] + a[2] * L[2];
    const large = g[0] * L[0] + g[1] * L[1] + g[2] * L[2];
    // creases between puffs stay a little darker
    const crease = smooth(0.42, 0, a[2]) * (next > best - 6 ? 0.16 : 0.05);
    const deep = smooth(0.15, 1, y / h) * (o.sink ?? 0.34);
    const t = clamp(0.36 + small * 0.34 + large * 0.4 - crease - deep + (fbm(x / 5, y / 5, 2, o.seed + 8) - 0.5) * 0.16);
    p.set(x, y, o.tones[Math.min(n - 1, Math.floor(t * n))]);
  });
}
