import * as A from "../lib/actors";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { haze, tomato } from "../lib/brand";
import { mast, skyline, train } from "../lib/city";
import * as K from "../lib/clutter";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { crack, etch } from "../lib/detail";
import { bigText, text, textWidth } from "../lib/font";
import { girl } from "../lib/girl";
import * as N from "../lib/nature";
import { potted, vine } from "../lib/house";
import { fbm, hash2, rng, vnoise } from "../lib/noise";
import { addNumerals, smallWord } from "../lib/numerals";
import { Px, glow } from "../lib/px";
import { type Light, Relief } from "../lib/relief";
import type { Quality } from "../lib/rt";
import { inhabited } from "../lib/roofs";
import { billow, cloudBank, skyGradient } from "../lib/sky";
import * as S from "../lib/street";

/** School rooftop at sunset. The sun goes down as the session advances; breaks are for fireworks. */
export const W = 800;
export const H = 520;
export const SUN = { x: 478, y: 262 };
export const GIRL = { x: 366, y: 494 };
export const RAIL = { top: 404, base: 468 };
export const CAT = { x: 458, y: 405 };
/** Sign on the roof of the department store, with the time left: beside the sun, never in front of it. */
const BOARD = { x: 307, y: 241, w: 106, h: 56 };
/** Its bulbs are this far apart. They light up one by one while the session goes on. */
const PITCH = 5;
/** The store. Its roof is at `y`. */
const STORE = { x: 305, y: 320, w: 110 };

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
      const grown = fbm(x / 17, y / 6, 3, 31);
      if (grown > 0.6 && hash2(x, y, 5) < (grown - 0.56) * (joint ? 14 : 3)) return hash2(y, x, 6) > 0.5 ? hex("#4d6a58") : hex("#5f7f5c");
      return joint ? hex("#4a3a68") : mul(wallTone[Math.floor(hash2(Math.floor(u / 46), Math.floor(v / 6.5), 4) * 2.99)], 0.94 + fbm(x / 14, y / 5, 3, 8) * 0.16);
    },
  });
  for (let y = RAIL.base - 2; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; R.nrm[i] = 0; R.nrm[i + 1] = -0.86; R.nrm[i + 2] = 0.5; }
  // low kerb with the railing on it
  R.poly([[0, RAIL.base - 12], [W, RAIL.base - 12], [W, RAIL.base], [0, RAIL.base]], { c: (x, y) => {
    if (y < RAIL.base - 10) return mul(wallTone[1], 1.25);
    const grown = fbm(x / 11, y / 6, 3, 41) + (y - RAIL.base + 10) * 0.02;
    if (grown > 0.63 && hash2(x, y, 7) < 0.7) return hash2(y, x, 8) > 0.5 ? hex("#4d6a58") : hex("#66865e");
    // joints, rain under every bar, cracks
    if (x % 66 === 3) return mul(wallTone[1], 0.6);
    const rain = vnoise(((x - 6 + 900) % 9) / 1.4 + Math.floor(x / 9) * 7, 1, 9) > 0.7 ? 0.84 : 1;
    return mul(wallTone[1], (0.9 + fbm(x / 20, y / 4, 2, 3) * 0.2) * rain * (Math.abs(fbm(x / 23, y / 9, 3, 12) - 0.5) < 0.006 ? 0.55 : 1));
  }, z: 4 });
  const iron = hex("#6f5f96");
  for (let x = 6; x < 604; x += 9) R.tube([[x, RAIL.top + 3, 1], [x, RAIL.base - 10, 1]], { c: iron, z: 6 });
  for (const x of [30, 129, 228, 327, 426, 525]) R.tube([[x, RAIL.top - 1, 2.2], [x, RAIL.base - 4, 2.2]], { c: mul(iron, 1.1), z: 8 });
  R.tube([[-5, RAIL.top, 2.6], [606, RAIL.top, 2.6]], { c: mul(iron, 1.2), z: 9 });
  R.tube([[-5, RAIL.top + 9, 1.2], [606, RAIL.top + 9, 1.2]], { c: iron, z: 8 });
}

