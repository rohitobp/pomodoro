import { type RGB, bayer4, clamp, mix, shade, smooth } from "./color";
import { type Rng, fbm, hash2, rng, vnoise } from "./noise";
import { type Pt, Px } from "./px";
import { blade } from "./wild";

/**
 * Small things that make a painted place look lived in: joints between stones, cracks, moss, far houses, weeds.
 * They are laid over a picture that is already complete, and each one has a seed of its own, so adding one
 * never moves what was there before.
 */

/** Which pixels of a picture may be touched. */
export type Where = (x: number, y: number) => boolean;
const anywhere: Where = () => true;

/** A small picture written as rows of letters, one colour for each letter. Anything else is empty. */
export function letters(rows: string, colors: Readonly<Record<string, RGB>>): Px {
  const list = rows.split("|"), p = new Px(Math.max(...list.map((s) => s.length)), list.length);
  list.forEach((s, y) => [...s].forEach((ch, x) => { if (colors[ch]) p.set(x, y, colors[ch]); }));
  return p;
}
/** The shape of a picture as a shadow behind a lit window: darker paint and less light. */
export function silhouette(wall: { img: Px; emit?: Px }, shape: Px, x: number, y: number, k = 0.4) {
  shape.each((i, j, n) => {
    if (!shape.d[n + 3] || !wall.img.alpha(x + i, y + j)) return;
    const c = wall.img.get(x + i, y + j);
    wall.img.set(x + i, y + j, [c[0] * k, c[1] * k * 0.94, c[2] * k * 0.94]);
    if (wall.emit?.inside(x + i, y + j)) wall.emit.d[((y + j) * wall.emit.w + x + i) * 4 + 3] *= k;
  });
}

/** Tones half way between those of a ramp, for skies with finer steps. */
export const finer = (tones: readonly RGB[], n = 2): RGB[] => tones.flatMap((c, i) => (i === tones.length - 1 ? [c] : Array.from({ length: n }, (_, k) => mix(c, tones[i + 1], k / n))));

/** Recolours what is already painted. Null leaves a pixel as it is. */
export function etch(p: Px, x: number, y: number, w: number, h: number, f: (c: RGB, x: number, y: number) => RGB | null) {
  return p.rect(x, y, w, h, (a, b) => (p.alpha(a, b) ? f(p.get(a, b), a, b) : null));
}

/** Thin veils of cloud that lie along the sky. */
export function wisps(p: Px, c: RGB, o: { seed: number; top: number; bottom: number; k?: number; sx?: number; sy?: number; cover?: number; lean?: number }) {
  const { sx = 90, sy = 3.2, cover = 0.42, k = 0.4 } = o;
  return etch(p, 0, o.top, p.w, o.bottom - o.top, (a, x, y) => {
    const v = (y - o.top) / (o.bottom - o.top), line = y + x * (o.lean ?? 0);
    const n = fbm(x / sx, line / sy, 4, o.seed) * 0.7 + fbm(x / (sx * 0.24), line / (sy * 0.7), 3, o.seed + 9) * 0.3;
    const t = clamp((n - (1 - cover)) * 5) * smooth(0, 0.25, v) * smooth(1, 0.7, v);
    const q = Math.floor(t * 3 + bayer4(x, y) * 0.9) / 3;
    return q > 0 ? mix(a, c, q * k) : null;
  });
}

/** Courses of cut stone over a wall: joints, a lit edge on each stone and some stones of another tone. */
export function courses(p: Px, x: number, y: number, w: number, h: number, o: { bw?: number; bh?: number; seed: number; dark: RGB; light: RGB; k?: number; worn?: number; where?: Where }) {
  const { bw = 7, bh = 4, k = 0.4, where = anywhere } = o;
  return etch(p, x, y, w, h, (c, a, b) => {
    if (!where(a, b)) return null;
    const row = Math.floor((b - y) / bh), v = (b - y) % bh, off = (row % 2) * (bw >> 1) + Math.floor(hash2(row, 3, o.seed) * 3), u = (((a - x + off) % bw) + bw) % bw, col = Math.floor((a - x + off) / bw);
    // part of the joints have gone under the dirt
    const gone = vnoise(a / 6, b / 5, o.seed + 5) < (o.worn ?? 0.3), id = hash2(col, row, o.seed);
    if (v === bh - 1 || u === bw - 1) return gone ? null : mix(c, o.dark, k);
    const t = (id - 0.5) * 0.5 + (v === 0 && !gone ? 0.32 : 0) + (u === 0 && !gone ? 0.16 : 0);
    return t > 0 ? mix(c, o.light, t * k * 1.1) : mix(c, o.dark, -t * k * 1.1);
  });
}

