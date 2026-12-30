import { Cel } from "./cel";
import { type RGB, clamp, hex, mix, mul, ramp } from "./color";
import * as N from "./nature";
import { fbm, hash2, rng } from "./noise";
import { type Pt, Px } from "./px";
import { type Light, Relief } from "./relief";
import type { Painted } from "./street";
import * as S from "./street";

/** Buildings and people of temples and shrines, for night and for day. */
export type TempleTones = { roof: RGB; rim: RGB; wood: RGB; wall: RGB; lit: RGB; dark: RGB };

/** Hipped roof with a sagging slope and raised corners. */
export function roof(p: Px, cx: number, top: number, eave: number, half0: number, half1: number, lift: number, c: TempleTones, pitch = 4) {
  const n = Math.ceil(half1);
  for (let i = -n; i < n; i++) {
    const a = Math.abs(i + 0.5);
    if (a > half1) continue;
    const low = eave - lift * (a / half1) ** 4;
    const t = a <= half0 ? 0 : ((a - half0) / (half1 - half0)) ** (1 / 1.7);
    const from = top + t * (low - top);
    for (let y = Math.floor(from); y <= low + 5; y++) {
      const d = y - low;
      const k = (y - from) / Math.max(1, low - from);
      const rib = ((i % pitch) + pitch) % pitch;
      if (y < from + 1.2) p.set(cx + i, y, c.rim);
      else if (d < 0) p.set(cx + i, y, mul(c.roof, (rib === 0 ? 0.66 : rib === 1 ? 1.2 : 0.95) * (0.82 + k * 0.32) * (Math.floor(y) % 3 ? 1 : 0.88)));
      else if (d < 1) p.set(cx + i, y, mix(c.rim, c.roof, 0.3));
      else if (d < 4 && a < half1 - 2) p.set(cx + i, y, rib < 2 ? mul(c.wood, 0.9) : c.dark);
    }
  }
}

/** Five roofs, one above the other. */
export function pagoda(w: number, h: number, c: TempleTones): Painted {
  const p = new Px(w, h);
  const emit = new Px(w, h);
  const cx = w >> 1;
  const mast = Math.round(h * 0.2);
  const step = (h - mast - 5) / 5;
  p.rect(cx, 2, 1, mast + 4, c.rim);
  for (let k = 0; k < 7; k++) p.rect(cx - 2 + (k > 4 ? 1 : 0), mast - 3 - k * 3, k > 4 ? 3 : 5, 1, mix(c.rim, hex("#e8b04a"), 0.5));
  p.ellipse(cx + 0.5, 3, 1.6, 2, hex("#ffd87a"));
  for (let i = 4; i >= 0; i--) {
    const base = h - 5 - i * step;
    const half = w * (0.27 - i * 0.022);
    p.rect(cx - half, base - step * 0.62, half * 2, step * 0.62 + 1, (x) => mul(c.wood, (Math.floor(x - cx + 200) % 7 === 0 ? 1.2 : 0.82)));
    for (const s of [-1, 0, 1]) { const ww = half * 0.42; const x = Math.round(cx + s * half * 0.62 - ww / 2); const y = Math.round(base - step * 0.42); const hh = Math.round(step * 0.3); p.rect(x, y, ww, hh, (a, b) => ((a - x) % 3 === 2 || b === y ? c.dark : c.lit)); emit.rect(x, y, ww, hh, (a, b) => ((a - x) % 3 === 2 || b === y ? null : [255, 255, 255])); }
    p.rect(cx - half - 3, base - 3, half * 2 + 6, 1, c.rim).rect(cx - half - 3, base - 1, half * 2 + 6, 2, mul(c.wood, 0.7));
    roof(p, cx, base - step * 1.02, base - step * 0.62, half * 0.8, w * (0.5 - i * 0.034), step * 0.16, c);
  }
  p.rect(cx - w * 0.32, h - 5, w * 0.64, 5, (_, y) => mul(c.wall, y === h - 5 ? 1.2 : 0.8));
  p.each((x, y, i) => { if (!emit.alpha(x, y)) return; const q = p.get(x, y); if (Math.abs(q[0] - c.lit[0]) + Math.abs(q[1] - c.lit[1]) > 8) emit.d[i + 3] = 0; });
  return { img: p, emit };
}

