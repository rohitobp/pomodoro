import { hoods, pilgrim } from "../figures/pilgrim";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures, haze } from "../lib/brand";
import { type RGB, bayer4, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { crack, creeper, etch, finer, fir, lichen, moss, pebble } from "../lib/detail";
import { Ink, type Stuff } from "../lib/ink";
import { fbm, hash2, rng, vnoise } from "../lib/noise";
import { Px, glow } from "../lib/px";
import { cloudBank, moon, stars } from "../lib/sky";
import { blade, mistBank } from "../lib/wild";

/** A cathedral over an abyss. Its rose window lights up petal by petal while you work. */
const W = 640, H = 400;
/** Middle of the front, foot of the front, middle of the rose. */
const CX = 352, FOOT = 278, ROSE = { x: CX, y: 186, r: 19 };
const KX = 232, KY = 342;

/**
 * The front is built as a map of how far each pixel stands out, and what it is made of. The light then
 * finds every edge, ledge and hollow by itself. Everything is drawn for the right half and mirrored.
 */
const STONE = 1, GLASS = 2, DOOR = 3, ROOF = 4, PANE = 5;
/** The window with the time, between the gable and the rose. Its middle, and half its width. */
const TIME = { y: 153, w: 27 };
const HW = 150, HH = 300, TOPY = FOOT - HH;
class Front {
  z = new Float32Array(HW * HH);
  m = new Uint8Array(HW * HH);
  /** u: distance from the middle. v: height over the foot. */
  each(u0: number, u1: number, v0: number, v1: number, f: (u: number, v: number) => number | null, mat = STONE) {
    for (let v = Math.max(0, Math.floor(v0)); v < Math.min(HH, v1); v++) for (let u = Math.max(0, Math.floor(u0)); u < Math.min(HW, u1); u++) { const q = f(u, v); if (q === null) continue; const i = (HH - 1 - v) * HW + u; this.z[i] = q; this.m[i] = mat; }
    return this;
  }
  box(u0: number, u1: number, v0: number, v1: number, z: number, mat = STONE) { return this.each(u0, u1, v0, v1, () => z, mat); }
  /** Pointed arch: `w` half its width, `v1` where the curve begins. */
  arch(c: number, w: number, v0: number, v1: number, z: number, mat = STONE) {
    const R = w * 2.1;
    return this.each(c - w - 1, c + w + 1, v0, v1 + w * 2, (u, v) => { const d = Math.abs(u + 0.5 - c); if (d > w) return null; if (v < v1) return z; return Math.hypot(d + R - w, v - v1) <= R ? z : null; }, mat);
  }
  spire(c: number, w: number, v0: number, h: number, z: number) {
    this.each(c - w - 3, c + w + 3, v0, v0 + h, (u, v) => { const k = 1 - (v - v0) / h, d = Math.abs(u + 0.5 - c); if (d <= w * k + 0.3) return z + 3 * (1 - d / (w * k + 1)); return (v - v0) % 7 < 2 && d <= w * k + 2 && k > 0.08 ? z + 1.5 : null; }, ROOF);
    return this.box(c - 0.5, c + 0.8, v0 + h, v0 + h + 5, z).box(c - 1.8, c + 2, v0 + h + 2, v0 + h + 3, z);
  }
  pinnacle(c: number, v0: number, h: number, z: number, w = 2.4) { return this.box(c - w, c + w, v0, v0 + h * 0.4, z).box(c - w - 1, c + w + 1, v0 + h * 0.4, v0 + h * 0.4 + 1.5, z + 1).spire(c, w, v0 + h * 0.4 + 1, h * 0.6, z); }
  /** Window with two lights and a small rose above. */
  lancet(c: number, w: number, v0: number, v1: number, z: number) {
    this.arch(c, w + 2.4, v0 - 2, v1, z + 2).arch(c, w + 1, v0, v1, z - 1).arch(c, w, v0, v1, z - 3, GLASS);
    if (w > 3) { this.box(c - 0.5, c + 0.5, v0, v1 + w * 0.7, z - 1); for (let v = v0 + 7; v < v1; v += 8) this.box(c - w, c + w, v, v + 1, z - 2); }
    return this;
  }
}
function front() {
  const f = new Front();
  // flying buttresses and the side aisle behind
  f.box(66, 104, 0, 66, 2).each(66, 106, 66, 84, (u, v) => (v - 66 < (106 - u) * 0.46 ? 1 : null), ROOF);
  for (const [c, h] of [[92, 78], [106, 64]] as const) {
    f.box(c - 5, c + 5, 0, h, 8).box(c - 6, c + 6, h - 18, h - 16, 9).box(c - 6, c + 6, 26, 28, 9).pinnacle(c, h, 36, 8, 3);
    f.each(60, c, h - 12, h + 42, (u, v) => { const x = (c - u) / (c - 62), top = h - 2 + 34 * x ** 0.72; return v < top && v > top - 5 - 2 * (1 - x) ? 7 : null; });
  }
  for (const c of [79, 99]) f.lancet(c, 4, 22, 44, 2);
  // the nave: wall, gable and its cross
  f.box(0, 36, 0, 134, 6);
  f.each(0, 38, 134, 170, (u, v) => (v - 134 < (37 - u) * 0.84 ? 6 : null)).each(0, 42, 132, 172, (u, v) => { const d = v - 134 - (37 - u) * 0.84; return d >= 0 && d < 3 && v < 169 ? 9 : d >= 3 && d < 5 && Math.floor(u / 5) % 2 === 0 ? 8 : null; });
  f.box(-1, 1.2, 166, 181, 9).box(-1, 4.5, 175, 177, 9);
  f.arch(0, 3.6, 138, 147, 3, GLASS).arch(12, 2.6, 137, 141, 3, GLASS);
  f.box(0, 37, 130, 134, 10).each(0, 37, 124, 130, (u) => (Math.floor(u / 3) % 2 ? 8 : 5));
  // a long window for the time, under the cornice
  const tv = FOOT - TIME.y - 1;
  f.box(0, TIME.w + 3, tv - 8, tv + 6, 10).box(0, TIME.w, tv - 6, tv + 7, 1, PANE);
  // gallery of kings under the rose
  f.box(0, 36, 58, 61, 10).box(0, 36, 38 + 34, 40 + 34, 10);
  for (let c = 4; c < 36; c += 8) { f.arch(c, 3, 61, 67, 2); f.each(c - 2, c + 2, 61, 70, (u, v) => (Math.abs(u + 0.5 - c) < (v > 67 ? 1.2 : 1.9) ? 5 : null)); }
  // the rose, in a square with carved corners
  const rv = FOOT - ROSE.y - 1;
  f.box(0, 27, rv - 27, rv + 27, 4);
  f.each(0, 27, rv - 26, rv + 26, (u, v) => {
    const d = Math.hypot(u + 0.5, v - rv + 0.5), R = ROSE.r;
    if (d < R || d > R + 6) return null;
    return d < R + 2 ? 9 : d < R + 4 ? 6 : 8;
  });
  f.each(0, 21, rv - 20, rv + 21, (u, v) => (Math.hypot(u + 0.5, v - rv + 0.5) < ROSE.r ? 1 : null), GLASS);
  // the door, deep, one arch inside another
  f.each(0, 34, 40, 74, (u, v) => (v - 40 < (30 - u) * 1.05 ? 10 : null)).each(0, 36, 40, 78, (u, v) => { const d = v - 40 - (30 - u) * 1.05; return d >= 0 && d < 2.6 ? 12 : null; });
  for (let i = 0; i < 6; i++) f.arch(0, 22 - i * 2.4, 0, 22 - i * 0.6, 10 - i * 1.7);
  f.arch(0, 8.5, 0, 19, -3, DOOR);
  f.arch(0, 3, 44, 50, 6, GLASS);
  for (const c of [24, 31]) f.box(c - 2.6, c + 2.6, 0, 34, 11).pinnacle(c, 34, 26, 11, 2.2);
  // tower
  const T0 = 37, T1 = 69, C = (T0 + T1) / 2;
  f.box(T0, T1, 0, 142, 11);
  for (const [v, h] of [[52, 3], [97, 3], [140, 4]] as const) f.box(T0 - 3, T1 + 3, v, v + h, 16).box(T0 - 2, T1 + 2, v - 2, v, 14).each(T0 - 2, T1 + 2, v - 6, v - 2, (u) => ((u + 1) % 4 < 2 ? 13 : null));
  for (const c of [T0 + 1, T1 - 1]) for (const [v0, v1, w] of [[0, 97, 4.5], [97, 146, 3.6]] as const) f.box(c - w, c + w, v0, v1, 15).box(c - 0.6, c + 0.6, v0 + 4, v1 - 6, 13);
  f.lancet(C, 6, 14, 36, 11);
  for (const c of [C - 6, C + 6]) f.lancet(c, 3.4, 60, 82, 11).lancet(c, 3.6, 104, 125, 11);
  // crown of the tower: four needles and a spire
  f.each(T0 - 2, T1 + 2, 144, 151, (u, v) => (v < 147 || (u + 1) % 5 < 3 ? 15 : null));
  f.pinnacle(T0 + 1, 144, 26, 16, 2.6).pinnacle(T1 - 1, 144, 26, 16, 2.6);
  f.box(C - 9, C + 9, 146, 154, 11).spire(C, 9, 154, 34, 12).arch(C, 2.6, 146, 150, 8, GLASS);
  f.pinnacle(C - 6, 150, 14, 13, 1.4).pinnacle(C + 6, 150, 14, 13, 1.4);
  return f;
}

const ST = ramp("#0a0d18", "#131829", "#1f273d", "#2f3a55", "#465573", "#667a97", "#93a8bd", "#cadbe0");
/** What the coloured glass shows when there is light behind it. */
const GLASSES: RGB[] = ["#ffcf5a", "#ff8a2c", "#e0402c", "#ffe9a0", "#c42a4a", "#ffa63c"].map(hex);
type Pieces = { stone: Px; glass: Px; petals: Px[]; door: Px; pane: Px };
function cathedral(): Pieces {
  const f = front(), w = HW * 2, stone = new Px(w, HH), glass = new Px(w, HH), door = new Px(w, HH), pane = new Px(w, HH), petals = Array.from({ length: 13 }, () => new Px(w, HH));
  const at = (x: number, y: number) => { const u = x < HW ? HW - 1 - x : x - HW; return u < HW && y >= 0 && y < HH && x >= 0 && x < w ? y * HW + u : -1; };
  const Z = (x: number, y: number) => { const i = at(x, y); return i < 0 || !f.m[i] ? -14 : f.z[i]; };
  const ry = ROSE.y - TOPY;
  stone.each((x, y) => {
    const i = at(x, y);
    if (i < 0 || !f.m[i]) return;
    const m = f.m[i], z = f.z[i];
    if (m === PANE) {
      // small lozenges of dark glass, so that the figures stand out
      const lead = (x + y) % 6 === 0 || (x - y + 600) % 6 === 0, n = hash2(Math.floor((x + y) / 6), Math.floor((x - y + 600) / 6), 14);
      stone.set(x, y, lead ? ST[2] : shade(ramp("#0a0a16", "#17142a", "#2a1d33"), n, x, y, 0.3));
      if (!lead) pane.set(x, y, shade(ramp("#200a1a", "#380f1e", "#541a1e", "#6e2a1c"), clamp(n * 0.75 + 0.3 * (1 - Math.abs(x - HW) / TIME.w)), x, y, 0.4));
      return;
    }
    if (m === GLASS || m === DOOR) {
      stone.set(x, y, shade(ramp("#070913", "#10162a", "#1c2945"), 0.35 + (hash2(x >> 1, y >> 1, 4) - 0.5) * 0.7, x, y));
      if (m === DOOR) { door.set(x, y, shade(ramp("#7a2c10", "#c8641c", "#ffa83a", "#ffe08a", "#fff6cc"), clamp(1.15 - Math.hypot((x - HW + 0.5) / 11, (y - HH + 6) / 28)), x, y, 0.6)); return; }
      const dx = x - HW + 0.5, dy = y - ry + 0.5, d = Math.hypot(dx, dy);
      if (d >= ROSE.r) { const c = GLASSES[Math.floor(hash2(x >> 1, Math.floor(y / 3), 9) * GLASSES.length)]; glass.set(x, y, mix(c, [255, 190, 90], 0.45)); return; }
      // twelve petals round a heart, with stone between them
      const a = ((Math.atan2(dx, -dy) / (Math.PI * 2)) * 12 + 12.5) % 12, p = Math.floor(a), e = Math.abs(a - p - 0.5), rib = 0.5 - 0.62 / Math.max(1, d * 0.52);
      const lead = (d > 5 && (e > rib || (d > 11.4 && d < 12.6))) || (d > 4 && d <= 5.2);
      if (lead) { stone.set(x, y, ST[4]); return; }
      const n = d <= 4 ? 12 : p, tone = d <= 4 ? GLASSES[3] : d > 12.6 ? GLASSES[p % 2 ? 2 : 1] : GLASSES[p % 2 ? 0 : 4];
      petals[n].set(x, y, mix(tone, [255, 240, 190], e < 0.2 && d < 17 ? 0.42 : 0.08));
      return;
    }
    const left = z - Z(x - 1, y), right = z - Z(x + 1, y), up = z - Z(x, y - 1), down = z - Z(x, y + 1);
    let t = 0.4 + clamp(left, 0, 3) * 0.13 + clamp(up, 0, 3) * 0.12 - clamp(right, 0, 3) * 0.08 - clamp(down, 0, 3) * 0.08;
    // the moon is up on the left: what stands out throws its shade to the right
    for (let k = 1; k <= 13; k++) if (Z(x - k, y - Math.round(k * 0.8)) > z + k * 0.62) { t -= 0.2; break; }
    const row = Math.floor(y / 4), id = hash2(Math.floor((x + (row % 2) * 4) / 8), row, 5);
    t += (id - 0.5) * 0.12 + (fbm(x / 13, y / 18, 3, 3) - 0.5) * 0.36 + (m === ROOF ? -0.03 + (y % 3 === 0 ? -0.07 : 0) : y % 4 === 0 || (x + (row % 2) * 4) % 8 === 0 ? -0.055 : 0);
    // rises out of the mist
    t += 0.1 * smooth(HH * 0.35, 0, y) + 0.08 * smooth(HH - 70, HH, y);
    stone.set(x, y, shade(ST, clamp(t), x, y, 0.45));
  });
  weather(stone);
  return { stone, glass, petals, door, pane };
}

/** Rain, ivy and small beasts of stone on the front. Here (x, y) are those of the scene. */
function weather(p: Px) {
  const ox = CX - HW, r = rng(801), at = (x: number, y: number): RGB => p.get(x - ox, y - TOPY), on = (x: number, y: number) => p.alpha(x - ox, y - TOPY) > 0, set = (x: number, y: number, c: RGB) => p.set(x - ox, y - TOPY, c);
  // water runs down from every ledge
  for (const [y, x0, x1] of [[227, 280, 425], [182, 280, 425], [149, 316, 325], [149, 380, 388], [139, 280, 318], [139, 386, 425], [257, 243, 262], [257, 442, 461]] as const)
    for (let x = x0; x < x1; x++) { const n = Math.floor(hash2(x, y, 31) ** 2 * 17); for (let j = 0; j < n; j++) if (on(x, y + j)) set(x, y + j, mix(at(x, y + j), ST[0], 0.34 * (1 - j / n))); }
  // chipped and patched stones
  for (let i = 0; i < 260; i++) { const x = r.int(CX - 108, CX + 108), y = r.int(100, FOOT - 3), w = r.int(2, 5), up = r.chance(0.5); etch(p, x - ox, y - TOPY, w, r.int(1, 3), (c) => (c[2] < 60 ? null : mix(c, up ? ST[6] : ST[1], 0.22))); }
  for (let i = 0; i < 26; i++) crack(p, r, r.range(20, HW * 2 - 20), r.range(130, HH - 14), r.int(5, 14), r.range(1, 2.1), ST[0], ST[5], { k: 0.6 });
  // beasts that spit the rain at the corners of the towers
  const beast = [".#..##..", "#######.", ".#######", "...#####", "....#.##"];
  for (const [x, y] of [[272, 134], [272, 176], [272, 221]] as const) for (const flip of [false, true]) beast.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "#") set(flip ? 703 - x - i : x + i, y + j, beast[j - 1]?.[i] === "#" ? ST[j > 2 ? 1 : 2] : flip ? ST[3] : ST[6]); }));
  // saints under small canopies, on the piers of the towers
  for (const x of [284, 314, 389, 419]) for (const y of [196, 243]) {
    for (let j = 0; j < 15; j++) for (let i = -2; i <= 2; i++) { const w = j < 3 ? 1 : j < 5 ? 0 : 2; if (Math.abs(i) <= w) set(x + i, y + j, i < 0 ? ST[6] : i === 0 ? ST[4] : ST[2]); else set(x + i, y + j, ST[0]); }
    for (const [i, j, k] of [[-3, -1, 6], [-2, -2, 6], [-1, -3, 6], [0, -4, 5], [1, -3, 4], [2, -2, 3], [3, -1, 3], [-3, 15, 6], [-2, 15, 6], [-1, 15, 5], [0, 15, 4], [1, 15, 4], [2, 15, 3], [3, 15, 3]] as const) set(x + i, y + j, ST[k]);
  }
  const IVY = ramp("#0b181c", "#12262a", "#1b3838", "#2c5250", "#4a766c"), s = (x: number, y: number) => [x - ox, y - TOPY] as const, solid = (x: number, y: number) => p.alpha(x, y) > 0 && p.get(x, y)[2] > 22;
  creeper(p, [s(470, 277), s(466, 256), s(462, 236), s(464, 220), s(458, 206)], IVY, { seed: 802, s: 3, wide: 6, dens: 5, where: solid });
  creeper(p, [s(452, 277), s(448, 262), s(441, 250), s(437, 240)], IVY, { seed: 803, s: 2, wide: 5, dens: 4, where: solid });
  creeper(p, [s(424, 277), s(426, 258), s(420, 240), s(423, 224), s(421, 210)], IVY, { seed: 804, s: 2, wide: 4, dens: 3.4, where: solid });
  creeper(p, [s(245, 277), s(249, 262), s(246, 244)], IVY, { seed: 805, s: 2, wide: 5, dens: 4, where: solid });
  creeper(p, [s(282, 277), s(281, 262), s(286, 250)], IVY, { seed: 806, s: 2, wide: 4, dens: 3, where: solid });
}

