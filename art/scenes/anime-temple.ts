import { furred, sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { crack, etch, fern, finer, fir, hut, lichen, moss, roundTree, tuft, wisps } from "../lib/detail";
import { bigText, text, textWidth } from "../lib/font";
import { potted, vine } from "../lib/house";
import * as N from "../lib/nature";
import { type Rng, cells, fbm, hash2, rng, vnoise } from "../lib/noise";
import { sunlight } from "../lib/daylight";
import { type NumeralStyle, addNumerals, smallWord } from "../lib/numerals";
import { type Fill, type Pt, Px, glow } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import { billow, cloudBank, skyGradient } from "../lib/sky";
import { type Painted, lantern } from "../lib/street";
import { type TempleTones, blossom, hall, miko, pagoda, slabs, stoneLantern } from "../lib/temple";

/**
 * Stairs up to a gate above the clouds at sunrise. The time is written in gold on the lacquered name board of the
 * gate, whose cherry boughs open one blossom after another, and the sun climbs behind it.
 */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 322;
const EYE = 3.4;
const F = 460;
const ZT = 14;
const DAY: TempleTones = { roof: hex("#5a7a9a"), rim: hex("#ffe0d0"), wood: hex("#e8604a"), wall: hex("#e0d0d0"), lit: hex("#fff0c0"), dark: hex("#7a4050") };
const VERM = hex("#f2553c");
const GOLD = ramp("#5e3a20", "#8e5c30", "#c88a3c", "#f0c070", "#ffeab4");
const MOSS = ramp("#3e5c3c", "#5c8046", "#88aa58", "#b0cc74");
const PETALS = ramp("#ffc0d8", "#ffdcea", "#f8a4c4", "#fff0f4");
const INK = hex("#4e3a54");
/** Stairs: first tread, depth and height of a step, how many. */
const STAIRS = { z: 4.4, run: 0.82, rise: 0.3, n: 10 };

// ───────────────────────── wood ─────────────────────────

/** A crack that follows the grain, `down` a pillar or along a beam, thin at both ends. */
function split(p: Px, r: Rng, x: number, y: number, n: number, down: boolean) {
  for (let i = 0; i < n; i++) {
    if (r.chance(0.12)) { const s = r.sign(); if (down) x += s; else y += s; }
    const a = down ? x : x + i, b = down ? y + i : y, k = 0.62 * Math.min(1, (i + 1) / 5, (n - i) / 5);
    etch(p, a, b, 1, 1, (c) => mix(c, mul(VERM, 0.34), k));
    etch(p, down ? a + 1 : a, down ? b : b + 1, 1, 1, (c) => mix(c, [255, 214, 190], k * 0.24));
  }
}

/** Vermilion over old wood: grain, long cracks, paint worn thin near the foot. `h` runs from the head to the foot. */
function pillar(h: number, seed: number): Px {
  const p = new Px(40, h), r = rng(seed);
  p.rect(0, 0, 40, h, (x, y) => mul(VERM, 0.97 + (fbm(x / 2.4, y / 44, 3, seed) - 0.5) * 0.24 + (fbm(x / 13, y / 22, 2, seed + 3) - 0.5) * 0.14));
  for (let i = 0; i < 13; i++) split(p, r, r.int(3, 36), r.int(6, h - 74), r.int(16, 54), true);
  etch(p, 0, h - 78, 40, 50, (c, x, y) => { const n = fbm(x / 3.4, y / 13, 3, seed + 7) - 0.69 + Math.max(0, 1 - Math.abs(y - h + 38) / 36) * 0.1; return n > 0 ? mix(c, hash2(x, y >> 1, seed) > 0.4 ? hex("#c8927a") : hex("#96503e"), Math.min(0.72, 0.3 + n * 6)) : null; });
  // cover of gilt bronze over the nail that holds the lower beam
  for (let k = 0; k < 6; k++) p.ellipse(20 + Math.cos(k * 1.047) * 2.8, 39.5 + Math.sin(k * 1.047) * 2.8, 1.8, 1.8, GOLD[k > 2 ? 3 : 2]);
  return p.ellipse(20, 39.5, 1.6, 1.6, GOLD[4]);
}
/** Black lacquer at its foot, with studs and a pattern of waves in bronze. */
function shoe(): Px {
  const p = new Px(44, 28).rect(0, 0, 44, 28, (x, y) => mul(hex("#4a3048"), 0.9 + Math.max(0, 1 - Math.abs(x - 15) / 5) * 0.5 + (fbm(x / 6, y / 3, 2, 6) - 0.5) * 0.2));
  for (let x = 0; x < 44; x++) { p.set(x, 5, GOLD[1]); if ((x % 11) < 9) p.set(x, Math.round(9 + Math.abs((x % 11) - 4) * 0.8), GOLD[2]); }
  for (let x = 5; x < 44; x += 11) p.rect(x - 1, 21, 3, 2, GOLD[2]).set(x - 1, 21, GOLD[4]);
  return p.rect(0, 26, 44, 2, hex("#8a7a86"));
}

/** Beam of the gate seen from the front, with plates of engraved bronze over its ends. */
function beam(w: number, h: number, seed: number): Px {
  const p = new Px(w, h), r = rng(seed);
  p.rect(0, 0, w, h, (x, y) => mul(VERM, (y === 0 ? 1.18 : y === h - 1 ? 0.72 : y === h - 2 ? 0.86 : 1) * (0.96 + (fbm(x / 40, y / 1.5, 3, seed) - 0.5) * 0.26)));
  for (let i = 0; i < 11; i++) split(p, r, r.int(16, w - 60), r.int(3, h - 4), r.int(14, 44), false);
  for (const s of [0, 1]) {
    const x0 = s ? w - 13 : 0;
    p.rect(x0, 0, 13, h, (x, y) => GOLD[y === 0 ? 4 : (x - x0 + y) % 9 === 0 ? 3 : x === (s ? x0 : x0 + 12) ? 1 : y > h - 3 ? 1 : 2]);
    p.ellipse(x0 + 6.5, h / 2, 3.6, 3.6, GOLD[1]).ellipse(x0 + 6.5, h / 2, 2.4, 2.4, GOLD[3]).set(x0 + 6, Math.floor(h / 2), GOLD[1]);
  }
  return p;
}

/** Curved top beam of the gate under its roof of copper, which begins to turn green. */
function kasagi(w: number, h: number): Px {
  const p = new Px(w, h), copper = hex("#5a3a54"), green = hex("#5c8488"), top = (x: number) => Math.round(9 * (1 - Math.abs((x + 0.5 - w / 2) / (w / 2)) ** 2.6));
  for (let x = 0; x < w; x++) {
    const u = Math.abs((x + 0.5 - w / 2) / (w / 2)), y = top(x), trim = Math.round(Math.max(0, u - 0.93) * 60), sheet = x % 15, old = clamp((fbm(x / 13, 2, 3, 41) - 0.5) * 3.2);
    for (let j = 0; j < 22 - trim; j++) {
      const roof = () => { const g = clamp(old * (1.25 - j * 0.12) + (hash2(x, j, 8) - 0.5) * 0.12); return mul(mix(copper, green, g * 0.62), (j === 6 ? 0.66 : j === 1 ? 1.16 : 1) * (sheet === 0 ? 0.62 : sheet === 1 ? 1.22 : 0.96 + hash2(Math.floor(x / 15), 2, 9) * 0.1) * (j === 4 && (sheet === 3 || sheet === 12) ? 1.5 : 1)); };
      const wood = () => mul(VERM, (j < 10 ? 1.12 : 0.95) * (0.93 + (fbm(x / 34, j / 1.6, 3, 12) - 0.5) * 0.28 + hash2(x >> 3, j >> 2, 4) * 0.06) * (j > 19 ? 0.72 : j > 17 ? 0.88 : 1));
      p.set(x, y + j, j < 1 ? mix(hex("#c8a0b0"), hex("#a8d0c8"), old * 0.6) : j < 7 ? roof() : j < 8 ? (x % 4 === 3 ? hex("#e8a880") : hex("#ffd0a8")) : wood());
    }
  }
  const r = rng(77);
  for (let i = 0; i < 12; i++) { const x = r.int(16, w - 50); split(p, r, x, top(x) + r.int(11, 17), r.int(12, 34), false); }
  // bronze over the two ends, and flowers of bronze where the pillars meet it
  for (let x = 0; x < w; x++) { const e = Math.min(x, w - 1 - x); if (e < 9) etch(p, x, top(x) + 8, 1, 13, (_, a, b) => (e === 8 ? GOLD[1] : (a + b) % 5 === 0 ? GOLD[3] : b - top(x) < 10 ? GOLD[4] : GOLD[2])); }
  for (const x of [w / 2 - 110, w / 2 + 110]) { const y = top(Math.round(x)) + 14; for (let k = 0; k < 6; k++) p.ellipse(x + Math.cos(k * 1.047) * 2.6, y + Math.sin(k * 1.047) * 2.6, 1.6, 1.6, GOLD[k > 2 ? 3 : 2]); p.ellipse(x, y, 1.6, 1.6, GOLD[4]); }
  return p;
}

// ───────────────────────── the board that tells the time ─────────────────────────

/** Where the board lies on the screen. Its frame begins eight rows below the crest. */
const BOARD = { x: 340, y: 110, w: 120, h: 68 };
/** Buds of the two boughs, in the order in which they open: up one side and down the other. */
const BUDS: readonly Pt[] = [[15, 53], [20, 45], [12, 39], [19, 32], [12, 26], [20, 21], [100, 21], [108, 26], [101, 32], [108, 39], [100, 45], [105, 53]];

/** The name board: black lacquer with cherry boughs in gold dust, in a frame carved as clouds, under the crest of the site. */
function board(): Px {
  const { w, h } = BOARD, p = new Px(w, h), lac = hex("#33233f");
  const round = (x: number, y: number, r: number, way: 1 | -1) => {
    p.ellipse(x, y, r + 1, r + 1, GOLD[0]).ellipse(x, y, r, r, (a, b) => GOLD[clamp(Math.round(2.6 - ((a + 0.5 - x) * 0.5 + (b + 0.5 - y)) / r * 1.5), 1, 4)]);
    for (let t = 0; t < 4.4; t += 0.16) { const q = r * (0.72 - t * 0.13); p.set(Math.floor(x + Math.cos(t * way + (way > 0 ? 0.6 : 2.5)) * q), Math.floor(y + Math.sin(t * way + (way > 0 ? 0.6 : 2.5)) * q), GOLD[0]); }
  };
  // a moulding with a carved band between two beads
  const box = (m: number, f: Fill) => p.rect(m, m + 7, w - m * 2, h - m * 2 - 7, f), bevel = (m: number, a: number, b: number, c: number): Fill => (x, y) => GOLD[y === m + 7 || x === m ? a : y === h - m - 1 || x === w - m - 1 ? c : b];
  box(2, GOLD[0]); box(3, bevel(3, 4, 3, 1)); box(4, (x, y) => GOLD[((x + y) % 7 < 2 ? 1 : (x + y) % 7 === 2 ? 4 : 3)]); box(7, bevel(7, 1, 2, 4)); box(8, GOLD[0]);
  // the lacquer: soft light across it, fine cracks, dust that has settled below
  const r = rng(12), inside = (x: number, y: number) => x > 9 && x < w - 10 && y > 15 && y < h - 9;
  p.rect(9, 15, w - 18, h - 23, (x, y) => mul(lac, (y < 17 ? 0.66 : 1) * (0.86 + fbm(x / 16, y / 2, 2, 7) * 0.26 + 0.42 * Math.max(0, 1 - Math.abs(x * 0.8 + y - 64) / 13) * 0.5)));
  for (let i = 0; i < 5; i++) crack(p, r, r.range(24, w - 24), r.range(18, h - 14), r.int(6, 13), r.range(0, 3), mul(lac, 0.6), undefined, { where: inside, k: 0.6 });
  // boughs in gold dust, with leaves, and the buds that will open
  const bough = (pts: readonly Pt[], a: number, b: number) => { p.taper(pts, a + 0.8, b + 0.4, (x, y) => (inside(x, y) ? GOLD[1] : null)).taper(pts.map(([x, y]): Pt => [x - 0.4, y - 0.4]), a * 0.6, 0.6, (x, y) => (inside(x, y) ? GOLD[hash2(x, y, 3) > 0.5 ? 4 : 3] : null)); };
  bough([[13, 59], [14, 48], [13, 37], [16, 27], [24, 18]], 2.4, 1); bough([[14, 48], [19, 45]], 1, 0.7); bough([[13, 37], [19, 32]], 1, 0.7); bough([[14, 33], [12, 25]], 0.9, 0.6);
  bough([[110, 17], [104, 26], [106, 38], [103, 49], [108, 57]], 2.4, 1); bough([[106, 24], [99, 21]], 1, 0.7); bough([[105, 34], [101, 32]], 1, 0.7); bough([[105, 40], [109, 39]], 0.9, 0.6); bough([[104, 46], [101, 45]], 0.9, 0.6);
  for (const [x, y] of [[16, 51], [16, 40], [22, 26], [15, 21], [104, 21], [109, 31], [103, 53], [104, 38]] as const) p.set(x, y, hex("#8ab468")).set(x + 1, y - 1, hex("#5c8a4c"));
  for (const [x, y] of BUDS) p.rect(x - 1, y - 1, 2, 2, hex("#d87a94")).set(x - 1, y - 1, hex("#ffc0d0")).set(x, y + 1, GOLD[1]);
  for (let i = 0; i < 46; i++) { const x = r.int(11, w - 12), y = r.int(17, h - 11); if (Math.min(x, w - x) < 28 + r.range(-8, 4)) p.set(x, y, mix(p.get(x, y), GOLD[3], 0.34)); }
  // clouds carved over its corners
  for (const s of [1, -1] as const) for (const [x, y, r] of [[5, 21, 2.6], [15, 10, 2.6], [7, 13, 4.6], [5, h - 14, 2.6], [15, h - 4, 2.6], [7, h - 6, 4.6]] as const) round(s > 0 ? x : w - x, y, r, s);
  // the crest: a tomato in a ring
  p.ellipse(60, 8.5, 8, 8, GOLD[0]).ellipse(60, 8.5, 7.2, 7.2, (_, y) => GOLD[y < 6 ? 4 : y < 12 ? 3 : 2]).ellipse(60, 8.5, 5.8, 5.8, hex("#241830"));
  p.ellipse(60, 9.4, 4.6, 4, (x, y) => (x + y < 66 ? hex("#ff8468") : x + y > 73 ? hex("#b8282c") : hex("#ea4634"))).set(57, 8, hex("#ffe0cc"));
  for (const [x, y] of [[60, 4], [60, 5], [59, 6], [60, 6], [61, 6], [57, 6], [58, 6], [62, 6], [63, 6], [58, 7], [60, 7], [62, 7]] as const) p.set(x, y, hex(y < 6 ? "#3c7a40" : "#6cb45a"));
  return p;
}

/** Figures in relief under gold leaf: light on their upper edge, copper where the leaf has rubbed off. */
const leaf: NumeralStyle = {
  w: 15, h: 24, t: 4.4, round: 5, foot: true, pad: 1, colon: 5,
  paint: (x, y, { d, side }) => { const c = mix(hex("#fff2c0"), hex("#f2b050"), smooth(3, 22, y)); return side < -0.34 ? mix(c, hex("#fffdf0"), 0.55) : side > 0.4 ? mix(c, hex("#a8602c"), 0.5) : hash2(x, y, 19) > 0.95 && d < 0.8 ? mix(c, hex("#d07a40"), 0.5) : c; },
  finish: (p) => p.outline(hex("#170e1f"), true),
};

/** A blossom of the board: half open, then open. */
function blossomed(open: boolean): Px {
  const p = new Px(9, 9), k = open ? 1 : 0.62;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566, x = 4.5 + Math.cos(a) * 2.3 * k, y = 4.5 + Math.sin(a) * 2.3 * k; p.ellipse(x, y, 1.75 * k + 0.2, 1.75 * k + 0.2, (b, c) => mix(hex("#ff9cc0"), hex("#fff2f6"), clamp(Math.hypot(b + 0.5 - 4.5, c + 0.5 - 4.5) / (3.6 * k)))); }
  p.set(4, 4, hex("#ffd45c"));
  if (open) p.set(3, 4, hex("#f06a94")).set(5, 4, hex("#f06a94")).set(4, 5, hex("#f06a94")).set(4, 3, hex("#f88cac"));
  return p.outline(hex("#5c2a48"));
}

