import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, shade, smooth } from "../lib/color";
import { bigText, text, textWidth } from "../lib/font";
import { cells, fbm, hash2, rng } from "../lib/noise";
import { addNumerals, smallWord } from "../lib/numerals";
import { type Pt, Px, glow } from "../lib/px";
import { type Light, Relief, type V3 } from "../lib/relief";
import type { Quality } from "../lib/rt";

/** A koi pond seen from above. Lotus flowers open while you work; paper lanterns float by on breaks. */
export const W = 800;
export const H = 520;
const TAU = Math.PI * 2;

/** How far a point is inside the water: 0 at the bank, growing towards the middle. */
export function water(x: number, y: number): number {
  const wob = (fbm(x / 60, y / 60, 3, 5) - 0.5) * 46;
  const left = x - (150 + 34 * Math.sin(y / 74 + 0.6) - 46 * smooth(330, 500, y) + 26 * smooth(120, 0, y));
  const right = 676 + 26 * Math.sin(y / 66 + 2.1) - 40 * smooth(170, 0, y) + 24 * smooth(330, 520, y) - x;
  return Math.min(left, right) + wob;
}

const SUN: Light[] = [
  { color: hex("#fff3d6"), power: 1.55, dir: [-0.5, -0.58, 0.64], wrap: 0.06, shadow: 0.9 },
];
const LIT = { sky: hex("#9fc4d8"), ground: hex("#5a7a68"), ambient: 0.5, exposure: 1.12, ao: 1.1, outline: 0.4, size: 7 };

const PEBBLES = ramp("#4d6f70", "#5f7f78", "#7a8f80", "#8a9a8a");

function pondFloor(): Px {
  const deep = ramp("#17414c", "#1d4f59", "#256069", "#2f737a", "#3b868a", "#4a9896");
  return new Px(W, H).rect(0, 0, W, H, (x, y) => {
    const d = water(x, y);
    const shore = smooth(110, 0, d);
    const beam = smooth(0.42, 0.72, fbm((x + y * 0.7) / 150, (y - x * 0.35) / 90, 3, 14));
    const t = 0.3 + beam * 0.34 + shore * 0.1 - smooth(30, 0, d) * 0.36 + (fbm(x / 22, y / 22, 3, 9) - 0.5) * 0.2;
    let c = shade(deep, clamp(t), x, y, 0.9);
    // pebbles show through where it is shallow
    const [d1, d2, id] = cells(x / 11, y / 9, 41);
    const near = clamp(shore * 1.1 + (fbm(x / 40, y / 40, 2, 31) - 0.5) * 0.7);
    if (near > 0.12) {
      const stone = mix(PEBBLES[Math.floor(id * 3.99)], c, 0.35);
      c = mix(c, d2 - d1 < 0.09 ? mul(c, 0.62) : mul(stone, 0.86 + (1 - d1) * 0.3), Math.round(near * 5) / 6);
    }
    return c;
  });
}

/** What lies at the bottom: rounded stones, weed, a branch, and coins that visitors have thrown in. */
function sunken(p: Px) {
  const r = rng(303), dark = hex("#123641");
  const free = (x: number, y: number, m: number) => water(x, y) > m;
  for (let i = 0, n = 0; i < 900 && n < 58; i++) {
    const x = r.range(150, 680), y = r.range(10, H - 10), rx = r.range(4, 15) * (r.chance(0.25) ? 1.5 : 1), ry = rx * r.range(0.6, 0.85);
    if (!free(x, y, 24)) continue;
    n++;
    const c = mix(r.pick(ramp("#47767a", "#5a8a86", "#6a9288", "#3d6a72")), p.get(Math.round(x), Math.round(y)), 0.35);
    p.ellipse(x + 2, y + 3, rx, ry, dark, 0.5).ellipse(x, y, rx, ry, (a, b) => mul(c, 0.72 + 0.5 * clamp(0.6 - ((a - x) / rx) * 0.3 - ((b - y) / ry) * 0.45) + (hash2(a >> 1, b >> 1, 5) - 0.5) * 0.1));
  }
  // weed that grows in tufts and leans with the current
  for (let i = 0, n = 0; i < 400 && n < 24; i++) {
    const x = r.range(180, 660), y = r.range(20, H - 10);
    if (!free(x, y, 34)) continue;
    n++;
    for (let k = 0; k < 11; k++) {
      const a = r.range(0, TAU), l = r.range(7, 19), c = r.pick(ramp("#2f7a5c", "#3f8f66", "#58a872", "#276a58"));
      p.taper([[x, y], [x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l + 4, y + Math.sin(a) * l * 0.8 + 3]], 2, 1, c);
    }
  }
  p.taper([[470, 402], [506, 388], [548, 392], [574, 380]], 7, 3, (x, y) => mul(hex("#4a5a4c"), 0.8 + hash2(x >> 2, y, 3) * 0.4)).taper([[512, 389], [526, 372], [534, 360]], 4, 1, hex("#4a5a4c"));
  for (let i = 0; i < 26; i++) { const x = r.range(330, 520), y = r.range(70, 330); if (free(x, y, 40)) p.rect(x, y, 3, 2, hex("#8a7a48")).set(x, y, hex("#e8d48a")).set(x + 1, y, hex("#c8a850")); }
}

/** Net of bright lines that sunlight draws on the bottom. Wraps sideways. */
function caustics(seed: number, k: number): Px {
  const w = 640;
  const p = new Px(w, H);
  return p.each((x, y) => {
    const f = (s: number, sx: number, sy: number) => {
      const per = Math.round(w / sx);
      return 1 - Math.abs(fbm((x / w) * per, y / sy, 2, s, per) * 2 - 1) * 2.6;
    };
    const v = Math.max(0, f(seed, 40, 34)) ** 5 + 0.6 * Math.max(0, f(seed + 3, 25, 22)) ** 6;
    const q = Math.floor(v * k * 5 + bayer4(x, y) * 0.9) / 5;
    if (q > 0) p.set(x, y, [70 * Math.min(1.2, q), 100 * Math.min(1.2, q), 84 * Math.min(1.2, q)]);
  });
}

function boulder(R: Relief, cx: number, cy: number, rx: number, ry: number, h: number, seed: number, moss = 0.45) {
  const tones = ramp("#6d6f78", "#7d8088", "#8f9298", "#a3a5a6");
  const f = (x: number, y: number) => {
    const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
    const e = 1 + (fbm(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, 3, seed) - 0.5) * 0.46;
    const d = Math.hypot((x - cx) / (rx * e), (y - cy) / (ry * e));
    if (d > 1) return undefined;
    return h * Math.pow(1 - d ** 2.6, 0.62) + fbm(x / 9, y / 9, 3, seed + 3) * h * 0.24 + fbm(x / 3, y / 3, 2, seed + 4) * 1.4;
  };
  R.field(Math.floor(cx - rx * 1.3), Math.floor(cy - ry * 1.3), Math.ceil(rx * 2.6), Math.ceil(ry * 2.6), f, {
    c: (x, y) => {
      const m = fbm(x / 13, y / 13, 3, seed + 11) + (cy - y) / (ry * 7);
      // where the water reaches it, the stone is dark and wet
      const wet = 1 - 0.34 * smooth(-1, 9, water(x, y));
      if (m > 1 - moss) return mul(ramp("#4f7d3a", "#639345", "#7aa652")[Math.floor(hash2(x >> 1, y >> 1, seed) * 2.99)], (0.85 + hash2(x, y, seed) * 0.3) * (m < 1.012 - moss ? 0.72 : 1) * wet);
      const [near, , id] = cells(x / 7.5, y / 7.5, seed + 31), crust = near + (hash2(x, y, seed + 6) - 0.5) * 0.16;
      if (id > 0.76 && crust < 0.34) return mul(id > 0.9 ? hex("#c8a868") : hex("#bcc4a6"), (crust > 0.24 ? 1.06 : crust < 0.1 ? 0.8 : 0.92) * wet);
      const split = Math.abs(fbm(x / 15, y / 12, 3, seed + 21) - 0.5);
      return mul(tones[Math.floor(fbm(x / 10, y / 10, 3, seed + 5) * 3.99)], (0.9 + hash2(x, y, seed + 1) * 0.18) * (split < 0.007 ? 0.5 : split < 0.016 ? 1.14 : 1) * wet);
    },
    z: 2, spec: 0.1, gloss: 6,
  });
}