const AMBER = (_: number, y: number) => (y < 5 ? hex("#fff4cc") : y < 9 ? hex("#ffd673") : hex("#ffa844"));

/** Far needles of rock over the sea of mist, which goes dark further down. */
function far(): Px {
  const p = new Px(W, H), MIST = ramp("#4b5c8c", "#414f7c", "#2f3b63", "#1e2748", "#111731", "#0a0e20");
  p.rect(0, 268, W, H - 268, (x, y) => { const n = (fbm(x / 60, y / 9, 3, 6) - 0.5) * 16; return y + n < 274 ? null : shade(MIST, clamp((y + n - 280) / 104), x, y, 0.9); });
  for (const [seed, base, high, wide, t] of [[3, 292, 112, 40, ["#2b3763", "#374672", "#445582"]], [8, 326, 128, 56, ["#182044", "#222d54", "#2f3c66"]]] as const) {
    const tones = ramp(...t);
    for (let x = 0; x < W; x++) {
      let top = Infinity;
      for (let i = -1; i <= 1; i++) {
        const c = Math.floor(x / wide) + i, px = (c + 0.2 + 0.6 * hash2(c, 1, seed)) * wide, h = high * (0.35 + 0.65 * hash2(c, 2, seed));
        const d = Math.abs(x - px + (fbm(x / 7, c, 3, seed + 9) - 0.5) * 9) / (wide * (0.3 + 0.24 * hash2(c, 3, seed)) * (x < px ? 1 : 0.7));
        if (d < 1) top = Math.min(top, base - h * (1 - d ** 0.7) - (vnoise(x / 2.2, c, seed) - 0.5) * 7);
      }
      for (let y = Math.round(top); y < base; y++) { const v = smooth(base - 78, base - 8, y) * 5 + bayer4(x, y); if (v >= 5.4) continue; const l = fbm((x + y * 0.3) / 5, y / 26, 3, seed + 4); p.set(x, y, mix(shade(tones, clamp(0.45 + (l - 0.5) * 1.5), x, y, 0.5), MIST[seed > 5 ? 2 : 0], Math.floor(v) / 5)); }
    }
  }
  spires(p);
  return p;
}
/** Ledges, firs and the lamps of a few hermits on the needles. */
function spires(p: Px) {
  const r = rng(811), src = p.clone(), top = (x: number) => { for (let y = 0; y < 330; y++) if (src.alpha(x, y)) return y; return 330; };
  // the rock is split from top to bottom, and has small steps that keep the light of the moon
  etch(p, 0, 120, W, 200, (c, x, y) => {
    const d = y - top(x);
    if (d < 1 || y > 300) return null;
    const v = fbm(x / 2.4, y / 21, 3, 812), far = clamp(1 - (y - 200) / 90);
    if (Math.abs(v - 0.5) < 0.022) return mix(c, hex("#101838"), 0.4 * far);
    if (top(x - 1) > y - 1) return mix(c, hex("#7c90c4"), 0.42 * far);
    return hash2(x >> 2, y, 813) > 0.93 ? mix(c, hex("#6c80b6"), 0.3 * far) : null;
  });
  const peaks: number[] = [];
  for (let x = 14; x < W - 14; x++) { const y = top(x); if (y < 262 && [-5, 5].every((d) => top(x + d) < y + 22) && Array.from({ length: 21 }, (_, i) => top(x - 10 + i)).every((v) => v >= y) && !peaks.some((q) => Math.abs(q - x) < 16)) peaks.push(x); }
  for (const x of peaks) for (let i = 0; i < 5; i++) { const a = x + r.int(-13, 13), y = top(a); if (y < 270) fir(p, a, y + 2, r.range(3, 6), ramp("#1a2348", "#25305a", "#35437a", "#5265a0"), a); }
  // chapels where somebody still keeps a light
  for (const [i, x] of peaks.filter((_, n) => n % 2 === 0).entries()) {
    const y = top(x) + 2, c = ramp("#141c3c", "#222d56", "#3c4b80", "#6076ae");
    p.rect(x - 2, y - 7, 5, 7, (a) => c[a === x - 2 ? 3 : a < x + 1 ? 1 : 0]);
    for (let j = 0; j < 5; j++) p.rect(x - 3 + Math.ceil(j * 0.7), y - 8 - j, Math.max(1, 7 - Math.ceil(j * 0.7) * 2), 1, (a) => c[a < x ? 2 : 0]);
    p.rect(x, y - 15, 1, 3, c[2]).set(x, y - 4, hex("#ffc36a")).set(x, y - 5, hex("#ffdf9a"));
    if (i % 2) p.set(x + 7, y + 9, hex("#d9893c"));
  }
}

