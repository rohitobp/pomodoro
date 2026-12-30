import * as A from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import * as K from "../lib/clutter";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { breadShelves, rooftiles, stonework, sunlight } from "../lib/daylight";
import { bloom, crack, etch, letters, lichen, moss, tuft } from "../lib/detail";
import { bigText, text, textWidth } from "../lib/font";
import { potted, vine } from "../lib/house";
import * as N from "../lib/nature";
import { cells, fbm, hash2, rng, vnoise } from "../lib/noise";
import { addNumerals, smallWord } from "../lib/numerals";
import { pennants } from "../lib/props";
import { type Pt, Px } from "../lib/px";
import { type Light, Relief } from "../lib/relief";
import { type Quality, World } from "../lib/rt";
import { billow, cloudBank, skyGradient } from "../lib/sky";
import * as S from "../lib/street";

/** A street that goes down to the sea on a summer afternoon. The time is written in cloud. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 300;
const F = 420;
const EYE = 2.4;
const Z = 12;
const px = (sx: number, z = Z) => ((sx - CX) * z) / F;
const py = (sy: number, z = Z) => EYE - ((sy - HZ) * z) / F;
const at = (x: number, y: number, z: number): [number, number] => [CX + (F * x) / z, HZ - (F * (y - EYE)) / z];
/** The telephone cable below the clock, where the swallows sit. */
const WIRE = Array.from({ length: 41 }, (_, i): Pt => { const t = i / 40; return [-10 + 562 * t, 138 + 84 * t + 118 * t * (1 - t)]; });
/** Direction of the sun: high, behind us and to the right. */
const SUN = [0.5, 0.78, -0.46] as const;
const RED = hex("#d8343c");
const CREAM = hex("#fbf1dc");

const TREE: Light[] = [{ color: hex("#fff2c8"), power: 1.6, dir: [0.5, -0.78, 0.46], wrap: 0.08, shadow: 0.8 }];
const LIT = { sky: hex("#9cc6f0"), ground: hex("#6a8a5c"), ambient: 0.5, exposure: 1.08, ao: 1, outline: 0.42, size: 7 };

/** Mophead hydrangeas, painted at the size they have in the picture. */
function hydrangea(w: number, h: number, seed: number, tones: RGB[], ball = 7): Px {
  const R = new Relief(w, h);
  const r = rng(seed);
  const clumps = Array.from({ length: Math.round(w / 9) }, (_, i) => [8 + ((w - 16) * (i + 0.5)) / Math.round(w / 9), h * r.range(0.5, 0.74), r.range(h * 0.3, h * 0.42)] as const);
  N.leaves(R, clumps, { colors: ramp("#2f7a3c", "#3f9448", "#57aa54"), seed, size: 2.6, density: 1.1, z: 0 });
  for (const [cx, cy, cr] of clumps)
    for (let k = 0; k < 3; k++) {
      const x = cx + r.range(-cr * 0.8, cr * 0.8);
      const y = cy - r.range(-cr * 0.3, cr * 0.8);
      const c = r.pick(tones);
      const id = R.newId();
      const s = ball * r.range(0.8, 1.15);
      // every ball is made of many small flowers of four petals
      R.ellipsoid(x, y, s, s * 0.86, { c: (a, b) => { const [d1, d2, n] = cells(a / 2.9, b / 2.7, seed + k); return d2 - d1 < 0.13 ? mul(c, 0.7) : d1 < 0.2 ? mix(c, hex("#fffbe0"), 0.6) : mul(c, 0.94 + n * 0.34); }, z: cr * 0.8 + 6, id });
    }
  return R.light(TREE, LIT).base;
}

function bicycle(): Px {
  const p = new Px(66, 42);
  const c = hex("#2f8f9a");
  const tyre = hex("#2a2c38");
  for (const x of [14, 51]) {
    for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2; p.set(x + Math.cos(t) * 12, 28 + Math.sin(t) * 12, tyre).set(x + Math.cos(t) * 11, 28 + Math.sin(t) * 11, hex("#c9ced8")); }
    for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2 + 0.2; p.line(x, 28, x + Math.cos(t) * 10, 28 + Math.sin(t) * 10, hex("#aab2c0")); }
  }
  p.path([[14, 28], [24, 14], [44, 14], [51, 28]], c, 2).path([[24, 14], [31, 29], [44, 14]], c, 2).path([[14, 28], [31, 29]], c, 2).path([[45, 14], [47, 5], [41, 4]], hex("#e8ecf2"), 1).path([[24, 14], [22, 9]], hex("#c9ced8"), 1);
  p.rect(17, 7, 10, 3, hex("#5a3426")).rect(30, 28, 3, 3, hex("#e8ecf2"));
  // basket with two baguettes
  p.rect(46, 6, 14, 11, (x, y) => ((x + y) % 2 ? hex("#c9985a") : hex("#8f6236"))).rect(46, 6, 14, 1, hex("#e8c084"));
  p.line(50, 6, 53, -2, hex("#d98f42")).line(51, 6, 54, -2, hex("#efb564")).line(55, 6, 60, 0, hex("#d98f42")).line(56, 6, 61, 0, hex("#efb564"));
  return p;
}

/** Round sign on an iron arm: a loaf. */
function loafSign(): Px {
  const p = new Px(34, 36), iron = hex("#3a3f52");
  p.rect(0, 2, 30, 2, iron).path([[1, 14], [6, 12], [10, 5]], iron, 1).rect(12, 4, 1, 4, iron).rect(24, 4, 1, 4, iron);
  p.ellipse(18, 21, 14, 14, RED).ellipse(18, 21, 12.4, 12.4, CREAM);
  p.ellipse(18, 16, 8, 5, hex("#c9803a")).ellipse(18, 15.2, 7, 3.8, hex("#e8aa5a"));
  for (const x of [13, 17, 21]) p.line(x, 13, x + 2, 17, hex("#fbe0a8"));
  return text(p, "s8", "パン", 18, 22, hex("#7a3a24"), { align: "center", gap: 0 });
}

/** Sunflowers that look over the hedge. */
function sunflowers(seed: number): Px {
  const w = 74, h = 104, p = new Px(w, h), r = rng(seed), g = ramp("#2f7a3c", "#479a48", "#6ab858");
  const heads: [number, number, number][] = [[14, 24, 9], [36, 13, 11], [58, 30, 10], [26, 46, 8], [50, 54, 8]];
  for (const [x, y] of heads) {
    p.taper([[x, y], [x + r.range(-3, 3), y + 30], [x + r.range(-4, 4), h]], 3, 3, g[0]);
    for (let k = 0; k < 6; k++) { const ly = y + 14 + k * 11, s = k % 2 ? 1 : -1; if (ly < h - 6) p.poly([[x, ly], [x + s * 5, ly - 5], [x + s * 13, ly - 2], [x + s * 7, ly + 4]], (_, b) => g[b < ly - 1 ? 2 : 1]); }
  }
  for (const [x, y, s] of heads) {
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; p.line(x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4, x + Math.cos(a) * s, y + Math.sin(a) * s, k % 2 ? hex("#ffd02f") : hex("#f7a81e"), 2); }
    p.ellipse(x, y, s * 0.5, s * 0.5, hex("#5a3218")).ellipse(x - 0.5, y - 0.5, s * 0.3, s * 0.3, (a, b) => ((a + b) % 2 ? hex("#8a5426") : hex("#6a3e1c")));
  }
  return p;
}

/** Surfboard that leans on the wall. */
const surfboard = (a: RGB, b: RGB): Px => { const p = new Px(16, 74); return p.ellipse(8, 37, 7.4, 36.6, (x, y) => mul(x === 8 ? hex("#ffffff") : y > 46 && y < 58 ? b : y > 60 && y < 64 ? b : a, x < 4 ? 1.08 : x > 11 ? 0.82 : 1)).rect(7, 68, 2, 4, hex("#3a4458")); };

/** Bench with a bag of bread on it. */
function bench(): Px {
  const p = new Px(56, 34), wood = hex("#b8763f"), iron = hex("#3a4458");
  for (const y of [2, 8]) p.rect(2, y, 52, 4, (_, b) => mul(wood, b === y ? 1.25 : 0.95));
  p.rect(0, 17, 56, 4, (_, b) => mul(wood, b === 17 ? 1.3 : 0.9));
  for (const x of [5, 48]) p.rect(x, 4, 2, 29, iron).rect(x - 3, 32, 8, 2, iron);
  p.poly([[32, 17], [31, 6], [44, 6], [45, 17]], (x) => mul(hex("#d8b07a"), x < 34 ? 1.12 : 0.96)).rect(35, 10, 7, 4, RED);
  for (const [x, l] of [[34, 7], [38, 9], [41, 6]] as const) p.line(x, 6, x + 2, 6 - l, hex("#c9803a"), 2).set(x + 1, 6 - l + 2, hex("#fbe0a8"));
  return p.ellipse(15, 13, 6, 4.4, hex("#4a90b8")).ellipse(14, 12, 4, 2.6, hex("#7ab8d8"));
}

/** Milk cans and a crate of oranges. */
function delivery(): Px {
  const p = new Px(44, 30), tin = hex("#b8c4cc");
  for (const x of [0, 13]) p.rect(x, 9, 11, 20, (a) => mul(tin, a < x + 3 ? 1.2 : a > x + 8 ? 0.7 : 0.98)).rect(x + 2, 4, 7, 5, mul(tin, 0.85)).rect(x + 1, 2, 9, 2, mul(tin, 1.15)).rect(x, 13, 11, 1, mul(tin, 0.7)).rect(x + 3, 17, 5, 5, hex("#3f8fb8"));
  p.rect(26, 17, 18, 12, (x, y) => mul(hex("#b8803f"), y % 4 === 0 ? 0.62 : x === 26 ? 1.2 : 1));
  for (const [x, y] of [[29, 15], [34, 14], [39, 15], [32, 11], [37, 11]] as const) p.ellipse(x, y, 2.8, 2.6, hex("#f08a2c")).set(x - 1, y - 1, hex("#ffc87a"));
  return p;
}

