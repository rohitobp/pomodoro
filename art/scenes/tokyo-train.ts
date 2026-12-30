import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake, halo } from "../lib/bake";
import { skyline } from "../lib/city";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth, toLinear } from "../lib/color";
import { text, textWidth } from "../lib/font";
import { fbm, hash2, rng } from "../lib/noise";
import { addNumerals, smallWord } from "../lib/numerals";
import * as P from "../lib/props";
import { Px, glow } from "../lib/px";
import { guitarCase, reader, sleeper } from "../lib/riders";
import { type Mat, type Quality, World } from "../lib/rt";
import { moon, skyGradient } from "../lib/sky";
import * as S from "../lib/street";
import { furnish, rained } from "../lib/wear";

/** The last train home. The city runs past the windows while you work; on a break it stops at a station. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 250;
const EYE = 1.25;
/** Far wall of the car: 116 art pixels per metre. */
const Z = 3.4;
const F = 116 * Z;
const at = (sx: number, z = Z) => ((sx - CX) * z) / F;
const up = (sy: number, z = Z) => EYE - ((sy - HZ) * z) / F;

export const LCD = { x: 314, y: 122, w: 172, h: 50 };
const DOOR = { x0: 326, x1: 474, y0: 182, y1: 395 };
const PANES = [[24, 162], [170, 308], [492, 630], [638, 776]] as const;
const PANE_Y = [188, 288] as const;
export const SEAT = { sleeper: { x: 602, y: 357 }, reader: { x: 214, y: 357 }, guitar: { x: 702, y: 431 }, cat: { x: 505, y: 289 } };

const CREAM = hex("#d8cbb2");
const STEEL = hex("#b9bec6");
const WARM = hex("#ffe9c8");

/** Round bar seen from the front: dark, bright, dark. */
const tube = (horizontal: boolean, c = STEEL): Mat => {
  const k = [0.5, 0.95, 1.5, 1.05, 0.7, 0.45];
  const p = horizontal ? new Px(1, 6) : new Px(6, 1);
  k.forEach((v, i) => p.set(horizontal ? 0 : i, horizontal ? i : 0, mul(c, v)));
  return { img: p };
};

/** Small landscape adverts above the windows, all invented. */
function advert(i: number): Px {
  const w = 60;
  const h = 34;
  const p = new Px(w, h);
  const day = i % 6;
  if (day === 0) {
    // forty minutes to the sea
    p.rect(0, 0, w, h, (_, y) => (y < 20 ? mix(hex("#4aa7dc"), hex("#c8ecf2"), y / 20) : (y % 4 === 0 ? hex("#eaf8f6") : mix(hex("#2a7fb4"), hex("#1f5f92"), (y - 20) / 14))));
    p.ellipse(12, 11, 5, 5, hex("#fff3c4"));
    text(p, "s12", "海まで", 21, 2, hex("#ffffff"), { bold: true });
    text(p, "s10", "四十分", 25, 20, hex("#ffffff"));
  } else if (day === 1) {
    p.rect(0, 0, w, h, (x, y) => mix(hex("#141a40"), hex("#3a2f6e"), y / h + (hash2(x, y, 3) - 0.5) * 0.06));
    for (let k = 0; k < 40; k++) p.set(Math.floor(hash2(k, 1, 9) * w), Math.floor(hash2(k, 2, 9) * h), mul([255, 240, 200], 0.4 + hash2(k, 3) * 0.6));
    p.ellipse(48, 26, 14, 14, hex("#26306a")).ellipse(48, 27, 11, 11, hex("#4a58a8"));
    text(p, "s12", "冬の星", 3, 3, hex("#ffe9a8")).rect(3, 18, 26, 1, hex("#ffe9a8"));
    text(p, "s8", "天文館", 3, 22, hex("#d8dcff"));
  } else if (day === 2) {
    p.rect(0, 0, w, h, hex("#e9dcc0")).rect(0, 0, 15, h, hex("#b4392f"));
    text(p, "s12", "珈琲", 2, 4, hex("#fff2dc"), { vertical: true });
    p.poly([[24, 14], [46, 14], [43, 28], [27, 28]], hex("#5a3524")).ellipse(35, 14, 11, 3, hex("#7a4a30")).ellipse(35, 14, 8, 2, hex("#2c1812")).frame(45, 16, 6, 8, hex("#5a3524"));
    p.path([[32, 10], [30, 7], [33, 4]], hex("#c8b48c")).path([[38, 10], [36, 7], [39, 4]], hex("#c8b48c"));
  } else if (day === 3) {
    p.rect(0, 0, w, h, hex("#f0b63c")).rect(0, 24, w, 10, hex("#2c3a5e"));
    p.poly([[36, 23], [34, 10], [37, 3], [41, 8], [47, 8], [51, 3], [54, 10], [52, 23]], hex("#2a2028")).rect(40, 12, 2, 2, hex("#ffe9a0")).rect(46, 12, 2, 2, hex("#ffe9a0"));
    text(p, "s12", "猫展", 5, 5, hex("#7a2320"), { bold: true });
    text(p, "s8", "上野 冬", 5, 25, hex("#ffe9c0"));
  } else if (day === 4) {
    p.rect(0, 0, w, h, hex("#dfe8df")).poly([[0, 24], [16, 8], [26, 18], [38, 5], [60, 26], [60, 34], [0, 34]], hex("#4f8a7a")).poly([[33, 11], [38, 5], [44, 11], [40, 13], [37, 11]], hex("#ffffff"));
    p.rect(0, 25, w, 9, hex("#2f5f6a"));
    text(p, "s8", "温泉へ行こう", 6, 26, hex("#eaf6ee"));
    p.path([[12, 6], [10, 3], [13, 0]], hex("#8aa8a0"));
  } else {
    p.rect(0, 0, w, h, hex("#8c2f4a"));
    for (let k = 0; k < 6; k++) p.rect(4 + k * 5, 8 - (k % 3), 4, 20 + (k % 3), ramp("#e8d4a8", "#d88a4a", "#5a8a9a", "#e8c44a", "#c8d4d8", "#7a5a8a")[k]).rect(4 + k * 5, 12, 4, 1, hex("#3a1a28"));
    text(p, "s12", "古本", 35, 3, hex("#ffe6c0")).rect(35, 17, 22, 1, hex("#ffe6c0"));
    text(p, "s12", "市", 41, 19, hex("#ffe6c0"));
  }
  return p.frame(0, 0, w, h, hex("#8f8674"));
}

