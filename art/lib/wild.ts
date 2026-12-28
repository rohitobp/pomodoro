import { type RGB, bayer4, clamp, mix, mul, shade, smooth } from "./color";
import { type Rng, cells, fbm, hash2, rng, vnoise } from "./noise";
import { type Pt, Px } from "./px";

/** Fields, flowers, trees and hills in pixels, each made of small marks laid one by one. */

/** One blade of grass, 1 px wide, dark at the foot and light at the tip. */
export function blade(p: Px, x: number, y: number, h: number, lean: number, tones: readonly RGB[], t: number) {
  for (let i = 0; i < h; i++) {
    const u = i / h;
    p.set(Math.round(x + lean * u * u), Math.round(y - i), shade(tones, clamp(t * (0.35 + 0.8 * u)), x, i, 0.4));
  }
  return p;
}

export type Field = {
  x0?: number; x1?: number;
  /** Row of the horizon for each column, and the last row */
  top: (x: number) => number; bottom: number;
  tones: readonly RGB[];
  seed: number;
  /** Height of the grass far away and near */
  far?: number; near?: number;
  dens?: number;
  /** 0..1, how much light falls there */
  lit?: (x: number, y: number) => number;
  wind?: number;
  skip?: (x: number, y: number) => boolean;
};
/** A field of grass from the horizon down. */
export function field(p: Px, o: Field) {
  const r = rng(o.seed), x0 = o.x0 ?? 0, x1 = o.x1 ?? p.w, far = o.far ?? 2, near = o.near ?? 16;
  let least = Infinity;
  for (let x = x0; x < x1; x++) { const t = Math.round(o.top(x)); least = Math.min(least, t); for (let y = t; y < Math.min(p.h, o.bottom); y++) p.set(x, y, shade(o.tones, 0.16 + 0.2 * (o.lit?.(x, y) ?? 0.5) + (vnoise(x / 9, y / 3, o.seed) - 0.5) * 0.16, x, y, 0.8)); }
  for (let y = Math.floor(least); y < o.bottom + near; y++) {
    const u = clamp((y - least) / (o.bottom - least)), h = far + (near - far) * u ** 1.3;
    const n = ((x1 - x0) / (1.5 + h * 0.34)) * (o.dens ?? 1);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0);
      if (y < o.top(x) || o.skip?.(x, y)) continue;
      const patch = fbm(x / (26 + 60 * u), y / (7 + 18 * u), 3, o.seed + 4), lit = o.lit?.(x, y) ?? 0.5;
      const t = clamp(0.1 + lit * 0.62 + (patch - 0.5) * 0.9 + (r() - 0.5) * 0.24);
      blade(p, x, y, h * r.range(0.55, 1.25), (o.wind ?? 0.25) * h * r.range(-0.4, 1.5), o.tones, t);
    }
  }
  return p;
}

export const REDS: readonly RGB[] = [[74, 8, 16], [128, 14, 22], [186, 24, 28], [226, 52, 40], [250, 106, 74]];
/** Poppy with `s` = half its width. Drawn from far (a mark) to near (petals). */
export function poppy(p: Px, r: Rng, x: number, y: number, s: number, tones: readonly RGB[] = REDS, stem?: { h: number; c: RGB }) {
  x = Math.round(x); y = Math.round(y);
  if (stem) { const b = r.range(-0.2, 0.2) * stem.h; for (let i = 0; i < stem.h; i++) p.set(Math.round(x + b * (i / stem.h) ** 2), y + i, stem.c); }
  if (s < 1.2) { p.set(x, y, tones[3]); if (s > 0.8) p.set(x + 1, y, tones[2]); return; }
  if (s < 2.2) { p.rect(x - 1, y - 1, 3, 2, tones[2]); p.set(x - 1, y - 1, tones[4]); p.set(x, y - 1, tones[3]); p.set(x + 1, y, tones[1]); return; }
  const turn = r.range(-0.3, 0.3), open = r.range(0.62, 0.85);
  // back petals, then the dark heart, then the ones in front
  const petal = (dx: number, dy: number, rx: number, ry: number, k: number) =>
    p.ellipse(x + dx * s, y + dy * s * open, rx * s, ry * s * open, (a, b) => { const u = (a - x - dx * s) / (rx * s), v = (b - y - dy * s * open) / (ry * s * open); return shade(tones, k - v * 0.22 - u * 0.16 + (hash2(a, b, 5) - 0.5) * 0.1, a, b, 0.3); });
  petal(-0.45 + turn, -0.4, 0.62, 0.62, 0.62); petal(0.45 + turn, -0.42, 0.6, 0.6, 0.5);
  p.ellipse(x + turn * s, y - s * 0.12, Math.max(1, s * 0.3), Math.max(0.8, s * 0.24), [24, 12, 22]);
  petal(-0.05 + turn * 0.4, 0.34, 0.78, 0.5, 0.74);
  p.set(Math.round(x + turn * s), Math.round(y - s * 0.2), [96, 92, 60]);
}