/** Glass floats and a ring from the harbour, tied to the rail. */
function floats(): Px {
  const p = new Px(66, 34);
  p.ellipse(16, 17, 14, 14, hex("#f4f0e8"));
  for (let a = 0; a < 4; a++) { const t = a * Math.PI * 0.5 + 0.5; p.ellipse(16 + Math.cos(t) * 10.6, 17 + Math.sin(t) * 10.6, 4.6, 4.6, RED); }
  p.each((x, y) => { const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 17); if (d < 7 || (d > 14 && x < 31)) p.erase(x, y); });
  for (const [x, y, c] of [[40, 14, "#3fa8a0"], [53, 18, "#e8a03a"], [46, 26, "#3f7fc0"]] as const) p.ellipse(x, y, 6.6, 6.6, hex(c)).ellipse(x - 2, y - 2, 2, 1.6, hex("#ffffff")).line(x - 5, y - 4, x + 5, y + 4, hex("#e8dcc0")).line(x + 5, y - 4, x - 5, y + 4, hex("#e8dcc0"));
  return p.rect(39, 0, 1, 8, hex("#e8dcc0")).rect(52, 0, 1, 12, hex("#e8dcc0")).rect(46, 0, 1, 20, hex("#e8dcc0"));
}

/** The ginger cat of the bakery, who looks out between the flowers. */
const ginger = (): Px => letters(".o........o.|.oo......oo.|.opo....opo.|.oooooooooo.|oooddoddoooo|oooodoodoooo|oeeooooooeeo|oekoooooekoo|ooowwnnwwooo|doowwwwwwood|dooowwwwoood|.oooooooooo.|ooowwwwwwooo|oodwwwwwwdoo|ooowwwwwwooo|oodwwwwwwdoo|oooowwwwoooo", { o: hex("#f0a050"), d: hex("#c8742e"), p: hex("#f0b0a0"), e: hex("#e8f0a0"), k: hex("#2a2028"), w: hex("#fff2dc"), n: hex("#d8705a") });

/** The baker, from the counter up. */
const baker = (): Px => letters("....wwwww.....|...wwwwwww....|...wwwwwwv....|....wwwwv.....|....hsssh.....|....sksks.....|....sssss.....|.....sts......|....rrrrr.....|..wwwbwbwww...|.wwwwbwbwwww..|.wwwbbbbbwww..|.wwwbbbbbwww..|.swwbbbbbwws..|ttttttttttttt.|.ooqooqooqoo..|.wwwbbbbbwww..|..wwbbbbbww...|...wbbbbbw....|...wbbbbbw....|...wbbbbbw....|...wbbbbbw....", { w: hex("#fffaf0"), v: hex("#d8d4d8"), h: hex("#5a3424"), s: hex("#f0bc94"), k: hex("#2a2028"), t: hex("#8a5a34"), r: hex("#d8343c"), b: hex("#3f8fb8"), o: hex("#d8924a"), q: hex("#f4c078") });

/** Flowers under a window: red, pink and white ones, leaves that hang over the board. `at` is where the box stands on the wall. */
function flowerBox(w: number, at: number): Px {
  const p = new Px(w, 24), r = rng(at);
  p.rect(0, 9, w, 7, (x, y) => mul(hex("#9a6238"), y === 9 ? 1.25 : y === 15 ? 0.66 : (x + 3) % 13 === 0 ? 0.78 : 0.94 + (fbm(x / 7, y, 2, 4) - 0.5) * 0.2));
  for (const x of [5, w - 7]) p.rect(x, 16, 2, 2, hex("#5a4a48")).set(x + 1, 18, hex("#5a4a48"));
  for (let i = 0; i < 90; i++) { const x = r.int(0, w - 2), y = r.int(5, 11), c = r.pick(ramp("#3f8a44", "#57a850", "#76c062", "#2f7040")); p.set(x, y, c).set(x + 1, y, mul(c, 1.12)).set(x, y + 1, mul(c, 0.82)); }
  for (let i = 0; i < 9; i++) { const x = r.int(1, w - 2), n = r.int(3, 11); for (let j = 0; j < n; j++) p.set(x + Math.round(Math.sin(j / 2 + i) * 0.9), 10 + j, j % 3 === 2 ? hex("#76c062") : hex("#3f8a44")); }
  for (let i = 0; i < 17; i++) { const x = 1 + Math.round((i / 16) * (w - 5)) + r.int(-1, 1), y = r.int(1, 7), c = r.pick(ramp("#ff6a7a", "#ff8fa0", "#fff0f0", "#f0485a", "#ffb8c4")); p.rect(x, y + 1, 3, 1, c).rect(x + 1, y, 1, 3, c).set(x + 1, y + 1, hex("#ffe48a")).set(x + 2, y + 2, mul(c, 0.76)); }
  return p;
}

/** What years by the sea do to a wall, and the small stones that only a mason sees. */
function worn(wall: S.Wall) {
  const p = wall.img, r = rng(1407), dark = hex("#a8926e"), pale = hex("#fffaf0"), clay = ramp("#c8845c", "#b8704c", "#d49468");
  const cream = (x: number, y: number) => { if (!p.alpha(x, y)) return false; const c = p.get(x, y); return c[0] > 205 && c[2] > 165 && c[0] - c[2] < 58; };
  // rain that runs down from ledges and window boxes
  etch(p, 0, 0, p.w, p.h - 14, (c, x, y) => { if (!cream(x, y)) return null; const from = y > 84 ? 84 : y > 70 ? 70 : 8, n = vnoise(x / 1.6, from, 41) - 0.52 - (y - from) / 70; return n > 0 && n * 5 > bayer4(x, y) * 0.8 ? mix(c, dark, Math.min(0.32, n * 1.4)) : null; });
  // dentils under the cornice and under the band
  for (let x = 2; x < p.w; x += 7) { wall.rect(x, 8, 4, 3, hex("#e4d0aa")).rect(x, 11, 4, 1, hex("#b79c74")).rect(x + 4, 9, 1, 2, hex("#c4ab84")); if (x % 2) wall.rect(x, 83, 4, 2, hex("#dcc79e")).rect(x, 85, 4, 1, hex("#b79c74")); }
  // bricks where the plaster has gone
  for (const [bx, by, bw, bh] of [[137, 101, 13, 9], [306, 104, 8, 11], [156, 74, 9, 4], [20, 110, 16, 12]] as const) {
    const gone = (x: number, y: number) => { const u = (x - bx) / bw, v = (y - by) / bh; return u * u + v * v < 0.5 + fbm(x / 4, y / 4, 2, bx) * 0.8; };
    etch(p, bx - bw, by - bh, bw * 2, bh * 2, (c, x, y) => {
      if (!gone(x, y) || !cream(x, y)) return null;
      if (!gone(x, y - 1) || !gone(x - 1, y)) return dark;
      if (!gone(x, y + 1) || !gone(x + 1, y)) return pale;
      const row = Math.floor(y / 4), u = x + (row % 2) * 4;
      return y % 4 === 3 || u % 8 === 7 ? hex("#d8c4a0") : mul(clay[Math.floor(hash2(Math.floor(u / 8), row, 3) * 3)], y % 4 === 0 ? 1.1 : 0.98);
    });
  }
  const where = cream;
  for (const [x, y, n, a] of [[150, 20, 18, 2.4], [214, 72, 12, 1.9], [226, 20, 22, 0.9], [146, 110, 16, 1.2], [300, 92, 20, 1.8], [128, 86, 12, 0.5], [290, 60, 14, 1.4], [80, 30, 20, 1.2], [40, 90, 24, 0.4]] as const) crack(p, r, x, y, n, a, hex("#8a7454"), pale, { where, k: 0.62, fork: 0.1 });
  // windows: a flat arch with its keystone, folds and lace on the curtains, putty, hinges and hooks for the shutters
  for (const x of [92, 168, 244]) {
    for (let a = -3; a < 35; a++) wall.rect(x + a, 17, 1, 5, (_, b) => mul(hex("#ecdcb8"), (a + 45) % 6 === 0 ? 0.76 : b === 17 ? 1.08 : 0.97));
    wall.rect(x + 13, 15, 6, 7, (a, b) => mul(hex("#f4e8c8"), a === x + 18 || b === 21 ? 0.82 : 1.02));
    for (const a of [x + 2, x + 21]) { p.rect(a, 26, 9, 15, (u, v) => mul(hex("#f6efe4"), [1, 0.93, 0.86, 0.96, 1.02, 0.9, 0.84, 0.97, 1][u - a] * (v < 28 ? 0.92 : 1))); for (let u = 0; u < 9; u++) if (u % 2) p.set(a + u, 40, hex("#6a9fc0")); p.rect(a - 1, 25, 11, 1, hex("#8a5a34")); }
    for (const [sx, s] of [[x - 16, 13], [x + 34, 0]] as const) {
      p.frame(sx + 1, 23, 12, 42, hex("#347aa0")).rect(sx + 1, 43, 12, 2, hex("#347aa0"));
      for (const b of [28, 58]) p.rect(sx + s - (s ? 2 : 0), b, 3, 2, hex("#2a3a4a"));
      p.rect(sx + 6, 66, 2, 2, hex("#5a5048"));
    }
    wall.rect(x - 4, 72, 40, 1, dark);
    p.blit(flowerBox(40, x), x - 4, 56);
  }
  // moss and drift on the stones of the base
  moss(p, 0, p.h - 14, p.w, 14, ramp("#6a8a4a", "#86a45a", "#a4bc70"), { seed: 5, least: 0.6, deep: 3 });
  lichen(p, 0, p.h - 14, p.w, 14, hex("#e8dcc0"), { seed: 6, cover: 0.3 });
}