/** Everything on the far wall that is flat: panels, window frames, notices. */
function panelling(): Px {
  const top = 129;
  const p = S.plaster(W, 266, CREAM, 3, { stain: 0.18 });
  const y = (v: number) => v - top;
  p.rect(0, 0, W, 5, mul(CREAM, 0.8)).rect(0, 5, W, 1, mul(CREAM, 0.6));
  // rail that holds the adverts
  p.rect(0, y(133), W, 39, mul(CREAM, 0.92)).rect(0, y(133), W, 1, mul(STEEL, 1.1)).rect(0, y(172), W, 2, mul(STEEL, 1.15)).rect(0, y(174), W, 1, mul(CREAM, 0.55));
  for (const [i, x] of [6, 72, 138, 204, 500, 566, 632, 698, 764].entries()) p.blit(advert(i + (x > 400 ? 1 : 0)), x, y(136));
  for (const x of [16, 316, 483, 784]) p.rect(x, y(175), 1, 220, mul(CREAM, 0.7)).rect(x + 1, y(175), 1, 220, mul(CREAM, 1.1));
  // windows
  for (const [x0, x1] of PANES) {
    const w = x1 - x0;
    const h = PANE_Y[1] - PANE_Y[0];
    p.round(x0 - 5, y(PANE_Y[0]) - 5, w + 10, h + 10, 7, mul(STEEL, 0.92)).round(x0 - 4, y(PANE_Y[0]) - 4, w + 8, h + 8, 6, mul(STEEL, 1.12)).round(x0 - 2, y(PANE_Y[0]) - 2, w + 4, h + 4, 5, hex("#23242c"));
    const hole = new Px(w, h).round(0, 0, w, h, 4, [1, 1, 1]);
    hole.each((a, b, i) => { if (hole.d[i + 3]) p.erase(x0 + a, y(PANE_Y[0]) + b); });
    // sill with two finger grips
    p.rect(x0 + 8, y(PANE_Y[1]) + 3, w - 16, 1, mul(STEEL, 1.35));
  }
  // screws, a slot for the air under each window, and the stickers of the seats for those who need them
  for (const [x0, x1] of PANES) {
    for (let x = x0 + 10; x < x1 - 6; x += 30) p.rect(x, y(179), 1, 1, mul(CREAM, 0.55)).set(x + 1, y(180), mul(CREAM, 1.2));
    p.rect(x0 + 40, y(178), x1 - x0 - 80, 4, (x, v) => mul(CREAM, x % 4 < 3 && v % 2 ? 0.52 : 0.9));
  }
  const care = new Px(26, 15).round(0, 0, 26, 15, 2, hex("#3f8fd0")).rect(1, 1, 24, 1, hex("#8cc4ee"));
  for (const [x, c] of [[4, "#ffffff"], [11, "#ffe07a"], [18, "#ffffff"]] as const) care.rect(x + 1, 3, 2, 2, hex(c)).rect(x, 6, 4, 4, hex(c)).rect(x, 10, 1, 2, hex(c)).rect(x + 3, 10, 1, 2, hex(c));
  p.blit(care, 779, y(192)).blit(care, -2, y(192));
  // the number of the car, and where to stand
  p.blit(new Px(16, 10).rect(0, 0, 16, 10, hex("#2f6f8f")).rect(0, 0, 16, 1, hex("#7ab4cc")), 303, y(196));
  text(p, "s8", "3号", 304, y(197), hex("#ffffff"));
  p.blit(new Px(10, 12).rect(0, 0, 10, 12, hex("#f4f0e4")).rect(1, 1, 8, 5, hex("#4a9ac8")).ellipse(4, 4, 1.6, 1.6, hex("#ffffff")).rect(1, 8, 7, 1, hex("#8a8478")).rect(1, 10, 5, 1, hex("#8a8478")), 481, y(198));
  // doorway
  p.rect(DOOR.x0 - 5, y(DOOR.y0) - 4, DOOR.x1 - DOOR.x0 + 10, 220, mul(STEEL, 1.02)).rect(DOOR.x0 - 5, y(DOOR.y0) - 4, 1, 220, mul(STEEL, 1.4)).rect(DOOR.x0 - 2, y(DOOR.y0) - 2, DOOR.x1 - DOOR.x0 + 4, 218, hex("#2b2c34"));
  for (let b = y(DOOR.y0); b < 266; b++) for (let a = DOOR.x0; a < DOOR.x1; a++) p.erase(a, b);
  // notices on the pillars
  p.rect(480, y(214), 8, 22, hex("#e8e2d2")).rect(481, y(216), 6, 5, hex("#d8453a")).rect(481, y(223), 6, 1, hex("#8a8478")).rect(481, y(226), 6, 1, hex("#8a8478")).rect(481, y(229), 4, 1, hex("#8a8478"));
  p.blit(P.intercom(), 304, y(236)).blit(P.intercom(), 484, y(244));
  p.rect(313, y(214), 8, 22, hex("#e8e2d2")).rect(314, y(216), 6, 6, hex("#f0b93c")).rect(314, y(225), 6, 1, hex("#8a8478")).rect(314, y(228), 6, 1, hex("#8a8478"));
  return p;
}

function leaf(right: boolean): Px {
  const w = 77;
  const h = 217;
  const p = new Px(w, h);
  p.rect(0, 0, w, h, (x, y) => mul(STEEL, 0.94 + (hash2(x, y >> 4, 5) - 0.5) * 0.07 + (y > 150 ? -0.06 : 0)));
  const x0 = right ? 13 : 16;
  p.round(x0 - 4, 11, 56, 108, 8, mul(STEEL, 1.2)).round(x0 - 2, 13, 52, 104, 7, hex("#23242c"));
  const hole = new Px(48, 100).round(0, 0, 48, 100, 6, [1, 1, 1]);
  hole.each((a, b, i) => { if (hole.d[i + 3]) p.erase(x0 + a, 15 + b); });
  // brushed metal: the seats and the lamps show in it as soft stripes, and years of bags have scratched it
  const k = right ? 17 : 5;
  p.map((c, x, y) => { const m = fbm(x / 2.1, y / 60, 2, 40 + k) - 0.5, seat = smooth(104, 124, y) * smooth(176, 160, y), lamp = Math.max(0, 1 - Math.abs(x - (right ? 60 : 15)) / 7) * smooth(210, 120, y) * smooth(118, 132, y); return mix(mul(c, 1 + m * 0.16 + lamp * 0.2), hex("#5f9a80"), seat * 0.12 * (0.6 + m)); });
  for (let i = 0; i < 24; i++) { const x = hash2(i, 1, k) * w, y = 122 + hash2(i, 2, k) * 92, n = 3 + hash2(i, 3, k) * 13, d = hash2(i, 4, k) > 0.5 ? 1 : -1; for (let j = 0; j < n; j++) { const X = Math.round(x + j), Y = Math.round(y + j * d * hash2(i, 5, k) * 0.7); if (p.alpha(X, Y)) p.set(X, Y, mul(p.get(X, Y), i % 3 ? 1.07 : 0.93)); } }
  p.rect(0, 150, w, 1, mul(STEEL, 0.62)).rect(0, 151, w, 1, mul(STEEL, 1.25)).rect(0, 196, w, 21, mul(STEEL, 0.8)).rect(0, 196, w, 1, mul(STEEL, 1.3));
  const edge = right ? 0 : w - 4;
  p.rect(edge, 0, 4, h, hex("#2a2b33")).rect(right ? 4 : w - 5, 0, 1, h, mul(STEEL, 1.35));
  p.round(right ? 8 : w - 17, 128, 9, 15, 3, mul(STEEL, 0.55));
  // "mind the doors", with a paw
  const s = new Px(30, 13).round(0, 0, 30, 13, 3, hex("#f2c23a"));
  text(s, "s8", "注意", 12, 2, hex("#2a2028"));
  s.ellipse(6, 8, 3, 2.4, hex("#2a2028")).rect(2, 4, 2, 2, hex("#2a2028")).rect(5, 3, 2, 2, hex("#2a2028")).rect(8, 4, 2, 2, hex("#2a2028"));
  p.blit(s, x0 + 9, 98);
  // screws along the plate, the number of the door, a small advert and a sticker about bags
  for (let x = 8; x < w - 4; x += 12) p.rect(x, 200, 1, 1, mul(STEEL, 0.5)).set(x + 1, 201, mul(STEEL, 1.4)).rect(x, 212, 1, 1, mul(STEEL, 0.5));
  p.ellipse(right ? 68 : 9, 6, 4.5, 4.5, hex("#2f6f8f")); text(p, "s8", right ? "2" : "1", right ? 66 : 7, 2, hex("#ffffff"));
  const ad = new Px(17, 22).rect(0, 0, 17, 22, right ? hex("#f2d04a") : hex("#e8f0ee")).rect(0, 0, 17, 1, hex("#ffffff"));
  if (right) ad.poly([[3, 12], [4, 5], [6, 8], [10, 8], [12, 5], [13, 12], [11, 15], [5, 15]], hex("#2a2028")).rect(5, 10, 2, 1, hex("#ffe9a0")).rect(9, 10, 2, 1, hex("#ffe9a0")).rect(3, 18, 11, 1, hex("#8a5a20"));
  else ad.poly([[0, 14], [5, 7], [9, 11], [12, 6], [17, 13], [17, 22], [0, 22]], hex("#4f9a8a")).ellipse(12, 4, 2, 2, hex("#f0904a")).rect(3, 16, 11, 1, hex("#e8f6f0")).rect(3, 18, 8, 1, hex("#e8f6f0"));
  p.blit(ad.frame(0, 0, 17, 22, hex("#8f959c")), right ? 48 : 12, 158);
  return p;
}