/** The main hall: one great roof over a row of columns and paper doors. */
export function hall(w: number, h: number, c: TempleTones): Painted {
  const p = new Px(w, h);
  const emit = new Px(w, h);
  const cx = w >> 1;
  const eave = Math.round(h * 0.52);
  const foot = h - Math.round(h * 0.13);
  const half = w * 0.36;
  p.rect(cx - half, eave, half * 2, foot - eave, c.dark);
  const bays = 7;
  const bw = (half * 2) / bays;
  for (let i = 0; i < bays; i++) {
    const x = Math.round(cx - half + i * bw);
    p.rect(x + 2, eave + 8, bw - 3, foot - eave - 9, (a, b) => ((a - x) % 5 === 0 || (b - eave) % 7 === 0 ? mul(c.wood, 0.7) : c.lit));
    emit.rect(x + 2, eave + 8, bw - 3, foot - eave - 9, (a, b) => ((a - x) % 5 === 0 || (b - eave) % 7 === 0 ? null : [255, 255, 255]));
  }
  for (let i = 0; i <= bays; i++) p.rect(Math.round(cx - half + i * bw) - 1, eave + 3, 3, foot - eave - 3, (x) => mul(c.wood, (x + 1) % 3 ? 1.15 : 0.8));
  p.rect(cx - half - 7, foot - 6, half * 2 + 14, 1, c.rim).rect(cx - half - 7, foot - 1, half * 2 + 14, 3, mul(c.wood, 0.9));
  p.rect(cx - half - 4, foot + 2, half * 2 + 8, h - foot - 2, (_, y) => mul(c.wall, y === foot + 2 ? 1.2 : 0.75));
  for (let y = foot - 1; y < h; y++) { const e = (y - foot) * 1.2; p.rect(cx - bw * 1.4 - e, y, bw * 2.8 + e * 2, 1, mul(c.wall, (y - foot) % 3 === 0 ? 1.35 : 0.95)); }
  roof(p, cx, h * 0.06, eave, w * 0.25, w * 0.49, h * 0.09, c, 5);
  p.rect(cx - w * 0.26, h * 0.04, w * 0.52, 4, c.rim).rect(cx - w * 0.26, h * 0.04 + 3, w * 0.52, 2, c.dark);
  for (const s of [-1, 1]) p.poly([[cx + s * w * 0.255, h * 0.08], [cx + s * w * 0.285, h * 0.0], [cx + s * w * 0.235, h * 0.045]], hex("#e8b04a"));
  return { img: p, emit };
}

/** Great paper lantern: ribbed, with black lacquer rings above and below. */
export function greatLantern(w: number, h: number, paper: RGB): Painted {
  const p = new Px(w, h);
  const emit = new Px(w, h);
  const cx = w / 2;
  const cap = Math.round(h * 0.105);
  const y0 = cap - 2;
  const y1 = h - cap + 2;
  const mid = (y0 + y1) / 2;
  for (let y = y0; y < y1; y++) {
    const v = (y + 0.5 - mid) / ((y1 - y0) / 2);
    const half = (w / 2) * (1 - 0.26 * Math.abs(v) ** 2.8);
    for (let x = Math.floor(cx - half); x < cx + half; x++) {
      const u = (x + 0.5 - cx) / half;
      if (Math.abs(u) > 1) continue;
      const rib = y % 7;
      const heart = clamp(1.12 - Math.hypot(u * 0.86, v * 0.8 - 0.1));
      const c = mix(mul(paper, 0.62), mix(paper, hex("#ff8a4a"), 0.52), heart);
      const k = (rib === 0 ? 0.68 : rib === 1 ? 1.13 : 1) * (0.95 + fbm(x / 9, y / 5, 2, 5) * 0.1) * (Math.abs(u) > 0.94 ? 0.75 : 1);
      p.set(x, y, mul(c, k));
      const e = (y * w + x) * 4;
      emit.d[e] = 255; emit.d[e + 3] = Math.round(255 * (0.4 + heart * 0.6) * (rib === 0 ? 0.7 : 1));
    }
  }
  const lac = hex("#17121a");
  for (const [y, s] of [[0, 1], [h - cap, -1]] as const) {
    p.round(cx - w * 0.35, y, w * 0.7, cap, 3, (x, b) => mul(lac, 1 + 2.2 * clamp(1 - Math.abs((x - cx + w * 0.16) / (w * 0.09))) + (b === y ? 1 : 0)));
    for (let j = y; j < y + cap; j++) for (let i = 0; i < w; i++) if (Math.abs(i - cx) < w * 0.35) emit.d[(j * w + i) * 4 + 3] = 0;
    p.rect(cx - w * 0.34, s > 0 ? y + cap - 3 : y + 2, w * 0.68, 1, hex("#e0a83c"));
    for (let k = -2; k <= 2; k++) p.ellipse(cx + k * w * 0.13, y + cap / 2 - s, 3.2, 3.2, hex("#e0a83c")).ellipse(cx + k * w * 0.13, y + cap / 2 - s, 1.4, 1.4, hex("#7a4a1c"));
  }
  return { img: p, emit };
}