/** A crack that wanders, with light on its lower lip. */
export function crack(p: Px, r: Rng, x: number, y: number, n: number, a: number, dark: RGB, light?: RGB, o: { where?: Where; k?: number; fork?: number } = {}) {
  const where = o.where ?? anywhere;
  for (let i = 0; i < n; i++) {
    const X = Math.round(x), Y = Math.round(y);
    if (!where(X, Y) || !p.alpha(X, Y)) return p;
    p.set(X, Y, mix(p.get(X, Y), dark, o.k ?? 0.8));
    if (light && p.alpha(X + 1, Y + 1) && where(X + 1, Y + 1) && i % 3) p.set(X + 1, Y + 1, mix(p.get(X + 1, Y + 1), light, 0.45));
    a += r.range(-0.7, 0.7);
    x += Math.cos(a); y += Math.sin(a);
    if (r() < (o.fork ?? 0.05)) crack(p, r, x, y, Math.floor((n - i) * 0.6), a + r.sign() * 0.9, dark, light, { ...o, fork: 0 });
  }
  return p;
}

/** Moss on whatever looks up, and lichen in patches. `least` = how much of the stone stays bare, 0..1 */
export function moss(p: Px, x: number, y: number, w: number, h: number, tones: readonly RGB[], o: { seed: number; least?: number; deep?: number; where?: Where }) {
  const { deep = 4, least = 0.45, where = anywhere } = o, from = p.clone();
  return etch(p, x, y, w, h, (c, a, b) => {
    if (!where(a, b)) return null;
    let up = 0;
    while (up < deep && from.alpha(a, b - up - 1) && where(a, b - up - 1)) up++;
    const n = fbm(a / 7, b / 5, 3, o.seed), t = n - least - (up / deep) * 0.24;
    if (t <= 0 || t * 9 < bayer4(a, b)) return null;
    return mix(c, shade(tones, clamp(0.85 - up / deep + (hash2(a, b, o.seed) - 0.5) * 0.6), a, b, 0.4), 0.8);
  });
}
export function lichen(p: Px, x: number, y: number, w: number, h: number, c: RGB, o: { seed: number; cover?: number; k?: number; size?: number; where?: Where }) {
  const { cover = 0.34, k = 0.45, size = 6, where = anywhere } = o;
  return etch(p, x, y, w, h, (a, X, Y) => {
    const t = fbm(X / size, Y / (size * 0.8), 3, o.seed) - (1 - cover);
    return where(X, Y) && t > 0 && t * 14 > bayer4(X, Y) ? mix(a, c, k * (0.6 + 0.6 * hash2(X, Y, o.seed))) : null;
  });
}

/** Fir from far away: `h` rows, lit from the left. */
export function fir(p: Px, x: number, base: number, h: number, tones: readonly RGB[], seed = 0) {
  for (let j = 0; j < h; j++) {
    const u = j / h, tier = ((h - j) * 0.36) % 1, half = Math.max(0, (1 - u) * h * 0.3 * (0.62 + 0.55 * (1 - tier)));
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      const t = 0.5 - (i / (half + 0.8)) * 0.4 + (hash2(x + i, j, seed) - 0.5) * 0.34 - (tier > 0.7 ? 0.2 : 0);
      p.set(x + i, base - 1 - j, shade(tones, clamp(t), x + i, j, 0.3));
    }
  }
  return p;
}
/** Round tree from far away. `r` = half its width. */
export function roundTree(p: Px, x: number, base: number, r: number, tones: readonly RGB[], seed = 0) {
  p.rect(x, base - Math.ceil(r * 0.7), 1, Math.ceil(r * 0.7), tones[0]);
  p.ellipse(x + 0.5, base - r * 1.4, r, r * 1.05, (a, b) => {
    const u = (a - x) / r, v = (b - base + r * 1.4) / r;
    if (u * u + v * v > 0.6 && hash2(a, b, seed) < 0.3) return null;
    return shade(tones, clamp(0.5 - u * 0.3 - v * 0.34 + (hash2(a, b, seed + 1) - 0.5) * 0.4), a, b, 0.3);
  });
  return p;
}

