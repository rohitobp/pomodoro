import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "./color";
import { fbm, hash2, rng } from "./noise";
import { type Pt, Px } from "./px";
import type { Relief } from "./relief";

const SNOW = ramp("#c4d4ea", "#d6e2f2", "#e6eef8", "#f4f8fd");

/** Lay snow on every edge and surface that looks up at the sky. */
export function snowfall(R: Relief, o: { seed: number; depth: number; cover?: number; top?: number; bottom?: number; skip?: (x: number, y: number, i: number) => boolean }) {
  const id = R.newId();
  const { w } = R;
  const list: [number, number, number, number][] = [];
  for (let y = o.top ?? 1; y < (o.bottom ?? R.h); y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!R.a[i] || o.skip?.(x, y, i)) continue;
      const free = !R.a[i - w] || R.z[i] - R.z[i - w] > 4;
      if (free) {
        const n = Math.round(o.depth * (0.35 + fbm(x / 8, y / 5, 2, o.seed) * 1.1));
        for (let k = -n; k <= Math.min(2, n); k++) list.push([x, y + k, R.z[i] + 2, k]);
      } else if (R.nrm[i * 3 + 1] < -0.6 && fbm(x / 6, y / 4, 2, o.seed + 3) > 1 - (o.cover ?? 0.58)) list.push([x, y, R.z[i] + 0.5, 1]);
    }
  for (const [x, y, z, k] of list) R.dot(x, y, (fbm(x / 5, y / 5, 2, o.seed + 6) - 0.5) * 0.9, k < 1 ? -0.86 : -0.4, k < 1 ? 0.42 : 0.8, z, { c: SNOW[Math.floor(hash2(x, y, o.seed) * 3.99)] }, id);
}

/** Tall fir with a load of snow on every bough. */
export function snowFir(R: Relief, cx: number, base: number, h: number, seed: number, z: number, o: { snow?: number; tones?: RGB[] } = {}) {
  const r = rng(seed);
  const id = R.newId();
  const needles = o.tones ?? ramp("#0f2430", "#16323c", "#1f4148", "#2b5254");
  for (let k = 0; k < 12; k++) for (let i = -2; i <= 2; i++) R.dot(cx + i, base - k, i / 3, 0, 0.8, z, { c: hex("#2a2228") }, id);
  const tiers = Math.round(h / 9);
  for (let t = tiers; t >= 0; t--) {
    const u = t / tiers;
    const y0 = base - 8 - h * (1 - u) * 0.94;
    const rad = 2 + h * 0.24 * Math.pow(u, 0.88) * r.range(0.86, 1.14);
    const lean = r.range(-0.12, 0.12) * rad;
    for (let x = -Math.ceil(rad); x <= rad; x++) {
      const v = x / rad;
      const drop = v * v * rad * 0.42 + Math.abs(v) * rad * 0.12;
      const jag = (hash2(Math.floor((x + 400) / 3), t, seed) - 0.3) * 7 + hash2(x, t, seed + 1) * 3;
      const thick = 8 + rad * 0.2 + jag;
      const white = (o.snow ?? 1) * (3.2 + fbm((x + cx) / 7, t * 3, 2, seed) * 5) * (1 - Math.abs(v) * 0.35);
      for (let j = 0; j < thick; j++) {
        const s = j < white;
        const c = s ? SNOW[clamp(3 - Math.floor((j / white) * 2 + hash2(x, j, seed) * 1.4), 0, 3)] : needles[clamp(Math.floor((1 - j / thick) * 2.4 + hash2(x + t, j, seed + 2) * 1.6), 0, 3)];
        R.dot(cx + x + lean, y0 + drop + j, v * 0.75, s ? -0.62 : 0.05, 0.62, z + (1 - v * v) * rad * 0.7 + u * 6 - j * 0.1, { c }, id);
      }
    }
  }
  return id;
}

/** Curtains of northern light. The picture repeats sideways. */
export function aurora(w: number, h: number, seed: number, low: RGB, high: RGB): Px {
  const p = new Px(w, h);
  const per = (s: number) => Math.max(1, Math.round(w / s));
  const n = (x: number, s: number, k: number) => fbm((x / w) * per(s), k, 3, seed, per(s));
  for (let x = 0; x < w; x++) {
    const foot = h * (0.62 + (n(x, 150, 1.5) - 0.5) * 0.7);
    const power = smooth(0.36, 0.7, n(x, 110, 4.2)) * (0.55 + 0.45 * n(x, 9, 7.7)) * (0.75 + 0.5 * n(x, 3, 9.1));
    const tall = h * (0.5 + n(x, 60, 12.3) * 0.5);
    for (let y = 0; y < h; y++) {
      const d = foot - y;
      const v = d < 0 ? Math.exp(d / 5) : Math.exp(-d / (tall * 0.42)) * smooth(0, 12, y);
      const k = Math.floor(v * power * 7 + bayer4(x, y) * 0.95) / 7;
      if (k <= 0) continue;
      const c = mix(low, high, clamp(d / (tall * 0.75)));
      p.set(x, y, [c[0] * k, c[1] * k, c[2] * k]);
    }
  }
  return p;
}