/** Half the width of the bridge at a row, and the rows where the steps begin. */
const half = (y: number) => 13 + (y - FOOT) * 0.92;
const STEPS = Array.from({ length: 15 }, (_, i) => FOOT + 140 * (i / 14.4) ** 2);
const STATUES = [0.045, 0.12, 0.25, 0.47] as const;

function bridge(lit: boolean): Px {
  const p = new Px(W, H), f = new Ink(W, H);
  const warm = (c: RGB, x: number, y: number): RGB => { if (!lit) return c; const k = clamp(1.1 - Math.hypot((x - CX) / 70, (y - FOOT + 10) / 96)), q = Math.floor(k * 5 + bayer4(x, y)) / 5; return [Math.min(255, c[0] * (1 + 0.9 * q) + 34 * q), c[1] * (1 + 0.3 * q) + 12 * q, c[2] * (1 - 0.3 * q)]; };
  // the rock that carries the church
  const ROCK: Stuff = { tones: ramp("#080b16", "#111729", "#1d2540", "#2d3858", "#445377", "#6a7f9f"), mid: 0.36, gain: 0.8, grit: 0.16, facet: 15, line: hex("#070913") };
  f.light = { x: -0.7, y: -0.6, z: 0.4 };
  f.piece([[CX - 128, FOOT - 6, 1], [CX - 70, FOOT - 12], [CX, FOOT - 8], [CX + 70, FOOT - 12], [CX + 126, FOOT - 5, 1], [CX + 116, FOOT + 26], [CX + 88, FOOT + 50], [CX + 74, FOOT + 100], [CX + 40, H + 30, 1], [CX - 50, H + 30, 1], [CX - 74, FOOT + 90], [CX - 96, FOOT + 44], [CX - 120, FOOT + 22]], ROCK, { round: 16 });
  f.p.map((c, x, y) => mix(c, hex("#3d4c78"), Math.floor(smooth(FOOT + 14, FOOT + 100, y) * 5 + bayer4(x, y)) / 6.4));
  roots(f.p, lit);
  p.blit(f.p, 0, 0);
  // steps
  for (let i = 0; i < STEPS.length; i++) {
    const y0 = Math.round(STEPS[i]), y1 = Math.round(STEPS[i + 1] ?? H + 20), rise = Math.max(1, Math.round((y1 - y0) * 0.36));
    for (let y = y0; y < Math.min(H, y1); y++) {
      const w = half(y), riser = y >= y1 - rise;
      for (let x = Math.ceil(CX - w); x < CX + w; x++) {
        const slab = Math.floor((x - CX) / (w * 0.3) + (i % 2) * 0.5 + 20), edge = Math.abs(((x - CX) / (w * 0.3) + (i % 2) * 0.5 + 20) % 1 - 0.5) > 0.5 - 0.7 / (w * 0.3), u = (y - y0) / (y1 - y0);
        const t = (riser ? 0.2 : 0.56 + 0.12 * u) + (hash2(slab, i, 5) - 0.5) * 0.14 + (fbm(x / (4 + w / 12), y / 3, 3, i) - 0.5) * 0.36 - (edge ? 0.2 : 0) + (y === y1 - rise - 1 ? 0.24 : 0) - 0.1 * smooth(0, w, x - CX);
        p.set(x, y, warm(shade(ST, clamp(t), x, y, 0.45), x, y));
      }
    }
  }
  // walls at both sides
  for (const s of [-1, 1]) for (let y = FOOT; y < H; y++) {
    const w = half(y), k = (y - FOOT + 14) / 130, t = 11 * k, high = 17 * k;
    for (let j = 0; j < t + 1; j++) {
      const x = Math.round(CX + s * (w + j));
      for (let v = 0; v < high; v++) p.set(x, Math.round(y - v), warm(shade(ST, clamp((s < 0 ? 0.3 : 0.44) + (fbm(x / 5, (y - v) / 5, 3, 9) - 0.5) * 0.4 - (v < 1 ? 0.2 : 0)), x, y, 0.4), x, y));
      p.set(x, Math.round(y - high), warm(shade(ST, clamp(0.74 - (j > t - 1 ? 0.2 : 0) + (vnoise(x / 3, y / 3, 3) - 0.5) * 0.3), x, y, 0.4), x, y));
    }
  }
  // statues of the old kings, on blocks
  for (const u of STATUES) for (const s of [-1, 1]) {
    const y = FOOT + 132 * u, k = (y - FOOT + 14) / 92, x = CX + s * (half(y) + 6 * k), S: Stuff = { tones: ST.map((c) => warm(c, x, y)), mid: 0.5, gain: 0.85, back: 0.12, grit: 0.1, line: hex("#080a14") };
    const g = new Ink(W, H, x, y, k);
    g.light = { x: -0.7, y: -0.6, z: 0.4 };
    g.piece([[-9, -24, 1], [9, -24, 1], [10, 6, 1], [-10, 6, 1]], S, { round: 5 }).piece([[-11, -28, 1], [11, -28, 1], [11, -23, 1], [-11, -23, 1]], S, { round: 3 });
    g.piece([[-6, -50], [6, -50], [8, -40], [9, -28, 1], [-9, -28, 1], [-8, -40]], S, { round: 5 });
    if (k > 0.4) { for (const a of [-4, 4]) g.on([[a * 0.6, -46], [a, -28]], S.tones[1]); g.piece([[-1, -48, 1], [1, -48, 1], [1, -28, 1], [-1, -28, 1]], S, { round: 1, mid: 0.8 }); }
    g.piece([[-7, -53], [0, -56], [7, -53], [8, -46], [0, -44], [-8, -46]], S, { round: 4 });
    g.piece([[0, -65], [-4, -62], [-4.5, -56], [0, -53], [4.5, -56], [4, -62]], S, { round: 4 });
    if (k > 0.4) g.piece([[-4, -62, 1], [-5, -68, 1], [-2, -65, 1], [0, -69, 1], [2, -65, 1], [5, -68, 1], [4, -62, 1]], S, { round: 2 }).piece([[-2.6, -60], [2.6, -60], [2, -55], [-2, -55]], S, { mid: 0.05, round: 2 });
    p.blit(g.p, 0, 0);
  }
  steps(p, lit);
  return p;
}
/** Cracks, moss and roots on the rock under the church, and the cells of the monks inside it. */
function roots(p: Px, lit: boolean) {
  const r = rng(821), on = (x: number, y: number) => p.alpha(x, y) > 0;
  for (let i = 0; i < 34; i++) crack(p, r, r.range(CX - 120, CX + 120), r.range(FOOT - 4, FOOT + 70), r.int(8, 26), r.range(0.6, 2.4), hex("#070913"), hex("#5f74a0"), { where: on, k: 0.7 });
  moss(p, CX - 130, FOOT - 14, 260, 60, ramp("#0f2024", "#1b3434", "#2c4e46", "#48745c"), { seed: 822, least: 0.4, deep: 7, where: on });
  for (let i = 0; i < 30; i++) { const x = r.range(CX + 66, CX + 124), y = FOOT + r.range(-2, 30), n = r.int(4, 13); for (let j = 0; j < n; j++) if (on(Math.round(x + Math.sin(j / 2) * 0.8), Math.round(y + j))) p.set(x + Math.sin(j / 2) * 0.8, y + j, j < 2 ? hex("#48745c") : hex("#16282c")); }
  for (const [x, y] of [[446, 289], [455, 300], [437, 304], [462, 287], [429, 292], [447, 312]] as const) {
    p.rect(x - 1, y - 1, 5, 6, hex("#0a0d19")).rect(x, y - 2, 3, 1, hex("#0a0d19"));
    p.rect(x, y, 3, 4, lit ? (_, b) => (b < y + 2 ? hex("#ffd98a") : hex("#e98a3a")) : hex("#151b30")).set(x + 1, y - 1, lit ? hex("#ffd98a") : hex("#151b30"));
    p.rect(x - 1, y + 5, 5, 1, hex("#62759e"));
    if (lit) for (let j = 0; j < 5; j++) for (let i = -2; i < 5; i++) if (bayer4(x + i, y + 6 + j) < 0.7 - j * 0.13 && on(x + i, y + 6 + j)) p.set(x + i, y + 6 + j, mix(p.get(x + i, y + 6 + j), hex("#c8702c"), 0.4));
  }
}
/** What people have left on the way up: candles by the walls, leaves and worn corners. */
function steps(p: Px, lit: boolean) {
  const r = rng(831);
  for (let i = 0; i < 40; i++) { const y = FOOT + 4 + r() ** 0.8 * 112, x = CX + r.range(-1, 1) * half(y) * 0.95; crack(p, r, x, y, r.int(4, 8 + (y - FOOT) / 8), r.range(-0.5, 0.7), ST[1], ST[6], { k: 0.55, fork: 0.02 }); }
  for (let i = 0; i < 90; i++) { const y = FOOT + 6 + r() * 114, side = r.sign(), x = CX + side * half(y) * (1 - r() ** 2 * 0.24), g = shade(ramp("#101f22", "#20392f", "#3a5c44"), r(), i, 0, 0.4); p.set(x, y, mix(p.get(Math.round(x), Math.round(y)), g, 0.7)); if (y > FOOT + 40) p.set(x - side, y, mix(p.get(Math.round(x - side), Math.round(y)), g, 0.5)); }
  for (const [i, u] of [0.03, 0.08, 0.15, 0.23, 0.33, 0.45, 0.6].entries()) for (const s of [-1, 1]) {
    const y = Math.round(FOOT + 132 * u), k = 0.4 + u * 1.9, x = Math.round(CX + s * (half(y) - 2 - 5 * k - (i % 2) * 2 * k)), h = Math.max(2, Math.round(4 * k)), w = Math.max(1, Math.round(1.6 * k));
    for (const [d, q] of (k > 0.8 ? [[0, 1], [-w - 1, 0.62], [w + 1, 0.4]] : [[0, 1]]) as [number, number][]) {
      const t = Math.max(1, Math.round(h * q));
      p.rect(x + d, y - t, w, t, (a) => (lit ? (a === x + d ? hex("#fff0c8") : hex("#e0a860")) : a === x + d ? hex("#8d98b4") : hex("#5a668a")));
      if (lit) p.rect(x + d, y - t - Math.max(1, Math.round(k)), Math.max(1, Math.round(k * 0.8)), Math.max(1, Math.round(k)), hex("#ffe08a"));
    }
    if (lit) for (let b = -2; b < 5 * k; b++) for (let a = -Math.round(8 * k); a <= 8 * k; a++) { const d = Math.hypot(a / (8 * k), b / (3.4 * k)), X = x + a, Y = y + b; if (d < 1 && p.alpha(X, Y) && bayer4(X, Y) < 0.8 * (1 - d)) p.set(X, Y, mix(p.get(X, Y), hex("#ff9a44"), 0.42)); }
  }
}

