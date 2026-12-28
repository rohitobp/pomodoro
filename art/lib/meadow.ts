import { type RGB, clamp, mix } from "./color";
import { type Rng, vnoise } from "./noise";
import type { Board } from "./oil";

/** Grass and flowers, stroke by stroke. Everything is painted with the same strokes in every light. */
export type Light = (c: RGB, lit?: number) => RGB;
const vary = (c: RGB, r: Rng, k: number): RGB => { const v = (r() - 0.5) * k; return [c[0] + v, c[1] + v, c[2] + v * 0.7]; };

export function blade(b: Board, r: Rng, x: number, y: number, h: number, bend: number, w: number, c: RGB, o: { a?: number; jit?: number } = {}) {
  b.stroke([x, y, x + bend * 0.12, y - h * 0.4, x + bend * 0.45, y - h * 0.75, x + bend, y - h], w, c, { a: o.a ?? 0.9, seed: (r() * 1e9) | 0, jit: o.jit ?? 8, dry: 0.3, taper: 0.5 });
}

/** A field of grass, from far to near. `dens` blades for each 1000 px². */
export function grass(b: Board, r: Rng, o: { x0: number; x1: number; y0: number; y1: number; dens: number; h: (y: number) => number; w: (y: number) => number; c: (x: number, y: number, lit: number) => RGB; skip?: (x: number, y: number) => boolean; lean?: number; seed?: number }) {
  const n = Math.round(((o.x1 - o.x0) * (o.y1 - o.y0) * o.dens) / 1000);
  const ys = Array.from({ length: n }, () => o.y0 + r() * (o.y1 - o.y0)).sort((p, q) => p - q);
  for (const y of ys) {
    const x = r.range(o.x0, o.x1), hh = o.h(y) * r.range(0.5, 1.35), w = o.w(y) * r.range(0.6, 1.3), sway = (vnoise(x * 0.006, y * 0.01, o.seed ?? 3) - 0.5) * 1.4 + (o.lean ?? 0.1) + (r() - 0.5) * 0.7;
    if (o.skip?.(x, y)) { r(); r(); continue; }
    const lit = clamp(vnoise(x * 0.012, y * 0.02, 8) * 0.8 + r() * 0.45 - 0.12);
    blade(b, r, x, y, hh, hh * sway, w, vary(o.c(x, y, lit), r, 16));
  }
}

const RED: RGB[] = [[196, 28, 24], [222, 44, 34], [164, 18, 20], [236, 78, 58]];
/** A poppy seen a little from the side. `s` is half its width. */
export function poppy(b: Board, r: Rng, x: number, y: number, s: number, light: Light, stem = 0) {
  const seed = () => (r() * 1e9) | 0, open = r.range(0.42, 0.72), tilt = r.range(-0.35, 0.35), c = r.pick(RED);
  if (stem) blade(b, r, x + r.range(-6, 6), y + stem, stem, r.range(-3, 3), Math.max(1, s * 0.14), light([74, 84, 44]));
  const at = (a: number, d: number): [number, number] => { const p = Math.cos(a) * s * d, q = Math.sin(a) * s * d * open; return [x + p - q * tilt, y + q + p * tilt]; };
  const dab = (ax: number, ay: number, bx: number, by: number, w: number, k: number, a = 0.94) => b.stroke([ax, ay, (ax + bx) / 2, (ay + by) / 2 - w * 0.1, bx, by], w, light([Math.min(255, c[0] * k), c[1] * k * k, c[2] * k * k], k), { a, seed: seed(), jit: s > 9 ? 12 : 7, dry: 0.3, taper: 0.35 });
  // a cup of loose dabs: dark inside and below, light where the petals turn to the sky
  const [lx, ly] = at(Math.PI, 0.8), [rx, ry] = at(0, 0.8);
  dab(lx, ly - s * 0.12, rx, ry - s * 0.12, s * 0.95, 0.62);
  if (s > 5) b.stroke([x - s * 0.25, y - s * 0.12, x + s * 0.28, y - s * 0.08], s * 0.4, light([44, 12, 18], 0.6), { a: 0.75, seed: seed(), dry: 0.4 });
  dab(lx - s * 0.1, ly + s * 0.1, x + s * 0.05, y + s * 0.32 * open, s * 0.74, r.range(0.85, 1.02));
  dab(x - s * 0.02, y + s * 0.3 * open, rx + s * 0.12, ry + s * 0.04, s * 0.7, r.range(0.95, 1.12));
  if (r() < 0.6) dab(lx + s * 0.1, ly - s * 0.42, x + s * r.range(0, 0.4), y - s * 0.55 * open, s * 0.42, 1.08, 0.85);
  if (s > 6) b.stroke([lx + s * 0.05, ly + s * 0.02, x - s * 0.1, y + s * 0.18], s * 0.2, light([248, 116, 92], 1.2), { a: 0.7, seed: seed(), dry: 0.8 });
}