/** One leaf seen from above, folded along its middle vein. */
function leaf(R: Relief, x: number, y: number, a: number, len: number, wid: number, z: number, c: RGB, o: { edge?: RGB; droop?: number } = {}) {
  const id = R.newId();
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const B = Math.ceil(len + 2);
  for (let j = -B; j <= B; j++)
    for (let i = -B; i <= B; i++) {
      const u = (i * ca + j * sa) / len;
      if (u < 0 || u > 1) continue;
      const v = -i * sa + j * ca;
      const hw = wid * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85);
      if (Math.abs(v) > hw) continue;
      const k = v / hw;
      const vein = Math.abs(v) < 0.7 ? 1.32 : Math.abs(((u * len - Math.abs(v) * 0.9) % 5) - 2) < 0.5 ? 0.88 : 1;
      const tilt = k > 0 ? 0.42 : -0.42;
      const n: V3 = [-sa * tilt + ca * u * (o.droop ?? 0.5), ca * tilt + sa * u * (o.droop ?? 0.5), 0.85];
      const l = Math.hypot(...n);
      const col = o.edge && Math.abs(k) > 0.74 ? o.edge : mul(c, vein * (0.94 + hash2(x + i, y + j, 3) * 0.1));
      R.dot(x + i, y + j, n[0] / l, n[1] / l, n[2] / l, z + (1 - Math.abs(k)) * 2 - u * u * len * 0.24, { c: col, spec: 0.2, gloss: 9 }, id);
    }
}

function hosta(R: Relief, x: number, y: number, size: number, seed: number, tones: RGB[], edge?: RGB) {
  const r = rng(seed);
  for (let ring = 3; ring >= 0; ring--) {
    const n = 4 + ring * 3;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + ring * 0.7 + r.range(-0.2, 0.2);
      const l = size * (0.42 + ring * 0.2) * r.range(0.85, 1.1);
      leaf(R, x + Math.cos(a) * ring * 2, y + Math.sin(a) * ring * 2, a, l, l * 0.31, 40 + (3 - ring) * 7 + r() * 3, r.pick(tones), { edge });
    }
  }
}

function fern(R: Relief, x: number, y: number, size: number, seed: number, tones: RGB[]) {
  const r = rng(seed);
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * TAU + r.range(-0.15, 0.15);
    const bend = r.range(-0.5, 0.5);
    const c = r.pick(tones);
    const len = size * r.range(0.75, 1.1);
    for (let s = 3; s < len; s += 3) {
      const t = s / len;
      const aa = a + bend * t;
      const px = x + Math.cos(aa) * s;
      const py = y + Math.sin(aa) * s;
      const l = size * 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) + 1;
      for (const side of [-1, 1]) leaf(R, px, py, aa + side * 1.15, l, 1.5, 34 + r() * 4 - t * 8, c, { droop: 0.2 });
    }
  }
}

/** Flat stones in the water; the cat sits on the last one. */
const STEPS = [[230, 364, 22, 17], [283, 380, 23, 18], [342, 370, 32, 25]] as const;

function bank(): Relief {
  const R = new Relief(W, H);
  const moss = ramp("#4a7436", "#58863f", "#6a9a4a", "#7fae58");
  // ground outside the water
  R.field(0, 0, W, H, (x, y) => (water(x, y) > -7 ? undefined : 6 + fbm(x / 26, y / 26, 4, 3) * 26 + fbm(x / 4, y / 4, 2, 6) * 3.4), {
    c: (x, y) => { const v = fbm(x / 18, y / 18, 4, 8); return mul(moss[clamp(Math.floor(v * 5 - 0.6), 0, 3)], 0.84 + hash2(x, y, 2) * 0.32); }, z: 0,
  });
  // stones along the edge, following the shoreline
  const r = rng(44);
  const spots: [number, number, number][] = [];
  for (let y = -10; y < H + 14; y += 6) for (const side of [0, 1]) {
    let x = side ? W - 40 : 40;
    const dir = side ? -1 : 1;
    while (water(x, y) < 0 && x > 0 && x < W) x += dir;
    const s = r.range(11, 25);
    if (spots.some(([a, b, q]) => Math.hypot(a - x, b - y) < (q + s) * 0.74)) continue;
    spots.push([x, y, s]);
  }
  spots.sort((a, b) => b[2] - a[2]).forEach(([x, y, s], i) => boulder(R, x + r.range(-3, 3), y, s * r.range(1, 1.25), s * r.range(0.85, 1.05), s * 0.85, 100 + i, r.range(0.3, 0.6)));
  boulder(R, 172, 392, 42, 32, 32, 71, 0.38);
  boulder(R, 118, 356, 28, 23, 28, 72, 0.6);
  STEPS.forEach(([x, y, rx, ry], i) => boulder(R, x, y, rx, ry, 15, 81 + i, 0.3));
  boulder(R, 660, 130, 38, 31, 32, 73, 0.5);
  boulder(R, 700, 172, 24, 20, 24, 74, 0.6);
  boulder(R, 664, 450, 33, 26, 28, 75, 0.45);
  // planting
  const green = ramp("#3f7d3c", "#4e9146", "#63a552");
  const blue = ramp("#3b7a62", "#4a8f70", "#5fa582");
  hosta(R, 62, 92, 52, 1, green, hex("#dfe9a8"));
  hosta(R, 128, 34, 42, 2, blue);
  hosta(R, 24, 200, 46, 3, blue);
  fern(R, 78, 156, 40, 4, ramp("#5a9a3e", "#6fae48", "#86c054"));
  fern(R, 150, 80, 30, 14, ramp("#4f8f3c", "#62a344", "#78b64e"));
  fern(R, 40, 296, 50, 5, ramp("#4f8f3c", "#62a344", "#78b64e"));
  hosta(R, 52, 446, 54, 6, green, hex("#dfe9a8"));
  fern(R, 104, 500, 42, 7, ramp("#5a9a3e", "#6fae48", "#86c054"));
  hosta(R, 742, 60, 50, 8, blue);
  fern(R, 748, 236, 50, 9, ramp("#5a9a3e", "#6fae48", "#86c054"));
  hosta(R, 762, 330, 46, 10, green, hex("#dfe9a8"));
  fern(R, 716, 494, 46, 11, ramp("#4f8f3c", "#62a344", "#78b64e"));
  hosta(R, 780, 452, 44, 12, blue);
  // irises at the water's edge
  for (const [x, y, s] of [[176, 238, 21], [650, 296, 22], [150, 126, 23], [688, 392, 24]] as const) {
    const q = rng(s);
    for (let k = 0; k < 11; k++) leaf(R, x, y, q.range(0, TAU), q.range(16, 27), 1.9, 44 + q() * 8, q.pick(ramp("#4a8a4a", "#5c9e56", "#3f7a48")), { droop: 0.3 });
    for (let k = 0; k < 3; k++) { const a = q.range(0, TAU); const px = x + Math.cos(a) * 11; const py = y + Math.sin(a) * 11; for (let j = 0; j < 3; j++) leaf(R, px, py, a + (j * TAU) / 3, 7, 3, 60, hex("#7a5ad0")); R.ellipsoid(px, py, 1.6, 1.6, { c: hex("#ffe07a"), z: 66 }); }
  }
  // bamboo pipe that keeps the pond fed
  const bam = (x0: number, y0: number, x1: number, y1: number, r0: number, z: number) => R.tube([[x0, y0, r0], [x1, y1, r0]], { c: (_x, _y, u) => (u % 26 < 1.6 ? hex("#7d8a3c") : u % 26 < 3 ? hex("#d8dc8a") : hex("#a9b45a")), z, spec: 0.5, gloss: 10 });
  bam(96, 262, 206, 290, 5, 62);
  bam(120, 240, 118, 292, 3.6, 54);
  bam(74, 268, 74, 330, 4.4, 52);
  bam(86, 276, 84, 326, 4.4, 53);
  R.ellipsoid(207, 290.5, 2.6, 4.2, { c: hex("#2c3018"), z: 66, rz: 1 });
  visitors(R);
  strewn(R);
  return R;
}

/** The post that the raft is tied to. */
const POST = { x: 667, y: 191 };