function bakery(): S.Painted {
  // 325 x 202 px, 35 px per metre; the street corner is its right edge
  const w = 325;
  const h = 202;
  const wall = new S.Wall(S.plaster(w, h, CREAM, 14, { stain: 0.35 }));
  // stone base, corner stones and the band between the floors
  wall.rect(0, h - 14, w, 14, (x, y) => mul(hex("#c9b596"), (x % 19 === 0 || y === h - 14 ? 0.8 : 1) * (0.94 + hash2(x >> 2, y >> 1, 4) * 0.1)));
  for (let k = 0; k * 10 < h - 14; k++) wall.rect(w - (k % 2 ? 9 : 14), k * 10, 14, 9, (_, y) => mul(hex("#e4cfa8"), y === k * 10 ? 1.1 : 0.98));
  wall.rect(0, 0, w, 6, hex("#e9d5b0")).rect(0, 6, w, 2, hex("#b79c74")).rect(0, 78, w, 4, hex("#ead7b4")).rect(0, 82, w, 1, hex("#b79c74"));
  // upper windows with blue shutters and flower boxes
  for (const x of [92, 168, 244]) {
    wall.rect(x - 2, 22, 36, 44, hex("#fffaf0"));
    wall.rect(x, 24, 32, 40, (a, b) => { const k = (a - x + (b - 24) * 0.7) % 22; return k < 6 ? hex("#a9d8ee") : hex("#5f9ec6"); });
    wall.rect(x + 15, 24, 2, 40, hex("#fffaf0")).rect(x, 42, 32, 2, hex("#fffaf0"));
    wall.rect(x + 2, 26, 9, 15, hex("#f6efe4")).rect(x + 21, 26, 9, 15, hex("#f6efe4"));
    for (const sx of [x - 16, x + 34]) wall.rect(sx, 22, 14, 44, (a, b) => mul(hex("#3f8fb8"), b % 4 === 0 ? 0.76 : a === sx || a === sx + 13 ? 1.12 : 1));
    wall.rect(x - 4, 64, 40, 8, (a, b) => mul(hex("#9a6238"), b === 64 ? 1.2 : 0.92));
    for (let k = 0; k < 15; k++) { const fx = x - 3 + k * 2.6; const fy = 59 + hash2(k, x, 3) * 5; wall.rect(fx - 1, fy + 1, 4, 5, hex("#4f9a4a")); wall.rect(fx, fy, 3, 3, [hex("#ff6a7a"), hex("#ff8fa0"), hex("#fff0f0")][Math.floor(hash2(k, x, 8) * 3)]); }
  }
  worn(wall);
  // name of the shop
  const sign = new Px(150, 23);
  sign.rect(0, 0, 150, 23, (x, y) => mul(hex("#3a6f9a"), 0.95 + hash2(x >> 3, y, 2) * 0.08)).frame(0, 0, 150, 23, hex("#fbf1dc"));
  text(sign, "s12", "うみねこ", 30, 6, CREAM, { gap: 2 });
  text(sign, "s12", "BAKERY", 92, 6, hex("#ffd884"), { gap: 1, bold: true });
  sign.line(6, 13, 12, 8, CREAM).line(12, 8, 16, 12, CREAM).line(16, 12, 20, 8, CREAM).line(20, 8, 26, 13, CREAM).line(6, 14, 12, 9, CREAM).line(20, 9, 26, 14, CREAM);
  for (const [x, y] of [[3, 3], [146, 3], [3, 19], [146, 19]] as const) sign.set(x, y, hex("#d8c48a"));
  etch(sign, 1, 1, 148, 21, (c, x, y) => (fbm(x / 9, y / 2.2, 3, 33) > 0.66 && c[2] > c[0] ? mul(c, 0.86) : null));
  wall.add(sign, 150, 86, { shadow: 2 });
  // shop window and door
  const wood = hex("#8a5430");
  wall.rect(136, 118, 126, 68, wood).rect(136, 118, 126, 2, mul(wood, 1.3));
  const inside = breadShelves(118, 58, 7);
  // prices, a lamp over every shelf and the baker, who has just brought another tray
  for (const y of [19, 38, 55]) for (let x = 7; x < 116; x += 17) inside.rect(x, y, 6, 4, hex("#fff6e0")).rect(x + 1, y + 1, 4, 1, hex("#c8684a"));
  for (const x of [20, 100]) inside.rect(x, 0, 1, 5, hex("#3a2a20")).poly([[x - 4, 9], [x - 1, 4], [x + 2, 4], [x + 5, 9]], hex("#c8483c")).rect(x - 2, 9, 5, 1, hex("#fff2b8"));
  inside.blit(baker(), 84, 21);
  wall.img.blit(inside, 140, 122, { map: (c, x, y) => mix(mul(c, 0.92), hex("#ffcf8a"), 0.12 + 0.1 * Math.max(0, 1 - Math.hypot((x - 59) / 60, y / 30))) });
  for (const x of [178, 220]) wall.rect(x, 120, 3, 62, wood);
  for (let y = 122; y < 180; y++) for (let x = 140; x < 258; x++) { const k = (x + y * 0.8) % 74; if (k < 9 || (k > 13 && k < 16)) wall.img.set(x, y, mix(wall.img.get(x, y), hex("#e6f6ff"), 0.34)); }
  wall.emit.rect(140, 122, 118, 58, hex("#ffffff"));
  wall.rect(272, 112, 40, 82, wood).rect(276, 116, 32, 56, (x, y) => mix(hex("#6a4a34"), hex("#ffd79a"), 0.32 + 0.3 * (1 - (y - 116) / 56) + ((x + y) % 31 < 4 ? 0.25 : 0))).rect(276, 176, 32, 14, mul(wood, 0.86)).rect(303, 150, 3, 12, hex("#e8c46a"));
  const open = new Px(22, 13).rect(0, 0, 22, 13, CREAM).frame(0, 0, 22, 13, wood);
  text(open, "s8", "営業", 11, 3, RED, { align: "center", gap: 1 });
  wall.add(open, 281, 128);
  // what hangs in the window, on the glass and around the door
  for (const [s, x, y, c] of [["あんぱん", 143, 124, "#fffaf0"], ["食パン", 184, 124, "#ffe9a0"], ["メロンパン", 224, 124, "#fffaf0"]] as const) wall.add(K.plate(s, hex(c), hex("#8a3424"), { pad: 1 }).crop(0, 0, 36, 10), x, y);
  wall.img.blit(K.stickers(new Px(30, 10), 0, 0, 30, 10, 4, 8), 142, 166);
  const wreath = new Px(19, 19);
  for (let a = 0; a < 26; a++) { const t = (a / 26) * Math.PI * 2; wreath.ellipse(9.5 + Math.cos(t) * 6.6, 9.5 + Math.sin(t) * 6.6, 2, 2, a % 5 === 0 ? hex("#ff8fa0") : a % 2 ? hex("#4f9a4a") : hex("#7ab85a")); }
  wall.add(wreath, 283, 142);
  // lamps over the name, small flags, a meter with its pipe, ivy and a cat in the window upstairs
  for (const x of [166, 224, 282]) { wall.rect(x, 80, 1, 6, hex("#3a3f52")); wall.rect(x - 3, 85, 8, 3, hex("#3a6f9a")); wall.rect(x - 1, 88, 4, 1, hex("#fff2b0")); }
  wall.img.blit(pennants(206, 8, 0), 100, 6);
  wall.add(K.gasMeter(), 114, 152, { shadow: 2 });
  K.pipe(wall.img, [[123, 74], [123, 153]], hex("#c8b48e"), 2);
  wall.img.blit(vine(34, 84, 21, { strands: 7, min: 0.35, bloom: hex("#ff9fc8") }), 296, 8).blit(vine(30, 60, 23, { strands: 6, min: 0.3, bloom: hex("#ff9fc8") }), 122, 8);
  wall.img.blit(ginger(), 262, 45).blit(flowerBox(40, 244), 240, 56);
  // letterbox, lamp and meter
  wall.rect(116, 132, 12, 16, RED).rect(118, 136, 8, 2, hex("#5a1418"));
  return wall.painted;
}

function awningCloth(w: number, h: number, stripe: number, scallop: boolean): Px {
  const p = new Px(w, h);
  return p.rect(0, 0, w, h, (x, y) => {
    const k = Math.floor(x / stripe);
    if (scallop && y > h * 0.45 && Math.hypot((x % stripe) - stripe / 2 + 0.5, (y - h * 0.45) * (stripe / h)) > stripe / 2) return null;
    if (scallop && Math.floor(y) === Math.floor(h * 0.3)) return mul(k % 2 ? CREAM : RED, 0.84);
    return mul(k % 2 ? CREAM : RED, (0.96 + (scallop ? 0 : 0.06 * Math.sin((x / stripe) * Math.PI))) * (x % stripe === 0 ? 0.86 : 1) * (0.97 + (fbm(x / 13, y / 5, 2, 61) - 0.5) * 0.16));
  });
}

function asphalt(w: number, h: number, seed: number): Px {
  // stones in the tar, places that were opened and closed again, and long fine cracks
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const q = hash2(x, y, seed + 3), split = Math.abs(fbm(x / 58, y / 34, 4, seed + 8) - 0.5), mend = [[70, 88, 74, 34], [452, 176, 58, 52], [600, 60, 96, 26]].some(([a, b, c, d]) => x >= a && x < a + c && y >= b && y < b + d);
    const edge = [[70, 88, 74, 34], [452, 176, 58, 52], [600, 60, 96, 26]].some(([a, b, c, d]) => x >= a - 1 && x < a + c + 1 && y >= b - 1 && y < b + d + 1) && !mend;
    return mul(hex("#bdb6ad"), (0.94 + (fbm(x / 40, y / 40, 3, seed) - 0.5) * 0.26 + (hash2(x, y, seed) - 0.5) * 0.1) * (q > 0.985 ? 1.2 : q < 0.02 ? 0.74 : 1) * (split < 0.0028 ? 0.66 : 1) * (edge ? 0.7 : mend ? 0.88 : 1));
  });
}