/** Stand of pale cypress for offerings, with a sheet of white paper. The hourglass stands on it. */
function sanbo(): Px {
  const p = new Px(38, 17), c = ramp("#8e6450", "#c49a72", "#ecca9c", "#fff0d2");
  p.rect(6, 6, 26, 11, (x, y) => mul(c[x < 9 ? 3 : x > 28 ? 1 : 2], (y === 6 ? 0.56 : y === 16 ? 0.76 : 1) * (0.94 + (fbm(x / 3, y / 1.2, 2, 5) - 0.5) * 0.2)));
  p.poly([[19, 9], [21.6, 11.6], [21, 14], [17, 14], [16.4, 11.6]], hex("#5a3e48")).rect(6, 15, 26, 1, c[1]);
  p.rect(0, 0, 38, 6, (x, y) => (y < 2 ? c[3] : x === 0 || x === 37 ? c[1] : y === 5 ? c[0] : y === 4 ? c[1] : c[2]));
  return p.poly([[11, 1], [27, 1], [19, 9]], (x, y) => (x + y > 25 ? hex("#e4d6ea") : hex("#fffaf6")));
}

// ───────────────────────── rope, paper, cloth ─────────────────────────

function rope(w: number): Px {
  const p = new Px(w, 52), r = rng(35), straw = hex("#ecd49a"), y = (x: number) => 6 + 16 * (1 - ((x - w / 2) / (w / 2)) ** 2), thick = (x: number) => 2 + 3 * Math.sin((x / w) * Math.PI);
  // straws that have worked loose
  for (let i = 0; i < 40; i++) { const x = r.range(8, w - 8), s = r.sign(), n = r.int(2, 5), dx = r.range(-1.4, 1.4); for (let j = 0; j < n; j++) p.set(x + dx * j, y(x) + s * (thick(x) + j * 0.8), mul(straw, 0.66 + j * 0.06)); }
  // three strands, twisted
  for (let x = 0; x < w; x++) { const q = thick(x); for (let j = -Math.round(q); j <= Math.round(q); j++) { const t = (((x + j * 1.7) % 9) + 9) % 9 / 9; p.set(x, y(x) + j, mul(straw, (t < 0.12 ? 0.5 : 0.74 + 0.4 * Math.sin(t * Math.PI)) * (1.04 - (j / q) * 0.2) * (0.92 + hash2(x + j * 2, j, 6) * 0.16))); } }
  // paper folded into lightning
  for (const u of [0.18, 0.39, 0.61, 0.82]) {
    const x = Math.round(w * u), b = Math.round(y(x)) + 4;
    for (let k = 3; k >= 0; k--) { const dx = k % 2 ? 3 : -1, top = b + k * 6; p.poly([[x + dx - 4, top], [x + dx + 3, top + 2], [x + dx + 3, top + 8], [x + dx - 4, top + 6]], (a, c) => (k % 2 ? hex("#e6daee") : a > x + dx + 1 ? hex("#f2e8f4") : c < top + 2 && k ? hex("#d8c8e2") : hex("#fffcfa"))); }
    p.rect(x - 2, b - 3, 3, 3, hex("#fffaf6"));
  }
  // tassels of straw, bound with cord
  for (const u of [0.285, 0.5, 0.715]) {
    const x = w * u, b = Math.round(y(x)) + 3;
    p.poly([[x - 2.4, b], [x + 2.4, b], [x + 5, b + 14], [x - 5, b + 14]], (a, c) => mul(straw, (a % 2 ? 0.76 : 1.02) * (1.06 - ((a - x) / 5) * 0.14) * (c < b + 5 ? 0.92 : 1)));
    for (let a = -5; a < 5; a++) if (hash2(a, u * 90, 3) > 0.35) p.set(x + a, b + 14 + Math.floor(hash2(a, u * 70, 4) * 3), mul(straw, a % 2 ? 0.7 : 0.95));
    p.rect(x - 2.4, b + 3, 5, 2, (a) => (a % 2 ? hex("#a87c48") : hex("#7a5634")));
  }
  return p;
}