/** A house as it looks from the other side of the valley. Tones: shadow, wall, lit wall, roof, lit roof. */
export function hut(p: Px, x: number, base: number, w: number, h: number, [dark, wall, sun, roof, lit]: readonly RGB[], o: { spire?: number; window?: RGB } = {}) {
  p.rect(x, base - h, w, h, (a) => (a - x < w * 0.6 ? sun : wall));
  const top = Math.ceil(w / 2);
  for (let j = 0; j < top; j++) p.rect(x - 1 + j, base - h - 1 - j, w + 2 - j * 2, 1, (a) => (a - x < w * 0.5 ? lit : roof));
  if (o.spire) for (let j = 0; j < o.spire; j++) { const half = Math.max(0, Math.round((1 - j / o.spire) * w * 0.5 - 0.5)); p.rect(x + (w >> 1) - half, base - h - top - j, half * 2 + 1, 1, (a) => (a <= x + (w >> 1) ? lit : roof)); }
  if (w > 3) p.rect(x + 1 + (w > 5 ? 1 : 0), base - 2, 1, 2, dark);
  if (o.window && w > 4) p.set(x + w - 2, base - h + 1, o.window);
  return p;
}

/** A tuft of grass, with ears of seed if `ears` is given. */
export function tuft(p: Px, r: Rng, x: number, y: number, h: number, tones: readonly RGB[], o: { n?: number; ears?: readonly RGB[]; lean?: number; t?: number } = {}) {
  const n = o.n ?? 6, lean = o.lean ?? 0;
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, l = h * r.range(0.55, 1) * (1 - 0.3 * Math.abs(u)), side = (u * 0.55 + lean) * l + r.range(-1, 1), t = clamp((o.t ?? 0.62) + r.range(-0.2, 0.2) - u * 0.12);
    blade(p, x + u * Math.min(3, h * 0.16), y, l, side, tones, t);
    if (o.ears && r.chance(0.5)) {
      const tx = Math.round(x + u * Math.min(3, h * 0.16) + side), ty = Math.round(y - l), m = Math.max(2, Math.round(h * 0.2));
      for (let j = 0; j < m; j++) { p.set(tx + Math.round((side / l) * -j * 0.5), ty + j - 1, o.ears[j < m / 2 ? 1 : 0]); if (m > 3 && j % 2) p.set(tx + 1 + Math.round((side / l) * -j * 0.5), ty + j - 1, o.ears[0]); }
    }
  }
  return p;
}
/** A small wild flower with its stem: a dot from far, five petals from near. */
export function bloom(p: Px, r: Rng, x: number, y: number, s: number, c: readonly RGB[], heart: RGB, stem?: { h: number; c: RGB }) {
  x = Math.round(x); y = Math.round(y);
  if (stem) { const b = r.range(-0.25, 0.25) * stem.h; for (let i = 0; i < stem.h; i++) p.set(Math.round(x + b * (i / stem.h) ** 2), y + i, stem.c); }
  if (s < 0.8) p.set(x, y, c[1]);
  else if (s < 1.5) p.set(x, y, c[1]).set(x + 1, y, c[0]);
  else {
    for (const [a, b, k] of [[0, -1, 1], [-1, 0, 1], [1, 0, 0], [0, 1, 0]] as const) p.set(x + a, y + b, c[k]);
    if (s > 2.2) for (const [a, b] of [[-1, -1], [1, -1]] as const) p.set(x + a, y + b, mix(c[0], c[1], 0.5));
    p.set(x, y, heart);
  }
  return p;
}
/** A stone lying in the grass. */
export function pebble(p: Px, x: number, y: number, w: number, h: number, tones: readonly RGB[], seed = 0) {
  return p.ellipse(x, y, w / 2, h / 2, (a, b) => {
    const u = (a + 0.5 - x) / (w / 2), v = (b + 0.5 - y) / (h / 2);
    return shade(tones, clamp(0.52 - u * 0.24 - v * 0.42 + (vnoise(a / 2.2, b / 2.2, seed) - 0.5) * 0.5), a, b, 0.3);
  });
}