/** What lies on the moss and on the stones, all of it small: grass, clover, pebbles, twigs, leaves, acorns, a snail. */
function strewn(R: Relief) {
  const r = rng(919);
  const z = (x: number, y: number) => R.z[Math.round(y) * W + Math.round(x)];
  const ground = (x: number, y: number, top = 33) => x > 4 && y > 4 && x < W - 5 && y < H - 5 && water(x, y) < -13 && z(x, y) < top && z(x, y) > 0;
  const each = (n: number, top: number, f: (x: number, y: number) => void) => { for (let i = 0, k = 0; i < n * 40 && k < n; i++) { const x = r.int(5, W - 6), y = r.int(5, H - 6); if (!ground(x, y, top)) continue; k++; f(x, y); } };
  // blades
  each(1500, 34, (x, y) => {
    const a = r.range(-2.5, -0.6), n = r.int(3, 6), c = r.pick(ramp("#86b452", "#9cc862", "#5f9242", "#74a84c")), id = R.newId(), q = z(x, y) + 1.5;
    for (let i = 0; i < n; i++) R.dot(x + Math.cos(a) * i, y + Math.sin(a) * i, -0.3, -0.35, 0.9, q + i * 0.5, { c: mul(c, 0.82 + (i / n) * 0.4), test: true }, id);
  });
  // clover in patches
  each(30, 32, (x, y) => {
    for (let i = 0, n = r.int(6, 15); i < n; i++) {
      const a = r.range(0, TAU), d = r.range(0, 11), cx = Math.round(x + Math.cos(a) * d), cy = Math.round(y + Math.sin(a) * d * 0.8);
      if (!ground(cx, cy, 38)) continue;
      const c = r.pick(ramp("#4c9a54", "#5cae5c", "#3f8a50")), q = z(cx, cy) + 2, id = R.newId();
      for (const [i2, j2, k] of [[0, -2, 1.16], [-1, -1, 1.1], [1, -1, 1], [-2, 0, 1.08], [-2, 1, 0.98], [-1, 1, 0.86], [2, 0, 0.98], [2, 1, 0.9], [1, 1, 0.84]] as const) R.dot(cx + i2, cy + j2, i2 * 0.1, j2 * 0.1, 1, q, { c: mul(c, k) }, id);
      R.dot(cx, cy, 0, 0, 1, q, { c: hex("#d2ecae") }, id);
    }
  });
  // pebbles that have rolled off the path
  each(85, 34, (x, y) => { for (let i = 0, n = r.int(1, 4); i < n; i++) { const a = x + r.range(-6, 6), b = y + r.range(-5, 5), s = r.range(1.3, 2.9); if (ground(a, b, 36)) R.ellipsoid(a, b, s, s * r.range(0.7, 0.95), { c: r.pick(ramp("#8d9098", "#a8a8a2", "#76797f", "#b8b09e")), z: z(a, b) }); } });
  each(34, 34, (x, y) => { const a = r.range(0, TAU), l = r.range(5, 12), q = z(x, y) + 1, b = a + r.range(-0.4, 0.4); R.tube([[x, y, 1], [x + Math.cos(a) * l, y + Math.sin(a) * l, 0.8]], { c: hex("#7a5a3c"), z: q, test: true }); if (l > 8) R.tube([[x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, 0.7], [x + Math.cos(b + 0.8) * l * 0.8, y + Math.sin(b + 0.8) * l * 0.8, 0.6]], { c: hex("#8a6848"), z: q, test: true }); });
  // maple leaves, most of them under the tree
  each(420, 60, (x, y) => {
    if (r() > (x > 560 && y < 260 ? 0.34 : 0.05)) return;
    const c = r.pick(ramp("#d8402c", "#e85a30", "#f29a44", "#c22f2c", "#c87a34")), q = z(x, y) + 1.5, id = R.newId(), up = r.sign();
    for (const [i, j, k] of [[0, 0, 1.2], [-1, 0, 1.05], [1, 0, 1], [0, -1, 1.1], [0, 1, 0.9], [-2, -1, 1.05], [2, -1, 0.95], [-2, 1, 0.9], [2, 1, 0.8], [0, -2, 1.1], [0, 2, 0.6], [0, 3, 0.5]] as const) R.dot(x + i, y + j * up, -0.1, -0.1, 1, q + 3, { c: mul(c, k), test: true }, id);
  });
  each(11, 33, (x, y) => { const q = z(x, y) + 1; R.ellipsoid(x, y, 2.6, 2.1, { c: hex("#b07a3c"), z: q, spec: 0.4 }); R.ellipsoid(x - 2, y - 0.6, 1.7, 2.1, { c: hex("#6a4a2a"), z: q + 1 }); });
  // a snail on the stone between the cat and the turtle, and one by the book
  for (const [x, y, d] of [[286, 374, 1], [676, 226, -1]] as const) {
    const q = z(x, y) + 2;
    R.tube([[x - 6 * d, y + 2.5, 1.2], [x, y + 3, 2], [x + 7 * d, y + 1.5, 1.6]], { c: hex("#c8b48a"), z: q });
    R.ellipsoid(x - 1 * d, y, 4.2, 3.9, { c: (a, b) => (Math.floor(Math.hypot(a + 0.5 - x + d, b + 0.5 - y) * 1.05 + Math.atan2(b - y, a - x) / TAU) % 2 ? hex("#8a5a3a") : hex("#d09a5c")), z: q + 2, spec: 0.5 });
    for (const j of [0, 2]) R.dot(x + 9 * d, y - 1 + j, 0, 0, 1, q + 3, { c: hex("#5a4a3a") }, R.newId());
  }
  // the post, with the rope wound around it and the end that lies on the moss
  const rope = (_x: number, _y: number, u: number) => mul(hex("#d8c08a"), Math.floor(u / 1.6) % 2 ? 1 : 0.72);
  R.tube([[POST.x - 1, POST.y, 1.2], [POST.x - 12, POST.y - 1.5, 1.2], [POST.x - 26, POST.y - 3, 1.2]], { c: rope, z: 72 });
  R.tube([[POST.x + 2, POST.y + 5, 1.1], [POST.x + 4, POST.y + 10, 1.1], [POST.x - 1, POST.y + 14, 1.1], [POST.x + 3, POST.y + 19, 1.1]], { c: rope, z: 40 });
  R.ellipsoid(POST.x, POST.y, 6.4, 6.2, { c: (x, y) => rope(x, y, Math.atan2(y - POST.y, x - POST.x) * 6), z: 74, rz: 3 });
  R.ellipsoid(POST.x, POST.y - 0.6, 4.6, 4.4, { c: (x, y) => mul(hex("#a87c50"), Math.floor(Math.hypot(x + 0.5 - POST.x, y + 1 - POST.y) * 1.1) % 2 ? 0.78 : 1.12), z: 78, rz: 1.4 });
}

/** The line where the water touches the stones: a bright one, broken, and a fainter one farther out. */
function waterline(bank: Px): Px {
  const p = new Px(W, H), near: [number, number, number][] = [];
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) near.push([i, j, Math.hypot(i, j)]);
  near.sort((a, b) => a[2] - b[2]);
  return p.each((x, y) => {
    if (bank.alpha(x, y) || water(x, y) > 46) return;
    const hit = near.find(([i, j]) => bank.alpha(x + i, y + j));
    if (!hit) return;
    const d = hit[2] + (fbm(x / 9, y / 9, 2, 71) - 0.5) * 2.4, gap = fbm(x / 7, y / 7, 2, 73);
    if (d < 1.9 && gap > 0.4) p.set(x, y, hex("#d8fbf0"), 0.62);
    else if (d > 4.4 && d < 5.4 && gap > 0.52) p.set(x, y, hex("#aee6de"), 0.34);
  });
}

/** Smaller things on the bottom: gravel, leaves that have sunk, shells, snails, pieces of an old bowl. */
function lost(p: Px) {
  const r = rng(717), dark = hex("#123641"), dim = (x: number, y: number, c: RGB, k: number) => { if (x >= 0 && y >= 0 && x < W && y < H) p.set(x, y, mix(p.get(x, y), c, k)); };
  const each = (n: number, m: number, f: (x: number, y: number) => void) => { for (let i = 0, k = 0; i < n * 20 && k < n; i++) { const x = r.int(150, 676), y = r.int(6, H - 8); if (water(x, y) < m) continue; k++; f(x, y); } };
  each(150, 30, (x, y) => { for (let i = 0, n = r.int(4, 13); i < n; i++) { const a = x + Math.round(r.range(-9, 9)), b = y + Math.round(r.range(-6, 6)), c = r.pick(ramp("#6f9c98", "#84aca2", "#557f84", "#a3b8a4")); dim(a, b, c, 0.5); dim(a + 1, b, c, 0.36); dim(a, b + 1, dark, 0.4); dim(a + 1, b + 1, dark, 0.4); } });
  each(44, 26, (x, y) => { const c = r.pick(ramp("#a8583a", "#8a6a3a", "#b0823e", "#7a4438")), a = r.range(0, TAU); for (let k = 0; k < 5; k++) { const b = a + k * 1.256; for (let l = 0; l < 4; l++) dim(Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l), c, l > 2 ? 0.34 : 0.5); } dim(x + 2, y + 4, dark, 0.4); });
  each(16, 30, (x, y) => { for (let j = 0; j < 4; j++) for (let i = -j - 1; i <= j + 1; i++) dim(x + i, y + j, (i + 9) % 2 ? hex("#d8d2bc") : hex("#9ab0a8"), 0.62); });
  each(18, 24, (x, y) => { p.ellipse(x + 1, y + 1, 2.4, 2, dark, 0.5).ellipse(x, y, 2.2, 1.9, hex("#54483a")); dim(x - 1, y - 1, hex("#b8a888"), 0.7); });
  // a broken bowl, white and blue
  for (const [x, y, pts] of [[356, 292, [[0, 0], [11, 2], [8, 9], [2, 7]]], [370, 300, [[0, 1], [6, 0], [7, 5], [1, 6]]], [350, 304, [[0, 0], [6, 2], [3, 6]]]] as const) {
    const at = pts.map(([a, b]) => [x + a, y + b] as Pt);
    p.poly(at.map(([a, b]) => [a + 2, b + 3] as Pt), dark).poly(at, (a, b) => mix((a + b * 2) % 7 < 2 ? hex("#3f6aa8") : hex("#d8e4e0"), p.get(a, b), 0.36));
  }
}