/** Tall cloth banner on a bamboo pole, tied to it with loops. */
function banner(h: number, s: string, c: RGB, flip: boolean): Px {
  const w = 26, p = new Px(w, h), x0 = flip ? 3 : 6, pole = flip ? 21 : 3, r = rng(h + (flip ? 5 : 0));
  p.rect(pole, 0, 2, h, (x, y) => { const n = y % 16; return mul(hex("#d8b878"), (n === 0 ? 0.55 : n === 1 ? 1.2 : 1) * (x === pole ? 1.08 : 0.8) * (0.94 + hash2(x, y >> 2, 4) * 0.1)); }).rect(flip ? 4 : 3, 3, 19, 1, hex("#8a6a40")).set(flip ? 3 : 22, 2, hex("#5a4028"));
  const len = Math.min(h - 18, 78), fold = (x: number, y: number) => 0.9 + 0.15 * Math.sin(y / 9 + x / 6) + 0.07 * Math.sin(y / 3.4 - x / 2.4);
  p.rect(x0, 4, 16, len, (x, y) => { const u = x - x0, end = 4 + len - y; if (end < 3 && hash2(x, 3, h) < 0.4 - end * 0.12) return null; return mul(c, fold(x, y) * (u === 0 || u === 15 ? 0.78 : y < 6 ? 0.82 : 1)); });
  // petals and water dyed into its lower end, a hem with stitches
  etch(p, x0 + 1, 4 + len - 17, 14, 14, (a, x, y) => (Math.abs(y - (4 + len - 9) - Math.sin((x - x0) * 0.8) * 1.5) < 0.6 || Math.abs(y - (4 + len - 5) - Math.sin((x - x0) * 0.8 + 1.4) * 1.5) < 0.6 ? mix(a, hex("#fff6e8"), 0.55) : null));
  for (let i = 0; i < 4; i++) { const x = x0 + r.int(2, 12), y = 4 + len - r.int(12, 17); etch(p, x, y, 2, 2, (a) => mix(a, hex("#ffdce8"), 0.7)); }
  for (let y = 7; y < len; y += 3) for (const x of [x0 + 1, x0 + 14]) etch(p, x, y, 1, 1, (a) => mix(a, hex("#fff6e8"), 0.3));
  text(p, "s12", s, x0 + 2, 9, (x, y) => mul(hex("#fff6e8"), 0.55 + fold(x, y) * 0.46), { vertical: true, gap: 1 });
  for (let y = 6; y < len; y += 9) p.rect(flip ? 19 : 3, y, 4, 2, (_, b) => (b === y ? hex("#fff6e8") : hex("#d0c0cc")));
  return p;
}

/** Strips of paper with bad fortunes, knotted to cords and left behind. */
function knots(w: number, h: number): Px {
  const p = new Px(w, h), r = rng(5), c = hex("#7a4c38");
  for (let y = 7; y < h - 8; y += 8) {
    p.line(3, y, w - 3, y, hex("#c8b8a8"));
    for (let x = 4; x < w - 5; x += 3) if (r.chance(0.9)) { const q = mul(r.chance(0.16) ? hex("#ffd0dc") : hex("#fffaf2"), r.range(0.8, 1)), a = r.int(2, 5), b = r.int(1, 4); p.rect(x, y - 1, 2, 2, q).rect(x, y + 1, 1, a, q).rect(x + 1, y + 1, 1, b, mul(q, 0.8)).set(x, y, mul(q, 0.7)); }
  }
  p.rect(0, 0, 3, h, (x, y) => mul(c, (x === 0 ? 1.3 : x === 2 ? 0.75 : 1.05) * (0.9 + fbm(x, y / 9, 2, 3) * 0.2))).rect(w - 3, 0, 3, h, (x, y) => mul(c, (x === w - 3 ? 1.1 : 0.72) * (0.9 + fbm(x, y / 9, 2, 4) * 0.2)));
  return p.rect(0, 0, w, 3, (x, y) => mul(c, (y === 0 ? 1.4 : y === 2 ? 0.7 : 1) * (0.92 + fbm(x / 8, y, 2, 6) * 0.16))).rect(0, 0, w, 1, (x) => (x % 7 === 3 ? hex("#ffc8dc") : null));
}

// ───────────────────────── stone ─────────────────────────

/** Stone fox that guards the gate, with a red bib. */
function fox(flip: boolean): Px {
  const p = new Px(34, 52), s = ramp("#8a7c92", "#a89aac", "#c8bcc8", "#ece2e6"), n = (k: number) => (x: number, y: number) => mul(s[k], 0.9 + hash2(x, y, 5) * 0.1 + fbm(x / 4, y / 4, 2, 8) * 0.12);
  p.rect(3, 40, 28, 12, n(1)).rect(1, 38, 32, 3, n(3)).rect(3, 41, 28, 1, s[0]).rect(1, 50, 32, 2, n(2));
  p.taper([[25, 36], [32, 26], [29, 12]], 7, 3, n(2)).ellipse(18, 30, 8, 9, n(2)).ellipse(14, 24, 5.6, 8, n(3)).rect(9, 26, 3, 12, n(3)).rect(14, 28, 3, 10, n(2));
  // fur cut into the stone: tail, haunch, chest and toes
  p.path([[27, 34], [31, 26], [29, 15]], s[1]).path([[25, 33], [29, 26], [28, 18]], s[1]).path([[13, 34], [14, 27], [19, 24], [24, 27], [25, 33]], s[1]).path([[14, 35], [18, 38], [24, 37]], s[0]);
  for (const [x, y] of [[11, 29], [13, 31], [12, 33], [15, 29], [21, 29], [23, 31], [20, 33]] as const) p.line(x, y, x - 1, y + 2, s[1]);
  p.rect(9, 37, 8, 1, s[0]).set(10, 36, s[1]).set(15, 36, s[1]).line(13, 28, 13, 37, s[0]);
  p.poly([[1, 15], [8, 9], [17, 10], [17, 18], [8, 19]], n(3)).poly([[9, 11], [9, 1], [13, 9]], n(2)).poly([[13, 10], [16, 1], [18, 11]], n(3)).line(7, 14, 10, 13, hex("#4a3a50")).rect(1, 15, 2, 1, hex("#4a3a50"));
  // red inside its ears and round its eye, whiskers, the line of its mouth
  p.line(10, 4, 11, 8, hex("#d8707a")).line(15, 5, 16, 9, hex("#e88890")).set(11, 12, hex("#e85a5a")).set(6, 14, hex("#e85a5a")).line(2, 17, 7, 17, s[1]).set(5, 16, s[1]).set(13, 15, s[2]).set(14, 13, s[2]).line(12, 17, 15, 16, s[2]);
  p.poly([[8, 19], [18, 18], [17, 28], [9, 27]], (x, y) => mul(hex("#e8403c"), (x < 12 ? 1.1 : 0.85) * ((x + (y >> 2)) % 4 === 0 ? 0.82 : 1))).rect(8, 18, 10, 2, hex("#ffd070")).line(9, 27, 17, 28, hex("#fff0e0")).ellipse(12.5, 21.5, 1.4, 1.4, GOLD[3]).set(12, 21, GOLD[4]);
  crack(p, rng(4), 26, 41, 10, 1.7, s[0], s[3]);
  moss(lichen(p, 0, 0, 34, 52, hex("#b8c096"), { seed: 14, cover: 0.24, k: 0.4, size: 5 }), 0, 24, 34, 28, MOSS, { seed: 15, least: 0.56, deep: 3 });
  text(p.rect(7, 42, 19, 9, s[2]).rect(7, 42, 19, 1, s[0]), "s8", "奉納", 9, 40, INK, { gap: 1 });
  // the bib is cloth and stays clean
  etch(p, 8, 18, 10, 10, (c, x, y) => (c[1] > c[0] ? mul(hex("#e8403c"), y % 3 ? 1 : 0.86) : null));
  p.rim(1, 0, (c) => mix(c, hex("#fff0dc"), 0.3)).rim(0, -1, (c) => mix(c, hex("#fff0dc"), 0.36));
  return flip ? mirrored(p, 7, 42, 19, 9) : p;
}
/** Mirrors a picture but keeps the writing in a box of it legible. */
function mirrored(p: Px, x: number, y: number, w: number, h: number): Px {
  const q = new Px(p.w, p.h).blit(p, 0, 0, { flipX: true });
  return q.blit(p.crop(x, y, w, h), x, y);
}