/** Straw sake barrels, offered to the temple, in rows. */
export function barrels(cols: number, rows: number, seed: number, s = 27): Px {
  const p = new Px(cols * s, rows * s);
  const r = rng(seed);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * s;
    const y = j * s;
    p.round(x + 1, y + 1, s - 2, s - 2, 5, (a, b) => mul(hex("#e8dcc0"), (1.08 - Math.abs((a - x - s / 2) / s) * 0.9) * (0.92 + hash2(a, b >> 1, seed) * 0.12)));
    const c = r.pick(ramp("#c8303a", "#2f4f9a", "#2f7a5a", "#7a3a8a", "#d88a2c"));
    p.ellipse(x + s / 2, y + s / 2, s * 0.32, s * 0.32, c);
    const k = r.int(0, 3);
    const w = hex("#fff6e0");
    if (k === 0) p.ellipse(x + s / 2, y + s / 2, s * 0.2, s * 0.2, w).ellipse(x + s / 2, y + s / 2, s * 0.12, s * 0.12, c);
    else if (k === 1) for (let q = 0; q < 5; q++) p.ellipse(x + s / 2 + Math.cos(q * 1.257 - 1.57) * s * 0.16, y + s / 2 + Math.sin(q * 1.257 - 1.57) * s * 0.16, s * 0.085, s * 0.085, w);
    else if (k === 2) p.poly([[x + s * 0.32, y + s * 0.62], [x + s * 0.5, y + s * 0.3], [x + s * 0.68, y + s * 0.62]], w);
    else p.rect(x + s * 0.34, y + s * 0.38, s * 0.32, 2, w).rect(x + s * 0.34, y + s * 0.56, s * 0.32, 2, w).rect(x + s * 0.47, y + s * 0.3, 2, s * 0.4, w);
    p.rect(x + 1, y + 3, s - 2, 1, hex("#a88a5a")).rect(x + 1, y + s - 5, s - 2, 1, hex("#a88a5a"));
    // straw: ropes tied at the corners, stalks that have come loose, the name of the brewer
    for (const [a, b, u, v] of [[3, 4, 1, 1], [s - 4, 4, -1, 1], [3, s - 6, 1, -1], [s - 4, s - 6, -1, -1]] as const) p.line(x + a, y + b, x + a + u * 4, y + b + v * 4, hex("#8a6a3c")).set(x + a + u * 4, y + b + v * 4, hex("#c8a868"));
    for (let q = 0; q < 5; q++) { const a = Math.floor(hash2(i, j * 7 + q, seed + 5) * (s - 6)) + 3, b = Math.floor(hash2(i + 9, j * 7 + q, seed + 5) * (s - 8)) + 4; if (Math.hypot(a - s / 2, b - s / 2) > s * 0.34) p.rect(x + a, y + b, 1, 3, mul(hex("#b89a68"), 0.8 + hash2(q, i, seed) * 0.4)); }
    for (let q = 0; q < 3; q++) p.rect(x + s / 2 - 5 + q * 4, y + s - 4, 2, 2, hex("#5a3a30"));
  }
  return p;
}