/** A column that fell long ago. The hourglass stands on what is left of it. */
const COLUMN = { x: 160, y: 269 };
function column(p: Px) {
  const f = new Ink(W, H, COLUMN.x, COLUMN.y), S: Stuff = { tones: ST.slice(0, 7), mid: 0.34, gain: 0.85, back: 0.1, grit: 0.16, line: hex("#05070e") }, r = rng(841);
  f.light = { x: -0.62, y: -0.66, z: 0.42 };
  f.piece([[-19, 70, 1], [19, 70, 1], [21, 88, 1], [-21, 88, 1]], S, { round: 4 }).piece([[-16, 63, 1], [16, 63, 1], [18, 71, 1], [-18, 71, 1]], S, { round: 3 });
  f.piece([[-13, 0, 1], [-4, -1], [6, 0], [13, 0, 1], [14, 3, 1], [12, 9, 1], [14, 16], [14, 64, 1], [-14, 64, 1], [-14, 20]], S, { round: 9 });
  for (const x of [-10, -6, -2, 2, 6, 10]) f.seam([[x, 6], [x * 1.04, 61]], S.tones[1], S.tones[4], -1, 0);
  for (const y of [21, 43]) f.seam([[-15, y - 1], [0, y + 1], [15, y - 1]], S.tones[0], S.tones[5]);
  f.on([[-14, 1], [14, 1]], S.tones[6], 2).on([[-13, 3], [13, 3]], S.tones[2]);
  const on = (x: number, y: number) => f.p.alpha(x, y) > 0;
  for (const [x, y, n, a] of [[4, 3, 22, 1.4], [-9, 24, 18, 1.8], [8, 45, 15, 2.2], [-4, 66, 12, 0.4]] as const) crack(f.p, r, COLUMN.x + x, COLUMN.y + y, n, a, S.tones[0], S.tones[5], { where: on });
  lichen(f.p, 136, 264, 50, 96, hex("#6f8a86"), { seed: 842, cover: 0.4, k: 0.34, size: 5, where: on });
  creeper(f.p, [[COLUMN.x + 15, COLUMN.y + 82], [COLUMN.x + 9, COLUMN.y + 62], [COLUMN.x + 11, COLUMN.y + 42], [COLUMN.x + 5, COLUMN.y + 26], [COLUMN.x + 8, COLUMN.y + 14]], ramp("#0b181c", "#142a2c", "#22423e", "#386256", "#5e8a78"), { seed: 843, s: 3, wide: 4, dens: 3, where: on });
  moss(f.p, 136, 326, 50, 30, ramp("#0f2024", "#1b3434", "#2c4e46", "#48745c"), { seed: 844, least: 0.38, deep: 4, where: on });
  p.blit(f.p, 0, 0);
  // drums that rolled away
  pebble(p, COLUMN.x - 40, KY - 1, 22, 13, S.tones, 5); pebble(p, COLUMN.x - 62, KY + 1, 11, 7, S.tones, 6); pebble(p, COLUMN.x + 27, KY, 9, 6, S.tones, 7);
}

