import * as A from "../lib/actors";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addFigures, haze, tomato } from "../lib/brand";
import { mast, skyline, train } from "../lib/city";
import * as K from "../lib/clutter";
import { type RGB, bayer4, hex, mix, mul, ramp, smooth } from "../lib/color";
import { bigText, text, textWidth } from "../lib/font";
import { girl } from "../lib/girl";
import * as N from "../lib/nature";
import { potted, vine } from "../lib/house";
import { fbm, hash2, rng } from "../lib/noise";
import { Px, glow } from "../lib/px";
import { type Light, Relief } from "../lib/relief";
import type { Quality } from "../lib/rt";
import { billow, cloudBank, skyGradient } from "../lib/sky";
import * as S from "../lib/street";

/** School rooftop at sunset. The sun goes down as the session advances; breaks are for fireworks. */
export const W = 800;
export const H = 520;
export const SUN = { x: 478, y: 262 };
export const GIRL = { x: 366, y: 494 };
export const RAIL = { top: 404, base: 468 };
export const CAT = { x: 458, y: 405 };
/** Lit board on a roof across the street, with the time left. */
const BOARD = { x: 348, y: 250, w: 88, h: 42 };

const SKY = ramp("#4d2c7a", "#7f3482", "#b84079", "#e85a69", "#ff7f56", "#ffa858", "#ffd274", "#ffe9a6");
const DUSK = ramp("#0f1038", "#171547", "#241c5c", "#3b2670", "#5f3180", "#8f4185", "#c45a7e", "#ee8a72");

function clouds(seed: number, w: number, h: number, cover: number, sy: number): Px {
  return cloudBank(w, h, ramp("#8a3a80", "#c14a7a", "#ec6a68", "#ff9560", "#ffc271", "#ffe3a0"), { seed, cover, sx: 160, sy, lx: 3, ly: 3, top: 0.3, bottom: 0.3, grain: 0.06, least: 60 });
}

const EVENING = ramp("#5f3280", "#84397f", "#b0467b", "#dc5f6e", "#fb8764", "#ffb36c", "#ffd992");

/** Purple in shade, with the low sun drawing bright edges from behind. */
const LIGHTS: Light[] = [
  { group: "sun", color: hex("#ff9a4e"), power: 2.6, dir: [0.62, -0.42, -0.3], wrap: 0.04 },
  { group: "sun", color: hex("#ffb45e"), power: 0.55, dir: [0.5, -0.5, 0.35], wrap: 0.1 },
  { group: "lamp", color: hex("#ffc478"), power: 5, at: [642, 372, 60], reach: 46, wrap: 0.25 },
  { group: "cola", color: hex("#7fe6ff"), power: 5, at: [716, 430, 66], reach: 40, wrap: 0.25 },
];
const LIT = { sky: hex("#b487d8"), ground: hex("#6b4a94"), ambient: 0.62, exposure: 1.15, ao: 1.1, outline: 0.5, size: 9 };

const wallTone = ramp("#5d4a7d", "#6a548a", "#775f97");

function rooftop(R: Relief) {
  // floor tiles running away from us
  R.field(0, RAIL.base - 2, W, H - RAIL.base + 2, (_x, y) => (y - RAIL.base) * 1.6, {
    c: (x, y) => {
      const d = (y - (RAIL.base - 60)) / 60;
      const u = (x - 400) / d;
      const v = 2600 / (y - (RAIL.base - 60));
      const joint = ((u % 46) + 46) % 46 < 1.1 / d + 0.6 || ((v % 6.5) + 6.5) % 6.5 < 0.26;
      return joint ? hex("#4a3a68") : mul(wallTone[Math.floor(hash2(Math.floor(u / 46), Math.floor(v / 6.5), 4) * 2.99)], 0.94 + fbm(x / 14, y / 5, 3, 8) * 0.16);
    },
  });
  for (let y = RAIL.base - 2; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; R.nrm[i] = 0; R.nrm[i + 1] = -0.86; R.nrm[i + 2] = 0.5; }
  // low kerb with the railing on it
  R.poly([[0, RAIL.base - 12], [W, RAIL.base - 12], [W, RAIL.base], [0, RAIL.base]], { c: (x, y) => mul(wallTone[1], y < RAIL.base - 10 ? 1.25 : 0.9 + fbm(x / 20, y / 4, 2, 3) * 0.2), z: 4 });
  const iron = hex("#6f5f96");
  for (let x = 6; x < 604; x += 9) R.tube([[x, RAIL.top + 3, 1], [x, RAIL.base - 10, 1]], { c: iron, z: 6 });
  for (const x of [30, 129, 228, 327, 426, 525]) R.tube([[x, RAIL.top - 1, 2.2], [x, RAIL.base - 4, 2.2]], { c: mul(iron, 1.1), z: 8 });
  R.tube([[-5, RAIL.top, 2.6], [606, RAIL.top, 2.6]], { c: mul(iron, 1.2), z: 9 });
  R.tube([[-5, RAIL.top + 9, 1.2], [606, RAIL.top + 9, 1.2]], { c: iron, z: 8 });
}