/** Large flat stones in rows, laid across the way. */
export function slabs(w: number, h: number, tones: RGB[], seed: number, sw = 38, sh = 24): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const row = Math.floor(y / sh);
    const off = hash2(row, 3, seed) * sw;
    const col = Math.floor((x + off) / sw);
    const joint = y % sh === 0 || Math.floor(x + off) % sw === 0;
    return mul(tones[Math.floor(hash2(col, row, seed) * tones.length * 0.999)], (joint ? 0.55 : 1) * (0.86 + fbm(x / 8, y / 8, 3, seed) * 0.26));
  });
}

/** Stone lantern, `h` pixels tall. */
export function stoneLantern(h: number, stone: RGB, lit: RGB, moss = hex("#6a8a5a")): Painted {
  const k = h / 60;
  const w = Math.round(34 * k);
  const p = new Px(w, h);
  const emit = new Px(w, h);
  const cx = w / 2;
  const f = (x: number, y: number) => mul(mix(stone, moss, fbm(x / 5, y / 5, 2, 8) > 0.6 ? 0.45 : 0), (x < cx - 2 * k ? 1.12 : x > cx + 5 * k ? 0.72 : 0.96) * (0.9 + hash2(x, y, 3) * 0.16));
  const P = (l: readonly Pt[]) => p.poly(l.map(([x, y]): Pt => [cx + x * k, y * k]), f);
  P([[-10, 60], [-8, 53], [8, 53], [10, 60]]);
  P([[-4, 53], [-3.4, 34], [3.4, 34], [4, 53]]);
  P([[-10, 34], [-7, 29], [7, 29], [10, 34], [6, 36], [-6, 36]]);
  P([[-7, 29], [-7, 17], [7, 17], [7, 29]]);
  P([[-16, 17], [-13, 13], [-5, 8], [5, 8], [13, 13], [16, 17], [9, 18.5], [-9, 18.5]]);
  P([[-3, 8], [-3.4, 4], [0, 0], [3.4, 4], [3, 8]]);
  const box = [cx - 4 * k, 19.5 * k, 8 * k, 7.5 * k] as const;
  p.rect(...box, lit); emit.rect(...box, [255, 255, 255]);
  p.rect(cx - 0.5, 19.5 * k, 1, 7.5 * k, mul(stone, 0.6));
  return { img: p, emit };
}

/** Cherry tree or bough: dark limbs under heaps of blossom, lit once. */
export function blossom(w: number, h: number, seed: number, limbs: readonly (readonly [Pt, Pt, number, number])[], heaps: readonly N.Clump[], o: { tones: RGB[]; bark: RGB; lights: Light[]; sky: RGB; ground: RGB; ambient: number; density?: number }): Px {
  const R = new Relief(w, h);
  for (const [a, b, r0, r1] of limbs) {
    const m: Pt = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.1, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.08];
    R.tube([[...a, r0], [...m, (r0 + r1) / 2], [...b, r1]], { c: (x, y) => mul(o.bark, 0.75 + hash2(x >> 1, y >> 2, seed) * 0.5), z: 2 });
  }
  N.leaves(R, heaps, { colors: o.tones, seed, density: o.density ?? 1.5, size: 1.7, z: 6, spread: 0.6, gap: 0.3 });
  return R.light(o.lights, { sky: o.sky, ground: o.ground, ambient: o.ambient, exposure: 1.05, ao: 0.8 }).base;
}