/** The side of the house that gets the wind from the sea: streaks, cracks and a pipe from the gutter. */
function salted(p: Px): Px {
  const r = rng(88);
  etch(p, 0, 6, p.w, p.h - 6, (c, x, y) => { const n = vnoise(x / 2.1, y / 70, 12) - 0.6; return n > 0 && n * 5 > bayer4(x, y) * 0.8 ? mix(c, hex("#a8926e"), 0.28) : null; });
  for (const [x, y, n, a] of [[60, 70, 40, 1.3], [92, 100, 46, 1.9], [140, 90, 60, 1.5], [24, 90, 50, 1.2], [80, 150, 40, 1]] as const) crack(p, r, x, y, n, a, hex("#8a7454"), hex("#fffaf0"), { k: 0.6, fork: 0.08 });
  return K.pipe(p, [[82, 6], [82, 209]], hex("#b8a684"), 3);
}

/** A weed that has come up between the stones, with or without flowers. */
function weed(seed: number, h: number, c?: readonly RGB[]): Px {
  const p = new Px(h * 2, h + 2), r = rng(seed), g = ramp("#3f7a3a", "#5a9a48", "#7fbc58", "#a4d470");
  tuft(p, r, h, h + 1, h, g, { n: Math.round(h * 0.9) });
  if (c) for (let i = 0; i < 4; i++) bloom(p, r, h + r.int(-h * 0.6, h * 0.6), r.int(2, h * 0.6), 3, c, hex("#ffe07a"));
  return p;
}