/** Small stone child with a knitted cap, asleep or in prayer. */
function jizo(h: number, cap: RGB): Px {
  const w = Math.round(h * 0.6), p = new Px(w, h), c = w / 2, st = (x: number, y: number) => mul(hex("#c8bcc4"), (x < c ? 1.1 : 0.84) * (0.9 + hash2(x, y, 3) * 0.12 + fbm(x / 3, y / 3, 2, 9) * 0.1)), dark = hex("#7a6a7a");
  p.poly([[c - w * 0.32, h * 0.44], [c + w * 0.32, h * 0.44], [c + w * 0.44, h], [c - w * 0.44, h]], st).ellipse(c, h * 0.3, w * 0.33, h * 0.21, st);
  for (const u of [-0.2, 0, 0.2]) p.line(c + u * w, h * 0.74, c + u * w * 1.3, h - 3, dark);
  p.rect(c - w * 0.44, h - 2, w * 0.88, 2, (x) => mul(hex("#b0a4ae"), x < c ? 1.1 : 0.8));
  p.ellipse(c, h * 0.19, w * 0.37, h * 0.16, (x, y) => (y < h * 0.25 ? mul(cap, (x % 2 ? 1.05 : 0.84) * (y % 3 === 0 ? 0.92 : 1)) : null)).rect(c - w * 0.36, h * 0.25 - 1, w * 0.72, 2, (x) => mul(cap, x % 3 === 0 ? 0.74 : 1.14)).ellipse(c, h * 0.04 + 1, 1.8, 1.6, mul(mix(cap, [255, 255, 255], 0.4), 1));
  p.poly([[c - w * 0.3, h * 0.48], [c + w * 0.3, h * 0.48], [c + w * 0.2, h * 0.72], [c - w * 0.2, h * 0.72]], (x, y) => mul(hex("#e8403c"), y > h * 0.72 - 1.6 ? 1.2 : x > c + w * 0.1 ? 0.84 : 1)).rect(c - w * 0.3, h * 0.47, w * 0.6, 1, hex("#fff0e0")).rect(c - 1, h * 0.47, 2, 3, hex("#ffd070"));
  // eyes closed, a smile, warm cheeks
  const y = Math.round(h * 0.33);
  for (const s of [-1, 1]) { const x = Math.round(c + s * w * 0.16) - (s > 0 ? 0 : 1); p.rect(x, y, 2, 1, INK).set(x + (s > 0 ? 2 : -1), y - 1, mix(INK, hex("#c8bcc4"), 0.4)).set(x + (s > 0 ? 1 : 0), y + 2, hex("#e89a98")); }
  p.rect(c - 1, y + 3, 2, 1, dark);
  return moss(p, 0, h - 9, w, 9, MOSS, { seed: h, least: 0.42, deep: 3, where: (x, b) => { const q = p.get(x, b); return q[0] - q[1] < 60; } });
}

/** The name of the gate on its two lanterns: ink lets no light through. */
function named(l: Painted): Painted {
  const q = new Px(17, 25), ink = hex("#3a1218");
  text(q, "s8", "暁", 5, 2, ink); text(q, "s8", "雲", 5, 10, ink);
  q.each((x, y, i) => { if (q.d[i + 3]) { l.img.set(x, y, ink); l.emit?.erase(x, y); } });
  return l;
}

/** Paper lamp on the stairs: lattice, a painted blossom and feet. */
function andon(h: number): { img: Px; emit: Px } {
  const w = Math.round(h * 0.62), wood = hex("#4a3048"), img = new Px(w, h).rect(0, 0, w, h - 1, (x, y) => mul(wood, x === 0 || y === 0 ? 1.7 : x === w - 1 ? 0.7 : y === h - 2 ? 0.6 : 1)).rect(0, h - 1, 3, 1, wood).rect(w - 3, h - 1, 3, 1, wood);
  const lit = (x: number, y: number) => mul(mix(hex("#fff0c0"), hex("#ffb868"), y / h), (0.94 + fbm(x / 2.4, y / 5, 2, h) * 0.1) * (1.06 - Math.abs(x + 0.5 - w / 2) / w * 0.3));
  img.rect(2, 2, w - 4, h - 6, lit).rect(w >> 1, 2, 1, h - 6, hex("#8a5a4a")).rect(2, h >> 1, w - 4, 1, hex("#8a5a4a")).rect(2, (h >> 1) - Math.round(h * 0.24), w - 4, 1, hex("#c88c64")).rect(1, h - 4, w - 2, 1, mul(wood, 1.5));
  const x = (w >> 1) + 3 + (w > 17 ? 1 : 0), y = (h >> 1) + Math.round(h * 0.2);
  for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]] as const) img.set(x + a, y + b, hex("#f08aa0"));
  img.set(x, y, hex("#ffe080"));
  return { img, emit: new Px(w, h).rect(2, 2, w - 4, h - 6, (a, b) => (a === w >> 1 || b === h >> 1 ? null : [255, 255, 255])) };
}

/** Glaze on a flower pot: a bright streak, a painted wave and the ring it stands on. */
function glazed(p: Px, pot: RGB): Px {
  const c = p.w / 2, y0 = p.h - 12;
  return etch(p, 0, y0, p.w, 12, (q, x, y) => {
    if (q[1] > q[0] * 1.15 && q[1] > q[2] * 1.15) return null;
    if (y > p.h - 2) return mul(pot, 0.56);
    if (y < y0 + 2) return mul(q, x < c - 3 ? 1.12 : x > c + 3 ? 0.8 : 1);
    if (x === Math.floor(c - 3)) return mix(q, [255, 255, 255], 0.45);
    return Math.abs(y - (y0 + 6) - Math.sin(x * 1.5) * 0.9) < 0.6 ? mix(q, hex("#fff4e8"), 0.5) : mul(q, x > c + 2 ? 0.86 : 1);
  });
}

/** Lantern of stone with moss on its hat and petals that have come down on it. */
function mossy(h: number): { img: Px; emit?: Px } {
  const p = stoneLantern(h, hex("#c8bcc8"), hex("#ffe08a")), { img } = p, w = img.w, r = rng(h), stone = (x: number, y: number) => !p.emit?.alpha(x, y);
  img.map((c, x, y) => (stone(x, y) ? mul(c, 0.94 + fbm(x / 3, y / 3, 3, 6) * 0.14) : c));
  for (let i = 0; i < 5; i++) crack(img, r, r.range(w * 0.2, w * 0.8), r.range(h * 0.14, h * 0.5), r.int(6, 15), r.range(0.8, 2.3), hex("#7a6a78"), hex("#f4e8ec"), { where: stone });
  lichen(img, 0, 0, w, h, hex("#c4c89c"), { seed: h + 1, cover: 0.3, k: 0.42, where: stone });
  moss(img, 0, 0, w, h, MOSS, { seed: h + 2, least: 0.46, deep: 5, where: stone });
  img.rim(0, -1, (c) => mix(c, hex("#fff2e4"), 0.4));
  for (let i = 0; i < 16; i++) { const x = r.int(2, w - 3); let y = 0; while (y < h && !img.alpha(x, y)) y++; if (y < h * 0.4) img.rect(x, y - (r() > 0.6 ? 1 : 0), 2, 1, r.pick(PETALS)); }
  return p;
}