/** What a day of feet leaves on the floor: scuffs, a darker border by the seats, a ticket and a leaf. */
function trodden(p: Px): Px {
  const r = rng(77);
  p.map((c, x, y) => (y > 296 && y < 300 ? mul(c, 0.7) : y >= 300 ? mul(c, 0.86) : mul(c, 1 - 0.16 * Math.max(0, fbm(x / 60, y / 34, 3, 12) - 0.5) * 2 + 0.1 * smooth(90, 20, Math.abs(x - 450)))));
  for (let i = 0; i < 90; i++) { const x = r.range(0, p.w), y = r.range(10, 320), n = r.int(5, 22), a = r.range(-0.5, 0.5), k = r.chance(0.6) ? 0.82 : 1.16; for (let j = 0; j < n; j++) { const X = Math.round(x + j), Y = Math.round(y + j * a); p.set(X, Y, mul(p.get(X, Y), k)); } }
  // two lines of studs in front of the doors
  for (let k = 0; k < 40; k++) for (const v of [284, 290]) p.rect(376 + k * 4, v, 2, 2, hex("#8f8b7e"));
  p.poly([[610, 214], [626, 209], [630, 220], [614, 225]], hex("#efe2c4")).line(613, 217, 624, 213, hex("#c8503c")).line(615, 220, 622, 218, hex("#8a7a64"));
  return p.poly([[330, 180], [339, 176], [344, 181], [337, 186]], hex("#b8782e")).line(330, 180, 345, 181, hex("#7a4a1c"));
}
const moquette = (w: number, h: number): Px => {
  const base = hex("#2b6f58");
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const a = (((x + y) % 9) + 9) % 9;
    const b = (((x - y) % 9) + 9) % 9;
    const motif = (a === 0 && (x >> 1) % 2 === 0) || (b === 4 && (y >> 1) % 2 === 0);
    return mul(motif ? hex("#58a07c") : base, 0.92 + hash2(x, y, 6) * 0.16);
  });
};

function linoleum(w: number, h: number): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const n = hash2(x, y, 31);
    if (x % 128 === 0 || y % 110 === 0) return hex("#4a4844");
    return n > 0.965 ? hex("#8a867a") : n < 0.04 ? hex("#4c4b4c") : mul(hex("#6a675f"), 0.93 + fbm(x / 40, y / 40, 2, 4) * 0.14);
  });
}