/** Daisy; `s` = half its width, `open` below 1 = seen from the side. */
export function daisy(p: Px, r: Rng, x: number, y: number, s: number, white: readonly RGB[], gold: readonly RGB[], open = 1, turn = r() * 6.28) {
  if (s < 1.3) { p.set(x, y, white[3]); if (s > 0.9) { p.set(x + 1, y, white[2]); p.set(x, y + 1, white[1]); } return; }
  if (s < 2.4) { x = Math.round(x); y = Math.round(y); for (const [a, b, k] of [[0, -1, 3], [-1, 0, 3], [1, 0, 2], [0, 1, 1]] as const) p.set(x + a, y + b, white[k]); p.set(x, y, gold[1]); return; }
  const n = s < 4 ? 7 : s < 6 ? 9 : s < 8 ? 11 : 13, R = s + 0.8;
  const at = (a: number, d: number): Pt => { const u = Math.cos(a) * d, v = Math.sin(a) * d * open; return [x + u, y + v]; };
  // a dark line under it lifts it off the grass
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.283 + r.range(-0.08, 0.08), l = R * r.range(0.86, 1.06), [ex, ey] = at(a, l), [bx, by] = at(a, s * 0.26);
    const k = clamp(0.72 - Math.cos(a - 0.9) * 0.3 + r.range(-0.08, 0.08)), w = Math.max(1, (s * 6.283) / n * 0.5);
    p.taper([[bx, by], [(bx + ex) / 2, (by + ey) / 2], [ex, ey]], 1, w, (q, v) => shade(white, k - 0.18 * (1 - clamp(Math.hypot(q - x, (v - y) / open) / R)), q, v, 0.3));
    if (s > 4) p.line(bx, by, bx + (ex - bx) * 0.65, by + (ey - by) * 0.65, white[Math.max(0, Math.round(k * 3) - 1)]);
  }
  const c = s * 0.32;
  p.ellipse(x, y, c, c * open, (q, v) => shade(gold, 0.6 - (q - x + v - y) / c * 0.3 + (hash2(q, v, 3) - 0.5) * 0.2, q, v, 0.3));
}

/** Clumps of leaves. `at` = [x, y, r] of each clump; `s` = size of a leaf in pixels. */
export function leaves(p: Px, clumps: readonly (readonly [number, number, number])[], tones: readonly RGB[], o: { seed: number; s?: number; lx?: number; ly?: number; dens?: number; flat?: number; gap?: number }) {
  const r = rng(o.seed), s = o.s ?? 3, lx = o.lx ?? -0.5, ly = o.ly ?? -0.8;
  const order = [...clumps].sort((a, b) => b[1] - a[1]);
  for (const [cx, cy, R] of order) {
    const n = Math.round(((R * R) / (s * s)) * 3.4 * (o.dens ?? 1));
    for (let i = 0; i < n; i++) {
      const u = i / n, a = r() * 6.283, d = R * Math.sqrt(r()) * (1.06 - 0.3 * u);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d * (o.flat ?? 0.72);
      if (vnoise((cx + dx) / 7, (cy + dy) / 7, o.seed + 9) < (o.gap ?? 0.22)) continue;
      // dark leaves first and deep down, light ones last and on the side of the light
      const t = clamp(0.04 + 0.52 * u + ((dx * lx + dy * ly) / R) * 0.42 + r.range(-0.12, 0.12));
      leaf(p, cx + dx + (lx * u * R) / 9, cy + dy + (ly * u * R) / 9, s * r.range(0.7, 1.25), r() * 6.283, shade(tones, t, i, 0, 0.5), t > 0.55 ? shade(tones, t + 0.2, i, 1, 0) : undefined);
    }
  }
  return p;
}
function leaf(p: Px, x: number, y: number, s: number, a: number, c: RGB, hi?: RGB) {
  const dx = Math.cos(a) * s * 0.5, dy = Math.sin(a) * s * 0.42;
  p.taper([[x - dx, y - dy], [x, y], [x + dx, y + dy]], Math.max(1, s * 0.75), 1, c);
  if (hi && s > 2) p.set(Math.floor(x - dx * 0.5), Math.floor(y - dy * 0.5) - 1, hi);
}