function stairhouse(R: Relief) {
  const x0 = 604;
  const face = weathered(S.plaster(200, 230, hex("#6d5890"), 21, { stain: 0.7 }));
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
  R.stamp(new Px(124, 58).rect(0, 0, 124, 58, (x, y) => mul(hex("#8d78b4"), x % 21 < 1 || y % 19 < 1 ? 0.8 : 1 + (hash2(x >> 2, y >> 2, 3) - 0.5) * 0.06 - (vnoise(x / 1.6, Math.floor(y / 19) * 5, 8) > 0.72 ? 0.13 * (1 - (y % 19) / 19) : 0))), 658, 196, { z: 30, n: (x) => [(x - 62) / 90, -0.05, 1] });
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

/** Rain, cracks, and bricks where the plaster has come off. The pictures of the wall are laid at (604, 296). */
function weathered(p: Px): Px {
  const base = hex("#6d5890"), dark = hex("#43325f"), r = rng(303);
  etch(p, 0, 0, p.w, p.h, (c, x, y) => { const n = vnoise(x / 1.7, y / 90, 5) - 0.6 - y / 420; return n > 0 && n * 5 > bayer4(x, y) * 0.8 ? mix(c, dark, 0.34) : null; });
  for (const [bx, by, bw, bh] of [[84, 70, 22, 11], [60, 58, 13, 7], [15, 63, 12, 13], [112, 48, 16, 9]] as const) {
    const inside = (x: number, y: number) => { const u = (x - bx) / bw, v = (y - by) / bh; return u * u + v * v < 0.55 + fbm(x / 4, y / 4, 2, bx) * 0.8; };
    etch(p, bx - bw, by - bh, bw * 2, bh * 2, (_, x, y) => {
      if (!inside(x, y)) return null;
      if (!inside(x, y - 1) || !inside(x - 1, y)) return mul(base, 0.55);
      if (!inside(x, y + 1) || !inside(x + 1, y)) return mul(base, 1.22);
      const row = Math.floor(y / 4), u = x + (row % 2) * 4;
      return y % 4 === 3 || u % 8 === 7 ? hex("#5a4672") : mul(hex("#92507a"), 0.86 + hash2(Math.floor(u / 8), row, 4) * 0.3 + (y % 4 === 0 ? 0.1 : 0));
    });
  }
  for (const [x, y, n, a] of [[108, 64, 26, 0.7], [70, 66, 20, 2.2], [30, 74, 18, 1.2], [128, 58, 22, 1.4], [8, 30, 30, 1.7], [92, 14, 24, 0.4], [66, 170, 20, -1.5]] as const) crack(p, r, x, y, n, a, mul(base, 0.5), mul(base, 1.3), { k: 0.7, fork: 0.08 });
  return p;
}

/** A crate for tomatoes, seen from its long side. */
function crate(): Px {
  const p = new Px(38, 10), wood = hex("#c99662");
  p.rect(0, 0, 38, 10, (x, y) => (y === 5 ? hex("#5a3a3c") : mul(wood, (y === 0 || y === 6 ? 1.22 : y === 9 || y === 4 ? 0.74 : 1) * (0.92 + fbm(x / 9, y * 3, 2, 3) * 0.18))));
  for (const x of [0, 34]) p.rect(x, 0, 4, 10, (a, y) => mul(hex("#a87448"), a === x ? 1.25 : a === x + 3 ? 0.7 : y === 0 ? 1.2 : 1)).set(x + 1, 2, hex("#4a2c30")).set(x + 1, 7, hex("#4a2c30"));
  // a label pasted over the slats
  p.rect(5, 0, 28, 9, (x, y) => mul(hex("#fff2d8"), y === 0 ? 1 : x === 32 || y === 8 ? 0.8 : 0.95));
  return text(p, "s8", "トマト", 7, 0, hex("#c8362f"), { gap: 0 });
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
  // on it, a crate that lifts the hourglass over the bars
  R.stamp(crate(), 477, RAIL.top - 12, { z: 16, n: (_, y) => (y ? [0.12, 0, 1] : [0, -0.9, 0.4]) });
  R.stamp(new Px(5, 9).rect(0, 0, 5, 9, (x, y) => mul(y < 2 || y > 7 ? hex("#c8c0d8") : y === 4 ? hex("#f4e8f0") : hex("#d8485a"), x === 0 ? 1.15 : x === 4 ? 0.7 : 1)), 522, RAIL.top - 11, { z: 15 });
  // wishes tied to the bars
  const tied = rng(77);
  for (let k = 0; k < 15; k++) { const x = 6 + 9 * tied.int(8, 64), y = RAIL.top + 11 + tied.int(0, 9); if (Math.abs(x - 366) > 32 && Math.abs(x - 230) > 34 && x < 530) R.stamp(new Px(5, 6).rect(0, 0, 5, 2, hex("#f0e6f0")).rect(1, 2, 2, 4, hex("#dccfe4")).rect(3, 2, 1, 3, hex("#c4b2d0")), x - 2, y, { z: 13 }); }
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
  // the astronomy club meets up here; the hook where they hang the key, and the fire extinguisher
  const club = new Px(22, 29).rect(0, 0, 22, 29, (x, y) => mul(hex("#2f3f86"), 1.15 - y * 0.012 - (x === 21 || y === 28 ? 0.3 : 0))).frame(1, 1, 20, 27, hex("#8f9ad8")).ellipse(15, 8, 3, 3, hex("#ffe08a")).ellipse(16.4, 7, 2.6, 2.6, hex("#2d3c82"));
  for (const [x, y] of [[4, 5], [8, 11], [5, 15], [12, 14], [17, 16], [9, 4]] as const) club.set(x, y, hex("#f4f0ff"));
  club.line(4, 5, 8, 11, hex("#6a78c0")).line(8, 11, 12, 14, hex("#6a78c0")).line(12, 14, 17, 16, hex("#6a78c0"));
  for (const [x, y] of [[4, 5], [8, 11], [12, 14], [17, 16]] as const) club.set(x, y, hex("#ffffff"));
  R.stamp(text(club, "s8", "天文", 11, 18, hex("#ffe9b0"), { align: "center", gap: 0 }), 704, 353, { z: 29 });
  R.stamp(new Px(3, 2).rect(0, 0, 3, 2, hex("#e8dcc0")), 713, 352, { z: 30 });
  R.stamp(new Px(9, 20).rect(3, 0, 4, 2, hex("#3a2a50")).rect(1, 2, 7, 1, hex("#4a3a60")).round(1, 4, 7, 16, 2, (x) => mul(hex("#d83a44"), x === 1 ? 1.3 : x > 6 ? 0.62 : 1)).rect(2, 9, 5, 5, hex("#f0e2e0")).rect(3, 11, 3, 1, hex("#b04a50")).line(8, 3, 8, 12, hex("#2a1c3c")), 686, 367, { z: 33 });
  R.stamp(K.plate("消火器", hex("#c8363c"), hex("#fff0e8"), { pad: 1 }), 676, 354, { z: 30 });
  // the door: hinges, a louvre at its foot, a plate where hands push
  for (const y of [392, 420, 452]) R.stamp(new Px(3, 6).rect(0, 0, 3, 6, (x, b) => mul(hex("#7d93a8"), b % 2 ? 0.8 : x ? 1 : 1.25)), 626, y, { z: 29 });
  R.stamp(new Px(20, 10).rect(0, 0, 20, 10, (x, y) => (x === 0 || y === 0 ? hex("#2a4a62") : y % 2 ? hex("#2f5a72") : hex("#5a92a6"))), 635, 453, { z: 29 });
  R.stamp(new Px(5, 14).rect(0, 0, 5, 14, (x, y) => mul(hex("#9ab4c4"), x === 0 || y === 0 ? 1.2 : 0.95)), 655, 424, { z: 29 });
  // rivets and rust on the tank, and the ladder to its lid
  for (let x = 658; x < 782; x += 21) for (let y = 199; y < 252; y += 19) for (const [a, b] of [[2, 2], [18, 2], [2, 15]] as const) if (x + a < 780) R.stamp(new Px(1, 1).rect(0, 0, 1, 1, hex("#c0acdc")), x + a, y + b, { z: 30.4 });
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

/** Steel frame, bulbs that are off and dark panel of the sign; the sun behind it draws its right edges. */
function board(): Px {
  const { w, h } = BOARD, p = new Px(w + 8, h + 28), steel = hex("#7a3c70"), dim = hex("#552c60"), warm = hex("#ffb072"), frame = hex("#7c3a5e");
  const X = 4, foot = Y0 + h;
  // the scaffold it stands on, with a walkway for whoever changes the bulbs, and a ladder
  for (let i = 0; i < 4; i++) {
    const x = X + 9 + i * 28;
    if (i < 3) p.line(x + 2, foot + 4, x + 28, foot + 23, dim).line(x + 28, foot + 4, x + 2, foot + 23, dim);
    p.rect(x, foot, 3, 26, steel).rect(x + 2, foot, 1, 26, mix(steel, warm, 0.7));
  }
  p.rect(X + 6, foot + 13, w - 12, 1, steel).rect(X - 3, foot + 2, w + 6, 3, dim).rect(X - 3, foot + 2, w + 6, 1, mix(steel, warm, 0.55));
  for (let x = X - 3; x < X + w + 3; x += 3) p.set(x, foot + 4, hex("#3a2350"));
  for (const x of [X + 45, X + 49]) p.rect(x, foot + 5, 1, 21, mix(steel, warm, 0.3));
  for (let y = foot + 7; y < foot + 26; y += 3) p.rect(X + 46, y, 3, 1, mix(steel, warm, 0.3));
  // the box: painted tin with a lighter lip, dark slats inside
  p.round(X, Y0, w, h, 3, (x, y) => (y === Y0 ? warm : x === X + w - 1 ? warm : x === X ? mul(frame, 0.6) : y === foot - 1 ? mul(frame, 0.55) : mul(frame, 0.96 + 0.08 * ((x + y) % 2))));
  p.rect(X + 5, Y0 + 5, w - 10, h - 10, (x, y) => (y === Y0 + 5 || x === X + 5 ? hex("#0f061a") : y === foot - 6 || x === X + w - 6 ? hex("#4a2650") : (y - Y0) % 3 === 0 ? hex("#160b26") : hex("#1e1033")));
  for (const [x, y] of sockets()) p.rect(X + x, Y0 + y, 2, 2, hex("#4c2246")).set(X + x, Y0 + y, hex("#c9808a"));
  // rain has run down from its screws
  for (const [x, n] of [[1, 9], [w - 3, 6], [30, 3], [71, 3]] as const) for (let i = 0; i < n; i++) p.set(X + x, foot - 1 - i, mul(frame, 0.7));
  return p;
}
const Y0 = 1;
/** Where its bulbs are, from the upper left corner and with the hands of a clock. */
function sockets(): [number, number][] {
  const { w, h } = BOARD, nx = (w - 6) / PITCH, ny = (h - 6) / PITCH, out: [number, number][] = [];
  for (let i = 0; i < nx; i++) out.push([2 + i * PITCH, 2]);
  for (let i = 0; i < ny; i++) out.push([w - 4, 2 + i * PITCH]);
  for (let i = 0; i < nx; i++) out.push([w - 4 - i * PITCH, h - 4]);
  for (let i = 0; i < ny; i++) out.push([2, h - 4 - i * PITCH]);
  return out;
}

/** The department store that carries the sign, painted into the row of the most distant blocks. */
function store({ img, lights }: { img: Px; lights: Px }, y0: number) {
  const { x, w } = STORE, y = STORE.y - y0, wall = hex("#d2606e"), shade = hex("#b94f6c"), light = hex("#ffae7c"), pane = hex("#9a3c62"), lit = ramp("#ffe0a0", "#ffcf80", "#ffe9c4");
  for (let b = 0; b < img.h; b++) for (let a = x - 1; a < x + w + 1; a++) if (b >= y - 6) lights.erase(a, b);
  img.rect(x, y, w, img.h - y, (a, b) => mul(wall, 0.97 + (hash2(a >> 1, b >> 1, 6) > 0.9 ? -0.06 : 0) + ((b - y) % 9 === 8 ? -0.09 : 0)));
  img.rect(x - 1, y - 2, w + 2, 3, shade).rect(x - 1, y - 2, w + 2, 1, light).rect(x, y, 14, img.h - y, (a, b) => mix(img.get(a, b), shade, 0.6)).rect(x + w - 1, y, 1, img.h - y, light);
  for (let a = x + 17; a < x + w - 8; a += 15) {
    img.rect(a - 3, y + 1, 1, img.h - y, light).rect(a - 2, y + 1, 1, img.h - y, shade);
    for (let b = y + 3; b < img.h - 3; b += 9) {
      img.rect(a, b, 11, 5, pane).rect(a + 3, b, 1, 5, wall).rect(a + 7, b, 1, 5, wall).rect(a, b, 11, 1, mul(pane, 0.8));
      if (hash2(a, b, 5) > 0.34) lights.rect(a, b + 1, 11, 4, (i) => ((i - a) % 4 === 3 ? null : lit[Math.floor(hash2(i >> 2, b, 8) * 3)]));
      else img.line(a, b + 4, a + 2, b + 2, mix(pane, light, 0.4));
    }
  }
  // a cloth with the news of the week
  const cloth = new Px(12, 40).rect(0, 0, 12, 40, (a, b) => mul(hex("#f2dcd6"), a === 11 ? 1.06 : a === 0 ? 0.84 : 0.95 + 0.04 * Math.sin(b / 4))).rect(0, 0, 12, 2, hex("#b8453a")).rect(0, 38, 12, 2, hex("#b8453a"));
  img.blit(text(cloth, "s8", "夕焼市", 2, 5, hex("#c23f4a"), { vertical: true, gap: 2 }), 344, y + 3);
  lights.blit(cloth.clone().map((c) => mix(c, hex("#ffb060"), 0.35)), 344, y + 3);
}

/** Small high clouds in rows, lit from below by the low sun. Night comes over them with the rest of the sky. */
function mackerel(sky: Px) {
  const tones = ramp("#c4507c", "#e2706c", "#ff9a68", "#ffc07c", "#ffdc9c");
  sky.each((x, y) => {
    if (y < 84 || y > 236) return;
    const bend = Math.sin(x / 97) * 7 + (fbm(x / 60, y / 40, 2, 9) - 0.5) * 16, v = (y + bend) / (3.9 + (y - 84) * 0.01), u = x + v * 3.4 + Math.floor(v) * 5;
    const cover = fbm(x / 88, y / 30, 3, 44) - 0.5 + 0.1 * Math.sin((y - 84) / 152 * Math.PI), f = v - Math.floor(v), tuft = vnoise(u / 4.4, Math.floor(v) * 3.1, 17);
    const t = cover * 2.2 + (tuft - 0.54) * 0.9 - Math.abs(f - 0.5) * 0.5;
    if (t < 0 || t * 9 < bayer4(x, y)) return;
    // three flat tones: shade above, light below, thin at the ends of a row
    const k = clamp(0.24 + (f > 0.62 ? 0.62 : f > 0.3 ? 0.38 : 0.12) + (y - 84) / 500);
    sky.set(x, y, mix(sky.get(x, y), tones[Math.min(4, Math.floor(k * 5))], t < 0.1 ? 0.3 : 0.52));
  });
}

/** Low roofs, trees and shop signs far down in the haze, over the viaduct and between its pillars. `night` gets their lamps. */
function lowTown(p: Px, night: (x: number, y: number, c: RGB) => void) {
  const row = (seed: number, foot: number, tall: number, k: number, tone: RGB, glow: RGB, lit: number) => {
    const r = rng(seed), at = (y: number) => p.get(4, Math.max(0, Math.min(p.h - 1, y)));
    for (let x = -8; x < W; ) {
      const w = r.int(9, 24), h = r.int(4, tall), y = foot - h, body = mix(at(y + 2), tone, k), dark = mix(at(y + 2), mul(tone, 0.8), k), edge = mix(at(y), glow, 0.62);
      const kind = r();
      if (kind < 0.24) {
        // a tree over the roofs
        for (let i = 0; i < 4; i++) { const cx = x + r.range(2, w - 1), cy = y + r.range(-2, 3), q = r.range(3, 5.4); p.ellipse(cx, cy, q, q * 0.8, (a, b) => (b < cy - q * 0.3 && a > cx ? edge : hash2(a, b, seed) > 0.76 ? body : dark)); }
        p.rect(x + 1, y + 2, w - 2, h, dark);
      } else if (kind < 0.66) {
        const peak = r.int(3, 6);
        p.poly([[x - 2, y], [x + w / 2, y - peak], [x + w + 2, y]], (a, b) => ((b + (a >> 1)) % 3 ? dark : mul(dark, 0.88))).line(x + w / 2, y - peak, x + w + 1, y, edge).rect(x, y + 1, w, h, body);
      } else {
        p.rect(x, y - 2, w, h + 2, body).rect(x, y - 2, w, 1, edge).rect(x + w - 1, y - 2, 1, h + 2, edge);
        if (r.chance(0.5)) p.rect(x + 2, y - 5, 5, 3, dark).rect(x + 2, y - 5, 5, 1, edge); else p.rect(x + w - 4, y - 8, 1, 6, dark).rect(x + w - 6, y - 7, 5, 1, dark);
      }
      if (kind >= 0.24) for (let b = y + 2; b < foot - 2; b += 5) for (let a = x + 2; a < x + w - 3; a += 5) { p.rect(a, b, 2, 2, mul(dark, 0.86)); if (r() < lit) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) night(a + i, b + j, r.chance(0.8) ? hex("#ffd684") : hex("#cfeaff")); }
      x += w + r.int(-2, 4);
    }
  };
  row(401, 13, 6, 0.34, hex("#a04474"), hex("#ffc48a"), 0);
  row(402, 34, 11, 0.42, hex("#8a3c74"), hex("#ffa87c"), 0.4);
  row(403, 58, 20, 0.62, hex("#6c3070"), hex("#f08a74"), 0.5);
}

/** A post from whatever is at (x, y) down to the first roof under it. */
function stand(img: Px, x: number, y: number, c: RGB) {
  for (let b = y; b < img.h && !img.alpha(x, b); b++) img.set(x, b, c);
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
  // concrete with the marks of its mould, rust under the bands, hairlines
  p.rect(x, 0, 11, H, (a, y) => {
    if (a > x + 9) return mul(edge, 0.94 + hash2(1, y >> 1, 3) * 0.12);
    const joint = y % 74 === 9 ? 0.7 : y % 74 === 10 ? 1.25 : 1, rain = vnoise(a / 1.4, y / 38, 6) > 0.66 ? 0.86 : 1, line = Math.abs(fbm(a / 6 + 3, y / 27, 2, 14) - 0.5) < 0.008 ? 0.66 : 1;
    return mul(a < x + 3 ? dark : a === x + 9 ? mix(mid, edge, 0.3) : mid, joint * rain * line * (0.95 + hash2(a, y, 9) * 0.12));
  });
  for (const y of [214, 299, 346, 410]) p.rect(x - 1, y, 13, 3, (a, b) => (b === y ? hex("#7a6490") : b === y + 2 ? hex("#1d1132") : a > x + 9 ? edge : hex("#54406e"))).rect(x + 4, y + 1, 2, 1, hex("#c9b7d8"));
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
    // lid with its bolts, the plate with the voltage, a drop of rust
    p.rect(a + 1, b + 1, 22, 1, hex("#6a5488")).rect(a + 3, b + 2, 1, 1, hex("#a893c0")).rect(a + 19, b + 2, 1, 1, hex("#a893c0")).rect(a + 7, b + 14, 10, 7, hex("#c0944c")).rect(a + 8, b + 16, 8, 1, dark).rect(a + 8, b + 18, 5, 1, dark);
    for (let k = 0; k < 9; k++) p.set(a + 17, b + 22 + k, mix(mid, hex("#8a4a4a"), 0.7 - k * 0.06));
    p.line(a + 6, b - 10, x + 5, 141, dark).line(a + 16, b - 10, x + 5, 141, dark);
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
  // its number, and the stripes that protect it from bicycles
  p.blit(K.plate("夕24", hex("#d8b04a"), hex("#3a2350"), { pad: 1 }), x - 5, 402, dusky);
  p.rect(x - 1, 424, 13, 60, (a, y) => ((a + y) % 14 < 7 ? mix(hex("#e0a83c"), dark, a < x + 3 ? 0.5 : 0.24) : hex("#241638"))).rect(x + 10, 424, 1, 60, edge);
  for (const [cx, f] of [[x - 44, 1], [x + 42, -1]] as const) p.ellipse(cx, 106, 6, 4, dark).ellipse(cx + 5 * f, 102, 3, 3, dark).rect(cx + (f > 0 ? 8 : -11), 102, 3, 1, hex("#e07a5c")).poly([[cx - 4 * f, 105], [cx - 13 * f, 110], [cx - 4 * f, 109]], dark).set(cx + 6 * f, 101, hex("#ffd274"));
  p.blit(s, x + 13, 250, { map: (c) => mix(c, hex("#4a2a62"), 0.42) });
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("anime/sunset-rooftop", W, H);
  const heaven = skyGradient(W, 400, SKY, { curve: 0.92 });
  mackerel(heaven);
  art.add("sky", heaven, { trim: false });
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
  const fog = skyGradient(W, 116, ramp("#f0866c", "#d0657a", "#9c4a80", "#6c3676", "#4f2a66"), { curve: 0.8 }), lamps: [number, number, RGB][] = [];
  lowTown(fog, (x, y, c) => lamps.push([x, y + 360, c]));
  art.add("haze", fog, { x: 0, y: 360, trim: false });
  art.add("streak1", clouds(5, 960, 60, 0.5, 13), { trim: false });
  art.add("streak2", clouds(9, 1120, 74, 0.47, 15), { trim: false });
  art.add("streak3", clouds(14, 960, 40, 0.5, 9), { trim: false });

  const far = skyline(W, 100, { seed: 11, min: 22, max: 84, wmin: 14, wmax: 34, detail: 0.8, glow: 0.5, sun: SUN.x, tones: { wall: hex("#e8716c"), shade: hex("#d9626c"), light: hex("#ffa070"), pane: hex("#cc5868"), lit: ramp("#ffe0a0", "#ffd080") }, low: (x) => 0.55 + 0.45 * smooth(60, 260, Math.abs(x - SUN.x)) });
  const mid = skyline(W, 110, { seed: 23, min: 26, max: 92, wmin: 24, wmax: 56, detail: 1, houses: 0.1, glow: 0.42, sun: SUN.x, tones: { wall: hex("#a94a78"), shade: hex("#8a3f78"), light: hex("#f08a6c"), pane: hex("#6e2f6a"), lit: ramp("#ffdc92", "#ffc878", "#d8f0ff") }, low: (x) => 0.5 + 0.5 * smooth(40, 230, Math.abs(x - SUN.x + 20)) });
  const near = skyline(W, 104, { seed: 37, min: 28, max: 70, wmin: 30, wmax: 62, houses: 0.55, glow: 0.4, sun: SUN.x, tones: { wall: hex("#5c3070"), shade: hex("#472763"), light: hex("#d0667a"), pane: hex("#3c2158"), lit: ramp("#ffd684", "#ffbe66", "#cfeaff") } });
  // a tower, cranes and signs, so that every part of the city is a place
  inhabited(far, { seed: 501, far: true, roofs: 0.7, tones: { shade: hex("#d9626c"), light: hex("#ffa070"), pane: hex("#cc5868") } });
  inhabited(mid, { seed: 502, roofs: 0.8, tones: { shade: hex("#8a3f78"), light: hex("#f08a6c"), pane: hex("#6e2f6a") } });
  inhabited(near, { seed: 503, roofs: 0.6, tones: { shade: hex("#472763"), light: hex("#d0667a"), pane: hex("#3c2158") } });
  const steel = mast(138, 40, hex("#d9626c"), hex("#ffd080"));
  art.add("tower", steel.img, { x: 236, y: 226, trim: false }).add("towerLights", steel.lights, { x: 236, y: 226, trim: false });
  for (const [x, y, dir] of [[352, 34, 1], [590, 22, -1]] as const) far.img.rect(x, y, 2, 66, hex("#d9626c")).rect(dir > 0 ? x - 8 : x - 26, y, 36, 1, hex("#d9626c")).line(x, y - 6, x + dir * 26, y, hex("#d9626c")).line(x, y - 6, x - dir * 8, y, hex("#d9626c")).rect(x + dir * 20, y, 1, 14, hex("#d9626c"));
  store(far, 262);
  const at = town(mid.img, mid.lights, 282, 0.42);
  at("映画", 207, 328, "#d8405a"); at("本", 330, 330, "#3a78c8"); at("寿司", 444, 336, "#e07a3a"); at("湯", 513, 332, "#3a9aa8"); at("薬", 565, 342, "#4aa86a"); at("喫茶", 118, 326, "#8a5ac8"); at("歌", 285, 334, "#d85aa0");
  const on = town(near.img, near.lights, 366, 0.3);
  on("ラーメン", 180, 418, "#d8503a", false); on("酒", 351, 440, "#e8b04a"); on("花", 556, 424, "#e86a9a"); on("カラオケ", 460, 430, "#7a5ad8", false);
  near.img.blit(K.tank(26, 30, hex("#6c3a7c")), 226, 22).blit(K.dish(10).map((c) => mix(c, hex("#5c3070"), 0.6)), 320, 40).blit(K.aerial(26, hex("#472763")), 400, 10).blit(K.aerial(22, hex("#472763")), 508, 16);
  for (const x of [230, 238, 247]) for (const a of [x, x + 1]) stand(near.img, a, 52, hex("#38204e"));
  stand(near.img, 410, 36, hex("#472763")); stand(near.img, 518, 38, hex("#472763"));
  mid.img.blit(K.tank(18, 22, hex("#b45a80")), 262, 28).blit(K.aerial(24, hex("#8a3f78")), 418, 26);
  art.add("far", far.img, { x: 0, y: 262 }).add("farLights", far.lights, { x: 0, y: 262 });
  art.add("mid", mid.img, { x: 0, y: 282 }).add("midLights", mid.lights, { x: 0, y: 282 });
  for (const [x, y, c] of lamps) if (y > 379 && (x - 18) % 62 > 8 && (y < 366 || !near.img.alpha(x, y - 366))) near.lights.set(x, y - 366, c);
  art.add("near", near.img, { x: 0, y: 366 }).add("nearLights", near.lights, { x: 0, y: 366 });
  // elevated railway between the blocks
  const via = new Px(W, 40);
  const c1 = hex("#6e3672");
  via.rect(0, 0, W, 7, c1).rect(0, 0, W, 1, hex("#e88470")).rect(0, 6, W, 1, hex("#4f2a66"));
  for (let x = 18; x < W; x += 62) via.rect(x, 7, 9, 33, c1).rect(x + 7, 7, 2, 33, hex("#8a4678")).rect(x + 30, -20, 1, 20, c1);
  // panels of the parapet, joints and bearings, rain down the pillars, a drain, ivy and paper at their feet
  const vr = rng(88);
  for (let x = 0; x < W; x += 10) via.rect(x, 1, 1, 4, hex("#5c2c66")).set(x + 1, 1, hex("#ffb08a"));
  via.rect(0, 5, W, 1, hex("#824078"));
  for (let x = 18, i = 0; x < W; x += 62, i++) {
    via.rect(x - 3, 7, 15, 2, hex("#4a2660")).rect(x - 3, 7, 15, 1, hex("#8a4678")).rect(x - 9, 0, 1, 7, hex("#4a2660")).rect(x + 1, 9, 1, 31, hex("#5a2c68")).rect(x + 5, 7, 1, 33, hex("#4a2660")).rect(x, 20, 9, 1, hex("#5a2c68"));
    for (let k = 0; k < 5; k++) { const a = x + vr.int(0, 6), n = vr.int(4, 14); for (let j = 0; j < n; j++) via.set(a, 9 + j, mix(via.get(a, 9 + j), hex("#3f2058"), 0.6 * (1 - j / n))); }
    if (i % 3 === 0) for (let k = 0; k < 40; k++) { const a = x + vr.int(-1, 8), b = 40 - Math.floor(vr() ** 1.6 * 24); via.set(a, b, vr.pick(ramp("#4a4a70", "#5c5c78", "#7a6a7c"))); }
    else via.blit(S.poster(7, 9, 30 + i, []).map((c) => mix(c, hex("#7a3a74"), 0.55)), x + 1, 25);
  }
  art.add("viaduct", via, { x: 0, y: 372 });
  const masts = new Px(W, 30);
  for (let x = 48; x < W; x += 62) masts.rect(x, 4, 1, 26, c1).rect(x - 5, 6, 11, 1, c1);
  // insulators, the hangers of the wire and a signal that lets the trains pass
  for (let x = 48; x < W; x += 62) masts.rect(x - 5, 7, 1, 2, hex("#e8a090")).rect(x + 5, 7, 1, 2, hex("#e8a090")).line(x, 12, x + 5, 7, c1);
  masts.rect(0, 8, W, 1, hex("#7a3a74")).rect(0, 12, W, 1, (x) => (x % 62 > 40 && x % 62 < 56 ? null : hex("#8a4678")));
  for (let x = 4; x < W; x += 15) masts.rect(x, 9, 1, 3, hex("#8a4678"));
  masts.rect(545, 13, 1, 17, c1).rect(543, 11, 5, 11, hex("#38204e")).rect(545, 13, 1, 2, hex("#7dffb0")).rect(545, 18, 1, 2, hex("#7a3040"));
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

  // the time left, in glass that glows like the evening
  art.add("board", board(), { x: BOARD.x - 4, y: BOARD.y - Y0, trim: false });
  addNumerals(art, { w: 16, h: 24, t: 5, round: 4, pad: 1, colon: 5, paint: (_, y, { d }) => (d > 0.7 ? hex("#ff7a3a") : mix(hex("#fff4c0"), hex("#ffb04a"), y / 24)) }, smallWord((p) => text(p, "s12", "min", 0, 0, hex("#ffb04a"), { gap: 1 }), 34, 14));
  art.add("boardGlow", haze(hex("#ff8a3a"), 0.26, 40, 11, 10), { trim: false });
  art.add("boardName", bigText("s12", "夕焼け", hex("#ffd27a"), { gap: 1 }), { trim: false });
  // a lit bulb: 2 × 2 with a warm ring, its middle at (3, 3)
  art.add("boardBulb", new Px(6, 6).ellipse(3, 3, 3, 3, hex("#a83c34")).ellipse(3, 3, 2, 2, hex("#ff9a48")).rect(2, 2, 2, 2, hex("#fff6d0")), { trim: false });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(BOARD.w - 12, 11), n = textWidth("s10", jp, 1), x = (p.w - n - 6 - textWidth("s10", en, 1)) >> 1; text(p, "s10", jp, x, 0, c, { gap: 1 }); return text(p, "s10", en, x + n + 6, 0, c, { gap: 1 }).outline(mix(c, hex("#1e1033"), 0.76)); };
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