/** A daisy; `open` squashes it when it is seen from the side. */
export function daisy(b: Board, r: Rng, x: number, y: number, s: number, light: Light, open = 0.9, turn = r() * 6.28) {
  const n = 15, seed = () => (r() * 1e9) | 0;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.283 + r.range(-0.08, 0.08), l = s * r.range(0.86, 1.08), up = Math.sin(a) < 0 ? 1 : 0.86;
    const px = Math.cos(a), py = Math.sin(a) * open;
    b.stroke([x + px * s * 0.2, y + py * s * 0.2, x + px * l * 0.65, y + py * l * 0.65, x + px * l, y + py * l + s * 0.05], s * 0.3, light(mix([214, 214, 204], [248, 246, 236], r()), up), { a: 0.95, seed: seed(), jit: s > 9 ? 10 : 5, dry: 0.12, taper: 0.3 });
  }
  b.stroke([x - s * 0.1, y, x + s * 0.1, y], s * 0.5, light([196, 138, 28]), { a: 1, seed: seed(), jit: 12, dry: 0 });
  b.stroke([x - s * 0.12, y - s * 0.08, x + s * 0.03, y - s * 0.1], s * 0.24, light([244, 200, 76], 1.1), { a: 0.9, seed: seed(), dry: 0.2 });
}

/** A tall thin plant with pale seeds or little flowers up its stem. */
export function spike(b: Board, r: Rng, x: number, y: number, h: number, c: RGB, light: Light, fat = 1) {
  const bend = r.range(-0.12, 0.12) * h;
  blade(b, r, x, y, h, bend, 1.6 * fat, light([84, 88, 52]));
  for (let t = 0.38; t < 1; t += 3.6 / h) {
    const k = (1 - t) * 1.1 + 0.25, px = x + bend * t * t, py = y - h * t, s = r.sign() * r.range(0.4, 1) * 5.5 * k * fat;
    b.stroke([px, py, px + s, py - 2.5 * fat], 3.2 * k * fat + 0.8, light(vary(c, r, 46)), { a: 0.85, seed: (r() * 1e9) | 0, dry: 0.4 });
  }
}