/** The dry wall beside the stairs, at four times the size it had: the same stones, now hewn, cracked and green in their joints. `far` = the side of the picture that is up the stairs. */
function rampart(far: -1 | 1): Px {
  const w = 800, h = 480, size = 64, seed = 84, tones = ramp("#c0b0bc", "#ccbcc6"), p = new Px(w, h), edge = new Float32Array(w * h);
  const at = (x: number, y: number) => { const [a, b, id] = cells(x / size, y / (size * 0.72), seed); return [b - a, id] as const; };
  const step = (x: number) => { const z = 3.4 + (far > 0 ? x : w - x) * (9.2 / w), y = z < STAIRS.z ? 0 : STAIRS.rise * (Math.floor((z - STAIRS.z) / STAIRS.run) + 1); return ((3.42 - y) / 5) * h; };
  p.rect(0, 0, w, h, (x, y) => {
    const [e, id] = at(x, y), rough = fbm(x / 9, y / 9, 4, seed + 1), c = tones[Math.floor(id * tones.length * 0.999)];
    edge[y * w + x] = e;
    if (e < 0.085) return mul(c, 0.36 + e * 1.9 + rough * 0.12);
    const light = (at(x, y + 4)[0] - at(x, y - 4)[0]) * 0.62 + (at(x - far * 4, y)[0] - at(x + far * 4, y)[0]) * 0.4, tool = id > 0.45 && vnoise((x + y * 0.7) / 2.1, (x * 0.7 - y) / 13, seed + 4) > 0.72 ? 0.9 : 1;
    return mul(mix(c, id > 0.7 ? hex("#c8b0b0") : hex("#b0b0c4"), (id * 7.3) % 1 * 0.3), Math.min(1.24, (0.84 + e * 0.26 + (rough - 0.5) * 0.42 + clamp(light, -0.24, 0.26) - (y / h) * 0.1 + (hash2(x, y, 5) - 0.5) * 0.07) * tool) * (e < 0.14 ? 0.86 : 1));
  });
  const on = (x: number, y: number) => p.inside(x, y) && edge[y * w + x] > 0.1, r = rng(far > 0 ? 841 : 857);
  for (let i = 0; i < 34; i++) crack(p, r, r.range(10, w - 10), r.range(12, h - 60), r.int(14, 44), r.range(0.5, 2.6), hex("#64525e"), hex("#f0e4ea"), { where: on, k: 0.72, fork: 0.06 });
  // rain that comes over the top
  etch(p, 0, 0, w, 210, (c, x, y) => { const n = vnoise(x / 5, y / 90, 61) * (1 - y / 210) - 0.42; return n > 0 ? mul(c, 1 - Math.min(0.26, n * 0.9)) : null; });
  lichen(p, 0, 0, w, h, hex("#dcd6b8"), { seed: 9, cover: 0.27, k: 0.46, size: 11, where: on });
  lichen(p, 0, 0, w, h, hex("#a4b88c"), { seed: 10, cover: 0.25, k: 0.4, size: 15, where: on });
  moss(p, 0, 0, w, h, MOSS, { seed: 11, least: 0.47, deep: 10, where: on });
  etch(p, 0, 0, w, h, (c, x, y) => (edge[y * w + x] < 0.1 && fbm(x / 26, y / 20, 3, 21) > 0.5 ? mix(c, MOSS[hash2(x, y, 22) > 0.55 ? 1 : 0], 0.78) : null));
  // where the steps meet it: earth, moss, and the petals nobody sweeps
  for (let x = 0; x < w; x++) { const y0 = step(x), n = 5 + fbm(x / 16, 3, 3, 31) * 26; etch(p, x, Math.round(y0 - n), 1, Math.ceil(n) + 8, (c, a, b) => { const t = (b - (y0 - n)) / n; return hash2(a, b, 32) < t * 0.9 ? mix(c, MOSS[clamp(Math.floor((1 - t) * 3 + hash2(b, a, 33) * 1.4), 0, 3)], 0.72) : null; }); }
  for (let i = 0; i < 260; i++) { const x = r.int(0, w - 4), y = step(x) - r() ** 2 * 26; p.ellipse(x, y, 2.2, 1.4, r.pick(PETALS)); }
  // what grows out of the joints
  const green = ramp("#33553a", "#4f7d44", "#7ca650", "#a8cc70");
  for (let tries = 0, done = 0; tries < 900 && done < 17; tries++) {
    const x = r.int(20, w - 20), y = r.int(60, h - 90);
    if (edge[y * w + x] > 0.05 || y > step(x) - 30) continue;
    if (done % 3) fern(p, r, x, y, r.int(15, 24), green, 7); else { tuft(p, r, x, y, r.int(14, 22), green, { n: 9 }); for (let k = 0; k < 4; k++) p.ellipse(x + r.int(-8, 8), y - r.int(10, 20), 1.8, 1.8, hex(k % 2 ? "#fff4f8" : "#d8b0f0")); }
    done++;
  }
  // worn edge of the top course
  return etch(p, 0, 0, w, 5, (c, x, y) => (hash2(x >> 3, 1, 8) > 0.15 ? mix(c, hex("#fff0ea"), y < 3 ? 0.6 : 0.3) : null));
}

/** Tread or front of a step at three times the size it had: the same slabs, polished by feet in the middle and green near the walls. */
function stair(h: number, tones: RGB[], seed: number, front: boolean): Px {
  const k = 3, w = 300 * k, H1 = h * k, sw = 60 * k, sh = 40 * k, p = slabs(w, H1, tones, seed, sw, sh), r = rng(seed * 31 + 7), off = Math.floor(hash2(0, 3, seed) * sw);
  const old = (x: number, y: number) => fbm(x / 24, y / 11, 3, seed + 5) + Math.abs((x / w) * 2 - 1) ** 5 * 0.3;
  etch(p, 0, 0, w, H1, (c, x, y) => {
    const u = (x + off) % sw, n = old(x, y), mid = 1 - Math.abs((x / w) * 2 - 1);
    if (u < 2) return n > 0.63 ? MOSS[hash2(x, y, 3) > 0.6 ? 1 : 0] : mul(tones[0], front ? 0.5 : 0.56);
    let t = (u < 4 ? 1.1 : 1) * (0.95 + (fbm(x / 5, y / 5, 3, seed + 6) - 0.5) * 0.24 + (hash2(x, y, seed) - 0.5) * 0.05);
    if (front) t *= (vnoise(x / 1.5, y / 9, seed + 2) > 0.7 ? 0.92 : 1) * (y > H1 - 5 ? 0.8 : 1); else t *= 0.97 + mid * 0.07 * vnoise(x / 34, y / 12, seed + 8);
    const q = mul(c, t), wet = n - (front ? 0.79 - (y / H1) * 0.09 : 0.8);
    return wet > 0 && wet * 9 > bayer4(x, y) ? mix(q, MOSS[clamp(Math.floor(1 + hash2(x, y, 6) * 2.4), 0, 3)], 0.6) : q;
  });
  for (let i = 0; i < 3; i++) crack(p, r, r.range(40, w - 40), front ? 1 : r.range(2, H1 - 6), r.int(10, front ? 26 : 34), front ? 1.57 : r.range(0, 3), mul(tones[0], 0.46), hex("#fff4f4"), { k: 0.7 });
  lichen(p, 0, 0, w, H1, hex("#d4d0b0"), { seed: seed + 9, cover: 0.22, k: 0.36, size: 9 });
  // petals gather behind, at the foot of the next step, and at the sides
  const n = front ? 16 : 120;
  for (let i = 0; i < n; i++) { const x = r.chance(0.5) ? r.range(0, w) : r.sign() > 0 ? w - r() ** 2 * 200 : r() ** 2 * 200, y = front ? r.range(2, H1) : r() ** 1.8 * H1; p.ellipse(x, y, front ? 1.6 : 2, front ? 1.6 : 1.5, r.pick(PETALS)); }
  return p;
}