function stairhouse(R: Relief) {
  const x0 = 604;
  const face = S.plaster(200, 230, hex("#6d5890"), 21, { stain: 0.7 });
  R.stamp(face.crop(0, 0, 196, 190), x0, 296, { z: 26, n: [0, 0, 1] });
  // narrow side wall turned to the sun
  R.stamp(S.plaster(14, 190, hex("#7a639c"), 22), x0 - 12, 300, { z: 22, n: [-0.8, 0, 0.6] });
  R.poly([[x0 - 18, 290], [W, 290], [W, 299], [x0 - 18, 299]], { c: hex("#584677"), z: 34, n: [0, 0.1, 1] });
  R.poly([[x0 - 18, 286], [W, 286], [W, 290], [x0 - 18, 290]], { c: hex("#8a74ad"), z: 34, n: [0, -1, 0.4] });
  // door with a small window, half in shade
  R.stamp(new Px(38, 84).rect(0, 0, 38, 84, hex("#3d6f86")).frame(0, 0, 38, 84, hex("#2a4a62"), 2).rect(9, 12, 20, 22, hex("#a4d8d8")).frame(9, 12, 20, 22, hex("#2a4a62")).rect(18, 12, 1, 22, hex("#2a4a62")).rect(30, 46, 3, 8, hex("#d8d0e6")), 626, 384, { z: 28 });
  const sign = new Px(30, 11).rect(0, 0, 30, 11, hex("#d8d0e6")).frame(0, 0, 30, 11, hex("#4a3a68"));
  text(sign, "s8", "屋上", 15, 1, hex("#4a3a68"), { align: "center" });
  R.stamp(sign, 630, 368, { z: 29 });
  R.ellipsoid(646, 360, 6, 3.4, { c: hex("#fff0c8"), z: 33, emit: 1, group: "lamp" });
  R.tube([[638, 357, 1.5], [654, 357, 1.5]], { c: hex("#4a3a68"), z: 36 });
  // drinks machine
  const v = S.vending(40, 78, hex("#c23f55"), 5, "ドリンク");
  R.stamp(v.img, 696, 392, { z: 34 });
  if (v.emit) v.emit.each((x, y, i) => { if (v.emit!.d[i + 3] && v.emit!.d[i] + v.emit!.d[i + 1] + v.emit!.d[i + 2] > 60) R.dot(696 + x, 392 + y, 0, 0, 1, 34, { c: v.img.get(x, y), emit: mul(v.emit!.get(x, y), 0.8), group: "cola" }, -7); });
  // water tank on legs
  for (const x of [668, 700, 742, 772]) R.tube([[x, 252, 1.6], [x, 288, 1.6]], { c: hex("#5a4878"), z: 20 });
  R.tube([[668, 286, 1], [700, 254, 1]], { c: hex("#5a4878"), z: 19 });
  R.tube([[742, 286, 1], [772, 254, 1]], { c: hex("#5a4878"), z: 19 });
  R.stamp(new Px(124, 58).rect(0, 0, 124, 58, (x, y) => mul(hex("#8d78b4"), x % 21 < 1 || y % 19 < 1 ? 0.8 : 1 + (hash2(x >> 2, y >> 2, 3) - 0.5) * 0.06)), 658, 196, { z: 30, n: (x) => [(x - 62) / 90, -0.05, 1] });
  R.poly([[655, 191], [785, 191], [785, 197], [655, 197]], { c: hex("#a48fc8"), z: 33, n: [0, -0.8, 0.7] });
  R.tube([[790, 198, 1.2], [790, 300, 1.2]], { c: hex("#5a4878"), z: 36 });
  // pipes and a cable
  R.tube([[612, 300, 1.8], [612, 466, 1.8]], { c: hex("#5a4878"), z: 32 });
  // plants that someone looks after
  const leaf = ramp("#3d7a62", "#4c8f6a", "#66a874");
  const pot = (x: number, y: number, w: number, seed: number, bloom: RGB) => {
    R.poly([[x - w, y - w * 1.1], [x + w, y - w * 1.1], [x + w * 0.76, y], [x - w * 0.76, y]], { c: hex("#b5623f"), z: 50, bump: (a) => -(((a - x) / w) ** 2) * 5 });
    R.tube([[x - w - 1, y - w * 1.15, 1.6], [x + w + 1, y - w * 1.15, 1.6]], { c: hex("#c9774c"), z: 53 });
    N.leaves(R, [[x, y - w * 2.1, w * 1.05], [x - w * 0.7, y - w * 1.7, w * 0.7], [x + w * 0.7, y - w * 1.8, w * 0.7]], { colors: leaf, seed, z: 50, size: 1.7, density: 1.4 });
    const r = rng(seed);
    for (let k = 0; k < 9; k++) { const fx = x + r.range(-w, w); const fy = y - w * 2 + r.range(-w, w * 0.6); R.ellipsoid(fx, fy, 1.7, 1.7, { c: bloom, z: 70 }); }
  };
  pot(622, 474, 10, 61, hex("#ff7a8a"));
  pot(676, 478, 12, 62, hex("#ffd76a"));
  pot(758, 482, 13, 63, hex("#ff9ab8"));
}