export function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.46, 0.62, 0.95];
  w.ground = [0.3, 0.28, 0.24];
  sunlight(w, SUN, hex("#fff0cf"), 3.4, { soft: 0.022 });

  // ── ground: a flat corner by the shop, then the street falls away to the crossing ──
  const ppm = 30;
  const corner = asphalt(26 * ppm, 10 * ppm, 5);
  const line = (x: number, y: number) => (fbm(x / 6, y / 6, 3, 9) > 0.33 ? hex("#f4f1ea") : null);
  corner.rect(0, 10 * ppm - 1, 1, 1, hex("#ffffff"));
  corner.rect(0, 1.25 * ppm, 10.2 * ppm, 4, line);
  corner.rect(10.4 * ppm, 0.2 * ppm, 5.4 * ppm, 12, line);
  // the word every street corner has, an iron cover, a drain, and what the children drew
  const stop = new Px(150, 48);
  [..."とまれ"].forEach((ch, i) => stop.blit(bigText("s12", ch, hex("#f4f1ea"), { times: 2, pad: 0 }), 2 + i * 52, 0));
  corner.rect(11.4 * ppm, 2.1 * ppm, 150, 96, (x, y) => { const [u, v] = [x - Math.round(11.4 * ppm), Math.floor((y - Math.round(2.1 * ppm)) / 2)]; return stop.alpha(u, v) && fbm(x / 5, y / 5, 3, 12) > 0.36 ? hex("#f4f1ea") : null; });
  K.manhole(corner, 9.6 * ppm, 3.4 * ppm, 13);
  K.grate(corner, 6.6 * ppm, 1.05 * ppm, 34, 9);
  K.grate(corner, 15.8 * ppm, 3 * ppm, 9, 40);
  for (const [i, c] of ["#ffb8d0", "#fff0a0", "#a8e0ff", "#ffb8d0", "#c8f0a8"].entries()) corner.frame((7.1 + (i % 2) * 0.3) * ppm, (3.1 + i * 0.72) * ppm, 22, 20, hex(c), 2);
  corner.ellipse(12.4 * ppm, 5.7 * ppm, 13, 13, hex("#ffe07a")).ellipse(12.4 * ppm, 5.7 * ppm, 11, 11, hex("#b8b1a8"));
  for (let a = 0; a < 8; a++) corner.line(12.4 * ppm + Math.cos(a * 0.785) * 16, 5.7 * ppm + Math.sin(a * 0.785) * 16, 12.4 * ppm + Math.cos(a * 0.785) * 22, 5.7 * ppm + Math.sin(a * 0.785) * 22, hex("#ffe07a"), 2);
  for (let i = 0; i < 9; i++) { const c = rng(60 + i), x = c.range(3, 22) * ppm, y = c.range(1.6, 8) * ppm; corner.path([[x, y], [x + c.range(6, 20), y + c.range(-8, 8)], [x + c.range(20, 44), y + c.range(-12, 12)]], hex("#8f8a84"), 1); }
  w.floor(-13, 0, 2.2, 26, 9.8, { img: corner }, { noOutline: true });
  const drop = (z: number) => -(z - Z) * 0.1;
  const lane = asphalt(6.2 * ppm, 14 * ppm, 6);
  for (const x of [0.35, 5.6]) lane.rect(x * ppm, 0, 4, 14 * ppm, line);
  // stop line before the rails
  lane.rect(0.5 * ppm, 1.2 * ppm, 2.5 * ppm, 0.5 * ppm, line);
  w.quad([-3.1, drop(26), 26], [6.2, 0, 0], [0, -drop(26), -14], { img: lane }, { noOutline: true });
  // pavement in front of the shop and down the left side
  const pave = S.tiles(330, 40, hex("#d8c8ae"), 9, 31);
  w.floor(-13, 0.12, 10.7, 9.9, 1.3, { img: pave }, { noOutline: true });
  w.front(-13, 0.12, 10.7, 9.9, 0.12, { color: hex("#cfc6b8") });

  // ── the bakery ──
  const x1 = px(291);
  const top = py(182);
  w.paste(bakery(), -34, 182, Z, { gain: 0.62 });
  w.side(x1, top, Z, 17.4, top + 2, 1, { img: (() => { const s = new S.Wall(salted(S.plaster(170, 210, CREAM, 15, { stain: 0.5 }))); s.rect(0, 0, 170, 6, hex("#e9d5b0")).rect(0, 78, 170, 4, hex("#ead7b4")); for (const x of [30, 100]) s.rect(x, 22, 30, 44, hex("#fffaf0")).rect(x + 2, 24, 26, 40, hex("#5f9ec6")).rect(x + 14, 24, 2, 40, hex("#fffaf0")); s.add(S.acUnit(30, 22, hex("#d8dcd8")), 60, 118, { shadow: 3 }).add(S.poster(24, 34, 12, ["海"]), 110, 112); return s.img; })() });
  w.floor(-13, top, Z, x1 + 13, 5.4, { color: hex("#d8c39c") });
  w.box(-12, top + 0.5, Z + 1, 2.4, 0.5, 2, { front: { color: hex("#d8c39c") } });
  // on the roof: the chimney of the oven, an aerial, a tank and someone's garden
  w.box(px(112), top + 1, Z + 0.7, 0.7, 1, 0.7, { front: { img: S.brick(22, 32, ramp("#a85a3c", "#c27448", "#cf8354"), 4, 8, 4) }, side: { img: S.brick(22, 32, ramp("#a85a3c", "#c27448"), 5, 8, 4) }, top: { color: hex("#5a4238") } });
  w.paste(K.aerial(36, hex("#6a7488")), 246, 148, Z + 0.6);
  w.paste(K.tank(34, 38, hex("#c8d4dc")), 176, 146, Z + 1.4);
  for (const [x, s, c, bloom] of [[214, 3, "#c2663c", "#ff8fa0"], [230, 6, "#4a8fb8", "#ffd86a"], [150, 9, "#c2663c", "#fff0f0"]] as const) w.paste(potted(s, hex(c), 18, 22, hex(bloom)), x, 161, Z + 0.3);
  // striped awning over the window and the door
  const aw = { x0: px(94), x1: px(286), y: 2.72, z: 10.75, low: 2.26 };
  w.quad([aw.x0, aw.y, Z - 0.02], [aw.x1 - aw.x0, 0, 0], [0, aw.low - aw.y, aw.z - Z], { img: awningCloth(200, 30, 10, false) });
  w.front(aw.x0, aw.low, aw.z, aw.x1 - aw.x0, 0.24, { img: awningCloth(200, 9, 10, true) });
  // on the pavement: a bicycle, a board with the bread of the day, crates and pots
  const zb = 11.55;
  w.paste(bicycle(), 156, 351, zb);
  const board = new Px(26, 38);
  board.rect(0, 0, 26, 36, hex("#8a5430")).rect(2, 2, 22, 30, hex("#2f4a42")).rect(2, 36, 3, 2, hex("#5a3420")).rect(21, 36, 3, 2, hex("#5a3420"));
  text(board, "s8", "焼き", 13, 4, hex("#ffe9b8"), { align: "center" });
  text(board, "s8", "たて", 13, 13, hex("#ffe9b8"), { align: "center" });
  board.ellipse(13, 26, 6, 3.6, hex("#e8a24c")).rect(10, 24, 6, 1, hex("#ffd98f"));
  w.paste(board, 232, 354, 11.2);
  w.paste(hydrangea(58, 46, 5, ramp("#6f8cf0", "#8a7af0", "#a9b8ff"), 6), 92, 342, 11.3, { flat: true });
  w.box(px(94, 11.3), 0.62, 11.25, 1.5, 0.5, 0.45, { front: { img: S.brick(53, 18, ramp("#b0643e", "#c27448", "#cf8354"), 3, 9, 4) } });

  // more of what the shop has put outside
  w.paste(loafSign(), 283, 222, 11.7);
  w.paste(bench(), 194, 351, 11.8);
  w.paste(delivery(), 262, 360, 11.05);
  w.paste(potted(31, hex("#c2663c"), 24, 34, hex("#ff8fa0")), 278, 340, 11.75);
  w.paste(K.crates(1, hex("#3f8fb8"), 3), 336, 369, 10.9);
  // a plinth on the corner of the roof: the hourglass is the emblem of the shop
  w.paste(new Px(32, 6).rect(0, 0, 32, 6, (x, y) => mul(hex("#ead7b4"), y === 0 ? 1.1 : y === 5 || x === 31 ? 0.72 : y === 3 ? 0.84 : 1)), 263, 177, Z - 0.05);
  // weeds along the kerb, at the foot of the walls and of the pillar
  for (const [x, foot, z, h, s] of [[176, 396, 9.88, 6, 1], [118, 396, 9.88, 9, 2], [259, 396, 9.88, 7, 3], [214, 396, 9.88, 5, 4], [522, 407, 9.3, 11, 5], [546, 408, 9.2, 8, 6], [472, 377, 14, 7, 7]] as const) w.paste(weed(s, h, s % 2 ? ramp("#ffffff", "#fff0f4") : undefined), x - h, foot - h - 1, z, {}, { noShadow: true });

  // ── right-hand side: a low wall with a rail, gardens and roofs further down ──
  const wallTone = ramp("#b8ac98", "#c8bda8", "#d6cbb6");
  const wx = 3.45;
  const rail = hex("#f2f4f4");
  const grown = (p: Px, seed: number) => lichen(etch(p, 0, 0, p.w, p.h, (c, x, y) => (c[0] < 116 && fbm(x / 13, y / 9, 3, seed + 70) > 0.52 ? mix(c, hash2(x, y, seed) > 0.5 ? hex("#5f8a3f") : hex("#86ac54"), 0.8) : null)), 0, 0, p.w, p.h, hex("#f0e6c4"), { seed: seed + 71, cover: 0.32, k: 0.5 });
  // flat by the shop, then it follows the slope of the street
  for (const [z0, y0, z1, y1, seed] of [[2.4, 0, 12, 0, 5], [12, 0, 26, drop(26), 6]] as const) {
    const d = z0 - z1;
    const n = Math.round(-d * 32);
    w.quad([wx, 0.55 + y1, z1], [0, y0 - y1, d], [0, -0.75, 0], { img: grown(stonework(n, 26, wallTone, seed, 13), seed) });
    w.quad([wx, 0.55 + y1, z1], [0.42, 0, 0], [0, y0 - y1, d], { color: hex("#ded3bf") });
    for (const y of [1.25, 0.92]) w.quad([wx + 0.19, y + y1, z1], [0, y0 - y1, d], [0, -0.055, 0], { color: rail });
  }
  for (let z = 3.4; z < 26; z += 1.9) { const y = z < 12 ? 0 : drop(z); w.pole(wx + 0.21, z, 0.035, y + 0.5, y + 1.25, { color: rail }); }
  // a gate pillar with a cap, warm enough for a cat
  w.box(px(516, 9.4), 1.42, 9.4, 0.86, 1.8, 0.8, { front: { img: grown(stonework(39, 82, wallTone, 8, 11), 8) }, side: { img: stonework(34, 82, wallTone, 9, 11) }, top: { color: hex("#e8dcc6") } });
  w.box(px(516, 9.4) - 0.06, 1.52, 9.34, 0.98, 0.12, 0.92, { front: { color: hex("#e8dcc6") }, side: { color: hex("#cfc3ad") }, top: { color: hex("#efe4d0") } });
  w.floor(wx + 0.4, 0.3, 2.2, 10, 9.8, { img: new Px(300, 300).rect(0, 0, 300, 300, (x, y) => mul(ramp("#4f8f3c", "#62a344", "#7ab850")[Math.floor(fbm(x / 12, y / 12, 3, 4) * 2.99)], 0.8 + hash2(x, y) * 0.4)) }, { noOutline: true });
  w.paste(hydrangea(150, 66, 11, ramp("#5f86f0", "#7f9cff", "#b07af0", "#f08ac0"), 8), 566, 334, 9.3, { flat: true });
  w.paste(hydrangea(170, 78, 12, ramp("#f08ac0", "#ff9fc8", "#b07af0", "#7f9cff"), 9), 660, 338, 8.1, { flat: true });
  w.paste(hydrangea(84, 38, 13, ramp("#6f8cf0", "#a9b8ff", "#b07af0"), 5), 468, 336, 15.5, { flat: true });
  w.paste(sunflowers(4), 648, 268, 8.5, { flat: true });
  w.paste(sunflowers(9), 596, 270, 10.2, { flat: true });
  // boards that dry in the sun, a ring and glass floats on the rail
  w.paste(surfboard(hex("#ffd84a"), hex("#e8584a")), 496, 334, 9.5);
  w.paste(surfboard(hex("#7ad0d8"), hex("#ffffff")), 483, 330, 9.9);
  w.paste(floats(), 640, 379, 5.6);
  // roofs of the houses below
  const roof = (x: number, y: number, z: number, wd: number, d: number, c: RGB, seed: number, wall: RGB) => {
    const m = { img: rooftiles(Math.round(wd * 22), Math.round(d * 13), c, seed) };
    w.quad([x - 0.3, y + d * 0.42, z + d], [wd + 0.6, 0, 0], [0, -d * 0.42 - 0.12, -d - 0.3], m);
    w.box(x - 0.3, y + d * 0.42 + 0.14, z + d - 0.14, wd + 0.6, 0.2, 0.3, { front: { color: mul(c, 1.15) }, top: { color: mul(c, 1.3) } });
    w.front(x, y, z, wd, 3, { img: S.facade(Math.round(wd * 22), 66, wall, seed, { litChance: 0, col: 30, floor: 34, ac: 0.3 }).img });
    w.side(x, y, z, z + d, 3, -1, { color: mul(wall, 0.9) });
  };
  roof(4.9, -0.55, 16.5, 6.4, 2.8, hex("#5f7fa8"), 21, hex("#e8dcc8"));
  roof(12.2, -0.2, 17.5, 7, 3, hex("#b5604a"), 22, hex("#f0e6d2"));
  roof(5.8, -1.5, 22, 5.4, 2.4, hex("#7a8492"), 23, hex("#dccfb8"));
  roof(-9.4, -0.9, 18.6, 5.2, 2.6, hex("#6a7c9c"), 24, hex("#e6d8c2"));

  // ── level crossing at the foot of the street ──
  const zc = 26;
  w.floor(-16, drop(26), zc, 50, 3.4, { img: (() => { const p = new Px(900, 60); p.rect(0, 0, 900, 60, (x, y) => mul(hex("#a08a74"), 0.7 + hash2(x, y, 3) * 0.5)); for (let x = 0; x < 900; x += 9) p.rect(x, 10, 4, 40, hex("#7a5a44")); for (const y of [16, 40]) p.rect(0, y, 900, 3, hex("#d8dce4")); p.rect(232, 0, 112, 60, (x, y) => (y === 16 || y === 40 ? hex("#e8ecf2") : mul(hex("#a7a3a0"), x % 28 === 0 ? 0.8 : 1))); return p; })() }, { layer: "far", noOutline: true });
  w.box(-16, drop(26) + 0.5, 30, 50, 2, 0.4, { front: { img: S.plaster(1400, 30, hex("#d8d2c6"), 44, { stain: 0.8 }) }, top: { color: hex("#efe9dc") } }, { layer: "far" });
  // a pole with a round mirror at the corner
  const zm = 11.6;
  w.pole(px(330, zm), zm, 0.05, 0, 2.75, { color: hex("#f08a2c") });
  const mirror = new Px(33, 33);
  mirror.ellipse(16.5, 16.5, 16, 16, hex("#f08a2c")).ellipse(16.5, 16.5, 13.4, 13.4, (x, y) => { const d = y - 16 - ((x - 16.5) ** 2) / 40; return d < 0 ? mix(hex("#4f9cec"), hex("#d8f0fc"), clamp((y - 3) / 13)) : d < 3 ? hex("#2f7fae") : d < 6 ? hex("#e8dcc8") : hex("#8f8c8c"); });
  mirror.ellipse(11, 9, 3.4, 2, hex("#ffffff"));
  w.paste(mirror, 314, 266, zm - 0.1);
  // utility pole
  const zu = 10.9;
  const ux = px(556, zu);
  w.pole(ux, zu, 0.13, -1, 9, { color: hex("#a89c90") });
  for (const y of [7.7, 6.9]) w.front(ux - 1.1, y, zu - 0.14, 2.2, 0.12, { color: hex("#8a8078") });
  w.pole(ux + 0.4, zu, 0.26, 5.3, 6.3, { color: hex("#c9ccd0") });
  w.front(ux - 0.17, 3.2, zu - 0.15, 0.34, 0.8, { img: S.poster(13, 31, 41) });
  // everything a pole ends up with: insulators, boxes, a lamp and the way to the beach
  const cap = new Px(5, 9).rect(1, 0, 3, 8, hex("#f4f0e8")).rect(0, 3, 5, 2, hex("#d8d0c4")).rect(2, 8, 1, 1, hex("#5a544e"));
  for (const y of [84, 115]) for (const x of [518, 530, 542, 570, 582, 594]) w.paste(cap, x, y, zu - 0.2);
  w.paste(K.fuseBox(17, 26, hex("#c0c4c4")), 548, 240, zu - 0.3);
  // steel bands, steps and the number of the pole
  for (const y of [132, 178, 232, 272, 322]) w.paste(new Px(12, 3).rect(0, 0, 12, 3, (x, b) => mul(hex("#8a8f98"), b === 0 ? 1.3 : b === 2 ? 0.6 : 1)).rect(5, 1, 2, 1, hex("#e8ecf2")), 550, y, zu - 0.16);
  for (let y = 96, i = 0; y < 232; y += 17, i++) w.paste(new Px(6, 2).rect(0, 0, 6, 1, hex("#9aa0a8")).rect(0, 1, 6, 1, hex("#5a5f68")), i % 2 ? 561 : 545, y, zu - 0.14);
  w.paste(K.plate("31", hex("#f4f0e4"), hex("#2f5a8a"), { pad: 1 }), 550, 313, zu - 0.36);
  const lamp = new Px(40, 18).path([[39, 16], [30, 4], [14, 4]], hex("#8a8078"), 2).poly([[2, 5], [16, 2], [18, 8], [4, 9]], hex("#5f9ec6")).rect(4, 9, 13, 2, hex("#fff6d8"));
  w.paste(lamp, 515, 196, zu - 0.2);
  const way = new Px(58, 17).poly([[0, 8], [9, 0], [58, 0], [58, 17], [9, 17]], hex("#2f86b8")).poly([[2, 8], [10, 2], [56, 2], [56, 15], [10, 15]], hex("#3f9ad0"));
  w.paste(text(way, "s10", "海水浴場", 13, 3, hex("#ffffff"), { gap: 1 }), 499, 262, zu - 0.35);
  w.paste(K.plate("ねこ注意", hex("#ffd84a"), hex("#3a2a2a"), { vertical: true }), 551, 330, zu - 0.35);

  // ── a tree over our heads that only shows as light and shade on the ground ──
  const r = rng(8);
  for (let k = 0; k < 3; k++) {
    const leafy = new Px(260, 200);
    for (let i = 0; i < 1500; i++) { const x = r.range(0, 260); const y = r.range(0, 200); if (fbm(x / 34, y / 34, 3, 50 + k) > 0.52) leafy.ellipse(x, y, r.range(2, 5), r.range(1.6, 3.4), [40, 90, 40]); }
    w.quad([1.2, 6.4 + k * 0.9, 7.6], [9, 0, 0], [0, 0, -9], { img: leafy }, { hidden: true });
  }
  return w;
}