export function car(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.42, 0.37, 0.3];
  w.ground = [0.24, 0.2, 0.17];
  // the night outside, for reflections only
  w.front(-5, 3, 3.9, 10, 4, { color: hex("#141733"), flat: true }, { hidden: true });

  // shell
  w.paste(panelling(), 0, 129, Z);
  const ceil = S.plaster(400, 190, hex("#e2d9c6"), 9, { stain: 0.1 });
  for (let x = 24; x < 400; x += 88) ceil.rect(x, 0, 1, 190, hex("#b6ab96")).rect(x + 1, 0, 1, 190, hex("#f0e8d6"));
  // air ducts, loudspeakers, screws and hatches
  for (const v of [96, 150]) ceil.rect(0, v, 400, 11, (x, y) => ((y - v) % 3 === 1 && x % 44 > 2 ? hex("#6a6458") : hex("#cfc6b2")));
  for (let x = 46; x < 400; x += 88) { ceil.ellipse(x + 20, 128, 7, 7, hex("#b8ae9a")); for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (Math.hypot(a - 2, b - 2) < 2.5) ceil.rect(x + 15 + a * 2, 123 + b * 2, 1, 1, hex("#5a5448")); ceil.frame(x - 14, 114, 22, 28, hex("#a89e8a")).rect(x - 5, 127, 4, 2, hex("#8a8272")); }
  for (let x = 28; x < 400; x += 22) for (const v of [92, 112, 146, 166]) ceil.rect(x, v, 1, 1, hex("#8a8272"));
  w.ceil(-3.6, 2.29, 0.4, 7.2, 3, { img: ceil });
  for (const z of [2.68, 1.5]) {
    w.box(-3.6, 2.29, z - 0.04, 7.2, 0.035, 0.27, { front: { color: hex("#cfc6b2") }, bottom: { color: hex("#cfc6b2") }, top: { color: hex("#cfc6b2") }, side: { color: hex("#cfc6b2") } });
    for (let k = 0; k < 6; k++) {
      w.ceil(-3.5 + k * 1.2, 2.25, z, 1.12, 0.18, { color: [255, 250, 238], emit: 1.25 });
      w.area([-3.5 + k * 1.2, 2.245, z], [1.12, 0, 0], [0, 0, 0.18], WARM, z > 2 ? 4.6 : 7);
    }
  }
  w.floor(-3.6, 0, 1.6, 7.2, Z - 1.6, { img: trodden(linoleum(900, 330)), wet: 0.36 }, { noOutline: true });
  w.floor(at(DOOR.x0), 0.004, 3.18, at(DOOR.x1) - at(DOOR.x0), 0.2, { img: new Px(76, 12).rect(0, 0, 76, 12, (x, y) => (y > 9 ? hex("#8f949c") : (x % 6 < 3) === (y % 6 < 3) ? hex("#e8b63a") : hex("#c9962a"))), wet: 0.2 }, { noOutline: true });

  // doors live on their own layers so they can slide
  w.paste(leaf(false), 324, 180, 3.46, {}, { layer: "doorL" });
  w.paste(leaf(true), 399, 180, 3.46, {}, { layer: "doorR" });

  // the housing above the doors, with the screen
  const box = { x: 300, y: 114, w: 200, h: 65 };
  const zb = 3.14;
  const hood = S.plaster(box.w, box.h, mul(CREAM, 1.02), 12, { stain: 0.1 });
  hood.rect(0, 0, box.w, 1, mul(CREAM, 1.3)).rect(0, box.h - 6, box.w, 6, mul(CREAM, 0.8)).rect(0, box.h - 6, box.w, 1, mul(CREAM, 0.55));
  hood.round(LCD.x - box.x - 4, LCD.y - box.y - 4, LCD.w + 8, LCD.h + 8, 3, hex("#1b1c24"));
  for (const x of [5, box.w - 7]) hood.rect(x, 4, 2, 2, mul(CREAM, 0.55)).rect(x, box.h - 11, 2, 2, mul(CREAM, 0.55));
  // a frame of metal around the screen, holes for the voice that names the stops, and the lamp of the doors
  hood.frame(LCD.x - box.x - 5, LCD.y - box.y - 5, LCD.w + 10, LCD.h + 10, mul(STEEL, 0.9)).rect(LCD.x - box.x - 4, LCD.y - box.y - 5, LCD.w + 8, 1, mul(STEEL, 1.35));
  for (let a = 0; a < 7; a++) for (let b = 0; b < 2; b++) hood.set(70 + a * 2, box.h - 4 + b * 2, mul(CREAM, 0.42)).set(118 + a * 2, box.h - 4 + b * 2, mul(CREAM, 0.42));
  hood.rect(95, box.h - 5, 10, 4, hex("#3a1618")).rect(96, box.h - 4, 8, 2, hex("#6a1f20"));
  w.paste(hood, box.x, box.y, zb);
  const hx0 = at(box.x, zb);
  const hx1 = at(box.x + box.w, zb);
  w.side(hx0, up(box.y, zb), zb, Z, 0.52, -1, { color: mul(CREAM, 0.95) });
  w.side(hx1, up(box.y, zb), zb, Z, 0.52, 1, { color: mul(CREAM, 0.95) });
  w.ceil(hx0, up(box.y + box.h, zb), zb, hx1 - hx0, Z - zb, { color: mul(CREAM, 0.8) });
  const screen = new Px(LCD.w, LCD.h).rect(0, 0, LCD.w, LCD.h, (_, y) => mix(hex("#101a3c"), hex("#0a1028"), y / LCD.h));
  w.paste({ img: screen, emit: screen }, LCD.x, LCD.y, zb - 0.01, { gain: 1 }, { noOutline: true });
  w.area([at(LCD.x, zb), up(LCD.y, zb), zb - 0.03], [at(LCD.x + LCD.w, zb) - at(LCD.x, zb), 0, 0], [0, -0.4, 0], hex("#7fa4ff"), 0.35);

  // benches
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -3.6 : 0.8;
    const len = 2.8;
    const back = moquette(330, 62);
    for (let k = 0; k < 7; k++) back.rect(k * 52 + (s < 0 ? 18 : 0), 0, 1, 62, hex("#17443a"));
    back.rect(0, 0, 330, 2, hex("#6fb48e")).rect(0, 58, 330, 4, hex("#1c4f40"));
    // seams, buttons and the places where people lean
    for (let k = 0; k < 7; k++) { const x = k * 52 + (s < 0 ? 18 : 0); back.rect(x + 1, 2, 1, 56, (a, b) => mul(back.get(a, b), 1.25)); for (const v of [14, 40]) { back.ellipse(x + 26, v, 1.6, 1.6, hex("#1c4f40")).set(x + 26, v - 1, hex("#8ccaa8")); for (let q = 1; q < 6; q++) back.set(x + 26 + q * 2, v + (q >> 1), hex("#245c4b")).set(x + 26 - q * 2, v + (q >> 1), hex("#245c4b")); } }
    back.map((c, x, y) => mul(c, 1 - 0.2 * Math.max(0, fbm(x / 22, y / 26, 3, 61) - 0.46) * 2 - 0.1 * smooth(18, 30, Math.abs((((x - (s < 0 ? 18 : 0)) % 52) + 52) % 52 - 26))));
    w.quad([x0, 0.93, 3.37], [len, 0, 0], [0, -0.5, -0.13], { img: back });
    w.floor(x0, 0.93, 3.37, len, 0.03, { color: hex("#8f8a7c") });
    const seat = moquette(330, 44);
    for (let k = 0; k < 7; k++) seat.rect(k * 52 + (s < 0 ? 18 : 0), 0, 1, 44, hex("#17443a"));
    for (let k = 0; k < 7; k++) { const x = k * 52 + (s < 0 ? 18 : 0); seat.rect(x + 1, 0, 1, 44, (a, b) => mul(seat.get(a, b), 1.25)); seat.ellipse(x + 26, 22, 15, 12, (a, b) => mul(seat.get(a, b), 0.93)); }
    for (let k = 0; k < 26; k++) seat.set(Math.floor(hash2(k, s, 71) * 330), Math.floor(hash2(k, s, 72) * 44), hex("#d8c8a0"));
    w.floor(x0, 0.43, 2.86, len, 0.4, { img: seat });
    w.quad([x0, 0.43, 2.86], [len, 0, 0], [0, -0.11, 0.03], { img: moquette(330, 13).map((c) => mul(c, 0.86)) });
    // heater under the seat
    const grille = new Px(300, 34).rect(0, 0, 300, 34, (x, y) => (x % 34 < 2 ? hex("#8b857a") : y % 4 < 2 ? hex("#4a4742") : hex("#23211f")));
    // screws and dust on it; what fell under the seat stays there
    for (let k = 0; k < 9; k++) grille.set(k * 34, 3, hex("#d8d2c4")).set(k * 34, 30, hex("#d8d2c4"));
    grille.map((c, x, y) => (y > 24 ? mix(c, hex("#6a6256"), 0.24 * fbm(x / 9, y / 4, 2, 6)) : c));
    w.front(x0, 0.32, 3.0, len, 0.32, { img: grille });
    // end panel by the door and its rails
    const ex = s < 0 ? -0.8 : 0.77;
    w.box(ex, 1.16, 2.86, 0.03, 0.82, 0.52, { front: { color: hex("#efe7d4") }, side: { color: hex("#cfc6b2") }, top: { color: hex("#fff6e2") } });
    w.front(ex - 0.005, 2.26, 2.86, 0.04, 2.26 - 1.16, tube(false));
    w.front(ex - 0.005, 0.34, 2.86, 0.04, 0.34, tube(false));
    // luggage rack
    for (const [z, y] of [[3.0, 1.79], [3.12, 1.8], [3.24, 1.81]] as const) w.front(x0, y, z, len, 0.026, tube(true));
    for (let k = 0; k < 3; k++) { const bx = x0 + 0.12 + k * 1.24; w.side(bx, 1.86, 2.99, Z, 0.07, s < 0 ? 1 : -1, { color: hex("#c9c2b2") }); w.front(bx - 0.012, 1.87, 2.985, 0.03, 0.11, tube(false)); }
    // rail for the straps
    w.front(x0, 1.935, 2.7, len, 0.034, tube(true));
    for (let k = 0; k < 3; k++) w.front(x0 + 0.3 + k * 1.08, 2.29, 2.71, 0.026, 0.36, tube(false));
  }
  // what hangs from the ceiling: magazines that nobody has printed
  for (const [i, sx] of [36, 146, 562, 672].entries()) { const z = 2.36, q = P.hanger(i); w.front(at(sx + 8, z), 2.29, z + 0.01, at(sx + q.w - 8, z) - at(sx + 8, z), 0.06, { color: hex("#8f949c") }); w.paste(q, sx, Math.round(HZ - ((2.24 - EYE) * F) / z), z, {}, { noOutline: true }); }
  // on the floor and on the seats
  const drop = (q: Px, sx: number, z: number, y = 0) => w.paste(q, sx, Math.round(HZ + ((EYE - y) * F) / z) - q.h, z);
  drop(P.shopping(), 52, 2.98, 0.43); drop(P.briefcase(), 258, 2.72); drop(P.longUmbrella(hex("#34508a")), 292, 2.94);
  w.floor(-1.02, 0.003, 2.62, 0.36, 0.2, { color: hex("#5a5a60"), wet: 0.9 }, { noOutline: true });
  const carton = new Px(58, 40).rect(0, 0, 58, 40, (x, y) => mul(hex("#c8a06a"), 0.9 + hash2(x >> 2, y, 3) * 0.14)).rect(26, 0, 7, 40, hex("#e0c890")).rect(6, 24, 14, 10, hex("#f4f0e4")).rect(8, 27, 9, 1, hex("#5a4a40")).rect(8, 30, 6, 1, hex("#5a4a40")).rect(40, 6, 11, 11, hex("#d8483a")).rect(43, 9, 5, 5, hex("#c8a06a")).frame(0, 0, 58, 40, hex("#8a6a40"));
  w.box(-3.35, 2.12, 3.02, 0.46, 0.31, 0.3, { front: { img: carton }, side: { color: hex("#9a7a4c") }, top: { color: hex("#d8b47c") } });
  w.box(2.62, 2.12, 3.02, 0.44, 0.31, 0.3, { front: { img: carton }, side: { color: hex("#9a7a4c") }, top: { color: hex("#d8b47c") } });
  w.box(1.06, 2.03, 3.02, 0.5, 0.22, 0.3, { front: { color: hex("#8a3a4a") }, side: { color: hex("#6a2a3a") }, top: { color: hex("#a84a5a") } });
  // things people left on the racks
  const leather = new Px(76, 40).rect(0, 0, 76, 40, (x, y) => mul(hex("#8a5230"), 0.9 + fbm(x / 9, y / 9, 2, 5) * 0.24)).frame(0, 0, 76, 40, hex("#4a2a1a")).rect(12, 0, 5, 40, hex("#b9814a")).rect(59, 0, 5, 40, hex("#b9814a")).rect(13, 18, 3, 4, hex("#f0d890")).rect(60, 18, 3, 4, hex("#f0d890"));
  w.box(-2.42, 2.13, 3.02, 0.6, 0.32, 0.3, { front: { img: leather }, side: { color: hex("#6a3e26") }, top: { color: hex("#a5683e") } });
  const cloth = new Px(52, 34).rect(0, 0, 52, 34, (x, y) => ((((x + y) >> 2) + ((x - y + 80) >> 2)) % 3 === 0 ? hex("#e9d8b0") : hex("#4a3a7a"))).poly([[14, 0], [26, 9], [38, 0]], hex("#3a2c62")).poly([[19, 2], [26, 6], [33, 2], [30, 9], [22, 9]], hex("#6a58a4"));
  w.box(1.9, 2.1, 3.02, 0.42, 0.28, 0.3, { front: { img: cloth }, side: { color: hex("#3a2c62") }, top: { color: hex("#6a58a4") } });

  // a hat, a roll of drawings and a paper bag beside them
  const straw = new Px(50, 20).ellipse(25, 16, 25, 4, (x, y) => mul(hex("#d8b878"), y > 16 ? 0.72 : (x + y) % 3 ? 1 : 0.86)).poly([[11, 16], [13, 4], [18, 1], [32, 1], [37, 4], [39, 16]], (x, y) => mul(hex("#dcbc7c"), (x < 16 ? 1.14 : x > 34 ? 0.74 : 1) * ((x + y) % 3 ? 1 : 0.88))).rect(12, 12, 27, 3, hex("#3a4a7a"));
  w.paste(straw, 236, Math.round(HZ - ((1.815 - EYE) * F) / 3.06) - 20, 3.06);
  w.paste(new Px(64, 9).rect(0, 0, 64, 9, (x, y) => mul(hex("#d8c8a4"), [0.8, 1.12, 1.2, 1.1, 1, 0.92, 0.82, 0.7, 0.55][y] * (x < 4 || x > 59 ? 0.6 : x === 20 || x === 44 ? 0.75 : 1))), 706, Math.round(HZ - ((1.815 - EYE) * F) / 3.1) - 9, 3.1);
  // passengers are drawn on top by the site; here they only cast shadows and show in the floor
  const ghost = (img: Px, x: number, y: number, z: number) => w.paste(img, x, y, z, {}, { hidden: true });
  ghost(sleeper(0), SEAT.sleeper.x - 56, SEAT.sleeper.y - 122, 2.98);
  ghost(reader(0), SEAT.reader.x - 60, SEAT.reader.y - 130, 2.98);
  ghost(guitarCase(), SEAT.guitar.x - 32, SEAT.guitar.y - 186, 2.78);

  // light from the platform comes in when the train has stopped
  const ice = hex("#e6f4ff");
  w.area([at(DOOR.x0), up(DOOR.y0), 3.52], [at(DOOR.x1) - at(DOOR.x0), 0, 0], [0, -1.8, 0], ice, 1.1, "platform");
  for (const [x0, x1] of PANES) w.area([at(x0), up(PANE_Y[0]), 3.42], [at(x1) - at(x0), 0, 0], [0, up(PANE_Y[1]) - up(PANE_Y[0]), 0], ice, 0.5, "platform");
  return w;
}