/** What people have put on the railing and around the door over the years. */
function lived(R: Relief) {
  const put = (img: Px, x: number, foot: number, z: number) => R.stamp(img, x, foot - img.h, { z });
  // washing line: post and rope; the clothes move, so they are pictures of their own
  R.tube([[302, 316, 2], [302, RAIL.base - 6, 2]], { c: hex("#7a6a9c"), z: 10 });
  R.tube([[294, 320, 1.2], [310, 320, 1.2]], { c: hex("#7a6a9c"), z: 11 });
  // boxes of flowers on the railing
  for (const [x, w, seed, c] of [[534, 58, 4, "#ff9a7a"], [200, 46, 7, "#ffd06a"], [252, 42, 9, "#ff8aa8"]] as const) {
    put(K.planter(w, seed, hex(c)), x, RAIL.top + 20, 16);
    for (const a of [x + 6, x + w - 8]) R.tube([[a, RAIL.top - 1, 1], [a, RAIL.top + 14, 1]], { c: hex("#4a3a68"), z: 20 });
  }
  // the shelf where the hourglass stands
  R.poly([[474, RAIL.top - 3], [516, RAIL.top - 3], [516, RAIL.top + 2], [474, RAIL.top + 2]], { c: (x, y) => mul(hex("#a8745a"), y < RAIL.top - 1 ? 1.25 : (x - 474) % 14 === 0 ? 0.7 : 0.95), z: 14 });
  // locks that couples leave, and a card about a lost cat
  const r = rng(8);
  for (let i = 0; i < 9; i++) { const x = r.int(392, 432), y = RAIL.top + 10 + r.int(0, 6); R.stamp(new Px(4, 6).rect(1, 0, 2, 1, hex("#d8d0e6")).rect(0, 2, 4, 4, r.pick(ramp("#e8b04a", "#d86a7a", "#7ab0d8", "#c0b8d0"))), x, y, { z: 13 }); }
  const lost = new Px(20, 26).rect(0, 0, 20, 26, hex("#efe6f0")).rect(4, 9, 12, 10, hex("#c8b0d8")).poly([[6, 19], [6, 13], [7, 10], [9, 12], [11, 12], [13, 10], [14, 13], [14, 19]], hex("#241536")).rect(3, 21, 14, 1, hex("#8a78a8")).rect(3, 23, 9, 1, hex("#8a78a8"));
  R.stamp(text(lost, "s8", "迷猫", 2, 0, hex("#c23f55"), { gap: 0 }), 440, RAIL.top + 14, { z: 13 });

  // ── the stair house ──
  const X = 604;
  const win = K.sash(34, 26, 12, { lit: hex("#ffcf86"), frame: hex("#4a3a68"), sill: true });
  R.stamp(win.img, 672, 322, { z: 29 });
  if (win.emit) win.emit.each((x, y, i) => { if (win.emit!.d[i + 3]) R.dot(672 + x, 322 + y, 0, 0, 1, 30, { c: win.img.get(x, y), emit: 0.55, group: "lamp" }, -9); });
  R.stamp(S.acUnit(30, 22, hex("#a89cc0")), 618, 316, { z: 40 });
  R.poly([[616, 338], [650, 338], [650, 341], [616, 341]], { c: hex("#4a3a68"), z: 38 });
  R.tube([[646, 330, 1.4], [660, 330, 1.4], [660, 299, 1.4]], { c: hex("#cfc4e0"), z: 36 });
  R.stamp(K.gasMeter(), X + 6, 396, { z: 34 });
  R.stamp(K.fuseBox(14, 20, hex("#9a8cb8")), 671, 394, { z: 34 });
  R.tube([[678, 394, 1], [678, 352, 1], [664, 352, 1], [664, 299, 1]], { c: hex("#8a78ac"), z: 32 });
  const note = S.poster(20, 28, 9, ["花火"]);
  R.stamp(note, 670, 420, { z: 31 });
  R.stamp(S.poster(18, 24, 14, ["祭"]), X + 1, 426, { z: 33 });
  R.stamp(K.plate("立入注意", hex("#f0c84a"), hex("#3a2350")), 736, 372, { z: 31 });
  R.stamp(K.stickers(new Px(20, 26), 0, 0, 20, 26, 6, 5), 636, 424, { z: 31 });
  R.stamp(K.stickers(new Px(24, 14), 0, 0, 24, 14, 5, 9), 700, 452, { z: 37 });
  // broom, bucket and crates by the door
  R.tube([[690, 404, 1.2], [686, 456, 1.2]], { c: hex("#c98a5a"), z: 40 });
  R.poly([[681, 454], [690, 454], [693, 470], [677, 470]], { c: (x) => mul(hex("#d8a860"), x % 3 ? 1 : 0.7), z: 41 });
  put(K.crates(2, hex("#c23f55"), 6), 740, 470, 44);
  put(K.crates(1, hex("#3d6f86"), 11), 766, 472, 46);
  // the roof of it: aerial, dish, plants and ivy that has found its way down
  R.stamp(K.aerial(44, hex("#6a5890")), 622, 242, { z: 18 });
  R.stamp(K.dish(20), 602, 268, { z: 36 });
  R.tube([[609, 226, 1.4], [609, 288, 1.4]], { c: hex("#5a4878"), z: 33 });
  for (const [x, seed, c, bloom] of [[634, 5, "#b5623f", "#ff9ab8"], [716, 8, "#8a6ab0", "#ffd76a"], [748, 13, "#b5623f", "#ff7a8a"]] as const) put(potted(seed, hex(c), 20, 26, hex(bloom)), x, 287, 40);
  R.stamp(vine(34, 74, 6, { strands: 6, min: 0.4, bloom: hex("#ff9ab8") }), 708, 296, { z: 42 });
  R.stamp(vine(22, 50, 12, { strands: 4, min: 0.4 }), 590, 292, { z: 42 });
  // the tank carries an old advert
  const ad = new Px(108, 44), red = tomato(16);
  for (let y = 0; y < red.h; y++) for (let x = 0; x < red.w; x++) if (red.alpha(x, y)) ad.rect(x * 2, 4 + y * 2, 2, 2, red.get(x, y));
  ad.blit(bigText("s12", "トマト", hex("#fff0d8"), { gap: 1 }), 42, 4);
  text(ad, "s10", "夕焼印", 46, 28, hex("#ffd274"), { gap: 5, bold: true });
  R.stamp(ad.map((c, x, y) => (hash2(x >> 1, y >> 1, 8) > 0.93 ? null : c)), 665, 203, { z: 31 });
}