function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.72, 0.6, 0.78];
  w.ground = [0.52, 0.42, 0.5];
  const stone = ramp("#d8ccd0", "#cabfc8", "#e2d6d6", "#d0c4cc");
  const { z: z0, run, rise, n } = STAIRS;
  for (let i = 0; i < n; i++) {
    const z = z0 + i * run;
    const y = rise * (i + 1);
    w.floor(-3.7, y, z, 7.4, run + 0.02, { img: stair(34, stone, 20 + i, false) }, { id: 900 + i });
    w.front(-3.7, y, z, 7.4, rise, { img: stair(12, ramp("#dcc6de", "#e6d2e2", "#d4bcd8"), 40 + i, true) }, { id: 900 + i });
    // the edge, chipped here and there
    w.front(-3.7, y, z - 0.006, 7.4, 0.035, { img: new Px(900, 4).rect(0, 0, 900, 4, (x, v) => mul(hex("#f4e8e4"), vnoise(x / 7, i * 3, 5) > 0.76 && v > 0 ? 0.74 : 0.94 + hash2(x >> 2, i, 6) * 0.08)) }, { id: 900 + i });
  }
  const top = rise * n;
  const zt = z0 + n * run;
  w.floor(-14, top, zt - 0.8, 28, 3.6, { img: slabs(700, 90, stone, 71, 34, 26) });
  // side walls and green slopes
  const slope = (top - 0) / (zt - z0);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -4.5 : 3.7;
    w.quad([x, top + 0.42, zt], [0.8, 0, 0], [0, -slope * (zt - z0 + 1), -(zt - z0 + 1)], { img: slabs(30, 330, stone, 80 + s, 60, 30) });
    w.side(s < 0 ? -3.7 : 3.7, top + 0.42, z0 - 1, zt, 5, s < 0 ? 1 : -1, { img: rampart(s < 0 ? 1 : -1) });
    const cap = new Px(58, 36).rect(0, 0, 58, 36, (a, b) => mul(hex("#d8ccd0"), (b < 3 ? 1.12 : b === 10 ? 0.6 : 1) * (0.86 + fbm(a / 6, b / 6, 3, 80 + s) * 0.26)));
    w.front(x, top + 0.42, zt - 0.01, 0.8, 0.5, { img: moss(lichen(cap, 0, 0, 58, 36, hex("#c4c8a4"), { seed: 3, cover: 0.3 }), 0, 0, 58, 36, MOSS, { seed: 4 + s, least: 0.44, deep: 9 }) });
    const g = new Px(420, 330).rect(0, 0, 420, 330, (a, b) => mul(ramp("#6aa85a", "#7ab85e", "#8cc868", "#5c9a56")[Math.floor(fbm(a / 7, b / 7, 3, 9) * 4)], 0.86 + hash2(a, b, 4) * 0.26));
    for (let k = 0; k < 900; k++) g.rect(hash2(k, 1) * 418, hash2(k, 2) * 328, 2, 1, hash2(k, 3) > 0.5 ? hex("#ffc4dc") : hex("#ffe4ee"));
    w.quad([s < 0 ? -16.5 : 4.5, top + 0.2, zt + 0.8], [12, 0, 0], [0, -slope * 10, -10], { img: g }, { noOutline: true });
  }
  // the gate; wedges hold its lower beam
  const ring = new Px(44, 3).rect(0, 0, 44, 3, (x, y) => GOLD[y === 0 ? 4 : x % 4 === 1 && y === 1 ? 1 : y === 2 ? 2 : 3]);
  for (const s of [-1, 1]) {
    w.pole(s * 3.35, ZT, 0.4, top, top + 6.3, { img: pillar(210, s + 30) });
    w.pole(s * 3.35, ZT, 0.45, top, top + 0.85, { img: shoe() }).pole(s * 3.35, ZT, 0.46, top + 0.82, top + 0.92, { img: ring });
    for (const d of [-0.64, 0.4]) w.box(s * 3.35 + d, top + 5.51, ZT - 0.24, 0.24, 0.17, 0.48, { front: { color: mul(VERM, 1.08) }, side: { color: mul(VERM, 0.8) }, top: { color: VERM } });
  }
  const ks = F / ZT;
  const yOf = (y: number) => HZ - (y - EYE) * ks;
  w.box(-4.35, top + 5.35, ZT - 0.2, 8.7, 0.5, 0.4, { front: { img: beam(286, 16, 19) }, side: { color: mul(VERM, 0.8) }, bottom: { color: mul(VERM, 0.7) }, top: { color: VERM } });
  const kw = 330;
  w.paste(kasagi(kw, 32), CX - kw / 2, Math.round(yOf(top + 7.05)), ZT - 0.42);
  w.box(-4.8, top + 6.6, ZT - 0.38, 9.6, 0.3, 0.76, { bottom: { color: mul(VERM, 0.6) }, side: { color: VERM } });
  // board of the gate; the site writes the time on it
  w.paste(board(), BOARD.x, BOARD.y, ZT - 0.5, { emit: 0.2 });
  for (const x of [262, 538]) {
    w.paste(new Px(1, 8).rect(0, 0, 1, 8, hex("#5a3a40")), x, 178, ZT - 0.46); w.paste(named(lantern(17, 25, hex("#ff7a4a"))), x - 8, 185, ZT - 0.46, { gain: 0.8, group: "lamp" });
    w.paste(new Px(3, 9).rect(1, 0, 1, 2, GOLD[3]).rect(0, 2, 3, 6, (a, b) => mul(hex("#c8343c"), a === 1 ? 1.1 : b % 2 ? 0.9 : 0.76)).set(0, 8, hex("#a82a34")).set(2, 8, hex("#a82a34")), x - 1, 210, ZT - 0.46, { emit: 0.3 }, { noOutline: true });
  }
  // foxes on the landing, children of stone and paper lamps up the stairs, pots and a bucket
  for (const s of [-1, 1]) w.paste(fox(s > 0), CX + s * 85 - 17, 287, zt + 0.1);
  // the stand for the hourglass, between a fox and the sun
  w.paste(sanbo(), 431, 320, zt - 0.4, { emit: 0.26 });
  const stand = (q: Px | { img: Px; emit?: Px }, x: number, i: number, lamp = false) => { const z = z0 + (i + 0.55) * run; const [a, b] = w.project(x, rise * (i + 1), z); const m = q instanceof Px ? q : q.img; w.paste(q, Math.round(a - m.w / 2), Math.round(b - m.h), z, lamp ? { gain: 0.7, group: "lamp" } : {}, { noOutline: !lamp }); };
  for (const [i, h, c] of [[5, 27, "#e8403c"], [7, 24, "#ffffff"], [3, 32, "#5a9ad8"]] as const) stand(jizo(h, hex(c)), 3.2, i);
  for (const [i, h] of [[2, 32], [4, 27], [6, 23], [8, 20]] as const) for (const s of [-1, 1]) stand(andon(h), s * 3.42, i, true);
  const [blue, clay] = [hex("#5a7aa8"), hex("#a85a4a")];
  stand(glazed(potted(4, blue, 28, 36, hex("#8a9aff")), blue), -3.15, 7); stand(glazed(potted(9, clay, 32, 42, hex("#ff8ab8")), clay), -3.1, 3); stand(glazed(potted(14, blue, 24, 30, hex("#ffffff")), blue), 2.75, 8);
  const pail = new Px(28, 26).rect(4, 9, 18, 16, (x, y) => mul(hex("#c8945a"), ((x - 4) % 5 === 0 ? 0.64 : (x - 4) % 5 === 1 ? 1.14 : x > 16 ? 0.82 : 1.02) * (0.93 + fbm(x / 2, y / 6, 2, 4) * 0.14))).rect(4, 13, 18, 1, hex("#e8b85a")).rect(4, 14, 18, 1, hex("#7a5434")).rect(4, 21, 18, 1, hex("#e8b85a")).rect(4, 22, 18, 1, hex("#7a5434")).rect(4, 24, 18, 1, hex("#8a6040")).ellipse(13, 9, 9, 2, hex("#7ac0e0")).rect(7, 8, 6, 1, hex("#d8f4ff")).rect(14, 10, 4, 1, hex("#a4dcf0")).rect(9, 9, 2, 1, PETALS[0]).path([[4, 9], [13, 0], [22, 9]], hex("#8a5a3a"), 1).line(5, 8, 13, 0, hex("#b88458")).line(14, 8, 27, 3, hex("#e8c88a"), 2).line(15, 9, 27, 4, hex("#a8824c"));
  stand(pail, -2.55, 8);
  // weeds in the corners that the broom does not reach
  const weeds = (seed: number, h: number, c: string) => { const p = new Px(26, h + 4), r = rng(seed); tuft(p, r, 13, h + 3, h, ramp("#33553a", "#4f7d44", "#7ca650", "#b0d078"), { n: 11 }); for (let k = 0; k < 5; k++) { const x = 13 + r.int(-9, 9), y = r.int(2, Math.round(h * 0.6)); p.rect(x, y, 2, 2, hex(c)).set(x, y, hex("#fff8e8")); } return p; };
  stand(weeds(3, 15, "#d8a8f0"), -3.34, 5); stand(weeds(5, 9, "#ffd070"), -3.4, 9); stand(weeds(8, 10, "#d8a8f0"), 3.36, 9);
  // banners of the festival along the stairs, ivy over the walls
  for (const [z, h, a, b] of [[9.6, 112, "開運招福", "桜まつり"], [7.4, 140, "桜まつり", "開運招福"]] as const) for (const s of [-1, 1]) {
    const [bx, by] = w.project(s * 3.46, (z - z0) * slope + 0.3, z);
    w.paste(banner(h, s < 0 ? a : b, z > 8 ? hex("#e8508a") : hex("#8a5ad0"), s > 0), Math.round(bx) - 13, Math.round(by) - h, z, { emit: 0.32 });
  }
  for (const [sx, vw, vh, sd] of [[34, 70, 64, 3], [96, 60, 46, 7], [176, 44, 30, 9], [630, 34, 28, 12], [640, 60, 48, 15], [702, 72, 66, 18]] as const) { const far = Math.max(Math.abs(sx - CX), Math.abs(sx + vw - CX)); w.paste(vine(vw, vh, sd, { strands: Math.round(vw / 6), min: 0.25, bloom: hex("#ffd0e4") }), sx, 317, 1702 / far - 0.06, {}, { noOutline: true }); }
  w.paste(knots(46, 40), 184, 281, 13, { emit: 0.44 });
  const shimenawa = rope(196), paper = new Px(196, 52);
  shimenawa.each((x, y, i) => { if (shimenawa.d[i + 3]) { const [r, g, b] = shimenawa.get(x, y), v = b > r * 0.9 && g > 190 ? 190 : 40; paper.set(x, y, [v, v, v]); } });
  w.paste({ img: shimenawa, emit: paper }, CX - 98, Math.round(yOf(top + 5.3)), ZT - 0.45, {}, { noOutline: true });
  // stone lanterns on both sides
  for (const [x, z, h] of [[4.1, 11.6, 1.75], [4.1, 7.7, 1.75]] as const) for (const s of [-1, 1]) {
    const base = (z - z0) * slope + 0.75;
    const k = F / z;
    const p = mossy(Math.round(h * k * 1.12));
    const [a, b] = w.project(s * x, base, z);
    w.paste(p, Math.round(a - p.img.w / 2), Math.round(b - p.img.h), z, { gain: 0.8, group: "lamp" });
    w.bulb(s * x, base + 1.2, z - 0.3, 0.12, hex("#ffc060"), 0.6, "lamp");
  }
  // rack for wooden wishes at the top right, under shingles
  w.box(5.3, top + 1.9, 13, 2.3, 0.16, 0.3, { front: { color: hex("#8a5a4a") }, top: { color: hex("#6a7a9a") } });
  for (const x of [5.4, 7.4]) w.pole(x, 13.1, 0.06, top, top + 1.8, { color: hex("#8a5a4a") });
  w.front(5.4, top + 1.35, 13.08, 2, 0.06, { color: hex("#a87058") }).front(5.4, top + 0.85, 13.08, 2, 0.06, { color: hex("#a87058") });
  const eaves = new Px(88, 9);
  for (let y = 0; y < 9; y++) { const m = Math.round((8 - y) * 0.5); eaves.rect(m, y, 88 - m * 2, 1, (x) => { const row = Math.floor(y / 3), u = (x + row * 3) % 6; return mul(hex("#8e6254"), (y % 3 === 2 ? 0.66 : 1.08) * (u === 0 ? 0.74 : 0.94 + hash2(Math.floor((x + row * 3) / 6), row, 4) * 0.2)); }); }
  eaves.rect(3, 0, 82, 1, hex("#c89a84")).rect(0, 8, 88, 1, hex("#5a3a38"));
  for (let i = 0; i < 12; i++) eaves.rect(Math.floor(hash2(i, 3, 8) * 80) + 3, Math.floor(hash2(i, 4, 8) ** 2 * 6), 2, 1, PETALS[i % 4]);
  w.paste(moss(eaves, 0, 0, 88, 9, MOSS, { seed: 5, least: 0.55, deep: 3 }), 584, 264, 12.98);
  w.paste(text(new Px(25, 11).rect(0, 0, 25, 11, (x, y) => mul(hex("#e8c08c"), y === 0 ? 1.12 : y === 10 || x === 24 ? 0.66 : 0.94 + fbm(x / 7, y, 2, 3) * 0.12)), "s8", "絵馬", 5, -1, hex("#5a3034"), { gap: 1 }), 616, 275, 12.97, { emit: 0.3 });
  for (let i = 0; i < 8; i++) w.paste(new Px(2, 2).rect(0, 0, 2, 2, GOLD[3]).set(1, 1, GOLD[1]), 600 + (i % 4) * 16, 288 + (i >> 2) * 18, 13.05, { emit: 0.3 }, { noOutline: true, noShadow: true });
  sunlight(w, [0.13, 0.78, 1], hex("#ffd0a0"), 2.6, { group: "sun", soft: 0.05 });
  return w;
}