// ───────────────────────── outside ─────────────────────────

/** Darkness over everything that does not shine by itself. */
function night(p: S.Painted, k = 0.42, tint = hex("#6f78c8")): S.Painted {
  const e = p.emit;
  p.img.map((c, x, y) => (e?.alpha(x, y) ? c : ([c[0] * k * (tint[0] / 160), c[1] * k * (tint[1] / 160), c[2] * k * (tint[2] / 160)] as RGB)));
  return p;
}

/** Let the lamps of a finished strip bleed into the air around them. */
function bloom(p: Px, e: Px, k: number): Px {
  const src = new Float32Array(p.w * p.h * 3);
  e.each((x, y, i) => { if (e.d[i + 3]) { const c = p.get(x, y); for (let q = 0; q < 3; q++) src[(y * p.w + x) * 3 + q] = toLinear(c[q]) * (e.d[i + 3] / 255); } });
  const h = halo(src, p.w, p.h, k);
  h.each((x, y, i) => { if (h.d[i + 3]) p.light(x, y, [h.d[i], h.d[i + 1], h.d[i + 2]], 0.8); });
  return p;
}

const NEAR = { w: 640, h: 130 };
const TRUNK = hex("#0c0e22");

function downtown(seed: number): Px {
  const r = rng(seed);
  const wall = new S.Wall(new Px(NEAR.w, NEAR.h));
  const walls = ramp("#8a86a8", "#a08a94", "#7f94ac", "#9c9488", "#8478a0");
  const words = ["ネコ珈琲", "カメラ", "ゲーム", "カラオケ", "薬", "ホテル", "本", "寿司", "酒場", "電気", "質", "占い"];
  const colors = ramp("#ff5a8c", "#4fd8ff", "#ffd34a", "#ff8a3c", "#8f6bff", "#5af0b0");
  let x = -r.int(0, 30);
  while (x < NEAR.w) {
    const w = Math.min(r.int(46, 104), NEAR.w - x < 30 ? 60 : 200);
    const h = r.int(54, 118);
    const y = NEAR.h - h;
    const f = night(furnish(rained(S.facade(w, h, r.pick(walls), r.int(1, 9999), { floor: r.pick([15, 17, 19]), col: r.pick([12, 14, 17]), litChance: 0.55, ac: 0.16, warm: ramp("#ffd98a", "#ffc26a", "#e8f0ff", "#ffe8b8", "#c8e4ff") }), seed + x, 0.7), seed + x + 1, 4, { small: true, lit: false }));
    wall.add(f, x, y);
    wall.rect(x, y, w, 1, hex("#5a5f96")).rect(x + w - 1, y, 1, h, hex("#1a1c3c"));
    // on the roof: a sign, a tank or an aerial
    const k = r.int(0, 3);
    if (k <= 1 && w > 54) {
      const s = r.pick(words);
      const c = r.pick(colors);
      const sign = r.chance(0.5) ? S.neon(s, c, { font: "s12", pad: 4 }) : S.lightbox(s, { font: "s12", bg: c, fg: hex("#1a1430"), pad: 3 });
      const sy = y - sign.img.h - 3;
      if (sy > 2) { for (let q = 4; q < sign.img.w; q += 9) wall.rect(x + 8 + q, y - 3, 1, 3, TRUNK); wall.add(sign, x + 8, sy); }
    } else if (k === 2) wall.rect(x + 8, y - 5, 1, 5, TRUNK).rect(x + 18, y - 5, 1, 5, TRUNK).rect(x + 6, y - 15, 15, 11, hex("#2b2e58")).rect(x + 6, y - 15, 15, 1, hex("#5a5f96"));
    else { wall.rect(x + 12, y - 18, 1, 18, TRUNK).rect(x + 8, y - 16, 9, 1, TRUNK).rect(x + 10, y - 12, 5, 1, TRUNK); wall.add({ img: new Px(2, 2).rect(0, 0, 2, 2, hex("#ff4a4a")), emit: new Px(2, 2).rect(0, 0, 2, 2, [255, 255, 255]) }, x + 12, y - 20); }
    // a sign hanging down the side
    if (r.chance(0.55) && h > 70) {
      const s = r.pick(words.filter((q) => [...q].length <= 4));
      const c = r.pick(colors);
      wall.add(r.chance(0.5) ? S.neon(s, c, { font: "s10", vertical: true, pad: 3 }) : S.lightbox(s, { font: "s10", vertical: true, bg: mix(c, [255, 255, 255], 0.35), fg: hex("#2a1430"), pad: 2 }), x + w - 17, y + 6);
    }
    x += w + (r.chance(0.4) ? r.int(3, 10) : 0);
  }
  return bloom(wall.img, wall.emit, 1.5);
}