/** A bush or a branch full of leaves: dabs that catch the light at the upper left and go dark below. */
export function leaves(b: Board, r: Rng, x: number, y: number, rx: number, ry: number, n: number, s: number, dark: RGB, lit: RGB, light: Light, o: { way?: number; a?: number; from?: readonly [number, number] } = {}) {
  const [lx, ly] = o.from ?? [-0.55, -0.8];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (0.75 + 0.35 * vnoise(Math.cos(a) * 3 + x * 0.05, Math.sin(a) * 3 + y * 0.05, 71));
    const px = Math.cos(a) * d, py = Math.sin(a) * d;
    const k = clamp(0.36 + (px * lx + py * ly) * 0.42 + (r() - 0.5) * 0.55 + (i / n) * 0.2), z = s * r.range(0.55, 1.3), w = (o.way ?? 0.6) + (r() - 0.5) * 2.2;
    const X = x + px * rx, Y = y + py * ry;
    b.stroke([X - Math.cos(w) * z * 0.6, Y - Math.sin(w) * z * 0.6, X + Math.cos(w) * z * 0.6, Y + Math.sin(w) * z * 0.6], z * 0.62, light(vary(mix(dark, lit, k ** 1.4), r, 14), k), { a: o.a ?? 0.9, seed: (r() * 1e9) | 0, dry: 0.35, taper: 0.45, jit: 8 });
  }
}
/** A small flower of four or five petals. */
export function blossom(b: Board, r: Rng, x: number, y: number, s: number, c: RGB, light: Light, heart: RGB = [236, 226, 170]) {
  const n = 4 + Math.round(r()), t = r() * 6.28, q = r.range(0.55, 1);
  for (let i = 0; i < n; i++) {
    const a = t + (i / n) * 6.283, dx = Math.cos(a) * s, dy = Math.sin(a) * s * q, k = 0.8 + 0.35 * (dy < 0 ? 1 : 0) + (r() - 0.5) * 0.2;
    b.stroke([x + dx * 0.2, y + dy * 0.2, x + dx, y + dy], s * 0.78, light([Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)], k), { a: 0.94, seed: (r() * 1e9) | 0, dry: 0.15, taper: 0.3, jit: 8 });
  }
  if (s > 4) b.stroke([x - 0.5, y, x + 0.5, y], s * 0.42, light(heart, 1), { a: 0.9, seed: 3, dry: 0 });
}
/** Squared timber, old and dry: long strokes along the grain, with cracks. From a to b, `w` half wide. */
export function timber(b: Board, r: Rng, ax: number, ay: number, bx: number, by: number, w: number, dark: RGB, lit: RGB, light: Light, from = -1) {
  const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, at = (u: number, v: number) => [ax + dx * u - dy * v * w, ay + dy * u + dx * v * w];
  for (let v = -0.9; v <= 0.9; v += 0.2) b.stroke([...at(0, v), ...at(l / 2, v), ...at(l, v)], w * 0.32, light(mix(dark, lit, 0.32 + 0.2 * v * from), 0.4), { a: 1, dry: 0, taper: 0, jit: 6, seed: (v * 100) | 0 });
  const n = Math.round((l * w) / 95);
  for (let i = 0; i < n; i++) {
    const v = r.range(-0.94, 0.94), u = r.range(-0.08, 0.98) * l, L = r.range(60, 260), g = vnoise(v * 7, u * 0.004, 93), k = clamp(0.36 + v * from * 0.3 + (g - 0.5) * 0.9 + (r() - 0.5) * 0.26), wob = (vnoise(u * 0.01, v * 3, 94) - 0.5) * 0.12;
    b.stroke([...at(Math.max(0, u), v), ...at(Math.min(l, u + L / 2), v + wob), ...at(Math.min(l, u + L), v + wob * 0.6)], w * r.range(0.05, 0.17) + 1, light(vary(mix(dark, lit, k ** 1.3), r, 12), k), { a: 0.86, seed: (r() * 1e9) | 0, dry: 0.7, taper: 0.4, jit: 10 });
  }
  for (let i = 0; i < l / 60; i++) { const v = r.range(-0.8, 0.8), u = r() * l * 0.9; b.stroke([...at(u, v), ...at(u + r.range(20, 60), v + 0.02), ...at(u + r.range(70, 130), v)], r.range(1.2, 3), light([dark[0] * 0.5, dark[1] * 0.5, dark[2] * 0.5], 0.2), { a: 0.8, seed: i, dry: 0.4, taper: 0.5 }); }
}
/** A trunk or a branch: a bar of bark that bends. Points are [x, y, half width]. */
export function bark(b: Board, r: Rng, pts: readonly (readonly [number, number, number])[], dark: RGB, lit: RGB, light: Light, o: { from?: number; dens?: number } = {}) {
  const side = o.from ?? -1;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const at = (t: number, v: number) => {
    const f = clamp(t, 0, 0.9999) * (pts.length - 1), i = Math.floor(f), k = f - i, p = pts[i], q = pts[i + 1], w = p[2] + (q[2] - p[2]) * k;
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
    return [p[0] + dx * k - (dy / l) * v * w, p[1] + dy * k + (dx / l) * v * w, w] as const;
  };
  const wide = pts.reduce((m, p) => Math.max(m, p[2]), 0), n = Math.round((len * wide * 2 * (o.dens ?? 1)) / 90);
  for (let i = 0; i < n + 40; i++) {
    const first = i < 40, v = r.range(-1, 1), t = first ? 0.02 + (i / 40) * 0.92 : r(), [, , w] = at(t, 0), L = (first ? 0.05 : r.range(0.03, 0.09)) * Math.max(1, 260 / len);
    const p = [0, 0.5, 1].flatMap((u) => { const [x, y] = at(t + u * L, first ? 0 : v + Math.sin(t * 30 + v * 4) * 0.05); return [x, y]; });
    const rough = vnoise(t * len * 0.02, v * 2.5, 91), k = clamp(0.3 + v * side * 0.4 + (rough - 0.5) * 0.9 + (r() - 0.5) * 0.25);
    b.stroke(p, first ? w * 1.7 : Math.max(2, w * r.range(0.1, 0.32)), light(vary(first ? dark : mix(dark, lit, k ** 1.3), r, 12), k), { a: 0.92, seed: (r() * 1e9) | 0, dry: first ? 0 : 0.5, taper: first ? 0 : 0.3, jit: 12 });
  }
}