/** Clothes on the line, in the last light. */
function laundry(): Px {
  const p = new Px(128, 58), rimmed = hex("#ffb27a");
  const cloth = (pts: [number, number][], c: RGB, stripe = 0) => p.poly(pts, (x, y) => mul(c, (stripe && y % stripe < 2 ? 0.72 : 1) * (0.94 + 0.1 * Math.sin(x * 0.7 + y * 0.09)) * (1 - y * 0.003)));
  const shirt = (x: number, c: RGB, l: number, stripe = 0) => cloth([[x + 5, 1], [x + 9, 3], [x + 15, 3], [x + 19, 1], [x + 27, 7], [x + 24, 13], [x + 20, 11], [x + 20, l], [x + 4, l], [x + 4, 11], [x, 13], [x - 3, 7]], c, stripe);
  cloth([[2, 1], [36, 2], [37, 48], [20, 51], [1, 47]], hex("#e8cfe0")); // sheet
  for (const x of [10, 27]) p.rect(x, 3, 1, 42, mul(hex("#e8cfe0"), 0.82));
  shirt(43, hex("#c98ab8"), 30); shirt(75, hex("#8a7ac8"), 28, 5);
  cloth([[104, 1], [120, 1], [120, 36], [104, 37]], hex("#f0a89a"), 6);
  p.rim(1, 0, () => rimmed);
  for (const x of [4, 20, 34, 49, 61, 81, 93, 106, 118]) p.rect(x, 0, 2, 3, hex("#ffd274"));
  return p;
}