/** Shrine maiden with a broom, seen from the side; on breaks she looks up at the blossom. 0..3 are strokes of the broom, 4 and 5 rest. */
export function miko(f: number, light: RGB, rim: RGB, k = 1): Px {
  const c = new Cel(Math.round(84 * k), Math.round(100 * k), 38 * k, 56 * k, k);
  const sh = (q: RGB, m = 1): RGB => [(q[0] * light[0] * m) / 255, (q[1] * light[1] * m) / 255, (q[2] * light[2] * m) / 255];
  const rest = f > 3;
  const s = rest ? 0 : [-1, 0, 1, 0][f];
  const red = hex("#e8403c");
  const white = hex("#fff8f4");
  const hair = hex("#3a2838");
  c.poly([[-7, 38], [0, 38], [1, 42], [-8, 42]], sh(white)).poly([[3, 38], [10, 38], [12, 42], [3, 42]], sh(white, 0.85));
  // straw sandals with red straps
  for (const [a, b] of [[-8, 1], [3, 12]] as const) c.stroke([[a, 42], [b, 42]], sh(hex("#b88a50"))).dot(a + 3, 40, sh(red), 2, 1);
  // hakama
  c.poly([[-7, -8], [7, -8], [10, 8], [15 + s, 39], [-13 + s, 39], [-10, 10]], (x) => sh(red, x > c.ox + 5 * k ? 0.78 : 1));
  for (const x of [-6, -1, 4, 9]) c.stroke([[x * 0.5, 0], [x + s, 37]], sh(red, 0.62));
  // light on the edge of every pleat, a hem in shade, and the bow of its waistband
  for (const x of [-9, -4.6, 0.4, 5.4]) c.stroke([[x * 0.5 + 0.4, 6], [x + 1 + s, 36]], sh(mix(red, hex("#ffb0a0"), 0.34), x > 3 ? 0.84 : 1));
  for (const [a, b] of [[-11, -7], [-3, 0], [2, 5]] as const) c.stroke([[a + s, 38], [b + s, 38.4]], sh(red, 0.7));
  c.stroke([[-7, -6.4], [7, -6.4]], sh(red, 0.66)).stroke([[-7, -7.6], [6.6, -7.6]], sh(mix(red, hex("#ffb0a0"), 0.3)));
  c.poly([[-6, -8], [-10, -9.6], [-9.6, -5.6]], sh(red, 1.04)).poly([[-6, -8], [-2, -9.6], [-2.4, -5.8]], sh(red, 0.94)).stroke([[-6.4, -7], [-8.4, 3]], sh(red, 0.8)).stroke([[-5.4, -7], [-5, 5]], sh(red, 0.72));
  c.dy = rest ? (f - 4) * 0.6 : Math.abs(s) * 0.7;
  // broom
  const top: Pt = rest ? [-16, -34] : [-9 + s * 5, -30];
  const low: Pt = rest ? [-18, 24] : [-22 - s * 9, 26];
  c.stroke([top, low], sh(hex("#c89a5a")));
  c.poly([[low[0] - 2, low[1] - 1], [low[0] + 2, low[1] - 1], [low[0] + 5 - s, low[1] + 14], [low[0] - 8 - s, low[1] + 15]], sh(hex("#b88a4a")));
  // twigs, bound twice with cord
  for (let i = 0; i < 7; i++) c.stroke([[low[0] - 1.4 + i * 0.45, low[1] + 2], [low[0] - 6.6 - s + i * 1.7, low[1] + 13.6 + (i % 2)]], sh(hex(i % 2 ? "#e0b872" : "#8a6232")));
  for (const j of [1, 4]) c.stroke([[low[0] - 2 - j * 0.4, low[1] + j], [low[0] + 2 + j * 0.2, low[1] + j]], sh(hex("#5a3a28")));
  // body and sleeves
  c.poly([[-6, -27], [6, -27], [9, -18], [7, -7], [-7, -7], [-8, -18]], (x) => sh(white, x > c.ox + 3 * k ? 0.84 : 1));
  c.poly([[-3, -27], [1, -20], [4, -27]], sh(red));
  c.stroke([[-4, -26.6], [0.6, -19]], sh(white, 0.72)).stroke([[5, -26.4], [1.6, -19]], sh(white, 0.66)).stroke([[-5, -14], [-6, -8]], sh(white, 0.8)).stroke([[4, -17], [6, -8.6]], sh(white, 0.68));
  // hair behind, tied with white paper
  c.limb([[5, -34], [10, -20], [9, -2]], 7, 4, sh(hair, 0.9)).poly([[7, -24], [13, -23], [13, -20], [7, -20]], sh(white));
  c.stroke([[7, -22], [13, -21.4]], sh(red)).stroke([[7, -32], [11, -25]], sh(hex("#6a4a62"))).stroke([[9.4, -18], [9.6, -6]], sh(hex("#6a4a62"))).stroke([[11.4, -17], [10.4, -3]], sh(hex("#241824")));
  const hy = -37;
  const hx = rest ? 0 : -2;
  c.turn(rest ? 0.2 : -0.14, hx, hy);
  c.oval(hx - 1, hy, 8, 8.4, sh(hex("#f8cdb0")));
  c.poly([[hx - 9, hy - 1], [hx - 10, hy - 6], [hx - 4, hy - 11], [hx + 4, hy - 11], [hx + 10, hy - 5], [hx + 10, hy + 6], [hx + 5, hy + 8], [hx + 3, hy - 1], [hx - 2, hy - 3], [hx - 5, hy - 1]], sh(hair));
  // strands, and the light that slides over them
  for (const [a, b, d, e] of [[-7, -6, -2, -9.4], [-1, -9.8, 4, -8.6], [5.4, -7.6, 8, -4]] as const) c.stroke([[hx + a, hy + b], [hx + d, hy + e]], sh(hex("#7a5870")));
  for (const [a, b, d, e] of [[-6, -2.4, -4.4, -6], [-2.4, -3.8, -1, -8], [4, 0, 3, -7], [7, 5, 7.4, -3]] as const) c.stroke([[hx + a, hy + b], [hx + d, hy + e]], sh(hex("#241824")));
  c.stroke([[hx - 7.4, hy - 1.6], [hx - 5, hy - 1.8]], sh(hex("#5a3c4c"))).stroke([[hx - 3, hy + 7.4], [hx + 2, hy + 7]], sh(hex("#f8cdb0"), 0.8));
  c.dot(hx - 6, hy + 0.5, sh(hair), 1, rest ? 1 : 2).dot(hx - 6, hy + 4, sh(hex("#d8786a"))).dot(hx - 4, hy + 3, sh(hex("#ffaa9c")), 2, 1);
  c.turn(0);
  const hand: Pt = rest ? [-16, -14] : [(top[0] + low[0]) / 2 + 1, -8];
  c.poly([[-2, -25], [5, -24], [3, -14], [hand[0] + 6, hand[1] + 9], [hand[0] + 1, hand[1] + 8], [hand[0] + 1, hand[1] - 3]], sh(white, 0.94)).oval(hand[0], hand[1], 2.4, 2.4, sh(hex("#f8cdb0")));
  // folds of the long sleeve and the red cord sewn along its mouth
  c.stroke([[1, -22], [hand[0] + 6, hand[1] + 4]], sh(white, 0.78)).stroke([[3, -19], [hand[0] + 7, hand[1] + 7]], sh(white, 0.72)).stroke([[hand[0] + 2, hand[1] - 1], [hand[0] + 2, hand[1] + 6]], sh(red, 0.94)).stroke([[hand[0] - 2, hand[1] + 0.6], [hand[0], hand[1] + 0.6]], sh(hex("#f8cdb0"), 0.76));
  return c.p.rim(1, 0, (q) => mix(q, rim, 0.5)).rim(0, -1, (q) => mix(q, rim, 0.5));
}

