import * as A from "../lib/actors";
import { SceneArt, addDigits } from "../lib/atlas";
import { spark } from "../lib/bits";
import { skyline, train } from "../lib/city";
import { type RGB, bayer4, hex, mix, mul, ramp, smooth } from "../lib/color";
import { numerals } from "../lib/digits";
import { text } from "../lib/font";
import { girl } from "../lib/girl";
import * as N from "../lib/nature";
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

  const far = skyline(W, 100, { seed: 11, min: 22, max: 84, wmin: 14, wmax: 34, detail: 0.3, glow: 0.5, sun: SUN.x, tones: { wall: hex("#e8716c"), shade: hex("#d9626c"), light: hex("#ffa070"), pane: hex("#da646c"), lit: ramp("#ffe0a0", "#ffd080") }, low: (x) => 0.55 + 0.45 * smooth(60, 260, Math.abs(x - SUN.x)) });
  const mid = skyline(W, 110, { seed: 23, min: 26, max: 92, wmin: 24, wmax: 56, detail: 0.7, houses: 0.1, glow: 0.42, sun: SUN.x, tones: { wall: hex("#a94a78"), shade: hex("#8a3f78"), light: hex("#f08a6c"), pane: hex("#863c74"), lit: ramp("#ffdc92", "#ffc878", "#d8f0ff") }, low: (x) => 0.5 + 0.5 * smooth(40, 230, Math.abs(x - SUN.x + 20)) });
  const near = skyline(W, 104, { seed: 37, min: 28, max: 70, wmin: 30, wmax: 62, houses: 0.55, glow: 0.4, sun: SUN.x, tones: { wall: hex("#5c3070"), shade: hex("#472763"), light: hex("#d0667a"), pane: hex("#3c2158"), lit: ramp("#ffd684", "#ffbe66", "#cfeaff") } });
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
  const lit = R.light(LIGHTS, LIT);
  art.add("roof", lit.base);
  for (const [k, p] of Object.entries(lit.groups)) art.add(`roof+${k}`, p);
  art.add("floor+sun", floorLight());
  for (let f = 0; f < 8; f++) {
    const g = girl(f, 8, { ambient: hex("#b48ac8"), rim: hex("#ffb878") });
    art.add(`girl${f}`, g.base, { trim: false }).add(`girl${f}+sun`, g.sun, { trim: false });
  }
  art.frames("cat", Array.from({ length: 8 }, (_, f) => A.sittingCat(hex("#241536"), hex("#ff9a5e"), f)));

  const face = (x: number, y: number) => (y < 20 ? hex("#fffaf0") : y < 38 ? hex("#ffeed8") : hex("#ffdcc0"));
  addDigits(art, numerals(56, 10, face, { width: 37, pad: 3, shadow: { dx: 2, dy: 2, c: hex("#8a2f6e") } }));
  const mark = (en: string, jp: string) => {
    const p = new Px(120, 16);
    for (const [d, c] of [[1, hex("#8a2f6e")], [0, hex("#fff2e0")]] as const) { text(p, "s12", jp, 34 + d, 1 + d, c, { align: "center", gap: 2 }); text(p, "s12", en, 82 + d, 1 + d, c, { align: "center", gap: 2, bold: true }); }
    return p;
  };
  art.add("phaseFocus", mark("FOCUS", "集中"), { trim: false }).add("phaseShort", mark("BREAK", "休憩"), { trim: false }).add("phaseLong", mark("REST", "休息"), { trim: false });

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