/** The knight, on a ledge at this side of the abyss. */
function person(): Px {
  const p = new Px(W, H), k = pilgrim(), f = new Ink(W, H), r = rng(6);
  const ROCK: Stuff = { tones: ramp("#05070e", "#0b101d", "#151c2f", "#243049", "#3a4a69", "#62789a"), mid: 0.32, gain: 0.8, grit: 0.12, facet: 19, line: hex("#04050a") };
  f.light = { x: -0.4, y: -0.8, z: 0.36 };
  f.piece([[-20, KY + 4, 1], [60, KY - 4], [130, KY + 1], [190, KY - 6], [250, KY - 5], [292, KY + 2], [312, KY + 14, 1], [300, KY + 34], [318, H + 20, 1], [-20, H + 20, 1]], ROCK, { round: 12 });
  p.blit(f.p, 0, 0);
  for (let y = KY - 9; y < KY + 9; y++) for (let x = KX - 50; x < KX + 66; x++) { const d = Math.hypot((x - KX - 8) / 52, (y - KY) / 7); if (d < 1 && p.alpha(x, y) && bayer4(x, y) < 1.4 * (1 - d)) p.set(x, y, [4, 5, 10]); }
  column(p);
  p.blit(k.p, KX - 62, KY - 162);
  // dry grass, with the light of the lantern on it
  const G = ramp("#080b14", "#151c2c", "#2a3648", "#4a5a6c"), L = ramp("#1c1512", "#4a2f18", "#8a5a26", "#d29a48");
  for (let i = 0; i < 420; i++) { const x = r() ** 0.8 * 312, y = KY + r.range(-4, 30), near = Math.hypot(x - KX - 47, (y - KY) * 1.4) < 34 + r() * 16; if (p.alpha(Math.round(x), Math.round(y))) blade(p, x, y, r.range(4, 13), r.range(-3, 6), near ? L : G, r.range(0.2, 0.95)); }
  return p;
}