/** What the people of the house have left by the water, all of it seen from above. */
function visitors(R: Relief) {
  const put = (img: Px, cx: number, cy: number, z = 74) => R.stamp(img, Math.round(cx - img.w / 2), Math.round(cy - img.h / 2), { z });
  // oiled-paper umbrella
  const u = new Px(82, 82), red = ramp("#a82a2c", "#c8382f", "#de5238");
  u.each((x, y) => {
    const dx = x + 0.5 - 41, dy = y + 0.5 - 41, a = Math.atan2(dy, dx), k = (((a / TAU) * 22) % 1 + 1) % 1, d = Math.hypot(dx, dy) / (39 - 1.6 * Math.sin(k * Math.PI));
    if (d > 1) return;
    const lit = 1.02 - (dx * 0.5 + dy * 0.6) / 90 + (k < 0.5 ? 0.07 : -0.07);
    if (d < 0.09) return u.set(x, y, hex("#2a1c20"));
    if (d < 0.16) return u.set(x, y, hex("#e8c46a"));
    u.set(x, y, mul(d > 0.96 ? red[0] : (d > 0.56 && d < 0.76) ? hex("#f6ead2") : k < 0.09 ? red[0] : red[k < 0.5 ? 2 : 1], lit));
  });
  put(u, 116, 196, 92);
  // tea for two on the great stone
  const tray = new Px(50, 34);
  tray.round(0, 0, 50, 34, 4, (x, y) => mul(hex("#5a2a24"), y < 1 || x < 1 ? 1.6 : 1)).round(2, 2, 46, 30, 3, (_, y) => mul(hex("#8a3a2c"), 1.1 - y * 0.008));
  tray.ellipse(17, 16, 9, 9, hex("#2f4a4a")).ellipse(16.4, 15.4, 7.6, 7.6, hex("#4a7070")).ellipse(16, 15, 4, 4, hex("#6a9490")).ellipse(16, 15, 1.4, 1.4, hex("#d8c890")).rect(25, 14, 5, 3, hex("#3d5e5e")).path([[9, 10], [5, 16], [9, 22]], hex("#c8a060"), 2);
  for (const [x, y] of [[36, 9], [40, 21]] as const) tray.ellipse(x, y, 5, 5, hex("#e8e4d6")).ellipse(x, y, 3.8, 3.8, hex("#7a9a3a")).set(x - 2, y - 2, hex("#c8dc8a"));
  for (const [i, c] of ["#f2a0b8", "#fbf3e0", "#9ac078"].entries()) tray.ellipse(24 + i * 4, 27, 2.4, 2.4, hex(c));
  tray.rect(34, 27, 8, 1, hex("#d8b070"));
  put(tray, 172, 388, 96);
  // sandals, a straw hat and an open book on the moss
  for (const s of [0, 1]) { const z = new Px(11, 25).round(0, 0, 11, 25, 5, (x, y) => mul(hex("#d8b878"), (y % 3 ? 1 : 0.8) * (x < 2 ? 1.15 : 1))).line(5, 6, 1, 13, hex("#c8382f"), 2).line(5, 6, 9, 13, hex("#c8382f"), 2); put(z, 694 + s * 13, 268 + s * 3, 90); }
  const hat = new Px(42, 38);
  hat.ellipse(21, 19, 20, 18, (x, y) => mul(hex("#e2c07c"), (Math.floor(Math.hypot((x - 21) / 20, (y - 19) / 18) * 9) % 2 ? 0.9 : 1.05) - (x + y - 40) * 0.004)).ellipse(21, 18, 10, 9.4, hex("#2f5a8a")).ellipse(20.4, 17.2, 9, 8.2, (x, y) => mul(hex("#edd092"), 1.05 - (x + y - 37) * 0.012));
  put(hat, 712, 350, 92);
  const book = new Px(36, 26).round(0, 0, 36, 26, 2, hex("#3a6a8a")).rect(2, 1, 32, 23, hex("#f4ecd8")).rect(17, 1, 2, 23, hex("#c8bca0"));
  for (let y = 4; y < 21; y += 3) book.rect(4, y, 11, 1, hex("#a89c88")).rect(21, y, y < 12 ? 11 : 7, 1, hex("#a89c88"));
  put(book.rect(27, 13, 5, 6, hex("#e87a8a")), 692, 210, 92);
  // pail with a ladle, next to the pipe
  const pail = new Px(40, 30).ellipse(14, 15, 13, 13, hex("#8a5a34")).ellipse(14, 15, 11, 11, hex("#5a3a24")).ellipse(14, 15.6, 9.6, 9.6, hex("#4a8a96")).ellipse(11, 12, 3, 2, hex("#a8dce0"));
  for (let a = 0; a < 16; a++) pail.set(14 + Math.cos((a / 16) * TAU) * 12, 15 + Math.sin((a / 16) * TAU) * 12, hex("#c8945a"));
  put(pail.line(16, 14, 38, 5, hex("#d8b470"), 2).ellipse(14, 15, 4, 4, hex("#c89a5a")).ellipse(14, 15, 2.6, 2.6, hex("#6aa8b0")), 134, 322, 90);
  // a turtle in the sun on the first stepping stone
  const t = new Px(32, 26), skin = hex("#6a8a4a");
  for (const [x, y] of [[8, 5], [21, 4], [8, 20], [21, 21]] as const) t.ellipse(x, y, 4, 3, skin);
  t.ellipse(28, 12.5, 4, 3.2, skin).set(29, 11, hex("#1c2418")).set(29, 14, hex("#1c2418")).rect(0, 12, 4, 2, skin);
  t.ellipse(14.5, 12.5, 11, 9.4, hex("#3f4a2a")).ellipse(14, 12, 9.8, 8.2, (x, y) => { const [a, b] = cells(x / 5, y / 5, 9); return b - a < 0.16 ? hex("#4a5230") : mul(hex("#8a8a4a"), 1.12 - (x + y - 26) * 0.012); });
  put(t, 230, 362, 60);
  // small flowers and mushrooms in the moss
  const r = rng(77);
  for (let i = 0, n = 0; i < 3000 && n < 150; i++) {
    const x = r.int(6, W - 8), y = r.int(6, H - 8);
    if (water(x, y) > -22 || R.z[y * W + x] > 34) continue;
    n++;
    if (r.chance(0.12)) { R.ellipsoid(x, y, 4, 3.4, { c: (a, b) => (hash2(a, b, 3) > 0.86 ? hex("#fff4e0") : hex("#d8603a")), z: 60 }); continue; }
    const c = r.pick(ramp("#fffdf2", "#fffdf2", "#ffe07a", "#e8b8f0", "#ffb8c8"));
    for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) R.dot(x + a, y + b, 0, 0, 1, 60, { c }, R.newId());
    R.dot(x, y, 0, 0, 1, 61, { c: hex("#f0b43a") }, R.newId());
  }
}