/** Two rows of houses, trees and the odd shop: where the line leaves the city. */
function suburb(seed: number): Px {
  const r = rng(seed);
  const wall = new S.Wall(new Px(NEAR.w, NEAR.h));
  const warm = ramp("#ffd48a", "#ffc06a", "#ffe6b4", "#ffb45c");
  const tree = (x: number, base: number, s: number) => {
    const c = r.pick(ramp("#10162e", "#131a34", "#0e1430"));
    wall.rect(x - 1, base - s * 0.5, 2, s * 0.5, TRUNK);
    const q = new Px(s * 2, s * 1.4);
    for (let k = 0; k < 9; k++) q.ellipse(s + r.range(-0.42, 0.42) * s, s * 0.62 + r.range(-0.3, 0.3) * s, s * r.range(0.24, 0.42), s * r.range(0.2, 0.34), (a, b) => (hash2(a, b, seed) > 0.12 ? (b < s * 0.5 ? mix(c, hex("#3c4684"), 0.35) : c) : null));
    wall.add(q, x - s, base - s * 1.3);
  };
  const house = (x: number, base: number, w: number, h: number) => {
    const paint = r.pick(ramp("#8d86a4", "#9a8f94", "#7c86a8", "#a39a8c"));
    const p = night({ img: S.plaster(w, h, paint, r.int(1, 999), { stain: 0.6 }) }, 0.4);
    wall.add(p, x, base - h);
    const peak = r.int(10, 17);
    const roof = new Px(w + 10, peak + 2).poly([[0, peak + 1], [(w + 10) * 0.5, 0], [w + 10, peak + 1]], (a, b) => (b % 3 === 0 ? hex("#141838") : a < (w + 10) / 2 ? hex("#2a3064") : hex("#20254e")));
    wall.add(roof, x - 5, base - h - peak);
    wall.rect(x - 4, base - h, w + 8, 1, hex("#0d1026"));
    for (let k = 0; k < Math.floor(w / 17); k++) {
      const on = r.chance(0.42);
      const pane = S.windowPane(11, 10, { lit: on ? r.pick(warm) : null, kind: r.pick(["curtain", "shoji", "plain"] as const), sill: true, seed: k, frame: hex("#1c2040") });
      wall.add(on ? pane : night(pane, 0.7), x + 5 + k * 17, base - h + 6);
      if (h > 32) { const low = r.chance(0.35); const q = S.windowPane(12, 12, { lit: low ? r.pick(warm) : null, kind: r.pick(["curtain", "shoji"] as const), seed: k + 5, frame: hex("#1c2040") }); wall.add(low ? q : night(q, 0.7), x + 4 + k * 17, base - 17); }
    }
    if (r.chance(0.5)) { const a = x + r.int(6, w - 6); wall.rect(a, base - h - peak - 6, 1, 10, TRUNK).rect(a - 4, base - h - peak - 5, 9, 1, TRUNK).rect(a - 3, base - h - peak - 2, 7, 1, TRUNK); }
  };
  // back row
  for (let x = -10; x < NEAR.w; x += r.int(40, 66)) { if (r.chance(0.75)) house(x, 96, r.int(34, 52), r.int(24, 32)); else tree(x + 16, 96, r.int(18, 28)); }
  wall.rect(0, 94, NEAR.w, 36, (x, y) => mul(hex("#121633"), 0.85 + hash2(x >> 2, y, 4) * 0.3));
  for (let x = r.int(-20, 0); x < NEAR.w; ) {
    const k = r();
    if (k < 0.58) { const w = r.int(48, 74); house(x, 128, w, r.int(36, 46)); x += w + r.int(8, 18); }
    else if (k < 0.82) { tree(x + 18, 130, r.int(24, 38)); x += r.int(26, 44); }
    else {
      // small shop with its front lit
      const w = 58;
      wall.rect(x, 90, w, 40, hex("#2a2c50"));
      const shop = r.pick([["酒", "#ffcf80"], ["米", "#fff0c8"], ["湯", "#9fe0ff"], ["パン", "#ffd890"], ["花", "#ffc8d0"]] as const);
      wall.add({ img: S.shelves(w - 10, 22, seed + x, { rows: 7 }), emit: new Px(w - 10, 22).rect(0, 0, w - 10, 22, [255, 255, 255]) }, x + 5, 106, { dim: 0.8 });
      wall.add(S.lightbox(shop[0], { font: "s10", bg: hex(shop[1]), fg: hex("#5a2018"), w: w - 4, h: 14 }), x + 2, 91);
      x += w + 12;
    }
  }
  // street lamps
  for (let x = r.int(20, 80); x < NEAR.w; x += r.int(110, 170)) {
    wall.rect(x, 74, 1, 56, hex("#2b2f58")).rect(x, 74, 7, 1, hex("#2b2f58"));
    wall.add({ img: new Px(6, 3).rect(0, 0, 6, 3, hex("#fff2c8")), emit: new Px(6, 3).rect(0, 0, 6, 3, [255, 255, 255]) }, x + 5, 75);
  }
  return bloom(wall.img, wall.emit, 1.5);
}

/** The line crosses a river: dark water with the lights of the far bank in it. */
function river(): Px {
  const p = new Px(NEAR.w, NEAR.h);
  const e = new Px(NEAR.w, NEAR.h);
  const r = rng(77);
  const shore = (x: number) => 78 + smooth(90, 0, x) * -6 + smooth(NEAR.w - 90, NEAR.w, x) * -6;
  p.rect(0, 0, NEAR.w, NEAR.h, (x, y) => {
    const s = shore(x);
    if (y < s) return null;
    if (y < s + 3) return hex("#11152f");
    const d = (y - s) / 52;
    return mul(mix(hex("#272c66"), hex("#0d1130"), Math.floor(d * 6 + bayer4(x, y)) / 6), hash2(x >> 3, y, 7) > 0.8 ? 1.25 : 1);
  });
  // columns of broken light under each lamp on the other side
  for (let x = 6; x < NEAR.w; x += r.int(9, 26)) {
    const c = r.pick(ramp("#ffc870", "#ffe0a8", "#ff7a6a", "#7fd0ff", "#ffb050", "#c08aff"));
    const s = Math.floor(shore(x));
    if (r.chance(0.7)) { p.rect(x, s - 1, 2, 2, c); e.rect(x, s - 1, 2, 2, [255, 255, 255]); }
    const len = r.int(16, 46);
    for (let k = 4; k < len; k++) if (hash2(x, k, 3) > 0.35) { const w = 1 + Math.floor(hash2(x, k, 5) * 4); p.rect(x - (w >> 1) + Math.round((hash2(x, k, 8) - 0.5) * 3), s + k, w, 1, mul(c, 0.75 * (1 - k / len) + 0.2)); }
  }
  // a road bridge far away
  for (let x = 90; x < NEAR.w - 90; x++) p.set(x, 73, hex("#1a1e46"));
  for (let x = 96; x < NEAR.w - 90; x += 24) { p.rect(x, 70, 1, 4, hex("#1a1e46")).rect(x, 69, 2, 1, hex("#ffe2a0")); e.rect(x, 69, 2, 1, [255, 255, 255]); }
  // reeds on both banks
  for (let k = 0; k < 220; k++) { const side = k % 2; const x = side ? NEAR.w - r.int(0, 110) : r.int(0, 110); const h = r.int(8, 30) * (1 - Math.abs((side ? NEAR.w - x : x) - 20) / 130); p.rect(x, NEAR.h - h, 1, h, r.pick(ramp("#0c1026", "#12173a", "#181e44"))); }
  return bloom(p, e, 1.2);
}

