import { type RGB, hex, mix, mul } from "./color";
import { fbm, hash2 } from "./noise";
import { Px } from "./px";
import type { Mat, PrimOpts, World } from "./rt";

/** Polished wood with long grain. */
export function house(w: number, h: number, base: RGB, seed: number, o: { upright?: boolean; board?: number } = {}): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const [a, b] = o.upright ? [y, x] : [x, y];
    const n = o.board ? Math.floor(b / o.board) : 0;
    const g = fbm(a / 22, b / 1.8, 3, seed + n * 7);
    const seam = o.board && b % o.board === 0;
    return mul(base, (seam ? 0.55 : 0.82 + g * 0.36) * (o.board ? 0.94 + hash2(n, 4, seed) * 0.12 : 1));
  });
}

/** Wall panelling: upright boards with raised frames. */
export function wainscot(w: number, h: number, base: RGB, seed: number, cell = 40): Px {
  const p = house(w, h, base, seed, { upright: true, board: 10 });
  for (let x = 0; x < w; x += cell) {
    p.frame(x + 4, 7, cell - 8, h - 14, mul(base, 0.6)).frame(x + 5, 8, cell - 10, h - 16, mul(base, 1.24));
    p.rect(x + 6, 9, cell - 13, h - 19, (a, b) => mul(p.get(a, b), 0.88));
  }
  return p.rect(0, 0, w, 3, mul(base, 1.35)).rect(0, 3, w, 1, mul(base, 0.5)).rect(0, h - 5, w, 5, mul(base, 0.72));
}

/** Persian-style rug, woven in blocks. */
export function rug(w: number, h: number, a: RGB, b: RGB, c: RGB): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const d = Math.min(x, y, w - 1 - x, h - 1 - y);
    const n = 0.88 + hash2(x, y, 3) * 0.2;
    if (d < 2) return mul(c, n);
    if (d < 7) return mul((x + y) % 5 < 2 ? c : b, n);
    if (d < 9) return mul(c, n * 0.8);
    const u = Math.abs(((x - w / 2) % 26) + (x < w / 2 ? 26 : 0) - 13) + Math.abs(((y - h / 2) % 26) + (y < h / 2 ? 26 : 0) - 13);
    return mul(u < 4 ? c : u < 8 ? b : u > 11 && u < 13 ? mix(a, c, 0.5) : a, n);
  });
}

/** Round table on one turned leg. */
export function roundTable(w: World, x: number, z: number, r: number, h: number, top: Mat, leg: Mat, opt: PrimOpts = {}) {
  const id = w.id();
  w.ball(x, h, z, r, 0.022, r, top, { ...opt, id });
  w.pole(x, z, 0.035, 0.04, h, leg, opt);
  w.ball(x, 0.03, z, r * 0.55, 0.035, r * 0.55, leg, opt);
}

/** Plaited straw in a wooden hoop. On a flat ball the picture runs from its middle (top row) to its rim (half way down). */
function plaited(straw: RGB, wood: RGB): Px {
  return new Px(96, 96).rect(0, 0, 96, 96, (x, y) => {
    const r = Math.sqrt(Math.max(0, 1 - (1 - (2 * (y + 0.5)) / 96) ** 2));
    if (y > 47 || r > 0.93) return mul(wood, r > 0.97 ? 1.2 : 0.95);
    if (r > 0.9) return mul(wood, 0.5);
    const ring = Math.floor(r * 13), over = (ring + Math.floor(x / 5)) % 2;
    return mul(straw, (over ? 1.06 : 0.86) * (0.95 + hash2(x >> 1, ring, 6) * 0.1) * ((r * 13) % 1 < 0.2 ? 0.8 : 1));
  });
}

/** Bentwood chair seen from any side: ring back towards the camera (dir -1) or away from it (dir 1). */
export function cafeChair(w: World, x: number, z: number, dir: -1 | 1, wood: RGB, seat: RGB, opt: PrimOpts = {}) {
  const m = { color: wood };
  w.ball(x, 0.45, z, 0.21, 0.035, 0.2, { img: plaited(seat, wood) }, opt);
  for (const a of [-0.15, 0.15]) for (const b of [-0.14, 0.14]) w.pole(x + a, z + b, 0.016, 0, 0.44, m, opt);
  const back = new Px(100, 120);
  back.each((i, j) => {
    const u = (i + 0.5 - 50) / 50, v = (j + 0.5 - 50) / 50, d = v < 0 ? Math.hypot(u, v) : Math.abs(u), e = v < 0 ? Math.hypot(u * 1.7, v * 1.35) : Math.abs(u * 1.7);
    // two steamed rods, round: light on their upper left, dark on the other side
    const k = d > 0.84 && d <= 1 ? (d - 0.84) / 0.16 : e > 0.84 && e < 1.02 ? (e - 0.84) / 0.18 : -1;
    if (k < 0) return;
    const side = u < 0 || v < -0.5 ? k : 1 - k, grain = fbm(v < 0 ? Math.atan2(v, u) * 16 : j / 9, k * 3, 2, 19);
    back.set(i, j, mul(wood, (0.66 + side * 0.72) * (0.86 + grain * 0.3) * (i < 50 ? 1.08 : 0.94)));
  });
  w.front(x - 0.2, 0.93, z + dir * 0.19, 0.4, 0.5, { img: back }, opt);
}

export const brass = hex("#c9973f");