/** Craters with a lit edge, and the rays of the largest. */
function craters(p: Px) {
  const r = rng(851), m = p.w / 2, on = (x: number, y: number) => p.alpha(x, y) > 0, L = hex("#fffdee"), D = hex("#8197bb");
  for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.3; for (let d = 6; d < r.range(20, 40); d++) { const x = Math.round(m + 9 + Math.cos(a) * d), y = Math.round(m + 24 + Math.sin(a) * d); if (on(x, y) && hash2(x, y, 5) > 0.35) p.set(x, y, mix(p.get(x, y), L, 0.5)); } }
  for (const [u, v, s] of [[9, 24, 4.4], [-24, -14, 5], [-9, 8, 3], [20, -10, 4], [6, -26, 3.2], [-30, 12, 3], [28, 12, 2.6], [-16, 28, 3.4], [0, -8, 2.2], [14, 6, 2], [-6, -36, 2.2], [32, -4, 1.8], [-36, -2, 1.8], [-14, -24, 1.7], [22, 26, 2]] as const)
    p.ellipse(m + u, m + v, s, s * 0.92, (x, y) => { if (!on(x, y)) return null; const dx = (x + 0.5 - m - u) / s, dy = (y + 0.5 - m - v) / s, d = Math.hypot(dx, dy); return d > 0.66 ? mix(p.get(x, y), dx + dy > 0 ? L : D, 0.55) : mix(p.get(x, y), D, 0.34); });
  return p;
}