/** Little shop by the way: striped awning, lit counter full of small things. */
export function stall(w: number, h: number, sign: string, a: RGB, seed: number): Painted {
  const wall = new S.Wall(new Px(w, h).rect(0, 0, w, h, hex("#4a2c30")));
  const lit = new Px(w - 6, h - 30);
  const r = rng(seed);
  lit.rect(0, 0, lit.w, lit.h, hex("#ffd896"));
  for (let y = 12; y < lit.h; y += 13) { for (let x = 1; x < lit.w - 4; x += 6) { const c = r.pick(ramp("#e8483c", "#fff0d8", "#4a8a7a", "#e8a83c", "#8a5ab0", "#d86a8a")); lit.rect(x, y - r.int(4, 8), 4, 8, c); } lit.rect(0, y, lit.w, 2, hex("#8a5236")); }
  wall.add({ img: lit, emit: new Px(lit.w, lit.h).rect(0, 0, lit.w, lit.h, [180, 180, 180]) }, 3, 16);
  wall.rect(0, h - 16, w, 16, (x, y) => mul(hex("#8a4a34"), (x % 9 === 0 ? 0.7 : 1) * (y === h - 16 ? 1.5 : 1)));
  wall.add(S.awning(w, 10, a, hex("#fff4e4"), 5), 0, 12);
  const l = S.lightbox(sign, { font: "s10", bg: hex("#fff0c8"), fg: hex("#a8242a") });
  wall.add(l, (w - l.img.w) >> 1, 0);
  return wall.painted;
}