/** Sea from the horizon down to the beach, in bands that get lighter near the shore. */
function sea(): { img: Px; glitter: Px } {
  const h = 96;
  const img = new Px(W, h);
  const glitter = new Px(W, h);
  const tones = ramp("#2a6fc0", "#2f80cc", "#3a94d4", "#4fb0da", "#74cbe0", "#a8e2e6");
  img.rect(0, 0, W, h, (x, y) => {
    const t = Math.pow(y / h, 0.85) + (fbm(x / 60, y / 5, 3, 3) - 0.5) * 0.22;
    const c = tones[clamp(Math.floor(t * tones.length + (bayer4(x, y) - 0.5) * 0.6), 0, 5)];
    const wave = fbm(x / (8 + y * 0.5), y / 1.6, 2, 17);
    return wave > 0.64 ? mix(c, hex("#ffffff"), 0.2 + y / 300) : wave < 0.34 ? mul(c, 0.94) : c;
  });
  // foam on the beach
  img.rect(0, h - 14, W, 14, (x, y) => { const e = h - 9 + Math.sin(x / 23) * 1.6 + Math.sin(x / 9) * 0.8; return y > e ? mul(hex("#f0dcb0"), 0.96 + hash2(x, y) * 0.06) : y > e - 2.4 ? hex("#ffffff") : null; });
  glitter.rect(0, 0, W, 74, (x, y) => { const k = smooth(330, 40, Math.abs(x - 560)) * (0.35 + 0.65 * smooth(0, 20, y)); return hash2(x >> 1, y, 5) < 0.2 * k ? [255, 252, 232] : null; });
  // a red gate that stands in the water, buoys and fishing boats
  const g = hex("#d8482f"), x0 = 418;
  img.rect(x0 - 11, 1, 23, 2, g).rect(x0 - 13, 0, 27, 1, hex("#3a3440")).rect(x0 - 8, 5, 17, 1, g).rect(x0 - 7, 2, 2, 13, g).rect(x0 + 6, 2, 2, 13, g).rect(x0 - 8, 15, 17, 1, hex("#e8f6ff"));
  for (const [x, y] of [[508, 24], [530, 27], [552, 25], [574, 28], [598, 26]] as const) img.rect(x, y, 3, 3, hex("#ff7a3a")).rect(x - 1, y + 3, 5, 1, hex("#d8f0fc"));
  const boat = (x: number, y: number, c: string) => img.poly([[x, y], [x + 26, y], [x + 22, y + 6], [x + 4, y + 6]], hex("#ffffff")).rect(x + 2, y + 3, 21, 1, hex(c)).rect(x + 8, y - 6, 9, 6, hex("#e8f0f4")).rect(x + 10, y - 4, 5, 2, hex("#3f6f92")).rect(x + 20, y - 12, 1, 12, hex("#5a6478")).line(x + 20, y - 12, x + 26, y - 1, hex("#8a96a8")).rect(x + 1, y + 6, 24, 1, hex("#dff4ff"));
  boat(446, 22, "#2f86b8"); boat(690, 14, "#e8584a"); boat(368, 16, "#4aa87a");
  return { img, glitter };
}

/** Two cars of a small coastal train. */
function coastTrain(): Px {
  const cw = 224;
  const p = new Px(cw * 2 + 4, 56);
  const body = hex("#fdf6e6");
  const blue = hex("#2f86b8");
  for (let i = 0; i < 2; i++) {
    const x = i * (cw + 4);
    p.round(x, 5, cw, 43, 4, (_, y) => mul(body, y < 8 ? 1.02 : 0.98)).rect(x, 34, cw, 11, blue).rect(x, 32, cw, 1, hex("#e8503c")).rect(x + 4, 1, cw - 8, 5, hex("#aab4bc")).rect(x + 30, 0, 34, 3, hex("#8a949c")).rect(x + 150, 0, 34, 3, hex("#8a949c"));
    const pane = (a: number, b: number, w: number, h: number) => p.rect(x + a, b, w, h, (q, y) => ((q + y) % 17 < 5 ? hex("#c8ecfa") : y < b + 3 ? hex("#3f6f92") : hex("#6fb0d2"))).frame(x + a - 1, b - 1, w + 2, h + 2, mul(body, 0.72));
    for (const a of [44, 74, 128, 158]) pane(a, 13, 24, 15);
    for (const a of [20, 104, 188]) { p.rect(x + a, 9, 18, 37, mul(body, 0.86)).frame(x + a, 9, 18, 37, mul(body, 0.62)).rect(x + a + 8, 9, 1, 37, mul(body, 0.55)); pane(a + 2, 12, 5, 16); pane(a + 11, 12, 5, 16); p.rect(x + a, 34, 18, 11, mul(blue, 0.86)); }
    // a few passengers
    for (const a of [52, 66, 136, 171, 82]) p.ellipse(x + a, 23, 2.6, 3, hex("#3a2a2a")).rect(x + a - 3, 26, 6, 2, [hex("#fffdf6"), hex("#e8748a"), hex("#4a6a9a")][a % 3]);
    p.rect(x + 2, 48, cw - 4, 3, hex("#3a3f48"));
    for (const a of [26, 44, 176, 194]) p.ellipse(x + a, 51.5, 4, 4, hex("#2a2d36")).ellipse(x + a, 51.5, 1.6, 1.6, hex("#9aa2ac"));
  }
  p.rect(cw, 12, 4, 34, hex("#4a4f58"));
  for (const x of [0, cw * 2 + 1]) p.rect(x, 13, 3, 14, hex("#5f9ec6")).rect(x, 37, 3, 3, hex("#fff2b0"));
  return p;
}

/** Post of the level crossing: cross, lamps and black and yellow stripes. */
function signal(flip: boolean): Px {
  const p = new Px(34, 78);
  const y = hex("#ffc83a");
  const k = hex("#26262e");
  p.rect(15, 6, 4, 72, (_, b) => (Math.floor((b + 2) / 6) % 2 ? y : k)).rect(15, 6, 1, 72, (_, b) => (Math.floor((b + 2) / 6) % 2 ? hex("#ffe08a") : hex("#4a4a56")));
  const arm = (a: number, b: number, c: number, d: number) => { for (let t = 0; t <= 34; t++) { const u = t / 34; const cc = Math.floor(u * 5) % 2 ? k : y; for (let q = -2; q <= 2; q++) p.set(a + (c - a) * u, b + (d - b) * u + q, cc); } };
  arm(3, 5, 31, 19);
  arm(31, 5, 3, 19);
  p.rect(2, 28, 30, 11, k).ellipse(9, 33.5, 4.6, 4.6, hex("#5a1a1c")).ellipse(25, 33.5, 4.6, 4.6, hex("#5a1a1c")).rect(12, 46, 10, 14, hex("#c9ccd0")).rect(12, 46, 10, 1, hex("#f2f4f4")).rect(13, 56, 8, 1, hex("#8a8f98"));
  return flip ? new Px(34, 78).blit(p, 0, 0, { flipX: true }) : p;
}

/** Shop flag that announces shaved ice. */
function iceFlag(f: number): Px {
  const p = new Px(36, 46);
  const flat = new Px(28, 38).rect(0, 0, 28, 38, hex("#ffffff"));
  flat.rect(0, 26, 28, 12, (x, y) => { const v = y - 29 - Math.sin(x / 3.4) * 2; return v < 0 ? null : v < 2 ? hex("#2f6fc0") : v < 4 ? hex("#ffffff") : hex("#2f86d8"); });
  text(flat, "s12", "氷", 3, 3, RED, { scale: 2 });
  for (let x = 0; x < 28; x++) {
    const k = x / 28;
    const wave = Math.sin(k * 5.5 - f * (Math.PI / 3)) * 2.4 * k;
    const lit = 1 - Math.cos(k * 5.5 - f * (Math.PI / 3)) * 0.12 * k;
    for (let y = 0; y < 38; y++) if (flat.alpha(x, y)) p.set(4 + x, Math.round(4 + y + wave), mul(flat.get(x, y), lit * 0.98));
  }
  return p.rect(2, 0, 2, 46, hex("#c9985a"));
}

/** The cloth under the balloon, without its scalloped edge. The scallops are 8 wide. */
const CLOTH = { w: 96, h: 42 };