/** Station platform, lit from above. It mirrors itself at both ends, so copies can follow one another. */
function platform(): Px {
  const top = 176;
  const floorAt = 320;
  const p = new Px(W, 222);
  const y = (v: number) => v - top;
  const lamps = [100, 300, 500, 700];
  const pool = (x: number, v: number) => {
    const d = Math.min(...lamps.map((l) => Math.abs(x - l))) / 100;
    return 1.12 - d * d * 0.2 - Math.max(0, (v - 200) / 150) * 0.24;
  };
  const wall = S.tiles(W, 150, hex("#cfd3c4"), 6, 8);
  p.rect(0, 0, W, y(floorAt), (x, v) => {
    const s = v + top;
    let c = wall.get(x, v);
    if (s > 268 && s < 274) c = hex("#3a8f6a");
    else if (s >= 274) c = mul(c, 0.78);
    return mul(c, pool(x, s) * (s < 184 ? 0.6 : 1));
  });
  // floor: rows of slabs, the yellow tactile strip and the white line at the edge
  p.rect(0, y(floorAt), W, 222 - y(floorAt), (x, v) => {
    const s = v + top;
    if (s > 389) return hex("#14151d");
    const z = (EYE * F) / (s - HZ);
    let c = mul(hex("#a9a89c"), 0.92 + fbm(x / 30, s / 6, 2, 9) * 0.16);
    if (((z % 0.42) + 0.42) % 0.42 < 0.03) c = mul(c, 0.84);
    if (z > 4.12 && z < 4.5) c = (x + (Math.floor(z * 14) % 2) * 2) % 4 < 2 ? hex("#e9b93c") : hex("#c4942a");
    if (z < 3.78) c = hex("#dfe0d8");
    return mul(c, pool(x, 240) * (0.86 + 0.1 * smooth(330, 390, s)));
  });
  p.rect(0, y(floorAt), W, 2, hex("#5a6a62")).rect(0, y(floorAt) - 5, W, 5, (x) => mul(hex("#6f7a70"), pool(x, 260)));
  const put = (q: Px, x: number, base: number, k = 1) => {
    p.rect(x - 2, base - top, q.w + 6, 3, (a, b) => mul(p.get(a, b), 0.6));
    p.blit(q, x, base - q.h - top, { map: (c) => mul(c, k) });
  };
  // framed posters, with no words so that mirrored copies still look right
  for (const [x, i, seed] of [[62, 1, 131], [116, 2, 132], [660, 0, 133], [714, 1, 134]] as const) { const q = S.poster(38, 54, seed).frame(0, 0, 38, 54, hex("#6a7078")); p.blit(q, x, y(204) + (i % 2)); }
  put(S.vending(42, 84, hex("#c8d4dc"), 21, "").img, 548, 330);
  put(S.vending(42, 84, hex("#b83a40"), 22, "").img, 593, 330);
  for (const [x, i, seed] of [[222, 1, 135], [276, 0, 136]] as const) { const q = S.poster(38, 54, seed).frame(0, 0, 38, 54, hex("#6a7078")); p.blit(q, x, y(204) + (i % 2)); }
  // bench
  const seat = hex("#3f7fae");
  for (let k = 0; k < 4; k++) { const x = 351 + k * 25; p.round(x, y(272), 21, 26, 4, (a) => mul(seat, a < x + 3 ? 1.3 : a > x + 17 ? 0.75 : 1)); p.rect(x, y(300), 21, 6, mul(seat, 1.25)).rect(x, y(306), 21, 2, mul(seat, 0.6)); }
  p.rect(349, y(308), 102, 3, hex("#59606a")); for (const x of [359, 395, 437]) p.rect(x, y(311), 3, 17, hex("#4a505a"));
  p.rect(343, y(328), 116, 3, (a, b) => mul(p.get(a, b), 0.62));
  // bins, a cabinet for the fire hose and a stand with the timetable, all without words
  const bins = new Px(46, 38);
  for (const [x, c] of [[0, "#4a7ab0"], [16, "#5a9a6a"], [32, "#8a8f98"]] as const) bins.rect(x, 4, 14, 34, (a, b) => mul(hex(c), a < x + 2 ? 1.25 : a > x + 11 ? 0.68 : b < 7 ? 1.2 : 0.95)).ellipse(x + 7, 13, 4, 4, hex("#14161e")).rect(x + 3, 24, 8, 7, hex("#e8ece8"));
  put(bins, 124, 332); put(bins, 640, 332);
  const hose = new Px(26, 44).rect(0, 0, 26, 44, (x, y) => mul(hex("#c83a32"), x < 1 || y < 1 ? 1.3 : x > 24 || y > 42 ? 0.6 : 0.95)).frame(3, 12, 20, 28, hex("#8a221e")).ellipse(13, 6, 3.4, 3.4, hex("#ffb0a0")).rect(18, 24, 2, 5, hex("#f0e8d8"));
  p.blit(hose, 20, y(256));
  const times = new Px(34, 92).rect(3, 50, 2, 42, hex("#5a606a")).rect(29, 50, 2, 42, hex("#5a606a")).rect(0, 0, 34, 54, hex("#f0f0e6")).rect(0, 0, 34, 8, hex("#2f8a5e")).frame(0, 0, 34, 54, hex("#7a8088"));
  for (let v = 12; v < 50; v += 4) for (let a = 4; a < 30; a += 5) times.rect(a, v, 3, 2, hash2(a, v, 6) > 0.86 ? hex("#d8483a") : hex("#6a7078"));
  put(times, 462, 334);
  for (let i = 0; i < 90; i++) { const a = Math.floor(hash2(i, 1, 88) * W), v = y(210) + Math.floor(hash2(i, 2, 88) * 100); p.rect(a - (a % 6) + 1, v - (v % 6) + 1, 5, 5, (m, n) => mul(p.get(m, n), hash2(i, 3, 88) > 0.5 ? 1.06 : 0.9)); }
  // round columns
  for (const x of [186, 500]) {
    p.rect(x, 0, 24, y(348), (a, v) => { const u = (a - x) / 24; return mul(hex("#dfe0d6"), (0.62 + 0.5 * Math.sin(Math.min(1, u * 1.15 + 0.05) * Math.PI)) * pool(x, v + top)); });
    p.rect(x, y(300), 24, 48, (a, v) => { const u = (a - x) / 24; return mul(((a - x + v) >> 2) % 3 === 0 ? hex("#e9b93c") : hex("#2b2c34"), 0.6 + 0.5 * Math.sin(u * Math.PI)); });
    p.rect(x - 2, y(346), 28, 4, hex("#6f736c"));
  }
  return p;
}

/** Station name board: the stop is called "break". */
function board(name: string, romaji: string, prev: string, next: string): Px {
  const w = 128;
  const h = 48;
  const p = new Px(w, h);
  p.rect(0, 0, w, h, hex("#f6f5ea")).frame(0, 0, w, h, hex("#8f9690")).rect(1, h - 19, w - 2, 7, hex("#3a9a6c"));
  const jw = textWidth("s12", name, 1);
  text(p, "s12", name, Math.round((w - jw) / 2), 4, hex("#22262a"), { gap: 1, bold: true });
  text(p, "s8", romaji, w / 2, 18, hex("#4a5054"), { align: "center" });
  p.rect(w / 2 - 6, h - 19, 12, 7, hex("#e8632c"));
  text(p, "s8", prev, 5, h - 11, hex("#4a5054"));
  text(p, "s8", next, w - 5 - textWidth("s8", next), h - 11, hex("#4a5054"));
  for (const [x, d] of [[5, -1], [w - 6, 1]] as const) for (let k = 0; k < 3; k++) p.rect(x + d * (2 - k), h - 16 - k, 1, 1 + k * 2, hex("#f6f5ea"));
  return p;
}