/** Tiny leaves, petals and maple leaves that the wind has pushed against the banks. */
function flotsam(): { img: Px; shade: Px } {
  const img = new Px(W, H), shadeImg = new Px(W, H), r = rng(515);
  for (let i = 0; i < 5200; i++) {
    const x = r.int(120, 700), y = r.int(0, H - 3), d = water(x, y);
    if (d < 6 || d > 74 || fbm(x / 26, y / 26, 3, 91) < 0.56 + d * 0.0022) continue;
    const c = r.pick(ramp("#7ab84a", "#94cc5a", "#5fa044", "#a8d86a"));
    img.rect(x, y, 3, 2, c).set(x + 1, y, mul(c, 1.2)).set(x + 2, y + 1, mul(c, 0.75)); shadeImg.rect(x, y, 3, 2, hex("#0b2a34"));
  }
  const star = (x: number, y: number, c: RGB) => { img.rect(x - 2, y, 5, 1, c).rect(x, y - 2, 1, 5, c).set(x - 1, y - 1, c).set(x + 1, y - 1, c).set(x + 1, y + 1, mul(c, 0.8)).set(x - 1, y + 1, mul(c, 0.8)); shadeImg.rect(x - 2, y - 2, 5, 5, hex("#0b2a34")); };
  for (let i = 0, n = 0; i < 2000 && n < 64; i++) { const x = r.int(140, 690), y = r.int(4, H - 6), d = water(x, y); if (d < 8 || d > 100 || r() < d / 120) continue; n++; star(x, y, r.pick(ramp("#d8402c", "#e85a30", "#f29a44", "#c22f2c"))); }
  for (let i = 0, n = 0; i < 900 && n < 60; i++) { const x = r.int(180, 670), y = r.int(4, H - 6); if (water(x, y) < 14) continue; n++; const c = r.pick(ramp("#ffd0de", "#ffe6ee", "#f8a8c2")); img.rect(x, y, 2, 2, c).set(x + 2, y, c); shadeImg.rect(x, y, 3, 2, hex("#0b2a34")); }
  return { img, shade: shadeImg };
}

/** Raft of planks that carries the time and the hourglass. Its middle is at (x, y); a rope keeps it out of the way of the fish. */
export const RAFT = { x: 436, y: 160, w: 148, h: 64 };
function sign(): Px {
  const { w, h } = RAFT, p = new Px(w, h), wood = ramp("#6a4528", "#87592f", "#a8743e", "#c89252", "#e0b070");
  for (let i = 0; i < 5; i++) {
    const y = 2 + i * 12, x0 = [3, 0, 5, 1, 4][i], x1 = w - [2, 6, 0, 4, 3][i];
    // every plank from a tree of its own: tone, grain that bends around a knot, ends split by the water
    const tone = [1, 0.93, 1.05, 0.96, 1.02][i], kx = [96, 40, 118, 30, 74][i], ky = y + [6, 5, 7, 6, 6][i];
    p.round(x0, y, x1 - x0, 12, 2, (x, b) => {
      const v = b - y, far = Math.hypot((x - kx) / 2.4, b - ky);
      if (v === 11) return wood[0];
      if (v === 0) return mul(wood[4], tone);
      if (far < 3.4 && i !== 1) return mul(far < 1.2 ? wood[0] : Math.floor(far * 1.6) % 2 ? wood[1] : wood[2], tone);
      const line = fbm(x / 26 + i * 9, (b + i * 40 + Math.exp(-far / 3) * 4) / 1.5, 3, 8 + i) - 0.5, wet = Math.min(x - x0, x1 - 1 - x) < 3 ? 0.82 : 1;
      return mul(shade(wood, clamp(0.52 + line * 0.7 - v * 0.012), x, b, 0.35), tone * wet);
    });
    for (const [x, n] of [[x0, 7], [x1 - 9, 9]] as const) p.rect(x, y + 3 + (i % 3) * 2, n, 1, wood[0]);
    for (const x of [x0 + 5, x1 - 7]) p.rect(x, y + 5, 2, 2, hex("#3a2620")).set(x, y + 5, hex("#8a8078")).set(x + 1, y + 7, hex("#7a3c22"));
  }
  // two poles of bamboo across them, tied on every plank
  for (const x of [13, w - 19]) {
    for (let y = 0; y < h; y++) p.rect(x, y, 6, 1, (a) => mul(y % 21 === 9 ? hex("#8a9244") : y % 21 === 10 ? hex("#e6e49a") : hex("#b9c062"), [0.72, 1.1, 1.24, 1.02, 0.86, 0.6][a - x]));
    for (let i = 0; i < 5; i++) {
      const y = 5 + i * 12;
      for (let k = 0; k < 6; k++) p.rect(x - 1, y + k, 8, 1, (a) => mul(hex("#e0c892"), (a + k * (i % 2 ? 1 : -1) + 12) % 4 < 2 ? 1 : 0.66));
      p.rect(x + 2, y + 1, 2, 4, hex("#b0945e")).set(x + 7, y + 6, hex("#c8b07c")).set(x + 8, y + 7, hex("#c8b07c"));
    }
  }
  // the ring for the rope
  p.rect(w - 9, 40, 4, 4, hex("#5a5a62")).set(w - 9, 40, hex("#b0b0b8")).ellipse(w - 3.5, 42, 3, 3, hex("#8a8a94")).ellipse(w - 3.5, 42, 1.4, 1.4, hex("#4a3428"));
  // a leaf that has come aboard
  for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, -1], [2, -1], [-2, 1], [2, 1], [0, -2]] as const) p.set(25 + a, 57 + b, a + b < 0 ? hex("#f07838") : hex("#c8382c"));
  const r = rng(6);
  for (let i = 0; i < 60; i++) { const x = r.int(20, w - 24), y = r.chance(0.5) ? r.int(1, 5) : r.int(h - 8, h - 3); if (p.alpha(x, y) && fbm(x / 9, y / 9, 2, 5) > 0.5) p.rect(x, y, 2, 1, r.pick(ramp("#6a9a3e", "#86b452", "#4f7d3a"))); }
  return p.outline(hex("#2c2018"));
}

/** Seen from above, bill to the right: a drake, his partner, and their young. */
function duck(kind: 0 | 1 | 2): Px {
  const L = kind === 2 ? 15 : 34, w = kind === 2 ? 9 : 18, p = new Px(L, w), m = w / 2, k = L / 34;
  const [body, back, head, bill] = [["#e8a04a", "#3a5a8a", "#2f7a5a", "#e8583a"], ["#a89478", "#7a6850", "#94856e", "#5a5048"], ["#f2d470", "#c8a040", "#f6e08a", "#e88a3a"]][kind].map(hex);
  p.poly([[0, m - 1.5 * k], [8 * k, m - 6 * k], [8 * k, m + 6 * k], [0, m + 1.5 * k]], mul(back, 0.8));
  p.ellipse(14 * k, m, 10.5 * k, 7.6 * k, body).ellipse(12.5 * k, m, 9 * k, 5.4 * k, (x, y) => mul(back, Math.abs(y + 0.5 - m) < 1 ? 1.35 : (x + y) % 4 === 0 ? 0.82 : 1.05));
  if (kind === 0) p.poly([[8, m - 7], [15, m - 9], [16, m - 4]], hex("#f07a2a")).poly([[8, m + 7], [15, m + 9], [16, m + 4]], hex("#f07a2a")).ellipse(22, m, 3.4, 5.4, hex("#7a2f5a"));
  p.ellipse(26 * k, m, 5 * k, 4.4 * k, head).rect(30 * k, m - 1.4 * k, 4 * k, Math.max(2, 3 * k), bill);
  if (kind === 0) p.rect(20, m - 3, 9, 1, hex("#fff6e0")).rect(20, m + 2, 9, 1, hex("#fff6e0")).rect(20, m - 1, 9, 2, hex("#c8482a"));
  if (kind < 2) p.set(28, m - 4, hex("#14121a")).set(28, m + 3, hex("#14121a"));
  return p.outline(hex("#2a2420"));
}

/** Frog on a leaf, two moments of a breath. */
function frog(f: number): Px {
  const p = new Px(17, 16), c = hex("#8fd04a"), d = hex("#4f8f34");
  p.ellipse(3.4, 11, 3, 2.4, d).ellipse(13.6, 11, 3, 2.4, d).line(4, 12, 1, 15, d, 2).line(13, 12, 15, 15, d, 2).line(5, 5, 2, 3, d, 2).line(12, 5, 15, 3, d, 2);
  p.ellipse(8.5, 9, 4.6 + f * 0.5, 5.6, c).ellipse(8.5, 4.4, 4, 3.4, c).rect(8, 5, 1, 9, d).rect(4, 2, 3, 3, hex("#d8f08a")).rect(10, 2, 3, 3, hex("#d8f08a")).set(5, 3, hex("#14121a")).set(11, 3, hex("#14121a"));
  return p.outline(hex("#2a4a24"));
}