// ───────────────────────── far away ─────────────────────────

/** A green island in the sea of clouds, with woods, a few roofs and, from `path` down, steps under red gates. */
function isle(w: number, h: number, seed: number, path?: Pt): Px {
  const ground = (x: number) => h - 4 - (h - 46) * Math.max(0, 1 - ((x - w / 2) / (w / 2)) ** 2) ** 0.8;
  const p = N.treeline(w, h, { seed, tones: ramp("#a890b8", "#8a90a8", "#6a9a88", "#80b48a"), kind: "mix", min: 16, max: 38, step: 5, ground });
  for (let x = 0; x < w; x++) for (let y = Math.round(ground(x)); y < h; y++) p.set(x, y, mix(hex("#6a9a88"), hex("#c8a8c8"), smooth(h * 0.4, h, y)));
  const r = rng(seed);
  for (let k = 0; k < 7; k++) { const x = r.range(w * 0.15, w * 0.85); const y = h * 0.42 + r.range(0, h * 0.3); for (let j = 0; j < 60; j++) p.ellipse(x + r.range(-10, 10), y + r.range(-7, 7), 2, 1.6, r.pick(ramp("#ffc0dc", "#ffa8cc", "#ffe0ec"))); }

  // woods on its slopes, lit by the sunrise and paler towards the clouds
  const q = rng(seed * 97 + 3), pale = (c: RGB, y: number) => mix(c, hex("#ccaacc"), smooth(h * 0.34, h * 0.96, y) * 0.8);
  const firs = ramp("#4a7e78", "#629c84", "#82b88c", "#b2d49c"), round = ramp("#588e7c", "#74a882", "#98c48c", "#c8e0a8"), pink = ramp("#e48cb2", "#ffaecf", "#ffcee2", "#fff0f4");
  const spots = Array.from({ length: Math.round(w * 0.85) }, () => { const x = q.range(8, w - 8), y0 = ground(x); return [x, y0 + 3 + q() ** 1.15 * Math.max(0, Math.min(54, h - y0 - 8))] as const; }).sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) {
    if (path && Math.abs(x - path[0]) < 6 + (y - path[1]) * 0.24 && y > path[1] - 2) continue;
    const s = 3 + ((y - ground(x)) / 54) * 3.2 + q.range(0, 1.8), k = q(), c = (k < 0.5 ? firs : k < 0.86 ? round : pink).map((t) => pale(t, y));
    if (k < 0.5) fir(p, Math.round(x), Math.round(y), Math.round(s * 2), c, seed); else roundTree(p, Math.round(x), Math.round(y), s * 0.74, c, seed + Math.round(x));
  }
  for (const u of [0.2, 0.27, 0.8]) { const x = Math.round(w * u + q.range(-4, 4)), y = Math.round(ground(x) + q.range(10, 24)); hut(p, x, y, 8, 4, ramp("#8a6a8a", "#d8c0cc", "#fff0e4", "#6a7a9c", "#94a8c4").map((c) => pale(c, y)), { window: hex("#ffe8a0") }); }
  if (path) {
    const at = (y: number) => path[0] + Math.sin((y - path[1]) / 8) * (y - path[1]) * 0.2;
    for (let y = path[1]; y < h - 6; y++) { const wd = 2 + (y - path[1]) * 0.06; p.rect(at(y) - wd / 2, y, Math.round(wd) + 1, 1, pale(y % 2 ? hex("#f8e4dc") : hex("#c8b0c0"), y)); }
    for (let y = path[1] + 6, s = 5; y < h - 8; y += 7 + s * 0.4, s += 1) { const x = Math.round(at(y)), red = pale(hex("#ee5e48"), y), dark = pale(hex("#7a4a64"), y); p.rect(x - s, y - s - 2, s * 2 + 1, 1, dark).rect(x - s + 1, y - s - 1, s * 2 - 1, 1, red).rect(x - s + 1, y - s + 1, s * 2 - 1, 1, red).rect(x - s + 2, y - s, 1, s + 1, red).rect(x + s - 2, y - s, 1, s + 1, red); }
  }
  return p;
}

/** The pagoda of the left island seen a little closer: rails, brackets, bells at the corners, the side the sun reaches. */
function adorned(p: Px): Px {
  const cx = 48, step = (176 - 35 - 5) / 5, rail = hex("#ff8a6a"), dark = hex("#7a4050");
  for (let i = 0; i < 5; i++) {
    const base = 171 - i * step, half = 96 * (0.27 - i * 0.022), wide = 96 * (0.5 - i * 0.034), eave = base - step * 0.62, tip = eave - step * 0.16;
    for (let x = Math.ceil(cx - half); x < cx + half; x += 4) p.rect(x, eave + 5, 2, 1, hex("#ffd0a0")).rect(x + 1, eave + 6, 1, 1, dark);
    for (let x = Math.round(cx - half - 3); x < cx + half + 3; x++) { p.set(x, base - 6, rail); if ((x - Math.round(cx - half - 3)) % 4 === 0) p.rect(x, base - 6, 1, 3, mul(rail, 0.82)); }
    for (const s of [-1, 1]) { const x = Math.round(cx + s * (wide - 3)); p.rect(x, tip + 6, 1, 2, dark).rect(x - (s < 0 ? 0 : 1), tip + 8, 2, 2, GOLD[3]).set(x, tip + 10, GOLD[1]); }
    etch(p, cx + half * 0.45, eave + 4, half * 0.56, step * 0.62, (c) => mix(c, hex("#fff0c8"), 0.16));
    etch(p, cx, tip - 6, wide, 12, (c, x, y) => (c[2] > c[0] + 12 && hash2(x >> 1, y, i) > 0.3 ? mix(c, hex("#c8d8e8"), 0.2) : null));
  }
  return p;
}
/** The hall of the right island: a curtain with crests, the bell and its cord, a box for coins, lanterns and a rail. */
function furnished(p: Px): Px {
  const cx = 85, red = hex("#ff8a6a"), purple = hex("#8a5ac0");
  for (let x = cx - 27; x <= cx + 26; x++) { const u = (((x - cx + 27) % 18) - 9) / 9, low = 61 - 3 * u * u; for (let y = 54; y <= low; y++) p.set(x, y, Math.hypot((x - cx + 27) % 18 - 8.5, y - 57) < 1.8 ? hex("#fff0f8") : mul(purple, (y > low - 1 ? 1.3 : 1) * (0.88 + 0.16 * Math.sin(x * 1.1)))); }
  for (let y = 58; y < 80; y++) p.rect(cx - 1, y, 2, 1, y % 4 < 2 ? hex("#fff4ec") : hex("#e8504a"));
  p.ellipse(cx, 57, 2.6, 2.4, GOLD[3]).set(cx - 1, 56, GOLD[4]).rect(cx - 2, 58, 4, 1, GOLD[1]);
  p.rect(cx - 10, 78, 20, 6, (x, y) => mul(hex("#a8685a"), y === 78 ? 1.4 : x % 3 === 0 ? 0.66 : 1));
  for (const s of [-1, 1]) for (const d of [34, 52]) { const x = cx + s * d; p.rect(x, 53, 1, 2, hex("#7a4050")).ellipse(x + 0.5, 58, 2.6, 3.4, (a, y) => (y % 2 ? hex("#ff8a5a") : hex("#ffb47a"))).rect(x - 1, 54, 3, 1, hex("#5a3448")).rect(x - 1, 61, 3, 1, hex("#5a3448")); }
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const x = cx + s * (28 + i); p.set(x, 78, red); if (i % 5 === 0) p.rect(x, 76, 1, 6, mul(red, 0.84)); }
  for (let x = cx - 40; x <= cx + 40; x += 10) p.rect(x - 1, 2, 3, 2, GOLD[2]).set(x, 2, GOLD[4]);
  return etch(p, 0, 8, 170, 42, (c, x, y) => (c[2] > c[0] + 12 && fbm(x / 9, y / 6, 3, 12) > 0.6 ? mix(c, hex("#8ab89a"), 0.34) : x < cx && c[2] > c[0] + 12 && hash2(x >> 1, y, 5) > 0.5 ? mix(c, hex("#d8e4f0"), 0.12) : null));
}