/** Bulbs on a cable from the pole to the stair house: off, lit and the light around them. */
function bulbs(): { off: Px; lit: Px; halo: Px } {
  const off = new Px(W, 60), lit = new Px(W, 60), halo = new Px(W, 60), warm = glow(9, hex("#ffb45e"), 0.5);
  const [x0, y0, x1, y1, sag] = [166, 6, 610, 30, 18];
  off.cable(x0, y0, x1, y1, sag, hex("#3a2350"));
  for (let x = x0 + 14; x < x1 - 8; x += 22) {
    const u = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u));
    off.rect(x, y, 2, 3, hex("#2b1b45")).rect(x - 1, y + 3, 4, 4, hex("#c98a8a")).set(x, y + 4, hex("#ffd8b8")).rect(x, y + 7, 2, 1, hex("#a86a78"));
    lit.rect(x - 1, y + 3, 4, 4, hex("#ffe6a0")).rect(x, y + 4, 2, 2, hex("#ffffff")).rect(x, y + 7, 2, 1, hex("#ffb45e"));
    halo.blit(warm, x + 1 - (warm.w >> 1), y + 5 - (warm.h >> 1));
  }
  return { off, lit, halo };
}

/** Frame, posts and dark panel of the lit board; the sun behind it draws its right edge. */
function board(): Px {
  const { w, h } = BOARD, p = new Px(w, h + 44), frame = hex("#4a2a62"), warm = hex("#ffb072");
  for (const x of [14, w - 18]) { p.rect(x, h, 4, 44, hex("#5c3070")).rect(x + 3, h, 1, 44, warm); }
  p.line(16, h + 2, w - 18, h + 36, hex("#5c3070")).line(w - 18, h + 2, 16, h + 36, hex("#5c3070")).rect(8, h + 18, w - 16, 2, hex("#5c3070"));
  p.rect(0, 0, w, h, frame).rect(0, 0, w, 1, warm).rect(w - 1, 0, 1, h, warm).rect(3, 3, w - 6, h - 6, (x, y) => (x % 2 && y % 2 ? hex("#1d1030") : hex("#160b26")));
  for (const x of [20, 44, 68]) p.rect(x, -1, 1, 4, frame).rect(x - 2, h, 5, 2, hex("#3a2350"));
  return p;
}

/** Signs and roofs of the blocks in the middle distance; `lights` is what shines after dark. */
function town(img: Px, lights: Px, y0: number, far: number) {
  const sign = (s: string, x: number, y: number, c: string, vertical = true) => {
    const day = K.plate(s, mix(hex(c), hex("#a94a78"), far), mix(hex("#fff4e0"), hex("#e88a80"), far * 0.7), { vertical }), night = K.plate(s, hex(c), hex("#fff8ea"), { vertical });
    img.blit(day, x, y - y0).rect(x + day.w, y - y0 + 1, 1, day.h - 1, hex("#5c3070")); lights.blit(night, x, y - y0);
  };
  return sign;
}

/** Light that comes between the bars and stretches across the floor. */
function floorLight(): Px {
  const p = new Px(W, H);
  const hy = RAIL.base - 60;
  for (let y = RAIL.base; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = (RAIL.base - hy) / (y - hy);
      const at = SUN.x + (x - SUN.x) * k;
      if (at > 598) continue;
      const bar = (((at - 6) % 9) + 9) % 9;
      const post = (((at - 30) % 99) + 99) % 99;
      const soft = (y - RAIL.base) / 90;
      let v = bar < 1.7 + soft || bar > 8.6 - soft * 0.6 || post < 3.2 || post > 97 ? 0.16 : 1;
      // her shadow and the cat's
      if (Math.abs(at - (GIRL.x + 2)) < 13 || Math.abs(at - CAT.x) < 9) v = 0.08;
      v *= 0.9 - soft * 0.5;
      const s = Math.floor(v * 6 + bayer4(x, y)) / 6;
      if (s > 0) p.set(x, y, [128 * s, 62 * s, 34 * s]);
    }
  return p;
}