type Pad = readonly [x: number, y: number, r: number, notch: number];
export const PADS: readonly (readonly Pad[])[] = [
  [[236, 126, 27, 0.4], [282, 98, 21, 2.2], [262, 164, 18, 4.4], [306, 138, 14, 5.4], [220, 176, 12, 1.2], [326, 106, 10, 3.3]],
  [[556, 372, 28, 3.8], [604, 344, 22, 5.6], [598, 398, 18, 1.4], [534, 412, 15, 0.2], [636, 372, 13, 2.8], [566, 332, 11, 4.6]],
  [[262, 440, 23, 1.8], [304, 466, 18, 5.1], [226, 474, 17, 3.1], [286, 412, 12, 0.6], [330, 440, 9, 2.4]],
  [[562, 74, 23, 5.9], [600, 104, 17, 1.1], [530, 48, 15, 3.6], [578, 122, 11, 4.9], [610, 58, 12, 2]],
];
/** Lotus flowers: which patch they float with, and where. The runtime opens them in this order. */
export const LOTUS = [[1, 580, 372], [0, 258, 122], [3, 580, 92], [2, 280, 444], [1, 548, 398], [0, 296, 122], [3, 548, 64], [2, 246, 470]] as const;

function lilyPads(list: readonly Pad[]): { img: Px; shade: Px } {
  const R = new Relief(W, H);
  for (const [cx, cy, r, notch] of list) {
    const id = R.newId();
    const seed = Math.round(cx * 7 + cy);
    const hue = hash2(seed, 1);
    const tones = hue > 0.75 ? ramp("#8a9a44", "#a3b04e", "#6f8a3e") : hue > 0.35 ? ramp("#3f8a4a", "#4f9e54", "#347a44") : ramp("#4a9a6a", "#5cae78", "#3f8a60");
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const a = Math.atan2(dy, dx);
        const e = r * (1 + (fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + 4, 2, seed) - 0.5) * 0.12);
        const d = Math.hypot(dx, dy) / e;
        if (d > 1) continue;
        const da = Math.abs(((a - notch + Math.PI * 3) % TAU) - Math.PI);
        if (da < 0.2 * d && d > 0.12) continue;
        const veins = Math.abs(Math.sin(a * 6.5 + notch)) < 0.1 + 0.03 / Math.max(0.1, d) && d > 0.08;
        const rim = d > 0.9, forks = d > 0.52 && Math.abs(Math.sin(a * 13 + notch * 2 + Math.PI / 2)) < 0.13;
        const bite = fbm(x / 3, y / 3, 2, seed + 8) > 0.78;
        const c = bite ? hex("#7a6a34") : rim ? mul(tones[1], 1.18) : veins ? mul(tones[1], 1.2) : forks ? mul(tones[1], 1.08) : mul(tones[fbm(x / 7, y / 7, 2, seed) > 0.5 ? 0 : 2], 0.94 + d * 0.16);
        const s = rim ? 0.55 : 0.08 + Math.sin(a * 6.5 + notch) * 0.1;
        R.dot(x, y, -Math.cos(a) * s, -Math.sin(a) * s, 0.9, 20 + (rim ? 2 : 0) + hue * 4, { c, spec: 0.35, gloss: 14 }, id);
      }
    // a few drops of water
    for (let k = 0; k < r / 7; k++) { const a = hash2(seed, k + 4) * TAU; const q = r * 0.62 * hash2(seed, k + 9); const x = cx + Math.cos(a) * q; const y = cy + Math.sin(a) * q; R.dot(x, y, 0, 0, 1, 25, { c: hex("#d8fff0"), emit: 0.5 }, id); R.dot(x + 1, y + 1, 0, 0, 1, 25, { c: mul(tones[2], 0.6) }, id); }
  }
  const shadeImg = new Px(W, H);
  shadeImg.each((x, y) => { const i = y * W + x; if (R.a[i]) shadeImg.set(x, y, hex("#0b2a34")); });
  return { img: R.light(SUN, LIT).base, shade: shadeImg };
}

/** Lotus from above in five stages, from bud to open flower. */
function lotus(stage: number, tip: RGB, base: RGB): Px {
  const s = 51;
  const c = s / 2;
  const p = new Px(s, s);
  const petal = (a: number, len: number, wid: number, k: number) => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const q = new Px(s, s);
    q.each((x, y) => {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const u = (dx * ca + dy * sa) / len;
      const v = (-dx * sa + dy * ca) / wid;
      if (u < 0 || u > 1) return;
      const hw = Math.pow(Math.sin(Math.PI * Math.pow(u, 1.35)), 0.8) * 0.96 + (u < 0.4 ? 0.22 : 0);
      if (Math.abs(v) > hw) return;
      const line = Math.abs(v) < 0.16 ? 0.9 : 1;
      const lit = 1 + (-ca * 0.5 - sa * 0.6) * (v > 0 ? 0.02 : 0.1) + (v * (sa * 0.5 - ca * 0.6)) * 0.22;
      q.set(x, y, mul(mix(base, tip, clamp(Math.pow(u, 1.5) * 1.15)), k * line * lit));
    });
    // dark line between petals
    q.each((x, y, i) => { if (!q.d[i + 3] && p.alpha(x, y) && (q.alpha(x - 1, y) || q.alpha(x + 1, y) || q.alpha(x, y - 1) || q.alpha(x, y + 1))) p.set(x, y, mul(p.get(x, y), 0.72)); });
    p.blit(q, 0, 0);
  };
  const open = stage / 4;
  if (stage === 0) {
    for (let k = 0; k < 4; k++) petal((k / 4) * TAU + 0.5, 6.5, 4, 0.82);
    for (let k = 0; k < 3; k++) petal((k / 3) * TAU + 0.2, 4.6, 3.4, 1);
    return p.outline(hex("#3f6a44"));
  }
  const rings = [[9, 24, 5.6, 0.86], [8, 19, 5.2, 0.96], [7, 14, 4.6, 1.05], [5, 9, 3.8, 1.1]] as const;
  rings.forEach(([n, l, w, k], i) => { for (let j = 0; j < n; j++) petal((j / n) * TAU + i * 0.37 + 0.2, l * (0.38 + 0.62 * Math.pow(open, 0.8)) * (i < 2 && stage === 1 ? 0.7 : 1), w * (0.7 + 0.3 * open), k); });
  if (stage >= 3) {
    p.ellipse(c, c, 5, 5, (x, y) => (hash2(x, y, 3) > 0.4 ? hex("#ffd24a") : hex("#f0a83a"))).ellipse(c, c, 3, 3, hex("#c8c85a"));
    for (let k = 0; k < 6; k++) p.set(c + Math.cos((k / 6) * TAU) * 1.8, c + Math.sin((k / 6) * TAU) * 1.8, hex("#6a7a34"));
  } else if (stage === 2) p.ellipse(c, c, 2.4, 2.4, hex("#ffd24a"));
  return p;
}

/** Maple twig reaching over the water. Drawn in one piece and bent by the wind at runtime. */
function maple(): { img: Px; shade: Px } {
  const w = 300;
  const h = 170;
  const p = new Px(w, h);
  const sh = new Px(w, h);
  const r = rng(12);
  const star = (x: number, y: number, s: number, a: number, c: RGB) => {
    const pts: Pt[] = [];
    for (let k = 0; k < 7; k++) {
      const b = a + (k - 3) * 0.62;
      const l = s * [0.5, 0.78, 0.95, 1.1, 0.95, 0.78, 0.5][k];
      pts.push([x + Math.cos(b - 0.2) * s * 0.36, y + Math.sin(b - 0.2) * s * 0.36], [x + Math.cos(b) * l, y + Math.sin(b) * l]);
    }
    pts.push([x - Math.cos(a) * s * 0.3, y - Math.sin(a) * s * 0.3]);
    p.poly(pts.map(([q, v]) => [q + 1, v + 1] as Pt), mul(c, 0.55)).poly(pts, (i, j) => mul(c, Math.abs((i - x) * Math.sin(a) - (j - y) * Math.cos(a)) < 0.6 ? 1.25 : 0.95 + hash2(i, j, 3) * 0.12));
    sh.poly(pts, hex("#0b2a34"));
  };
  const tones = ramp("#d8402c", "#e85a30", "#f07838", "#c22f2c", "#f29a44");
  const twig = (pts: Pt[], n: number, wd: number) => {
    p.taper(pts, wd, 1, hex("#4a3028"));
    sh.taper(pts, wd, 1, hex("#0b2a34"));
    for (let i = 0; i < n; i++) {
      const t = 0.18 + (i / n) * 0.84;
      const k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
      const f = t * (pts.length - 1) - k;
      const bx = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f;
      const by = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f;
      const a = Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]) + r.range(-1.5, 1.5);
      const d = r.range(3, 13);
      star(bx + Math.cos(a) * d, by + Math.sin(a) * d, r.range(6, 10.5), a, r.pick(tones));
    }
  };
  twig([[300, 8], [230, 34], [160, 44], [92, 74], [36, 88]], 62, 7);
  twig([[236, 32], [196, 66], [150, 98], [118, 132]], 38, 4);
  twig([[176, 42], [128, 26], [74, 28]], 26, 3);
  twig([[290, 14], [262, 62], [238, 108]], 28, 4);
  return { img: p, shade: sh };
}