/** Trunk or branch with bark. Knots are [x, y, width]. */
export function trunk(p: Px, k: readonly (readonly [number, number, number])[], tones: readonly RGB[], o: { seed: number; lx?: number; ly?: number; rough?: number; mid?: number }) {
  const lx = o.lx ?? -0.8, ly = o.ly ?? -0.6;
  for (let i = 1; i < k.length; i++) {
    const [ax, ay, aw] = k[i - 1], [bx, by, bw] = k[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 1.4), a = Math.atan2(by - ay, bx - ax);
    for (let j = 0; j <= n; j++) {
      const u = j / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u, w = aw + (bw - aw) * u;
      const wob = (vnoise(x / 9, y / 9, o.seed) - 0.5) * (o.rough ?? 0.22) * w, R = w / 2;
      for (let q = -Math.ceil(R + 2); q <= R + 2; q++) {
        const e = q - wob;
        if (Math.abs(e) > R) continue;
        const X = Math.round(x - Math.sin(a) * q), Y = Math.round(y + Math.cos(a) * q), s = e / R;
        // the bark runs along the wood
        const along = Math.cos(a) * X + Math.sin(a) * Y, bark = fbm(q / Math.max(1.6, w / 11) + 40, along / 13, 3, o.seed + 3);
        const side = (-Math.sin(a) * lx + Math.cos(a) * ly) * s;
        const crack = Math.abs(bark - 0.5) < 0.035 && w > 9 ? 0.3 : 0;
        p.set(X, Y, shade(tones, clamp((o.mid ?? 0.4) + side * 0.42 + (bark - 0.5) * 0.9 - crack), X, Y, 0.35));
      }
    }
  }
  return p;
}

/** A line of hills or far trees. */
export function ridge(p: Px, top: (x: number) => number, bottom: number, f: (x: number, y: number, d: number) => RGB) {
  for (let x = 0; x < p.w; x++) { const t = Math.round(top(x)); for (let y = Math.max(0, t); y < Math.min(bottom, p.h); y++) p.set(x, y, f(x, y, y - t)); }
  return p;
}
/** Skyline of a far wood. */
export const treeline = (seed: number, base: number, high: number, w = 5) => (x: number) => {
  const [d, , id] = cells(x / w, 0.5, seed, 0.9);
  return base - high * (0.35 + 0.65 * id) * Math.sqrt(clamp(1 - (d * 1.15) ** 2)) - fbm(x / 40, 1, 2, seed + 2) * high * 0.8 + (hash2(x, 0, seed) > 0.6 ? 1 : 0);
};

/** Bank of mist that repeats sideways, dithered away at its edges. */
export function mistBank(w: number, h: number, c: RGB, seed: number, o: { cover?: number; steps?: number } = {}) {
  const p = new Px(w, h), per = Math.max(2, Math.round(w / 110)), n = o.steps ?? 4;
  return p.each((x, y, i) => {
    const v = clamp((fbm((x / w) * per, y / (h * 0.42), 4, seed, per) - (o.cover ?? 0.42)) * 3.2) * smooth(0, 0.4, y / h) * smooth(1, 0.55, y / h);
    const q = Math.floor(v * n + bayer4(x, y)) / n;
    if (q <= 0) return;
    p.d[i] = c[0]; p.d[i + 1] = c[1]; p.d[i + 2] = c[2]; p.d[i + 3] = Math.min(255, q * 200);
  });
}

/** The same picture in another light. */
export const relit = (p: Px, f: (c: RGB, x: number, y: number) => RGB) => p.clone().map(f);
export { mix, mul };