/** Black cat asleep on the pillar, one paw and the tail over the edge. */
function napper(breath: number, tail: number): Px {
  const p = new Px(56, 40);
  const fur = hex("#1f1c28");
  const b = breath;
  p.taper([[44, 17], [49, 21], [49 + tail, 28], [47 + tail * 2, 35]], 4, 2.6, fur);
  p.ellipse(30, 14 - b * 0.4, 16, 6.4 + b * 0.5, fur).ellipse(38, 14, 9, 6.4, fur);
  p.ellipse(13, 13, 7.4, 5.8, fur).poly([[7, 10], [7, 3.4], [12, 7.6]], fur).poly([[13, 8], [17.6, 3.6], [19, 10]], fur);
  p.poly([[8.4, 9], [8.2, 5.8], [11, 8]], hex("#7a5060"));
  p.taper([[20, 18], [17, 21], [16, 27]], 4, 3.4, fur);
  p.line(8, 14, 11, 15, hex("#6a647e")).line(15, 15, 18, 14, hex("#6a647e")).rect(12, 16, 2, 1, hex("#a8707e"));
  const sheen = (cx: number, cy: number, rx: number, ry: number) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 56; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1 && p.alpha(x, y) && (1 - d) * 1.5 > bayer4(x, y)) p.put(x, y, hex(d < 0.45 ? "#5a5474" : "#3a3550")); } };
  sheen(32, 9, 13, 3.4);
  return p.rim(1, -1, (c) => mix(c, hex("#fff0cc"), 0.5)).rim(0, -1, (c) => mix(c, hex("#fff0cc"), 0.32)).line(17, 11, 21, 14, RED);
}