/** Black cat curled up on the big stone, watching the fish. */
function cat(tail: number): Px {
  const p = new Px(52, 40);
  const fur = hex("#1d1a24");
  const t = tail * 1.4;
  p.taper([[12, 27], [6, 32], [10 + t, 37], [20 + t, 37 - tail]], 5, 3, fur);
  p.ellipse(21, 21, 14, 11, fur).ellipse(27, 20, 12, 10, fur);
  p.ellipse(38, 16, 8, 7.4, fur);
  p.poly([[33, 11], [32, 4], [38, 9]], fur).poly([[41, 9], [46, 5], [45, 13]], fur);
  p.poly([[34, 10], [33.5, 6.5], [37, 9]], hex("#6a4a5a")).poly([[42, 10], [45, 7], [44, 12]], hex("#6a4a5a"));
  p.ellipse(37, 25, 3, 2.2, fur).ellipse(42, 23, 3, 2.2, fur);
  // sun on its back and between the ears
  const sheen = (cx: number, cy: number, rx: number, ry: number) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 52; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1 && p.alpha(x, y) && (1 - d) * 1.5 > bayer4(x, y)) p.put(x, y, hex(d < 0.45 ? "#4d4966" : "#35314a")); } };
  sheen(20, 16, 11, 5);
  sheen(36, 13, 5, 3.4);
  p.line(27, 25, 34, 23, hex("#121019")).line(41, 20, 44, 19, hex("#121019"));
  p.rim(-1, -1, (c) => mix(c, hex("#cfd8ea"), 0.5)).rim(0, -1, (c) => mix(c, hex("#cfd8ea"), 0.36));
  p.line(31, 21, 35, 23, hex("#d8402c")).put(33, 23, hex("#ffd24a"));
  return p;
}

/** Paper lantern on a small wooden raft, seen from above. */
function raft(): Px {
  const p = new Px(34, 34);
  p.poly([[17, 1], [33, 17], [17, 33], [1, 17]], hex("#6a4528")).poly([[17, 3], [31, 17], [17, 31], [3, 17]], hex("#8a5c36"));
  p.poly([[17, 6], [28, 17], [17, 28], [6, 17]], (x, y) => { const d = (Math.abs(x + 0.5 - 17) + Math.abs(y + 0.5 - 17)) / 11; return d < 0.35 ? hex("#fff6d0") : d < 0.62 ? hex("#ffd88a") : d < 0.86 ? hex("#ffb255") : hex("#e8823a"); });
  return p.line(17, 6, 17, 27, hex("#a85a2a")).line(6, 17, 27, 17, hex("#a85a2a"));
}

type Coat = (s: number, v: number, x: number, y: number) => RGB;
const patch = (x: number, y: number, seed: number, size = 9) => fbm(x / size, y / (size * 0.8), 2, seed);
const WHITE = hex("#fbf3e8");
const RED = hex("#e8432a");
const INK = hex("#26222e");
const COATS: readonly Coat[] = [
  // white with red saddles
  (s, _v, x, y) => (s > 0.08 && patch(x, y, 3, 8) > 0.47 ? RED : WHITE),
  // black, red and white
  (s, _v, x, y) => (patch(x, y, 12, 7) > 0.56 ? hex("#f0502c") : patch(x, y, 15, 6) > 0.5 ? INK : WHITE),
  // gold
  (s, v) => mix(hex("#ffb52e"), hex("#ffe07a"), 1 - Math.abs(v)),
  // white with one red sun on the head
  (s, v) => (Math.hypot((s - 0.17) * 5.6, v * 0.95) < 0.56 ? RED : WHITE),
  // white, red and small ink drops
  (s, _v, x, y) => (patch(x, y, 28, 4) > 0.66 ? INK : s > 0.12 && patch(x, y, 24, 8) > 0.52 ? RED : WHITE),
  // blue back, orange flanks
  (s, v, x, y) => (Math.abs(v) > 0.62 ? hex("#f07a3a") : s < 0.2 ? hex("#c8d8e0") : (x + (y % 2 ? 1 : 0)) % 3 === 0 ? hex("#3f5c7a") : hex("#6f92ae")),
  // orange
  (s, v) => mix(hex("#f2602a"), hex("#ff9a4a"), 1 - Math.abs(v)),
  // pale silver
  (s, v) => mix(hex("#c4d0d4"), hex("#f6fbf6"), 1 - Math.abs(v)),
  // ink with white bands
  (s, _v, x, y) => (patch(x, y, 47, 8) > 0.55 ? WHITE : INK),
];

function koi(kind: number, len: number): Px {
  const h = Math.round(len * 0.52);
  const p = new Px(len, h);
  const cy = h / 2;
  const coat = COATS[kind];
  const nose = len - 1;
  const root = len * 0.2;
  const half = (s: number) => len * 0.112 * (s < 0.24 ? 0.5 + 0.5 * Math.sqrt(1 - (1 - s / 0.24) ** 2) - Math.max(0, 0.045 - s) * 8 : 1 - 0.78 * smooth(0.24, 1.04, s));
  const veil = mix(coat(0.8, 0.9, 4, 4), WHITE, 0.55);
  const fin = (x0: number, side: number, reach: number, span: number, a0: number) => {
    for (let k = 0; k <= 22; k++) {
      const a = a0 + (k / 22) * span;
      const l = reach * (0.72 + 0.28 * Math.sin((k / 22) * Math.PI));
      for (let q = 0; q < l; q += 0.6) p.set(Math.round(x0 - Math.cos(a) * q), Math.round(cy - 0.5 + side * (half(0.3) * 0.7 + Math.sin(a) * q)), k % 4 === 0 ? mul(veil, 0.84) : veil, q > l - 1.6 ? 0.5 : 0.78);
    }
  };
  for (const side of [-1, 1]) {
    fin(len * 0.72, side, len * 0.17, 0.95, 0.35);
    fin(len * 0.45, side, len * 0.09, 0.7, 0.3);
  }
  // tail
  for (let x = 0; x < root + 3; x++) {
    const u = 1 - x / (root + 3);
    const w = len * 0.03 + u * len * 0.13;
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5 - cy) / w;
      if (Math.abs(v) > 1 || (u > 0.5 && Math.abs(v) < (u - 0.5) * 1.3)) continue;
      p.set(x, y, Math.floor(Math.abs(v) * 4 + 0.5) % 2 ? mul(veil, 0.86) : veil, u > 0.8 ? 0.62 : 0.85);
    }
  }
  for (let x = Math.floor(root); x <= nose; x++) {
    const s = (nose - x) / (nose - root);
    const w = half(s);
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5 - cy) / w;
      if (Math.abs(v) > 1) continue;
      const round = Math.sqrt(1 - v * v);
      let c = mul(coat(s, v, x, y), 0.62 + 0.42 * round + (Math.abs(v) < 0.34 && s < 0.86 ? 0.07 : 0));
      if (s > 0.24 && (x + (Math.round(y) % 2) * 2) % 4 === 0) c = mul(c, 0.92);
      if (Math.abs(v) < 0.14 && s > 0.34 && s < 0.68) c = mul(c, 0.8);
      p.set(x, y, c);
    }
  }
  for (const side of [-1, 1]) p.set(Math.round(nose - len * 0.075), Math.floor(cy + side * half(0.09) * 0.72), hex("#14121a"));
  return p;
}

/** Folded paper boat, one for every session of the day. */
function boat(): Px {
  const p = new Px(17, 9);
  // hull, the fold inside it and the peak in the middle
  p.poly([[0, 4.5], [5, 0.4], [12, 0.4], [17, 4.5], [12, 8.6], [5, 8.6]], hex("#d9d6d0")).poly([[0, 4.5], [5, 0.4], [12, 0.4], [17, 4.5]], hex("#ffffff"));
  p.poly([[3, 4.5], [6, 2], [11, 2], [14, 4.5], [11, 7], [6, 7]], hex("#a9b0b8"));
  return p.poly([[4.4, 4.5], [8.5, 2], [12.6, 4.5]], hex("#ffffff")).poly([[4.4, 4.5], [8.5, 7], [12.6, 4.5]], hex("#e4dfd6"));
}