function strap(lean: number): Px {
  const p = new Px(37, 52);
  const a = lean * 0.1;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const q = (x: number, y: number): [number, number] => [18.5 + x * c + y * s, y * c - x * s];
  p.poly([q(-2, 0), q(2, 0), q(2, 30), q(-2, 30)], (x) => (x < 18.5 + 14 * s ? hex("#d8cba8") : hex("#a99a78")));
  p.poly([q(-3.5, 0), q(3.5, 0), q(3.5, 5), q(-3.5, 5)], hex("#8f8468"));
  const [cx, cy] = q(0, 37);
  p.ellipse(cx, cy, 8.5, 8.5, (x, y) => (y < cy - 3 ? hex("#ffffff") : x > cx + 3 ? hex("#b9b4a4") : hex("#e6e1d2")));
  p.each((x, y, i) => { if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 5) p.d[i + 3] = 0; });
  p.rect(Math.round(cx) - 3, Math.round(cy) - 10, 6, 4, hex("#6f6a5c"));
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("tokyo/last-train", W, H);
  addBaked(art, await bake(car(), ["doorL", "doorR", "main"], q, { exposure: 1.3, glow: 0.42, outline: 0.42 }));

  // ── sky and city ──
  const sky = skyGradient(W, 130, ramp("#090d28", "#0e1234", "#161842", "#231f52", "#38285f", "#54336a", "#6e3f70"), { curve: 1.1 });
  const r = rng(40);
  for (let i = 0; i < 90; i++) sky.set(r.int(0, W), Math.floor(r() ** 1.5 * 70), mul(r.pick(ramp("#ffffff", "#cfd8ff", "#ffe6c8")), r.range(0.3, 0.95)));
  art.add("sky", sky, { x: 0, y: 176, trim: false });
  const disc = moon(13, ramp("#b8b4c4", "#d8d0c8", "#f2e8d0", "#fff8e4"), { seed: 4 });
  art.add("moon", disc, { trim: false }).add("moonGlow", glow(52, hex("#8f8ad0"), 0.42), { trim: false });
  const tones = { wall: hex("#2b2a63"), shade: hex("#232354"), light: hex("#4a4186"), pane: hex("#242455"), lit: ramp("#ffd58a", "#ffc070", "#bcd8ff", "#ffe6b8") };
  const far = skyline(1000, 66, { seed: 71, tones, min: 12, max: 52, wmin: 9, wmax: 26, detail: 0.35, glow: 0.42 });
  art.add("far", far.img.blit(far.lights, 0, 0), { trim: false });
  const lowTones = { wall: hex("#262758"), shade: hex("#1e2049"), light: hex("#3b3a74"), pane: hex("#1f2150"), lit: ramp("#ffc878", "#ffdca0", "#ffb860") };
  [0, 1, 2].forEach((i) => {
    const a = skyline(500, 86, { seed: 81 + i, tones: { ...tones, wall: hex("#222456"), shade: hex("#1a1c48"), light: hex("#4c4688"), pane: hex("#1a1c46") }, min: 30, max: 78, wmin: 20, wmax: 44, detail: 1, glow: 0.4 });
    const b = skyline(500, 86, { seed: 91 + i, tones: lowTones, min: 14, max: 34, wmin: 20, wmax: 40, houses: 0.75, detail: 0.8, glow: 0.26 });
    const e = new Px(500, 86);
    const glowOf = (s: typeof a) => { const p = s.img.blit(s.lights, 0, 0); e.d.set(s.lights.d); return bloom(p, e, 0.9); };
    art.add(`midA${i}`, glowOf(a), { trim: false }).add(`midB${i}`, glowOf(b), { trim: false });
  });
  [0, 1, 2, 3].forEach((i) => art.add(`nearA${i}`, downtown(201 + i * 7), { trim: false }).add(`nearB${i}`, suburb(301 + i * 7), { trim: false }));
  art.add("river", river(), { trim: false });

  // mast beside the track, smeared by speed, and the wire that dips between two of them
  const mast = new Px(26, 124);
  for (let y = 0; y < 124; y++) for (let x = 0; x < 26; x++) { const k = 1 - Math.abs(x - 12.5) / 13; mast.set(x, y, hex("#05060f"), clamp(k * 1.5, 0, 0.82)); }
  art.add("mast", mast, { trim: false });
  const wire = new Px(1100, 40);
  wire.cable(0, 2, 1100, 2, 24, hex("#05060f")).cable(0, 14, 1100, 14, 14, hex("#05060f"));
  for (let x = 60; x < 1100; x += 82) { const k = x / 1100; wire.rect(x, 2 + 96 * k * (1 - k), 1, 12 - 40 * k * (1 - k), hex("#05060f")); }
  art.add("wire", wire, { trim: false });

  // ── station ──
  art.add("platform", platform(), { x: 0, y: 176, trim: false });
  art.add("stopShort", board("やすみ", "Yasumi", "しごと", "べんきょう"), { trim: false }).add("stopLong", board("おおやすみ", "Oyasumi", "やすみ", "ゆめ"), { trim: false });
  const exit = S.lightbox("出口", { font: "s12", bg: hex("#f6c83a"), fg: hex("#20242c"), pad: 3, w: 62, h: 18 });
  exit.img.rect(1, 1, 60, 16, hex("#f6c83a")).poly([[5, 9], [11, 4], [11, 7], [16, 7], [16, 11], [11, 11], [11, 14]], hex("#20242c"));
  text(exit.img, "s12", "出口", 24, 3, hex("#20242c"), { gap: 2 });
  art.add("exit", exit.img, { trim: false });

  // ── screen above the doors ──
  const stop = (jp: string, en: string) => {
    const p = new Px(120, 14);
    text(p, "s8", "つぎは", 0, 4, hex("#8fa4d8"), { gap: 0 });
    text(p, "s12", jp, 28, 1, hex("#ffffff"), { gap: 1 });
    return text(p, "s8", en, 119, 4, hex("#b8c8f0"), { gap: 0, align: "right" });
  };
  art.add("wordFocus", stop("夜明け", "YOAKE"), { trim: false }).add("wordShort", stop("茶屋町", "CHAYAMACHI"), { trim: false }).add("wordLong", stop("星ヶ丘", "HOSHIGAOKA"), { trim: false });
  addNumerals(art, { w: 11, h: 18, t: 3, round: 4, pad: 1, paint: (_, y, o) => (o.d > 0.9 && o.side > 0.3 ? hex("#b4c8f4") : y < 9 ? hex("#ffffff") : hex("#e4edff")) }, smallWord((p) => text(p, "s10", "min", 0, 0, hex("#b8c8f0"), { gap: 1 }), 30, 14));
  art.add("left", text(new Px(26, 20), "s8", "あと", 0, 10, hex("#8fa4d8"), { gap: 0 }), { trim: false });
  // the train on the line of the screen, the shine of the glass over it and the lamp that blinks with the doors
  const small = new Px(17, 8).round(0, 0, 17, 7, 2, hex("#f4f8ff")).rect(1, 4, 15, 1, hex("#3fbf8a")).rect(2, 2, 3, 2, hex("#1c2a55")).rect(6, 2, 3, 2, hex("#1c2a55")).rect(10, 2, 3, 2, hex("#1c2a55")).rect(14, 2, 2, 2, hex("#1c2a55")).rect(3, 7, 3, 1, hex("#6a7aa8")).rect(11, 7, 3, 1, hex("#6a7aa8"));
  art.add("tram", small, { trim: false });
  const gloss = new Px(LCD.w, LCD.h);
  gloss.each((x, y) => { const u = x + y * 0.9, a = (u > 118 && u < 146 ? 0.8 : u > 151 && u < 157 ? 0.6 : 0) * (1 - y / 70) + (y < 2 ? 0.7 : 0); if (a * 0.9 > bayer4(x, y)) gloss.set(x, y, [17, 21, 34]); });
  art.add("gloss", gloss, { trim: false }).add("doorLamp", glow(9, hex("#ff4a30"), 0.95), { trim: false });
  const tag = (jp: string, en: string, c: RGB) => {
    const p = new Px(46, LCD.h).rect(0, 0, 46, LCD.h, (_, y) => mul(c, y < 1 ? 1.35 : y > LCD.h - 3 ? 0.7 : 1));
    text(p, "s12", jp, 23, 11, hex("#ffffff"), { align: "center", gap: 2, bold: true });
    text(p, "s8", en, 23, 28, hex("#ffffff"), { align: "center", gap: 1 });
    return p;
  };
  art.add("phaseFocus", tag("集中", "FOCUS", hex("#d8512f")), { trim: false }).add("phaseShort", tag("休憩", "BREAK", hex("#2f9a6c")), { trim: false }).add("phaseLong", tag("休息", "REST", hex("#3a72c8")), { trim: false });

  // ── inside ──
  [0, 1].forEach((i) => art.add(`sleeper${i}`, sleeper(i), { trim: false }).add(`reader${i}`, reader(i), { trim: false }));
  art.add("nod", sleeper(0, 1), { trim: false });
  art.add("guitar", guitarCase(), { trim: false });
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#17131f"), hex("#f0c8d8"), f)));
  art.frames("strap", [-3, -2, -1, 0, 1, 2, 3].map(strap));
  // window-shaped light from the lamps the train runs past
  const patch = new Px(190, 210);
  patch.each((x, y) => {
    const u = (x - 20 - (210 - y) * 0.16) / 118;
    const v = y / 210;
    if (u < 0 || u > 1 || v > 0.98) return;
    const edge = Math.min(1, Math.min(u, 1 - u) * 9, (1 - v) * 6, v * 9);
    if (edge * (1.05 - v * 0.55) > bayer4(x, y)) patch.set(x, y, [74, 56, 32]);
  });
  art.add("patch", patch, { trim: false });
  // soft light lying on the glass
  const glass = new Px(W, 120);
  for (const [x0, x1] of [...PANES, [340, 388], [412, 460]] as const)
    for (let y = 0; y < 120; y++) for (let x = x0; x < x1; x++) {
      const u = (((x + y * 0.55) % 150) + 150) % 150;
      const v = u < 34 ? 1 : u > 44 && u < 52 ? 0.7 : 0;
      const s = v * (0.85 - y / 170);
      if (s > bayer4(x, y) * 0.9) glass.set(x, y, [20, 22, 30]);
    }
  // the tubes of the ceiling, a rail and its straps, seen in the dark window
  for (const [x0, x1] of PANES) for (const [y, k] of [[12, 1], [13, 0.7], [31, 0.5]] as const) for (let x = x0 + 4; x < x1 - 4; x++) if ((x + 300) % 146 > 16 && k * 0.72 > bayer4(x, y)) glass.set(x, y, [34, 36, 46]);
  for (const [x0, x1] of PANES) for (let x = x0 + 20; x < x1 - 14; x += 31) { glass.rect(x, 32, 1, 9, [18, 20, 28]); for (let a = 0; a < 20; a++) glass.set(Math.round(x + Math.cos(a / 3.18) * 4), Math.round(45 + Math.sin(a / 3.18) * 4), [22, 24, 32]); }
  art.add("glass", glass, { x: 0, y: 180 });
  return art;
}