/** A climbing plant along a line: a thin stem and leaves with light on them. */
export function creeper(p: Px, pts: readonly Pt[], tones: readonly RGB[], o: { seed: number; s?: number; dens?: number; wide?: number; where?: Where; hang?: number }) {
  const r = rng(o.seed), { s = 2, dens = 1, wide = 3, where = anywhere } = o;
  p.path(pts, (x, y) => (where(x, y) ? tones[0] : null));
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * dens);
    for (let k = 0; k < n; k++) {
      const u = r(), x = Math.round(ax + (bx - ax) * u + r.range(-wide, wide)), y = Math.round(ay + (by - ay) * u + r.range(-wide, wide) * 0.8 + (o.hang ?? 0) * r());
      if (!where(x, y)) continue;
      const t = clamp(r.range(0.25, 0.95));
      p.set(x, y, shade(tones, t, x, y, 0));
      if (s > 1) p.set(x + 1, y, shade(tones, t - 0.18, x, y, 0));
      if (s > 2) p.set(x, y + 1, shade(tones, t - 0.3, x, y, 0));
    }
  }
  return p;
}

/** Fronds that open from one point. */
export function fern(p: Px, r: Rng, x: number, y: number, s: number, tones: readonly RGB[], n = 7) {
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1 + r.range(-0.12, 0.12), len = s * r.range(0.75, 1.1), k = clamp(0.55 - u * 0.22 + r.range(-0.12, 0.12));
    for (let j = 0; j < len; j++) {
      const v = j / len, px = x + u * len * (0.35 * v + 0.6 * v * v), py = y - len * (0.95 * v - 0.5 * v * v * (0.4 + Math.abs(u)));
      p.set(px, py, shade(tones, k * 0.6, i, j, 0));
      const w = Math.round((1 - v) * s * 0.2 * smooth(0, 0.18, v));
      if (j % 2 === 0) for (let q = 1; q <= w; q++) { p.set(px - q, py + q * 0.5, shade(tones, k + 0.2 - q * 0.06, i, j, 0.3)); p.set(px + q, py + q * 0.5, shade(tones, k - q * 0.06, i, j, 0.3)); }
    }
  }
  return p;
}
/** A mushroom. `s` = half the width of its cap. */
export function toadstool(p: Px, x: number, y: number, s: number, cap: readonly RGB[], stem: readonly RGB[]) {
  const h = Math.round(s * 1.5), w = Math.max(1, Math.round(s * 0.5));
  p.rect(x - w / 2, y - h, w, h, (a) => stem[a <= x - w / 2 ? stem.length - 1 : 0]);
  p.ellipse(x, y - h, s, s * 0.78, (a, b) => (b > y - h + 0.2 ? null : shade(cap, clamp(0.62 - ((a - x) / s) * 0.34 - ((b - y + h) / s) * 0.4), a, b, 0.2)));
  return p.rect(x - s + 0.5, y - h, s * 2 - 1, 1, cap[0]);
}
/** A cobweb with its middle at (x, y): threads towards `ends` and rings between them. */
export function web(p: Px, x: number, y: number, ends: readonly Pt[], c: RGB, k = 0.5) {
  const f = (a: number, b: number) => mix(p.get(a, b), c, k);
  for (const [a, b] of ends) p.line(x, y, a, b, f);
  for (const u of [0.24, 0.42, 0.6, 0.8]) for (let i = 1; i < ends.length; i++) { const [a, b] = ends[i - 1], [d, e] = ends[i]; p.line(x + (a - x) * u, y + (b - y) * u, x + (d - x) * u, y + (e - y) * u, f); }
  return p;
}