const ring = (r: number, w = 1): Px => {
  const s = Math.ceil(r) * 2 + 3;
  const p = new Px(s, s);
  return p.each((x, y) => { const d = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2); if (Math.abs(d - r) < w * 0.55) p.set(x, y, x + y < s ? hex("#e8fff8") : hex("#9fd0cc")); });
};

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("anime/koi-pond", W, H);
  const floor = pondFloor();
  sunken(floor);
  lost(floor);
  art.add("floor", floor, { trim: false });
  art.add("caustA", caustics(61, 1), { trim: false }).add("caustB", caustics(67, 0.8), { trim: false });
  // soft white sky lying on the surface
  const sheen = new Px(900, H);
  sheen.each((x, y) => { const v = smooth(0.56, 0.8, fbm((x / 900) * 9, y / 44, 4, 88, 9)); const s = Math.floor(v * 4 + bayer4(x, y) * 0.9) / 4; if (s > 0) sheen.set(x, y, [26 * s, 38 * s, 40 * s]); });
  art.add("sheen", sheen, { trim: false });

  const lit = bank().light(SUN, LIT);
  art.add("bank", lit.base).add("edge", waterline(lit.base));
  // the bank throws its shadow on the water
  const cast = new Px(W, H);
  cast.each((x, y) => { if (lit.base.alpha(x, y)) return; for (let k = 2; k < 17; k += 2) if (lit.base.alpha(x - Math.round(k * 0.8), y - k)) { cast.set(x, y, hex("#0b2a34")); return; } });
  art.add("bankShade", cast);
  PADS.forEach((l, i) => { const p = lilyPads(l); art.add(`pads${i}`, p.img).add(`padsShade${i}`, p.shade); });
  art.frames("lotus", [0, 1, 2, 3, 4].map((i) => lotus(i, hex("#f2649a"), hex("#fff0f2"))));
  art.frames("lily", [0, 1, 2, 3, 4].map((i) => lotus(i, hex("#fffdf4"), hex("#ffe9b8"))));

  const m = maple();
  art.add("maple", m.img, { x: 526, y: 42, trim: false }).add("mapleShade", m.shade, { x: 526, y: 42, trim: false });
  art.frames("cat", [-1, 0, 1].map(cat));
  art.add("catShade", new Px(52, 40).each(() => undefined).blit(cat(0), 0, 0, { map: () => hex("#0b2a34") }), { trim: false });
  art.add("raft", raft(), { trim: false });
  art.add("raftGlow", glow(62, hex("#ffb45a"), 0.62), { trim: false }).add("raftSpark", glow(20, hex("#ffe0a0"), 0.8), { trim: false });
  art.frames("ring", [3, 6, 10, 15, 21, 28].map((v) => ring(v)));
  art.frames("koi", COATS.map((_, i) => koi(i, [64, 58, 62, 54, 60, 52, 48, 50, 56][i])));
  art.add("boat", boat(), { trim: false });
  const weed = flotsam();
  art.add("weed", weed.img).add("weedShade", weed.shade);
  art.frames("duck", [duck(0), duck(1), duck(2)]).frames("frog", [frog(0), frog(1)]);
  const fry = new Px(9, 4).ellipse(5.5, 2, 3, 1.5, hex("#3a5a64")).rect(0, 1, 3, 2, hex("#54787e")).rect(4, 1, 3, 1, hex("#a8ccd0"));
  art.add("fry", fry, { trim: false });
  const strider = new Px(15, 11), sk = hex("#1f2a30");
  for (const s of [-1, 1]) strider.line(7, 5, 7 + s * 7, 0, sk).line(7, 5, 7 + s * 7, 10, sk).line(7, 6, 7 + s * 4, 8, sk);
  art.add("strider", strider.rect(6, 3, 2, 6, sk).set(6, 3, hex("#8aa0a8")), { trim: false });

  // the raft: figures burnt into the wood
  art.add("sign", sign(), { trim: false });
  const burnt = (x: number, y: number) => mul(hex("#2c1810"), 1 + (hash2(x, y >> 1, 4) > 0.8 ? 0.6 : 0));
  // cut into the wood: shade on the upper lip, light on the lower one
  const carve = (p: Px) => { const from = p.clone(); return p.each((x, y) => { if (from.alpha(x, y)) return; if (from.alpha(x - 1, y) || from.alpha(x, y - 1) || from.alpha(x - 1, y - 1)) p.set(x, y, hex("#f4d59c")); else if (from.alpha(x + 1, y) || from.alpha(x, y + 1)) p.set(x, y, hex("#6a3f22")); }); };
  addNumerals(art, { w: 16, h: 24, t: 5, round: 5, pad: 1, colon: 5, paint: (x, y, { d }) => (d > 0.7 ? hex("#4a2816") : mul(hex("#24110b"), 1 + (hash2(x, y >> 1, 4) > 0.84 ? 0.5 : 0))), finish: carve }, smallWord((p) => text(p, "s12", "min", 0, 0, hex("#2c1810"), { gap: 1, bold: true }), 34, 14));
  art.add("signName", carve(new Px(64, 28).blit(bigText("s12", "錦鯉", burnt, { gap: 4, pad: 0 }), 2, 2)), { trim: false });
  // the rope, lying on the water in a long curve
  const line = new Px(150, 34), way: Pt[] = [];
  for (let i = 0; i <= 36; i++) { const u = i / 36; way.push([2 + u * 144, 4 + u * 14 + Math.sin(u * Math.PI) * 11 + Math.sin(u * 9) * 1.4]); }
  line.path(way, (x, y) => mul(hex("#d8c08a"), (x + y) % 3 ? 1 : 0.7), 2);
  art.add("rope", line, { trim: false });
  const mark = (jp: string, en: string) => { const p = new Px(84, 11), n = textWidth("s10", jp, 2), x = (p.w - n - 6 - textWidth("s10", en, 1)) >> 1; text(p, "s10", jp, x, 0, burnt, { gap: 2 }); return text(p, "s10", en, x + n + 6, 0, burnt, { gap: 1 }); };
  art.add("phaseFocus", mark("集中", "FOCUS"), { trim: false }).add("phaseShort", mark("休憩", "BREAK"), { trim: false }).add("phaseLong", mark("休息", "REST"), { trim: false });
  // things that float by
  const leafy = (c: RGB, k: number) => { const p = new Px(13, 13); const pts: Pt[] = []; for (let i = 0; i < 7; i++) { const b = k + (i - 3) * 0.62; const l = 6 * [0.5, 0.78, 0.95, 1.05, 0.95, 0.78, 0.5][i]; pts.push([6.5 + Math.cos(b - 0.2) * 2.1, 6.5 + Math.sin(b - 0.2) * 2.1], [6.5 + Math.cos(b) * l, 6.5 + Math.sin(b) * l]); } return p.poly(pts, (x, y) => mul(c, 0.9 + hash2(x, y, 4) * 0.25)); };
  art.frames("leaf", [leafy(hex("#e85a30"), 0.4), leafy(hex("#f29a44"), 2.4), leafy(hex("#c22f2c"), 4.1)]);
  // drops where the pipe pours
  const pour = (f: number) => { const p = new Px(12, 26); for (let y = 0; y < 26; y++) { const w = 2 + (y > 18 ? 1 : 0); const o = Math.round(Math.sin(y / 5 - f * 1.6) * 0.8); p.rect(4 + o, y, w + 1, 1, (y + f * 3) % 7 < 2 ? hex("#ffffff") : hex("#bfe8ea")); } return p; };
  art.frames("pour", [0, 1, 2, 3].map(pour));
  const fly = (up: number) => { const p = new Px(25, 21); const wing: RGB = up ? [214, 236, 240] : [160, 196, 204]; for (const s of [-1, 1]) { p.line(12, 7, 12 + s * 11, up ? 2 : 6, wing).line(12, 8, 12 + s * 11, up ? 3 : 7, wing).line(12, 10, 12 + s * 10, up ? 13 : 11, wing); } return p.rect(12, 9, 2, 11, hex("#d8402c")).rect(12, 5, 2, 5, hex("#a82a24")).rect(11, 3, 4, 3, hex("#6a1f20")); };
  art.frames("fly", [fly(1), fly(0)]);
  art.add("spark", spark(), { trim: false });

  return art;
}