const crows = () => [-3, -1, 1, 2, 0].map((u) => { const p = new Px(11, 8), c = hex("#0a0c16"); p.path([[0, 3 + u], [3, 3 + Math.round(u / 3)], [5, 4], [7, 3 + Math.round(u / 3)], [10, 3 + u]], c); return p.rect(4, 4, 3, 1, c).set(5, 5, c); });

export async function compose() {
  const a = new SceneArt("dark-fantasy/cathedral", W, H, 270), sky = new Px(W, H), T = finer(ramp("#060818", "#0b1026", "#131a3a", "#1f2950", "#303c69", "#465486", "#5f6ea0"));
  sky.rect(0, 0, W, H, (x, y) => {
    const n = fbm(x / 90, y / 46, 5, 12), glowing = Math.exp(-(((x - 262) / 150) ** 2) - ((y - 140) / 120) ** 2);
    const c = shade(T, clamp(0.08 + 0.62 * smooth(0, 290, y) + 0.24 * glowing + (n - 0.5) * 0.4), x, y, 0.9);
    // a stain of magenta low in the sky
    const m = smooth(110, 230, y) * smooth(300, 240, y) * clamp((fbm(x / 70, y / 30, 4, 40) - 0.42) * 4 + (fbm(x / 30, y / 6, 3, 41) - 0.5) * 0.9), q = Math.floor(m * 6 + bayer4(x, y)) / 6;
    return q > 0 ? mix(c, hex("#a03a7c"), q * 0.42) : c;
  });
  a.add("sky", sky);
  // more stars, small ones, in the band that crosses the sky
  const dust = stars(W, 230, 900, ramp("#8fa4e0", "#c0b0e8", "#a8c0f0"), 17, { big: 0 });
  dust.map((c, x, y) => (fbm((x + y) / 60, (y - x * 0.5) / 34, 3, 18) > 0.56 ? c : null));
  a.add("stars", dust.blit(stars(W, 230, 210, ramp("#ffffff", "#bcd0ff", "#ffd9c0"), 7, { big: 0.07 }), 0, 0));
  a.add("moon", craters(moon(47, ramp("#6f84ac", "#8fa4c2", "#b0c2d2", "#ccd9dc", "#e6ecdf", "#f8f6e2"), { seed: 8 })), { x: 214, y: 92 });
  a.add("halo", glow(104, [90, 120, 170], 0.7, 7, 1.7), { x: 262 - 105, y: 140 - 105 });
  a.add("clouds", cloudBank(640, 130, ramp("#0d1330", "#18204a", "#283364", "#435386", "#7488b4"), { seed: 33, cover: 0.42, sx: 150, sy: 22, top: 0.2, bottom: 0.3, least: 40, lx: 0, ly: -3 }), { trim: false });
  a.add("far", far());
  const c = cathedral(), ox = CX - HW;
  a.add("church", c.stone, { x: ox, y: TOPY }).add("glass", c.glass, { x: ox, y: TOPY }).add("door", c.door, { x: ox, y: TOPY }).add("pane", c.pane, { x: ox, y: TOPY });
  c.petals.forEach((p, i) => a.add(`petal${i}`, p, { x: ox, y: TOPY }));
  a.add("bridge-dark", bridge(false)).add("bridge-lit", bridge(true)).add("knight", person());
  a.frames("hood", hoods()).frames("crow", crows());
  a.add("mist", mistBank(512, 90, [104, 126, 176], 5, { cover: 0.36 }), { trim: false }).add("mist2", mistBank(512, 60, [140, 158, 200], 9, { cover: 0.42 }), { trim: false });
  a.add("rose", glow(76, [255, 150, 60], 0.8, 8, 1.8), { trim: false }).add("lamp", glow(26, [255, 160, 70], 0.9, 5, 1.8), { trim: false }).add("little", glow(9, [255, 170, 80], 1, 4, 1.4), { trim: false }).add("spark", spark(), { trim: false });
  // the time left, in the window over the rose
  addCutFigures(a, AMBER, { outline: hex("#14070c") });
  a.add("timeGlow", haze(hex("#ff9238"), 0.46, 25, 6, 6), { trim: false });
  return a;
}