function pole(): Px {
  const p = new Px(260, H);
  const dark = hex("#2b1b45");
  const mid = hex("#432a5c");
  const edge = hex("#e07a5c");
  const x = 96;
  p.rect(x, 0, 11, H, (a) => (a < x + 3 ? dark : a > x + 9 ? edge : mid));
  for (let y = 40; y < H; y += 15) p.rect(y % 30 ? x - 5 : x + 9, y, 7, 2, dark);
  const arm = (y: number, l: number, r: number) => {
    p.rect(x - l, y, l + r + 11, 4, mid).rect(x - l, y, l + r + 11, 1, edge);
    for (let k = x - l + 3; k < x + r + 8; k += 13) if (Math.abs(k - x - 5) > 8) p.rect(k, y - 7, 4, 7, hex("#8f7fa8")).rect(k, y - 7, 1, 7, dark).rect(k - 1, y - 5, 6, 1, hex("#c9b7d8"));
  };
  arm(112, 56, 48);
  arm(136, 42, 40);
  // transformers
  for (const [a, b] of [[x - 34, 164], [x + 20, 168]] as const) {
    p.round(a, b, 24, 40, 4, (i) => (i < a + 5 ? dark : i > a + 21 ? edge : mid)).rect(a + 2, b - 5, 20, 5, dark);
    for (let k = b + 7; k < b + 36; k += 5) p.rect(a + 3, k, 18, 1, dark);
    p.rect(a + 5, b - 10, 3, 6, hex("#8f7fa8")).rect(a + 15, b - 10, 3, 6, hex("#8f7fa8"));
  }
  p.rect(x - 14, 176, 34, 4, dark);
  // street sign
  const s = new Px(20, 54).rect(0, 0, 20, 54, hex("#3a5ca8")).frame(0, 0, 20, 54, hex("#cfd8f0"));
  text(s, "s10", "夕焼荘", 5, 6, hex("#eef2ff"), { vertical: true, gap: 4 });
  // what a pole collects: a box, papers, a coil of cable and two crows
  const dusky = { map: (c: RGB) => mix(c, hex("#4a2a62"), 0.45) };
  p.blit(K.fuseBox(18, 28, hex("#a89cc0")), x - 12, 312, dusky).blit(K.fuseBox(12, 16, hex("#a89cc0")), x + 11, 326, dusky);
  p.rect(x - 4, 340, 2, 60, dark).ellipse(x - 5, 232, 6, 8, dark).ellipse(x - 5, 232, 4, 6, mid).ellipse(x - 5, 232, 2, 4, dark);
  p.blit(S.poster(16, 22, 6, ["猫"]), x - 3, 352, dusky).blit(S.poster(14, 18, 21, ["塾"]), x - 1, 380, dusky);
  for (const [cx, f] of [[x - 44, 1], [x + 42, -1]] as const) p.ellipse(cx, 106, 6, 4, dark).ellipse(cx + 5 * f, 102, 3, 3, dark).rect(cx + (f > 0 ? 8 : -11), 102, 3, 1, hex("#e07a5c")).poly([[cx - 4 * f, 105], [cx - 13 * f, 110], [cx - 4 * f, 109]], dark).set(cx + 6 * f, 101, hex("#ffd274"));
  p.blit(s, x + 13, 250, { map: (c) => mix(c, hex("#4a2a62"), 0.42) });
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("anime/sunset-rooftop", W, H);
  art.add("sky", skyGradient(W, 400, SKY, { curve: 0.92 }), { trim: false });
  art.add("dusk", skyGradient(W, 400, DUSK, { curve: 1.05 }), { trim: false });
  const st = new Px(W, 300);
  const r = rng(71);
  for (let i = 0; i < 420; i++) { const x = r.int(0, W - 1); const y = Math.floor(r() ** 1.5 * 290); st.set(x, y, mul(r.pick(ramp("#ffffff", "#cfd8ff", "#ffe6c8")), r.range(0.3, 1))); if (r.chance(0.05)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) st.set(x + a, y + b, mul([190, 200, 255], 0.5)); }
  art.add("stars", st);

  const disc = new Px(97, 97).ellipse(48.5, 48.5, 47, 47, (x, y) => (y < 40 ? hex("#fff8dc") : y < 66 ? hex("#fff0b8") : (bayer4(x, y) > 0.5 ? hex("#ffe08e") : hex("#ffe9a4"))));
  art.add("sun", disc, { trim: false });
  art.add("sunGlow", glow(190, hex("#ff9a56"), 0.62), { trim: false });

  art.add("heapL", billow(400, 210, { seed: 34, peaks: [[0.06, 0.16, 0.52], [0.3, 0.12, 0.92], [0.5, 0.11, 0.6], [0.72, 0.12, 0.34], [0.94, 0.1, 0.16]], tones: EVENING, lx: 0.85, ly: 0.12 }), { x: -50, y: 158 });
  art.add("heapR", billow(330, 170, { seed: 39, peaks: [[0.1, 0.12, 0.26], [0.36, 0.12, 0.55], [0.62, 0.13, 0.9], [0.9, 0.16, 0.7]], tones: EVENING, lx: -0.85, ly: 0.12 }), { x: 520, y: 194 });
  // evening haze between the blocks and the houses below
  art.add("haze", skyGradient(W, 116, ramp("#f0866c", "#d0657a", "#9c4a80", "#6c3676", "#4f2a66"), { curve: 0.8 }), { x: 0, y: 360, trim: false });
  art.add("streak1", clouds(5, 960, 60, 0.5, 13), { trim: false });
  art.add("streak2", clouds(9, 1120, 74, 0.47, 15), { trim: false });
  art.add("streak3", clouds(14, 960, 40, 0.5, 9), { trim: false });

  const far = skyline(W, 100, { seed: 11, min: 22, max: 84, wmin: 14, wmax: 34, detail: 0.8, glow: 0.5, sun: SUN.x, tones: { wall: hex("#e8716c"), shade: hex("#d9626c"), light: hex("#ffa070"), pane: hex("#cc5868"), lit: ramp("#ffe0a0", "#ffd080") }, low: (x) => 0.55 + 0.45 * smooth(60, 260, Math.abs(x - SUN.x)) });
  const mid = skyline(W, 110, { seed: 23, min: 26, max: 92, wmin: 24, wmax: 56, detail: 1, houses: 0.1, glow: 0.42, sun: SUN.x, tones: { wall: hex("#a94a78"), shade: hex("#8a3f78"), light: hex("#f08a6c"), pane: hex("#6e2f6a"), lit: ramp("#ffdc92", "#ffc878", "#d8f0ff") }, low: (x) => 0.5 + 0.5 * smooth(40, 230, Math.abs(x - SUN.x + 20)) });
  const near = skyline(W, 104, { seed: 37, min: 28, max: 70, wmin: 30, wmax: 62, houses: 0.55, glow: 0.4, sun: SUN.x, tones: { wall: hex("#5c3070"), shade: hex("#472763"), light: hex("#d0667a"), pane: hex("#3c2158"), lit: ramp("#ffd684", "#ffbe66", "#cfeaff") } });
  // a tower, cranes and signs, so that every part of the city is a place
  const steel = mast(138, 40, hex("#d9626c"), hex("#ffd080"));
  art.add("tower", steel.img, { x: 236, y: 226, trim: false }).add("towerLights", steel.lights, { x: 236, y: 226, trim: false });
  for (const [x, y, dir] of [[352, 34, 1], [590, 22, -1]] as const) far.img.rect(x, y, 2, 66, hex("#d9626c")).rect(dir > 0 ? x - 8 : x - 26, y, 36, 1, hex("#d9626c")).line(x, y - 6, x + dir * 26, y, hex("#d9626c")).line(x, y - 6, x - dir * 8, y, hex("#d9626c")).rect(x + dir * 20, y, 1, 14, hex("#d9626c"));
  const at = town(mid.img, mid.lights, 282, 0.42);
  at("映画", 207, 328, "#d8405a"); at("本", 330, 330, "#3a78c8"); at("寿司", 444, 336, "#e07a3a"); at("湯", 513, 332, "#3a9aa8"); at("薬", 565, 342, "#4aa86a"); at("喫茶", 118, 326, "#8a5ac8"); at("歌", 285, 334, "#d85aa0");
  const on = town(near.img, near.lights, 366, 0.3);
  on("ラーメン", 180, 418, "#d8503a", false); on("酒", 351, 440, "#e8b04a"); on("花", 556, 424, "#e86a9a"); on("カラオケ", 460, 430, "#7a5ad8", false);
  near.img.blit(K.tank(26, 30, hex("#6c3a7c")), 226, 22).blit(K.dish(10).map((c) => mix(c, hex("#5c3070"), 0.6)), 320, 40).blit(K.aerial(26, hex("#472763")), 400, 10).blit(K.aerial(22, hex("#472763")), 508, 16);
  mid.img.blit(K.tank(18, 22, hex("#b45a80")), 262, 28).blit(K.aerial(24, hex("#8a3f78")), 418, 26);
  art.add("far", far.img, { x: 0, y: 262 }).add("farLights", far.lights, { x: 0, y: 262 });
  art.add("mid", mid.img, { x: 0, y: 282 }).add("midLights", mid.lights, { x: 0, y: 282 });
  art.add("near", near.img, { x: 0, y: 366 }).add("nearLights", near.lights, { x: 0, y: 366 });
  // elevated railway between the blocks
  const via = new Px(W, 40);
  const c1 = hex("#6e3672");
  via.rect(0, 0, W, 7, c1).rect(0, 0, W, 1, hex("#e88470")).rect(0, 6, W, 1, hex("#4f2a66"));
  for (let x = 18; x < W; x += 62) via.rect(x, 7, 9, 33, c1).rect(x + 7, 7, 2, 33, hex("#8a4678")).rect(x + 30, -20, 1, 20, c1);
  art.add("viaduct", via, { x: 0, y: 372 });
  const masts = new Px(W, 30);
  for (let x = 48; x < W; x += 62) masts.rect(x, 4, 1, 26, c1).rect(x - 5, 6, 11, 1, c1);
  masts.rect(0, 8, W, 1, hex("#7a3a74"));
  art.add("masts", masts, { x: 0, y: 344 });
  art.add("train", train(5, hex("#e9b9a8"), hex("#c8475c"), hex("#fff0c0")), { trim: false });

  // the rooftop, lit once without the girl and once per frame of her clothes in the wind
  const R = new Relief(W, H);
  rooftop(R);
  stairhouse(R);
  lived(R);
  const lit = R.light(LIGHTS, LIT);
  art.add("roof", lit.base);
  for (const [k, p] of Object.entries(lit.groups)) art.add(`roof+${k}`, p);
  art.add("floor+sun", floorLight());
  for (let f = 0; f < 8; f++) {
    const g = girl(f, 8, { ambient: hex("#b48ac8"), rim: hex("#ffb878") });
    art.add(`girl${f}`, g.base, { trim: false }).add(`girl${f}+sun`, g.sun, { trim: false });
  }
  art.frames("cat", Array.from({ length: 8 }, (_, f) => A.sittingCat(hex("#241536"), hex("#ff9a5e"), f)));


  art.add("laundry", laundry(), { trim: false });
  const chain = bulbs();
  art.add("bulbs", chain.off, { y: 192 }).add("bulbsLit", chain.lit, { y: 192 }).add("bulbsHalo", chain.halo, { y: 192 });

  // the time left, in lamps
  art.add("board", board(), { x: BOARD.x, y: BOARD.y, trim: false });
  addFigures(art, (_, y) => (y < 9 ? hex("#ffe9a0") : hex("#ffc45a")));
  art.add("boardGlow", haze(hex("#ff9a3a"), 0.3, 30, 9, 8), { trim: false });
  art.add("boardName", bigText("s12", "夕焼け", hex("#ffd27a"), { gap: 1 }), { trim: false });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(BOARD.w - 8, 11), n = textWidth("s10", jp, 1), x = (p.w - n - 6 - textWidth("s10", en, 1)) >> 1; text(p, "s10", jp, x, 0, c, { gap: 1 }); return text(p, "s10", en, x + n + 6, 0, c, { gap: 1 }); };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ff8a6a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#7dffb0")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#9ac8ff")), { trim: false });

  art.add("pole", pole(), { x: 60, y: 0 });
  const wires = new Px(W, 240);
  const wc = hex("#3a2350");
  for (const [x0, y0, x1, y1, sag] of [[104, 107, 812, 8, 26], [130, 107, 812, 24, 30], [196, 107, 812, 40, 22], [118, 131, 812, 66, 24], [192, 131, 812, 92, 16], [-10, 84, 104, 107, 8], [-10, 96, 130, 107, 8], [-10, 120, 118, 131, 6]] as const) wires.cable(x0, y0, x1, y1, sag, wc);
  art.add("wires", wires);
  const bird = (up: number) => { const b = new Px(9, 6); const c = hex("#3a1f52"); b.rect(3, 3, 3, 1, c); if (up) b.line(3, 3, 0, 0, c).line(5, 3, 8, 0, c); else b.line(3, 3, 0, 4, c).line(5, 3, 8, 4, c); return b; };
  art.frames("bird", [bird(1), bird(0)]);
  art.add("spark", spark(), { trim: false });
  art.add("puffLight", glow(26, hex("#ffffff"), 0.5), { trim: false });
  return art;
}