/** Angular numerals cut with a chisel: straight strokes only. Unit box: 4 wide, 8 tall. */
const RUNES: Record<string, Pt[][]> = {
  "0": [[[1.1, 0], [2.9, 0], [4, 1.6], [4, 6.4], [2.9, 8], [1.1, 8], [0, 6.4], [0, 1.6], [1.1, 0]]],
  "1": [[[0.7, 2], [2.3, 0], [2.3, 8]]],
  "2": [[[0, 1.8], [1.1, 0], [2.9, 0], [4, 1.5], [4, 2.9], [0, 8], [4, 8]]],
  "3": [[[0, 0], [4, 0], [1.9, 3.3], [4, 4.9], [4, 6.6], [2.9, 8], [1.1, 8], [0, 6.7]]],
  "4": [[[3, 8], [3, 0], [0, 5.5], [4.3, 5.5]]],
  "5": [[[3.9, 0], [0.4, 0], [0.2, 3.5], [2.8, 3.3], [4, 4.7], [4, 6.5], [2.8, 8], [1.1, 8], [0, 6.8]]],
  "6": [[[3.5, 0], [1.2, 1.9], [0, 4.6], [0, 6.6], [1.1, 8], [2.9, 8], [4, 6.6], [4, 5.2], [2.9, 3.9], [0.5, 4.2]]],
  "7": [[[0, 0], [4, 0], [1.6, 8]], [[1.3, 4], [3.5, 4]]],
  "8": [[[1.1, 0], [2.9, 0], [3.8, 1.2], [3.8, 2.5], [0, 5.3], [0, 6.8], [1.1, 8], [2.9, 8], [4, 6.8], [4, 5.3], [0.2, 2.5], [0.2, 1.2], [1.1, 0]]],
  "9": [[[0.5, 8], [2.8, 6.1], [4, 3.4], [4, 1.4], [2.9, 0], [1.1, 0], [0, 1.4], [0, 2.8], [1.1, 4.1], [3.5, 3.8]]],
};
const SIGNS: Pt[][][] = [
  [[[1, 0], [1, 8]], [[1, 1], [4, 3], [1, 5]]], [[[2, 0], [2, 8]], [[0, 2.4], [2, 0], [4, 2.4]]], [[[0.4, 0], [0.4, 8]], [[0.4, 3], [3.6, 5]], [[3.6, 0], [3.6, 8]]],
  [[[2, 0], [2, 8]], [[0, 5.4], [4, 2.6]]], [[[0, 0], [4, 8]], [[4, 0], [0, 8]]], [[[3.4, 0], [0.6, 4], [3.4, 8]]],
  [[[1, 8], [1, 0], [4, 2.2], [1, 4.4], [4, 8]]], [[[2, 0], [4, 3], [2, 6], [0, 3], [2, 0]], [[2, 6], [2, 8]]], [[[2, 8], [2, 0]], [[0, 0], [2, 3], [4, 0]]],
  [[[0, 0], [0, 8]], [[4, 0], [4, 8]], [[0, 0], [4, 3.4]], [[4, 0], [0, 3.4]]], [[[1, 0], [1, 8], [4, 5.6]]], [[[3, 0], [0.8, 2.6], [3.4, 5.2], [1.2, 8]]],
];

const toLine = (x: number, y: number, a: Pt, b: Pt) => {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1));
  return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t);
};

/** Carved signs that glow: `cut` is the groove with light in it, `halo` the light around it. */
function chisel(strokes: Pt[][], w: number, h: number, t: number, pad: number, tones: RGB[], reach: number): { cut: Px; halo: Px } {
  const cut = new Px(w + pad * 2, h + pad * 2);
  const halo = new Px(cut.w, cut.h);
  const s = strokes.map((l) => l.map(([x, y]): Pt => [pad + t / 2 + (x / 4) * (w - t), pad + t / 2 + (y / 8) * (h - t)]));
  const dist = (x: number, y: number) => Math.min(...s.flatMap((l) => l.slice(1).map((b, i) => toLine(x + 0.5, y + 0.5, l[i], b))));
  cut.each((x, y) => {
    const d = dist(x, y);
    if (d <= t / 2) cut.set(x, y, tones[clamp(Math.floor((1 - d / (t / 2)) * tones.length), 0, tones.length - 1)]);
    else if (d <= t / 2 + 1.1) cut.set(x, y, dist(x + 1, y + 1) < d ? hex("#0c1420") : hex("#6d8296"));
    const g = Math.exp(-Math.max(0, d - t / 2) / reach);
    const k = Math.floor(g * 6 + bayer4(x, y) * 0.95) / 6;
    if (k > 0 && d > t / 2) halo.set(x, y, mul(tones[0], k * 0.5));
  });
  return { cut, halo };
}

export function runeDigits(h: number, w: number, t: number, tones: RGB[]) {
  const pad = 9;
  const all = [..."0123456789"].map((c) => chisel(RUNES[c], w, h, t, pad, tones, 4));
  const dots = chisel([[[2, 2.2], [2, 2.7]], [[2, 5.5], [2, 6]]], t + 2, h, t + 1, pad, tones, 4);
  return { cut: [...all, dots].map((c) => c.cut), halo: [...all, dots].map((c) => c.halo) };
}

export const runeSigns = (h: number, w: number, tones: RGB[]) => SIGNS.map((s) => chisel(s, w, h, 1.6, 6, tones, 2.6));