function branch(): Px {
  const w = 330;
  const h = 170;
  const R = new Relief(w, h);
  R.tube([[330, 6, 7], [250, 18, 5], [170, 22, 3.4], [96, 40, 1.8]], { c: hex("#6a4a38"), z: 6 });
  R.tube([[268, 14, 4], [230, 50, 2.6], [196, 84, 1.4]], { c: hex("#6a4a38"), z: 6 });
  R.tube([[310, 10, 4], [300, 60, 2.6], [282, 108, 1.4]], { c: hex("#6a4a38"), z: 6 });
  N.leaves(R, [[298, 20, 34], [250, 16, 30], [206, 20, 28], [160, 26, 25], [116, 36, 20], [84, 46, 13], [226, 54, 24], [198, 84, 17], [300, 66, 28], [284, 104, 20], [326, 100, 24], [318, 140, 15], [262, 44, 20]], { colors: ramp("#2f7f3a", "#3f9a42", "#5cb44c", "#86cc58"), seed: 6, size: 2.5, density: 1.05, z: 8, gap: 0.42 });
  return R.light(TREE, { ...LIT, outline: 0.3 }).base;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("anime/seaside", W, H);
  addBaked(art, await bake(world(), ["far", "main"], q, { exposure: 0.42, outline: 0.42 }));

  const heaven = skyGradient(W, 306, ramp("#1f5cc4", "#2668d0", "#2f78dc", "#4290e8", "#62abf0", "#8ac8f6", "#b6e0fa", "#dcf2fc"), { curve: 1.1 });
  // cirrus: threads of ice very high up, combed by the wind, and what an aeroplane has left
  heaven.each((x, y) => {
    if (y > 214) return;
    const v = y + x * 0.16 + Math.sin(x / 83) * 6, comb = fbm(x / 74 + v / 60, v / 2.6, 4, 191), where = fbm(x / 130, y / 46, 3, 193) - 0.5, t = (comb - 0.57) * 1.9 + where * 1.5 - Math.max(0, y - 140) / 150;
    if (t > 0.02 && t * 5 > bayer4(x, y)) heaven.set(x, y, mix(heaven.get(x, y), hex("#ffffff"), t > 0.2 ? 0.32 : t > 0.1 ? 0.2 : 0.11));
  });
  art.add("sky", heaven, { trim: false });
  const tones = ramp("#86a8e0", "#a6c4ee", "#c6dcf6", "#e0edfb", "#f4f9ff", "#ffffff");
  art.add("heap", billow(430, 250, { seed: 52, peaks: [[0.16, 0.12, 0.34], [0.38, 0.13, 0.66], [0.6, 0.15, 0.96], [0.84, 0.14, 0.72], [0.98, 0.1, 0.5]], tones, lx: 0.5, ly: -0.7, size: 1.05 }), { x: 420, y: 70 });
  art.add("heapL", billow(330, 150, { seed: 57, peaks: [[0.1, 0.14, 0.8], [0.4, 0.16, 0.62], [0.68, 0.12, 0.4], [0.9, 0.1, 0.2]], tones, lx: 0.5, ly: -0.7 }), { x: 30, y: 168 });
  art.add("lowClouds", cloudBank(960, 46, ramp("#b8d4f4", "#d6e8fa", "#eef6fe", "#ffffff"), { seed: 8, cover: 0.52, sx: 130, sy: 12, lx: -2, ly: 3, top: 0.4, bottom: 0.2 }), { trim: false });
  art.add("wisps", cloudBank(1100, 60, ramp("#9ac4f2", "#c0dcf8", "#e4f1fd"), { seed: 14, cover: 0.42, sx: 180, sy: 12, lx: -2, ly: 3 }), { trim: false });

  const s = sea();
  art.add("sea", s.img, { x: 0, y: 300, trim: false }).add("glitter", s.glitter, { x: 0, y: 300 });
  // headland with a lighthouse and an island
  const cape = new Px(190, 40);
  cape.poly([[190, 40], [190, 12], [160, 9], [120, 16], [84, 22], [52, 32], [20, 39], [0, 40]], (x, y) => mul(fbm(x / 9, y / 5, 3, 7) > 0.5 ? hex("#5fa06a") : hex("#4a8a62"), 0.94 + hash2(x >> 1, y, 3) * 0.12));
  cape.poly([[190, 40], [120, 40], [60, 36], [20, 40]], hex("#8f9aa8")).rect(104, 3, 7, 16, (x) => (x < 106 ? hex("#ffffff") : hex("#dce6f0"))).rect(103, 1, 9, 2, hex("#e8503c")).rect(105, -1, 5, 2, hex("#ffe9a0")).rect(104, 9, 7, 3, hex("#e8503c")).map((c) => mix(c, hex("#a9d2f0"), 0.24));
  art.add("cape", cape, { x: 612, y: 264 });
  const isle = new Px(80, 16).poly([[0, 16], [12, 9], [28, 3], [46, 1], [60, 7], [80, 16]], (x, y) => mix(fbm(x / 6, y / 4, 2, 9) > 0.5 ? hex("#5f9a86") : hex("#528c86"), hex("#a9d2f0"), 0.4));
  art.add("isle", isle, { x: 356, y: 286 });
  const ship = new Px(44, 15).poly([[0, 8], [44, 8], [40, 14], [5, 14]], hex("#23487a")).rect(3, 10, 38, 1, hex("#e8503c")).rect(9, 4, 25, 4, hex("#f0f4f8")).rect(12, 5, 20, 1, hex("#5f9ec6")).rect(24, 0, 5, 4, RED).rect(24, 0, 5, 1, hex("#2a2c38")).rect(12, 1, 8, 3, hex("#ffffff"));
  art.add("ship", ship, { trim: false });
  const sail = (c: RGB) => new Px(15, 20).poly([[7, 0], [7, 15], [0, 15]], hex("#ffffff")).poly([[8, 2], [14, 15], [8, 15]], c).poly([[1, 16], [14, 16], [11, 19], [4, 19]], hex("#8a5430"));
  art.frames("sail", [sail(hex("#ffd884")), sail(hex("#ff9a8a"))]);
  // bow over the sea, only on breaks
  const bow = new Px(572, 286);
  bow.each((x, y) => {
    const d = Math.hypot(x + 0.5 - 286, y + 0.5 - 286);
    const k = (d - 248) / 36;
    if (k < 0 || k > 1) return;
    const c = [hex("#8a5cff"), hex("#4f8cff"), hex("#3fd0ff"), hex("#5fe08a"), hex("#fff06a"), hex("#ffb04a"), hex("#ff5a5a")][Math.min(6, Math.floor(k * 7))];
    const a = Math.sin(k * Math.PI);
    if (a > bayer4(x, y) * 0.55) bow.set(x, y, mix(c, hex("#ffffff"), 0.18), 0.5);
  });
  art.add("bow", bow, { trim: false });

  art.add("train", coastTrain(), { trim: false });

  // an advert in the sky: a tomato full of gas that carries the time left
  const bt = new Px(62, 58), rt = ramp("#8a1f22", "#b82c28", "#de4230", "#f2654a", "#ff9a7a"), gt = ramp("#2f6a34", "#4f9a44", "#7ac25a");
  bt.ellipse(31, 32, 28, 23.6, (x, y) => { const [u, v] = [(x - 31) / 28, (y - 32) / 23.6], rib = Math.abs(Math.sin(Math.asin(clamp(u / Math.sqrt(Math.max(0.05, 1 - v * v)), -1, 1)) * 3.2)); return rt[clamp(Math.floor(2.5 - v * 1.5 + u * 0.9 + (rib < 0.14 ? -0.9 : 0) + (bayer4(x, y) - 0.5) * 0.8), 0, 4)]; });
  bt.ellipse(41, 19, 6, 4, hex("#ffd0b8")).ellipse(42, 18, 3, 2, hex("#ffffff"));
  for (const [a, b] of [[-19, 7], [-9, 11], [2, 12], [12, 10], [20, 5]] as const) bt.poly([[27, 8], [35, 8], [31 + a, 9 + b]], (x) => gt[x < 31 + a / 2 ? 1 : 0]);
  bt.taper([[31, 11], [31, 4], [35, 0]], 5, 3, gt[2]);
  // stitches along its ribs and the belt that the ropes hang from
  for (const k of [-0.62, -0.2, 0.24, 0.66]) for (let y = 14; y < 52; y += 3) { const v = (y - 32) / 23.6, x = Math.round(31 + k * 28 * Math.sqrt(Math.max(0, 1 - v * v))); if (bt.alpha(x, y)) bt.set(x, y, mul(bt.get(x, y), 0.72)); }
  for (let x = 14; x < 49; x++) { const y = Math.round(49.5 - ((x - 31) / 26) ** 2 * 5); if (bt.alpha(x, y)) bt.set(x, y, hex("#f4dca8")).set(x, y + 1, hex("#a86a3a")); }
  art.add("balloon", bt.outline(hex("#5a1420")), { trim: false });
  // the cloth hangs from a rod, with the edge of the awning of the shop
  const cloth = new Px(CLOTH.w + 14, CLOTH.h + 13), CX0 = 7, seam = hex("#5a1420");
  cloth.rect(CX0, 5, CLOTH.w, CLOTH.h, (x, y) => {
    const [u, v] = [x - CX0, y - 5], fold = 1 - 0.035 * (1 + Math.sin(u / 5.3 + 0.6)) * (1 - v / 90);
    if (u === 0 || u === CLOTH.w - 1) return hex("#c8383a");
    if (u === 2 || u === CLOTH.w - 3 || v === 2) return mul(hex("#f0a89a"), fold);
    return mul(v > CLOTH.h - 15 ? hex("#ffe4a8") : hex("#fffaf0"), v === CLOTH.h - 15 ? 0.86 : fold);
  });
  for (let i = 0; i < CLOTH.w / 8; i++) cloth.rect(CX0 + i * 8, 5 + CLOTH.h, 8, 5, (x, y) => (y - CLOTH.h - 5 > 2 && (x - CX0 - i * 8 === 0 || x - CX0 - i * 8 === 7) ? null : mul(hex("#fff4dc"), y === 5 + CLOTH.h ? 0.82 : 1)));
  cloth.outline(seam);
  // the rod, its red knobs, and the loops of the cloth around it
  cloth.rect(2, 1, CLOTH.w + 10, 4, (_, y) => mul(hex("#b87a44"), [1.3, 1.1, 0.9, 0.62][y - 1])).ellipse(2.5, 3, 2.5, 2.8, RED).ellipse(CLOTH.w + 11.5, 3, 2.5, 2.8, RED).set(2, 1, hex("#ff9a8a")).set(CLOTH.w + 11, 1, hex("#ff9a8a"));
  for (let x = CX0 + 6; x < CX0 + CLOTH.w; x += 14) cloth.rect(x, 0, 5, 6, (a) => mul(hex("#fffaf0"), a === x + 4 ? 0.76 : a === x ? 0.9 : 1));
  art.add("panel", cloth, { trim: false });
  art.add("scallop", new Px(8, 5).rect(0, 0, 8, 5, (x, y) => (y > 2 && (x === 0 || x === 7) ? null : mul(RED, y === 0 ? 0.8 : x < 2 ? 1.12 : 1))), { trim: false });
  addNumerals(art, { w: 16, h: 24, t: 5, round: 5, pad: 1, colon: 5, paint: (_, y, { d, side }) => (d > 0.72 && side > 0 ? hex("#1f4684") : mix(hex("#3f86d8"), hex("#23508f"), y / 24)), finish: (p) => { const from = p.clone(); return p.each((x, y) => { if (!from.alpha(x, y) && from.alpha(x - 1, y - 1)) p.set(x, y, hex("#d0dcea")); }); } }, smallWord((p) => text(p, "s12", "min", 0, 0, hex("#23508f"), { gap: 1 }), 34, 14));
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(88, 14), n = textWidth("s10", jp, 2), x = (p.w - n - 6 - textWidth("s10", en, 1)) >> 1; text(p, "s10", jp, x, 0, c, { gap: 2 }); return text(p, "s10", en, x + n + 6, 0, c, { gap: 1 }); };
  art.add("phaseFocus", mark("集中", "FOCUS", RED), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#1f8a6a")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#5a5ac0")), { trim: false });
  art.add("name", bigText("s12", "うみねこ", hex("#2f6fc0"), { gap: 0 }).crop(0, 0, 90, 22), { trim: false });
  const kite = new Px(20, 54).poly([[10, 0], [19, 12], [10, 26], [1, 12]], (x, y) => (x < 10 === y < 12 ? hex("#ff6a5a") : hex("#ffd84a"))).rect(10, 0, 1, 26, hex("#7a4a3a"));
  for (let y = 26; y < 52; y++) kite.set(10 + Math.round(Math.sin(y / 4) * 2), y, hex("#7a4a3a"));
  for (const y of [32, 40, 48]) kite.rect(7 + Math.round(Math.sin(y / 4) * 2), y, 7, 2, hex("#3f8fb8"));
  art.add("kite", kite, { trim: false });
  art.frames("puff", puffs([255, 255, 255]));
  const [lx, ly] = at(-3.35, -1.4, 26);
  const [rx] = at(3.05, -1.4, 26);
  art.add("signalL", signal(false), { x: Math.round(lx) - 17, y: Math.round(ly) - 76, trim: false }).add("signalR", signal(true), { x: Math.round(rx) - 17, y: Math.round(ly) - 76, trim: false });
  const bar = (a: number) => { const p = new Px(66, 66); for (let t = 0; t < 58; t++) { const c = Math.floor(t / 7) % 2 ? hex("#26262e") : hex("#ffc83a"); const x = 4 + Math.cos(a) * t; const y = 61 - Math.sin(a) * t; p.set(x, y, c).set(x + Math.sin(a), y + Math.cos(a), mul(c, 0.8)).set(x - Math.sin(a) * 0.6, y - Math.cos(a) * 0.6, c); } return p.ellipse(4, 61, 3, 3, hex("#c9ccd0")); };
  art.frames("bar", Array.from({ length: 9 }, (_, i) => bar(((82 - i * 10) * Math.PI) / 180)));
  const lampOn = new Px(13, 13).ellipse(6.5, 6.5, 6, 6, hex("#ff4a3a"), ).ellipse(6.5, 6.5, 3.6, 3.6, hex("#ff8a6a")).ellipse(5.5, 5.5, 1.5, 1.5, hex("#fff0d8"));
  art.add("alarm", lampOn, { trim: false });
  art.frames("flag", [0, 1, 2, 3, 4, 5].map(iceFlag));
  art.frames("nap", [napper(0, 0), napper(1, 0), napper(0, 1.4), napper(1, 1.4)]);
  art.add("branch", branch(), { x: 502, y: 12, trim: false });

  // birds: gulls in the air and swallows on the wire
  const gull = (a: number) => { const p = new Px(23, 13); const c = hex("#ffffff"); const g = hex("#8fa6c4"); for (const sd of [-1, 1]) p.path([[11, 7], [11 + sd * 5, 7 - a * 3], [11 + sd * 10, 7 - a * 1.2]] as Pt[], c, 2).set(11 + sd * 10, 7 - a * 1.2, hex("#3a4458")).set(11 + sd * 9, 7 - a * 1.4, g); return p.ellipse(11.5, 7.5, 3, 1.8, c).rect(10, 9, 3, 1, g); };
  art.frames("gull", [gull(1.6), gull(0.6), gull(-0.8), gull(0.6)]);
  const swallow = (d: number) => { const p = new Px(11, 14); p.ellipse(5, 6, 2.6, 3.6, hex("#2a3a6a")).ellipse(5.5, 7, 1.7, 2.8, hex("#fff6ea")).ellipse(5 + d, 2.6, 2.4, 2.2, hex("#2a3a6a")).rect(5 + d, 4, 2, 1, hex("#d8584a")).line(4, 9, 2, 13, hex("#2a3a6a")).line(5, 9, 5, 13, hex("#2a3a6a")); return p.set(5 + d * 3.4, 2, hex("#ffb04a")).put(5 + d * 1.4, 1.8, hex("#ffffff")); };
  art.frames("swallow", [swallow(1), swallow(-1)]);
  const wires = new Px(W, 240);
  const wc = hex("#33425e");
  const [ax, ay] = at(px(556, 10.9), 7.7, 10.9);
  const [, by] = at(px(556, 10.9), 6.9, 10.9);
  WIRE.forEach((_, i) => { if (i) wires.line(WIRE[i - 1][0], WIRE[i - 1][1], WIRE[i][0], WIRE[i][1], wc); });
  wires.cable(-10, 40, ax - 38, ay, 12, wc).cable(-10, 58, ax + 36, ay, 14, wc).cable(ax + 36, ay, 812, 20, 10, wc).cable(ax - 38, ay, 812, 4, 12, wc).cable(ax + 30, by, 812, 90, 14, wc).cable(552, 222, 812, 190, 10, wc);
  art.add("wires", wires);

  // people with parasols
  const looks: A.Look[] = [
    { coat: hex("#fffaf0"), trousers: hex("#3a5a9a"), umbrella: hex("#fff2f4"), skirt: true, bag: hex("#c9985a") },
    { coat: hex("#7ac0d8"), trousers: hex("#f0e6d2"), umbrella: hex("#ffd884"), skirt: true },
  ];
  looks.forEach((l, i) => art.frames(`walker${i}_`, Array.from({ length: 8 }, (_, f) => A.walker(l, f).rim(1, 0, (c) => mix(c, hex("#fff6d8"), 0.4)))));

  const bit = (r: number, sd: number) => new Px(r * 2 + 3, r * 2 + 3).each(() => undefined).ellipse(r + 1.5, r + 1.5, r, r * 0.8, (x, y) => (hash2(x, y, sd) > 0.86 ? null : y > r + 2 ? hex("#d6e5fa") : hex("#ffffff")));
  art.frames("bit", [bit(6, 1), bit(4, 2), bit(3, 3), bit(2, 4)]);
  return art;
}