/** Holes that went black between the blossoms are bark after all; lines across the bark, as cherry trees have. */
function bough(p: Px, knotted: readonly Pt[] = []): Px {
  const bark = hex("#5a3a4c");
  p.map((c, x, y) => {
    const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, wood = c[0] < c[2] * 1.5 + 12 && c[0] - c[1] < 62 && l < 96;
    if (l < 44) return mix(c, bark, 0.86);
    return wood && hash2(Math.floor((x + y * 0.3) / 7), y, 14) > 0.9 ? mix(c, hex("#b89098"), 0.42) : wood && hash2(x, y >> 1, 15) > 0.93 ? mix(c, hex("#7a9a6a"), 0.4) : c;
  });
  // fortunes that people tied to the lowest bough
  for (const [x, y] of knotted) p.rect(x - 1, y, 3, 2, hex("#fffaf4")).set(x, y + 1, hex("#d8c8d8")).rect(x - 1, y + 2, 1, 4, hex("#f4e8f0")).rect(x + 1, y + 2, 1, 3, hex("#dccce0"));
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("anime/temple", W, H);
  addBaked(art, await bake(world(), ["main"], q, { exposure: 0.92, outline: 0.36, glow: 0.3 }));
  const dawn = skyGradient(W, 420, finer(ramp("#4a4aa8", "#7a62c4", "#b07cd0", "#e898c8", "#ffb4b0", "#ffd2a4", "#ffeac0"), 3), { curve: 1.05 });
  const day = skyGradient(W, 420, finer(ramp("#4a94ec", "#78b4f4", "#a8d0fa", "#d4e4fc", "#ffe8e0", "#fff0d0"), 3), { curve: 1.05 });
  art.add("dawn", wisps(wisps(dawn, hex("#e8a8dc"), { seed: 5, top: 44, bottom: 150, k: 0.34, cover: 0.38, lean: 0.06 }), hex("#ffd8d4"), { seed: 8, top: 150, bottom: 260, k: 0.4, cover: 0.4, sx: 120 }), { trim: false });
  art.add("day", wisps(wisps(day, hex("#d8ecff"), { seed: 5, top: 44, bottom: 150, k: 0.4, cover: 0.38, lean: 0.06 }), hex("#fff4f0"), { seed: 8, top: 150, bottom: 260, k: 0.44, cover: 0.4, sx: 120 }), { trim: false });
  art.add("wisps", cloudBank(1000, 120, finer(ramp("#c89adc", "#f0a8cc", "#ffc8c0", "#ffe8d0"), 3), { seed: 37, cover: 0.4, sx: 190, sy: 16, lx: 0, ly: 4 }), { trim: false });
  const sun = new Px(88, 88).ellipse(44, 44, 42, 42, (x, y) => mix(hex("#fffbe0"), hex("#ffe6a0"), clamp(Math.hypot(x - 44, y - 40) / 44)));
  art.add("sun", sun, { trim: false }).add("sunGlow", glow(190, hex("#ffb070"), 0.75), { trim: false });
  art.add("peak", N.mountains(W, 130, { seed: 8, tones: finer(ramp("#8a7cc0", "#a08cc8", "#c0a4d4", "#f0d0dc")), mist: hex("#f4c0cc"), mistAt: 0.3, peak: 0.95, scale: 170, light: 1, profile: (x) => 0.28 + 0.72 * Math.exp(-(((x - 250) / 130) ** 2)) + 0.2 * Math.exp(-(((x - 640) / 90) ** 2)) }), { x: 0, y: 196, trim: false });
  const sea = (seed: number, tones: string[], h: number) => billow(W + 160, h, { seed, peaks: [[0.08, 0.1, 0.7], [0.24, 0.1, 0.5], [0.4, 0.09, 0.62], [0.58, 0.1, 0.5], [0.74, 0.1, 0.72], [0.92, 0.09, 0.6]], tones: finer(ramp(...tones)), lx: 0.1, ly: -0.9, size: 0.8 });
  art.add("seaFar", sea(51, ["#c89ad0", "#e8b0d0", "#ffd0d0", "#fff0e0"], 110), { trim: false }).add("seaNear", sea(77, ["#b890d0", "#dca8d8", "#ffc8d4", "#fff4ec"], 150), { trim: false });
  art.add("isleL", isle(230, 130, 5, [116, 66]), { trim: false }).add("isleR", isle(270, 120, 9, [129, 53]), { trim: false });
  const haze = (p: Px, k: number) => p.clone().map((c) => mix(c, hex("#ffc8cc"), k));
  art.add("pagoda", haze(adorned(pagoda(96, 176, DAY).img), 0.16), { trim: false }).add("hall", haze(furnished(hall(170, 96, DAY).img), 0.14), { trim: false });

  const lights = [{ color: hex("#ffe0c0"), power: 0.85, dir: [0.5, -0.75, 0.25] as const, wrap: 0.45, shadow: 0.35 }];
  const pink = { tones: ramp("#ffb4d4", "#ffc8e0", "#ff9cc4", "#ffdcea", "#f48cb8"), bark: hex("#6a4658"), lights, sky: hex("#ffd8f0"), ground: hex("#b87ac0"), ambient: 0.62 };
  art.add("treeL", bough(blossom(300, 360, 7, [[[64, 360], [92, 200], 15, 10], [[92, 202], [180, 110], 9, 4], [[92, 202], [30, 90], 9, 4], [[86, 240], [196, 176], 6, 2], [[110, 160], [120, 50], 6, 2]], [[186, 104, 38], [140, 66, 42, 4], [76, 50, 46, 2], [16, 92, 42], [214, 146, 32, 3], [160, 134, 34, 8], [104, 112, 40, 10], [44, 146, 40, 8], [188, 190, 26, 9], [10, 200, 34, 6], [244, 120, 16, 5]], pink), [[101, 230], [112, 221], [123, 212], [137, 200], [149, 196], [160, 191]]), { trim: false });
  art.add("treeR", bough(blossom(280, 330, 19, [[[230, 330], [196, 190], 14, 9], [[196, 192], [100, 96], 8, 3], [[196, 192], [260, 90], 8, 3], [[204, 230], [96, 170], 6, 2]], [[92, 92, 36], [140, 58, 40, 4], [204, 44, 44, 2], [262, 84, 40], [64, 134, 26, 3], [124, 122, 34, 8], [182, 104, 40, 10], [244, 140, 38, 8], [92, 178, 24, 9], [268, 196, 30, 6]], pink)), { trim: false });
  // figures of gold leaf for the board, its blossoms, and what it says before you start
  addNumerals(art, leaf, smallWord((p) => text(p, "s12", "min", 0, 0, (_, y) => (y < 6 ? hex("#fff0c0") : hex("#f4bc64")), { gap: 1, bold: true }), 40, 14));
  BUDS.forEach(([x, y], i) => { for (const [name, open] of [["half", false], ["open", true]] as const) art.add(name + i, blossomed(open), { x: BOARD.x + x - 5, y: BOARD.y + y - 5 }); });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(80, 14), n = textWidth("s10", jp, 2), x = (p.w - n - 6 - textWidth("s10", en, 1)) >> 1; text(p, "s10", jp, x, 1, c, { gap: 2 }); return text(p, "s10", en, x + n + 6, 1, c, { gap: 1 }); };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ffa48a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#9ae8c8")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#a8c8ff")), { trim: false });
  art.add("name", bigText("s12", "暁雲", (_, y) => mix(hex("#fff2c0"), hex("#f2b050"), smooth(2, 23, y)), { gap: 3, outline: hex("#170e1f") }), { trim: false });
  // cranes on their way south, and one more island with a gate of its own
  const crane = (a: number) => { const p = new Px(40, 26), c = hex("#fff6f4"), k = hex("#4a3a58"); for (const [sd, m] of [[-1, 0.86], [1, 1]] as const) p.poly([[18, 13], [23, 13], [21 + sd * 9, 13 - a * 8], [21 + sd * 17, 13 - a * 5]] as Pt[], mul(c, m)).line(21 + sd * 10, 13 - a * 7, 21 + sd * 17, 13 - a * 5, k).line(20 + sd * 3, 13 - a * 1.4, 21 + sd * 11, 13 - a * 5, mul(c, m * 0.84)); return p.ellipse(20, 14, 6, 2.6, c).line(16, 16, 23, 16, mul(c, 0.82)).line(25, 13, 33, 11, c, 2).rect(33, 10, 2, 2, hex("#e8403c")).rect(35, 11, 3, 1, k).line(14, 14, 5, 16, k); };
  art.frames("crane", [crane(1.3), crane(0.5), crane(-0.6), crane(0.5)]);
  const far = isle(120, 74, 13), red = hex("#e8705a");
  far.rect(50, 14, 22, 2, red).rect(48, 12, 26, 2, hex("#7a5a70")).rect(52, 18, 18, 1, red).rect(53, 14, 2, 14, red).rect(67, 14, 2, 14, red);
  art.add("isleS", haze(far, 0.3), { trim: false });
  art.frames("miko", [0, 1, 2, 3, 4, 5].map((f) => miko(f, hex("#f4dce8"), hex("#fff0c8"), 1.05)));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => furred(sittingCat(hex("#e8944a"), hex("#fff0c8"), f), { coat: "tabby", mark: hex("#b45c2a") })));
  const ema = new Px(13, 12).poly([[0, 4], [6.5, 0], [13, 4], [13, 12], [0, 12]], (x, y) => mul(hex("#ecc48a"), (y < 4 ? 1.1 : y === 11 ? 0.8 : 1) * (0.95 + hash2(x >> 1, y, 3) * 0.08))).rect(6, 0, 1, 2, hex("#e8403c")).rect(3, 6, 7, 1, hex("#6a4a4a")).rect(3, 8, 5, 1, hex("#6a4a4a")).ellipse(10, 9, 1.6, 1.4, hex("#e8503c")).set(10, 7, hex("#5a9a4a"));
  art.add("ema", ema, { trim: false }).add("lampGlow", glow(24, hex("#ffc060"), 0.7), { trim: false });
  const rays = new Px(520, 330);
  rays.each((x, y) => { const a = Math.atan2(y + 60, x - 260); const v = Math.max(0, Math.sin(a * 23 + 1) * 0.6 + Math.sin(a * 37) * 0.4) * (1 - Math.hypot((x - 260) / 260, y / 330)) * smooth(0, 60, y); if (v * 1.1 > bayer4(x, y)) rays.set(x, y, [38, 26, 16]); });
  art.add("rays", rays, { trim: false });

  return art;
}
