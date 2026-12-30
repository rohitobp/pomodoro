import * as A from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { tomato } from "../lib/brand";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import * as D from "../lib/clutter";
import { type RGB, hex, mix, mul, ramp } from "../lib/color";
import { bigText, text, textWidth } from "../lib/font";
import { fbm, hash2, rng } from "../lib/noise";
import { type Paint, addNumerals, smallWord } from "../lib/numerals";
import { Px, glow } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import { cloudBank, skyGradient } from "../lib/sky";
import * as S from "../lib/street";
import { aged } from "../lib/wear";

/** A corner convenience store on a rainy night. The rooftop sign shows the timer. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 300;
const F = 420;
const EYE = 2.4;
/** Distance of the shop front: 30 art pixels per metre there. */
const Z = 14;
const px = (sx: number, z = Z) => ((sx - CX) * z) / F;
const py = (sy: number, z = Z) => EYE - ((sy - HZ) * z) / F;

export const SIGN = { x: 218, y: 168, w: 160, h: 74 };
/** The bulbs around it, from the middle of the top and clockwise. src/scenes/tokyo/konbini.ts lights them one by one. */
export const BULBS: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [], w = SIGN.w - 6, h = SIGN.h - 6, round = 2 * (w + h), n = 76;
  for (let i = 0; i < n; i++) { let d = (i / n) * round + w / 2; d %= round; out.push(d < w ? [2 + d, 2] : d < w + h ? [2 + w, 2 + d - w] : d < 2 * w + h ? [2 + w - (d - w - h), 2 + h] : [2, 2 + h - (d - 2 * w - h)]); }
  return out.map(([x, y]) => [Math.round(x), Math.round(y)] as const);
})();

const BRAND = ramp("#ef5a5f", "#f7b83e", "#2b3070");
const WARM = hex("#ffe6bd");

function fascia(w: number, h: number): S.Painted {
  const img = new Px(w, h);
  const draw = (p: Px) => {
    p.rect(0, 0, w, h, (_, y) => mul(hex("#fbf7ec"), 0.93 + 0.07 * Math.sin((y / h) * Math.PI)));
    p.rect(0, 3, w, 4, BRAND[0]).rect(0, 8, w, 3, BRAND[1]).rect(0, h - 8, w, 5, BRAND[2]);
  };
  draw(img);
  const plate = (p: Px, cx: number) => {
    p.rect(cx - 66, 1, 132, h - 2, hex("#fdfaf2"));
    // crescent moon logo
    p.ellipse(cx - 50, h / 2, 9.5, 9.5, BRAND[2]).ellipse(cx - 46, h / 2 - 3, 7.5, 7.5, hex("#fdfaf2"));
    p.rect(cx - 47, h / 2 - 6, 2, 2, BRAND[1]).rect(cx - 42, h / 2 - 1, 1, 1, BRAND[0]);
    text(p, "s8", "YORU", cx - 34, 2, BRAND[2], { scale: 2 });
    text(p, "s8", "MART", cx + 18, 2, BRAND[0], { scale: 2 });
    text(p, "s8", "ヨルマート", cx + 6, h - 13, BRAND[2], { align: "center", gap: 2 });
    // what they sell, small, at the end of the sign
    if (w > 300) { text(p, "s8", "24時間営業", w - 128, 13, BRAND[2]); text(p, "s8", "酒", w - 78, 13, BRAND[0], { bold: true }); text(p, "s8", "たばこ", w - 64, 13, BRAND[2]); text(p, "s8", "ATM", w - 32, 13, hex("#1f7f88"), { bold: true }); }
  };
  plate(img, Math.round(w * 0.37));
  const e = new Px(w, h);
  draw(e);
  plate(e, Math.round(w * 0.37));
  // panel joints
  for (let x = 54; x < w; x += 54) img.rect(x, 0, 1, h, (a, b) => mul(img.get(a, b), 0.82));
  img.rect(0, 0, w, 1, hex("#8d93a8")).rect(0, h - 1, w, 1, hex("#3a3f58"));
  return { img, emit: e };
}

function asphalt(w: number, h: number, ppm: number): { img: Px; wet: Px } {
  const img = new Px(w, h);
  const wet = new Px(w, h);
  const base = hex("#454a5c");
  img.rect(0, 0, w, h, (x, y) => mul(base, 0.8 + fbm(x / 60, y / 40, 4, 3) * 0.42 + (hash2(x, y, 4) - 0.5) * 0.2));
  const paint = hex("#d9dbe0");
  const m = (v: number) => v * ppm;
  const worn = (x: number, y: number) => (fbm(x / 9, y / 7, 3, 21) > 0.36 ? mul(paint, 0.78 + 0.22 * fbm(x / 20, y / 20, 2, 9)) : null);
  // texture row 0 is the far edge (z = 12.4), x origin at -20 m
  const zr = (z: number) => m(12.4 - z);
  const xr = (x: number) => m(x + 20);
  // crossing from the camera side to the shop: long bars parallel to the traffic
  for (let z = 4; z < 11.6; z += 1) img.rect(xr(-2.6), zr(z + 0.5), m(4.6), m(0.5), worn);
  // stop line and centre dashes
  for (let x = -20; x < 20; x += 3) if (x < -4 || x > 3.4) img.rect(xr(x), zr(7.9), m(1.6), m(0.14), worn);
  img.rect(xr(-20), zr(12.05), m(40), m(0.12), worn);
  // cracks filled with tar, a few leaves and what the rain has washed to the kerb
  for (const [x, z, n, s] of [[-13, 9.4, 60, 1], [5, 10.6, 74, 2], [-6, 6.6, 52, 3], [9, 6.2, 64, 4]] as const) { let a = xr(x), b = zr(z); for (let k = 0; k < n; k++) { img.rect(a, b, 2, 1, mul(base, 0.58)); a += 1 + Math.floor(hash2(k, s, 6) * 2); b += Math.floor(hash2(k, s, 7) * 3) - 1; } }
  for (let k = 0; k < 90; k++) img.rect(xr(-14 + hash2(k, 1, 12) * 27), zr(4 + hash2(k, 2, 12) ** 0.4 * 8.2), 3, 2, mul([hex("#a8552e"), hex("#c98a34"), hex("#7a4030")][k % 3], 0.7 + hash2(k, 3, 12) * 0.5));
  // covers and drains
  D.manhole(img, xr(-6.4), zr(9.2), m(0.5)); D.manhole(img, xr(3.3), zr(11), m(0.4));
  for (const x of [-11.6, -5.2, 3.6, 8.4]) D.grate(img, xr(x), zr(12.02), m(1), m(0.26));
  // repairs
  for (const [x, z, a, b] of [[-9, 10.6, 3.4, 1.4], [7, 7.5, 4, 1.1], [-3, 5.6, 2.4, 0.9]] as const) img.rect(xr(x), zr(z), m(a), m(b), (i, j) => mul(img.get(i, j), 0.8));
  wet.rect(0, 0, w, h, (x, y) => {
    const n = fbm(x / 78, y / 34, 4, 77);
    const v = n > 0.53 ? 1 : n > 0.48 ? 0.72 : 0.42 + (fbm(x / 12, y / 8, 2, 5) - 0.5) * 0.22;
    return [v * 255, 0, 0];
  });
  return { img, wet };
}

function paving(w: number, h: number, tactileRow?: number): { img: Px; wet: Px } {
  const img = new Px(w, h);
  const wet = new Px(w, h);
  img.rect(0, 0, w, h, (x, y) => {
    const s = 12;
    const row = Math.floor(y / s);
    const col = Math.floor((x + (row % 2) * 6) / s);
    if (y % s === 0 || (x + (row % 2) * 6) % s === 0) return hex("#3d4150");
    return mul(hex("#6d7180"), 0.82 + hash2(col, row, 8) * 0.24 + (hash2(x, y, 2) - 0.5) * 0.1);
  });
  if (tactileRow !== undefined) img.rect(0, tactileRow, w, 11, (x, y) => ((x % 4) < 2 && (y - tactileRow) % 4 < 2 ? hex("#f0c654") : hex("#c99a34")));
  wet.rect(0, 0, w, h, (x, y) => [(fbm(x / 60, y / 26, 3, 41) > 0.52 ? 0.85 : 0.4) * 255, 0, 0]);
  return { img, wet };
}

export function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.064, 0.08, 0.155];
  w.ground = [0.03, 0.032, 0.06];
  w.fog = { color: [30, 34, 66], density: 0.017, start: 13 };

  // ── ground ──
  const road = asphalt(40 * 30, Math.round(12.4 * 30), 30);
  w.floor(-20, 0, 0, 40, 12.4, { img: road.img, wet: road.wet }, { layer: "ground", noOutline: true });
  const curb = 0.15;
  const walk = paving(30 * 30, Math.round(1.6 * 30), 18);
  w.floor(-20, curb, 12.4, 22.6, 1.6, { img: walk.img.crop(0, 0, 678, 48), wet: walk.wet.crop(0, 0, 678, 48) }, { layer: "ground", noOutline: true });
  w.front(-20, curb, 12.4, 22.6, curb, { color: hex("#8a8f9c") }, { layer: "ground" });
  w.floor(5.9, curb, 12.4, 14, 0.9, { img: walk.img.crop(100, 0, 420, 27), wet: walk.wet.crop(0, 0, 420, 27) }, { layer: "ground", noOutline: true });
  w.front(5.9, curb, 12.4, 14, curb, { color: hex("#8a8f9c") }, { layer: "ground" });
  // the side street
  const lane = new Px(120, 900);
  const laneWet = new Px(120, 900);
  lane.rect(0, 0, 120, 900, (x, y) => mul(hex("#474c5e"), 0.8 + fbm(x / 20, y / 30, 3, 13) * 0.4 + (hash2(x, y) - 0.5) * 0.14));
  for (let k = 0; k < 6; k++) lane.rect(6 + k * 19, 860, 11, 36, hex("#c9ccd4"));
  // "stop", painted for those who come out of the street, so it is upside down from here
  const stop = new Px(12, 40);
  text(stop, "s12", "止まれ", 0, 0, [255, 255, 255], { vertical: true, gap: 1 });
  stop.each((x, y) => { if (stop.alpha(x, y)) lane.rect(24 + (11 - x) * 6, 846 - y * 4, 6, 4, (a, b) => (fbm(a / 8, b / 6, 2, 19) > 0.34 ? hex("#b9bdc8") : null)); });
  lane.rect(8, 850, 104, 5, hex("#c9ccd4"));
  D.manhole(lane, 60, 640, 14); D.manhole(lane, 40, 420, 12);
  for (let k = 0; k < 40; k++) lane.rect(hash2(k, 5, 3) * 118, 300 + hash2(k, 6, 3) * 560, 3, 2, mul([hex("#a8552e"), hex("#c98a34")][k % 2], 0.8));
  laneWet.rect(0, 0, 120, 900, (x, y) => [(fbm(x / 30, y / 40, 3, 31) > 0.5 ? 0.9 : 0.5) * 255, 0, 0]);
  w.floor(2.6, 0, 12.4, 3.3, 60, { img: lane, wet: laneWet }, { layer: "ground", noOutline: true });
  w.floor(2.05, curb, 14, 0.55, 58, { color: hex("#6d7180"), wet: 0.5 }, { layer: "ground" });
  w.floor(5.9, curb, 13.3, 0.7, 58, { color: hex("#6d7180"), wet: 0.5 }, { layer: "ground" });
  w.side(5.9, curb, 12.4, 60, curb, -1, { color: hex("#8a8f9c") }, { layer: "ground" });

  // ── the shop ──
  const L = px(128);
  const R = px(462);
  const top = py(252);
  const f = fascia(334, 31);
  w.paste(f, 128, 252, Z, { gain: 0.66 });
  w.area([L, top, Z - 0.02], [R - L, 0, 0], [0, -1, 0], hex("#fff3dc"), 0.75);
  w.front(L - 0.1, top + 0.3, Z - 0.05, R - L + 0.2, 0.3, { color: hex("#4a4f66") });
  w.floor(L - 0.1, top + 0.3, Z - 0.05, R - L + 0.2, 10.2, { img: S.plaster(300, 260, hex("#5a5f72"), 5) });
  const br = ramp("#4d2830", "#5e3236", "#6e3d3c", "#7d4a44");
  const wall = S.brick(334, 86, br, 4);
  const hole = (x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) wall.erase(x - 128, y - 282); };
  hole(142, 285, 316, 351);
  hole(328, 286, 396, 367);
  hole(406, 285, 448, 351);
  w.paste(wall, 128, 282, Z);
  // aluminium frames
  const al = hex("#aab2bd");
  const frame = new Px(334, 86);
  const bar = (x: number, y: number, ww: number, hh: number) => frame.rect(x - 128, y - 282, ww, hh, (a, b) => mul(al, (a + b) % 9 === 0 ? 1.1 : 0.92));
  for (const x of [142, 199, 257, 314]) bar(x, 285, 2, 66);
  bar(142, 285, 174, 2); bar(142, 349, 174, 2);
  for (const x of [328, 361, 394]) bar(x, 286, 2, 81);
  bar(328, 286, 68, 3); bar(328, 365, 68, 2); bar(328, 330, 68, 1);
  bar(406, 285, 42, 2); bar(406, 349, 42, 2); bar(406, 285, 2, 66); bar(446, 285, 2, 66);
  w.paste(frame, 128, 282, Z - 0.03);
  // stripes and posters on the glass
  const glass = new Px(334, 86);
  for (const [a, b] of [[144, 199], [201, 257], [259, 314], [408, 446]] as const) glass.rect(a - 128, 340 - 282, b - a, 2, BRAND[0]).rect(a - 128, 343 - 282, b - a, 1, BRAND[1]);
  glass.rect(330 - 128, 326 - 282, 31, 3, BRAND[2]).rect(363 - 128, 326 - 282, 31, 3, BRAND[2]);
  glass.blit(S.poster(20, 28, 31, ["新"]), 146 - 128, 288 - 282).blit(S.poster(16, 22, 34), 292 - 128, 312 - 282).blit(S.poster(18, 26, 37, ["肉"]), 424 - 128, 290 - 282).blit(S.poster(14, 18, 44), 412 - 128, 322 - 282);
  glass.blit(S.poster(15, 20, 52), 168 - 128, 289 - 282).blit(S.poster(13, 18, 57), 146 - 128, 318 - 282).blit(S.poster(16, 12, 61), 280 - 128, 288 - 282).blit(D.plate("ATM", hex("#2f6fc0"), [255, 255, 255]), 262 - 128, 288 - 282).blit(D.plate("24時間", hex("#1fa58a"), [255, 255, 255]), 333 - 128, 291 - 282).blit(D.plate("宅配", hex("#f0c83a"), hex("#3a2a20")), 298 - 128, 302 - 282);
  D.stickers(glass, 366 - 128, 292 - 282, 24, 12, 4, 8);
  w.paste({ img: glass, emit: glass }, 128, 282, Z - 0.015, { gain: 0.3 }, { noShadow: true });
  w.paste(S.neon("OPEN", hex("#ff5a4a"), { font: "s10", frame: hex("#3fd0ff"), pad: 3, core: 0.4 }), 214, 290, Z - 0.02, { gain: 1.5 });

  // interior
  const zi = Z + 0.2;
  const zb = 20.5;
  const floorTile = S.tiles(330, 190, hex("#d9d2c2"), 15);
  w.floor(L, curb, zi, R - L, zb - zi, { img: floorTile });
  w.ceil(L, py(284), zi, R - L, zb - zi, { color: hex("#e8e4d8") });
  const cooler = new S.Wall(new Px(330, 90));
  cooler.rect(0, 0, 330, 90, hex("#e6e2d6"));
  for (let k = 0; k < 9; k++) cooler.add({ img: S.shelves(33, 62, 60 + k, { drinks: k % 3 !== 1, rows: 10, back: hex("#eef4f4") }), emit: new Px(33, 62).rect(0, 0, 33, 62, [255, 255, 255]) }, 4 + k * 36, 16, { dim: 0.35 });
  cooler.rect(0, 8, 330, 5, BRAND[2]).rect(0, 13, 330, 1, BRAND[1]);
  w.front(L, py(284), zb, R - L, py(284) - curb, cooler.painted);
  w.side(L + 0.02, py(284), zi, zb, py(284) - curb, 1, { img: S.shelves(190, 82, 90, { rows: 12 }) });
  w.side(R - 0.02, py(284), zi, zb, py(284) - curb, -1, { img: S.shelves(190, 82, 91, { rows: 12 }) });
  for (const [z, x0, x1, seed] of [[16.4, -4.7, -2.6, 71], [17.6, -7.6, -2.6, 72], [18.8, -7.6, 1.2, 73]] as const) {
    const wpx = Math.round((x1 - x0) * 30);
    w.box(x0, curb + 1.45, z, x1 - x0, 1.45, 0.5, { front: { img: S.shelves(wpx, 43, seed, { rows: 11 }) }, side: { color: hex("#c9c2b0") }, top: { color: hex("#e8e2d2") } });
  }
  // counter with the till, seen through the left window
  w.box(-8.5, curb + 1.05, 15.3, 3.2, 1.05, 0.6, { front: { img: (() => { const c = S.tiles(96, 32, hex("#e9e2d0"), 16); c.rect(0, 4, 96, 3, BRAND[0]).rect(0, 8, 96, 2, BRAND[1]); return c; })() }, top: { color: hex("#8f7a5c") }, side: { color: hex("#cfc7b4") } });
  w.box(-6.2, curb + 1.45, 15.35, 0.55, 0.4, 0.3, { front: { color: hex("#2c3040") }, top: { color: hex("#4a5066") } });
  w.paste(D.hotCase(), 170, 311, 15.2, { gain: 0.9 });
  w.paste(D.clerk(hex("#f4efe4"), BRAND[0], hex("#2a1c24"), { cap: BRAND[2] }), 214, 306, 15.75);
  w.paste(D.clerk(hex("#5a7a5a"), hex("#4a684a"), hex("#4a2c22"), { long: true }), 282, 312, 16.1);
  w.paste(A.walker({ coat: hex("#c8783a"), trousers: hex("#33405e"), bag: hex("#e8e0d0") }, 1), 330, 285, 15.6);
  // magazine rack by the right window
  w.paste(S.shelves(40, 34, 95, { rows: 11 }), 408, 332, Z + 0.35);
  for (const z of [15.2, 17, 18.8]) {
    w.front(L + 0.6, py(284) - 0.01, z, R - L - 1.2, 0.03, { color: [255, 255, 255], emit: 1 });
    w.area([L + 0.6, py(284) - 0.05, z], [R - L - 1.2, 0, 0], [0, 0, 0.35], WARM, 1.9);
  }

  // right-hand side of the shop, running down the side street
  const sideWall = new S.Wall(S.brick(300, 116, br, 6));
  sideWall.add(f.img.w > 300 ? { img: f.img.crop(0, 0, 300, 31), emit: f.emit!.crop(0, 0, 300, 31) } : f, 0, 0);
  for (const x of [16, 92, 168]) sideWall.add({ img: S.shelves(58, 50, x, { rows: 12 }), emit: new Px(58, 50).rect(0, 0, 58, 50, [255, 255, 255]) }, x, 42, { dim: 0.85 }).rect(x, 42, 58, 2, al).rect(x, 91, 58, 2, al).rect(x + 28, 42, 2, 50, al);
  w.side(R, top, Z, Z + 10, top - curb, 1, { ...sideWall.painted, gain: 0.95 });
  w.area([R + 0.03, top - 1.2, Z + 0.6], [0, 0, 7.6], [0, -1.6, 0], WARM, 0.4);

  // ── rooftop sign (the timer) ──
  const zs = Z + 0.6;
  const sg = new Px(SIGN.w, SIGN.h);
  const se = new Px(SIGN.w, SIGN.h);
  const face = (p: Px) => {
    p.rect(4, 4, SIGN.w - 8, SIGN.h - 8, hex("#fbf8ef"));
    p.rect(4, 4, SIGN.w - 8, 3, BRAND[0]).rect(4, 8, SIGN.w - 8, 2, BRAND[1]);
    p.rect(4, SIGN.h - 20, SIGN.w - 8, 16, BRAND[0]);
  };
  sg.rect(0, 0, SIGN.w, SIGN.h, hex("#2a2f44")).frame(0, 0, SIGN.w, SIGN.h, hex("#6a7088")).frame(2, 2, SIGN.w - 4, SIGN.h - 4, hex("#161a2a"));
  face(sg);
  face(se);
  for (const [x, y] of BULBS) sg.rect(x, y, 2, 2, hex("#6a5648")).set(x, y, hex("#a08a72"));
  for (const [x, y] of [[0, 0], [SIGN.w - 3, 0], [0, SIGN.h - 3], [SIGN.w - 3, SIGN.h - 3]] as const) sg.rect(x, y, 3, 3, hex("#8a92aa")).set(x + 1, y + 1, hex("#2a2f44"));
  w.paste({ img: sg, emit: se }, SIGN.x, SIGN.y, zs, { group: "sign", gain: 0.66 }, {});
  const sx0 = px(SIGN.x, zs);
  const sx1 = px(SIGN.x + SIGN.w, zs);
  const sy0 = py(SIGN.y, zs);
  const sy1 = py(SIGN.y + SIGN.h, zs);
  w.area([sx0, sy0, zs - 0.05], [sx1 - sx0, 0, 0], [0, sy1 - sy0, 0], hex("#fff6e4"), 0.62, "sign");
  w.side(sx0, sy0, zs, zs + 0.6, sy0 - sy1, -1, { color: hex("#3a4058") });
  w.side(sx1, sy0, zs, zs + 0.6, sy0 - sy1, 1, { color: hex("#3a4058") });
  for (const x of [SIGN.x + 26, SIGN.x + SIGN.w - 30]) w.box(px(x, zs), sy1, zs + 0.2, 0.18, sy1 - top - 0.2, 0.18, { front: { color: hex("#4a5066") } });
  // three lamps lean over the sign, and a ladder goes up to it
  for (const x of [28, 80, 132]) {
    const arm = new Px(17, 15);
    // a bent pipe and a bell of dark enamel with light only under it
    arm.path([[2, 14], [2, 4], [4, 1], [8, 1], [10, 3]], hex("#262b3d"));
    for (const [y, a, n] of [[3, 9, 3], [4, 8, 5], [5, 7, 7], [6, 6, 9]] as const) arm.rect(a, y, n, 1, (X) => mul(hex("#2a4a48"), X === a ? 1.5 : X > a + n * 0.6 ? 0.6 : 1));
    arm.rect(7, 7, 7, 1, hex("#fff4d6"));
    const bulb = new Px(17, 15).rect(7, 7, 7, 1, [255, 255, 255]);
    w.paste({ img: arm, emit: bulb }, SIGN.x + x - 10, SIGN.y - 14, zs - 0.12, { group: "sign", gain: 1.6 });
    w.bulb(px(SIGN.x + x, zs), py(SIGN.y - 4, zs), zs - 0.2, 0.04, WARM, 0.08, "sign");
  }
  const steps = new Px(9, 70);
  for (const x of [0, 7]) steps.rect(x, 0, 2, 70, (a) => mul(hex("#8a92aa"), a === x ? 1.1 : 0.6));
  for (let y = 4; y < 70; y += 6) steps.rect(2, y, 5, 1, hex("#a2aac0"));
  w.paste(steps, SIGN.x - 11, 182, zs + 0.25);
  // roof clutter
  w.paste(S.acUnit(26, 18), 150, 226, Z + 1.4);
  w.paste(S.acUnit(26, 18), 178, 226, Z + 1.4);
  w.box(px(400, Z + 3), py(212, Z + 3), Z + 3, 1.5, 1.3, 1.2, { front: { img: S.plaster(38, 34, hex("#6b7288"), 9) } });
  w.paste(D.aerial(62), 424, 190, Z + 1).paste(D.dish(18), 440, 232, Z + 0.7).paste(D.parapet(334, hex("#7a8098")), 128, 241, Z + 0.3);
  for (const [x, h] of [[136, 20], [394, 26], [408, 17]] as const) w.paste(new Px(9, h).rect(1, 4, 7, h - 4, (a) => mul(hex("#a8aebb"), a < 3 ? 1.2 : a > 6 ? 0.6 : 0.9)).rect(0, 0, 9, 5, (_, y) => mul(hex("#a8aebb"), 1.1 - y * 0.12)), x, 250 - h, Z + 0.9);
  // lamps under the canopy, and the street lamp on our side of the road
  w.area([L, top - 1.05, 13.1], [R - L, 0, 0], [0, 0, 0.5], WARM, 1.5);
  w.area([-9, 5.4, 9.6], [19, 0, 0], [0, 0.7, 0.7], hex("#dfe6ff"), 0.34, "static", true);
  // what stands and hangs outside the shop
  const stand = (p: Px, sx: number, z: number, y = curb) => w.paste(p, sx, Math.round(HZ + ((EYE - y) * F) / z) - p.h, z);
  stand(D.iceChest(), 158, 13.62); stand(D.umbrellas(3), 306, 13.7); stand(D.flag("おにぎり", BRAND[0], [255, 255, 255]), 128, 13.4); stand(D.flag("からあげ", hex("#f0b030"), hex("#7a2018"), 3), 446, 13.35);
  stand(D.bicycle(hex("#3f8a8a")), 238, 12.95); stand(D.bicycle(hex("#c8553a"), { seat: hex("#2a2028") }), 262, 13.15);
  stand(D.postbox(), 134, 12.95); stand(D.cone(), 466, 12.75); stand(D.trash(2, 6), 560, 12.7);
  // a mat, and the yellow board that says that the floor is wet
  w.floor(px(330, 13.6), curb + 0.012, 13.2, 2.05, 0.62, { img: new Px(62, 14).rect(0, 0, 62, 14, (x, y) => (x < 2 || y < 2 || x > 59 || y > 11 ? hex("#2a3050") : mul(hex("#3f4a86"), 0.86 + hash2(x, y, 6) * 0.24))) }, { layer: "ground", noOutline: true });
  const wetSign = new Px(11, 17).poly([[2, 0], [9, 0], [11, 17], [0, 17]], (x) => mul(hex("#f2c22e"), x < 3 ? 1.12 : x > 8 ? 0.72 : 1)).poly([[5.5, 3], [9, 9], [2, 9]], hex("#2a2028")).rect(5, 5, 1, 2, hex("#f2c22e")).rect(3, 11, 5, 1, hex("#2a2028")).rect(3, 13, 4, 1, hex("#2a2028"));
  stand(wetSign, 384, 13.35);
  // cards that hang inside the windows, and the names of the shelves at the back
  const cards = new Px(300, 9), cr = rng(951);
  for (let x = 0; x < 296; x += cr.int(8, 12)) { if (x > 172 && x < 190) continue; const c = cr.pick([BRAND[0], BRAND[1], hex("#f6f0e0"), hex("#1fa58a")]); cards.rect(x + 3, 0, 1, 2, hex("#d8d4c8")).rect(x, 2, 7, 6, c).rect(x + 1, 4, 5, 1, mul(c, 0.62)).rect(x + 1, 6, 3, 1, mul(c, 0.62)); }
  w.paste({ img: cards, emit: cards }, 146, 286, Z + 0.5, { gain: 0.42 }, { noShadow: true });
  for (const [x, s, c] of [[178, "お弁当", BRAND[0]], [252, "飲み物", hex("#2f6fb8")], [352, "パン", hex("#c8862a")], [414, "アイス", hex("#1fa58a")]] as const) { const t = D.plate(s, c, [255, 255, 255], { pad: 1 }); w.paste({ img: t, emit: t }, x, 300, 19.6, { gain: 0.5 }); }

  // ── behind the shop ──
  const paper = (sx: number, sy: number, z: number, p: S.Painted, gain = 0.9) => w.paste(aged(p, sx + 900, hex("#6a7088"), { things: 7, wires: 4, small: z > 28, dirt: 0.8 }), sx, sy, z, { gain });
  paper(16, 92, 25, D.block(150, 210, hex("#6a7190"), 5, { lit: 0.4, wash: 0.2 }), 0.7);
  w.side(px(166, 25), py(92, 25), 25, 33, py(92, 25), 1, { color: hex("#4a5070") });
  paper(156, 132, 31, D.block(128, 170, hex("#7d6472"), 17, { balcony: 0.6, lit: 0.45, wash: 0.25 }), 0.75);
  paper(276, 104, 36, D.block(116, 190, hex("#5d6a86"), 23, { lit: 0.45, col: 23, floor: 25, wash: 0.2 }), 0.75);
  paper(384, 150, 27, D.block(76, 140, hex("#746a80"), 29, { skin: "brick", lit: 0.5, col: 24, floor: 27, wash: 0.2 }), 0.75);
  // water tank and railings on the roofs
  w.paste(D.tank(38, 42), 296, 62, 36.5).paste(D.parapet(116, hex("#6a7490")), 276, 94, 35.9).paste(D.parapet(128, hex("#8a7480")), 156, 122, 30.9).paste(D.aerial(34), 176, 92, 31.4).paste(D.tank(28, 32), 214, 92, 31.6).paste(D.dish(14), 250, 112, 31.2).paste(D.aerial(28), 372, 78, 36.4).paste(D.parapet(76, hex("#6a5a6a")), 384, 141, 26.95).paste(D.aerial(24), 436, 118, 27.4);

  // ── side street: left row beyond the shop, right row ──
  const row = (seed: number, base: RGB, len: number, h: number) => aged(D.block(len, h, base, seed, { lit: 0.55, wash: 0.2 }), seed + 920, base, { things: 16, wires: 8, small: len > 480 });
  w.side(2.05, 9.4, 24, 38, 9.4, 1, { ...row(31, hex("#66708e"), 340, 240), gain: 0.8 });
  w.side(2.05, 13, 38, 60, 13, 1, { ...row(37, hex("#75697f"), 480, 300), gain: 0.8 });
  w.front(-1, 13, 38, 3.05, 13, { ...S.facade(36, 150, hex("#75697f"), 38, { col: 18 }), gain: 0.6 });
  const rx = 6.6;
  w.side(rx, 10.5, 13, 24, 10.5, -1, { ...row(41, hex("#7b6f86"), 330, 300), gain: 0.85 });
  w.side(rx, 14, 24, 44, 14, -1, { ...row(43, hex("#5f6c8c"), 520, 330), gain: 0.85 });
  w.side(rx, 9, 44, 62, 9, -1, { ...row(47, hex("#7d6a72"), 420, 220), gain: 0.85 });
  w.front(-3, 17, 62, 13, 17, { ...S.facade(90, 130, hex("#596488"), 53, { col: 15, floor: 16, litChance: 0.6 }), gain: 0.7 });

  // hanging signs face the camera, so their letters stay crisp
  const sign = (sx: number, sy: number, z: number, p: S.Painted, color: RGB, power: number, group?: string, gain = 1.25) => {
    w.paste(p, sx, sy, z, { gain, group });
    const k = z / F;
    w.area([px(sx, z), py(sy, z), z - 0.04], [p.img.w * k, 0, 0], [0, -p.img.h * k, 0], color, power, group ?? "static", true);
  };
  const onLeft = (z: number) => Math.round(CX + (F * 2.07) / z) + 1;
  const onRight = (z: number, p: S.Painted) => Math.round(CX + (F * 6.58) / z) - p.img.w - 1;
  const hang = (z: number, sy: number, p: S.Painted, color: RGB, power: number, side: "l" | "r", group?: string) => sign(side === "l" ? onLeft(z) : onRight(z, p), sy, z, p, color, power, group);
  sign(388, 158, 26.8, S.neon("カラオケ", hex("#ff4f9a"), { font: "s12", frame: hex("#46dff0"), gap: 1, pad: 5 }), hex("#ff4f9a"), 1.5, "neonA");
  hang(24.6, 186, S.neon("ホテル", hex("#6fc6ff"), { font: "s10", vertical: true }), hex("#6fc6ff"), 1.2, "l");
  hang(33, 226, S.lightbox("麻雀", { font: "s8", vertical: true, bg: hex("#e84a52"), fg: hex("#fff0d8") }), hex("#ff6a5a"), 1.1, "l");
  hang(14, 150, S.neon("居酒屋", hex("#b36bff"), { vertical: true, font: "s12", scale: 1, gap: 3, pad: 5, frame: hex("#8a5cff") }), hex("#a55cff"), 1.9, "r", "neonB");
  hang(16.4, 226, S.lightbox("焼肉", { vertical: true, font: "s12", bg: hex("#f0483c"), fg: hex("#ffe9c0") }), hex("#ff5a44"), 1.1, "r");
  hang(19.5, 166, S.neon("寿司", hex("#ffd34a"), { vertical: true, font: "s12" }), hex("#ffd34a"), 1.2, "r");
  hang(23, 232, S.lightbox("占い", { vertical: true, font: "s10", bg: hex("#7a3fd0"), fg: hex("#ffe6ff") }), hex("#a86bff"), 1.1, "r");
  hang(28, 184, S.neon("ラーメン", hex("#ff7a5a"), { font: "s8", vertical: true }), hex("#ff7a5a"), 1.3, "r");
  hang(36, 226, S.lightbox("酒", { font: "s10", bg: hex("#f6e2b0"), fg: hex("#a02a20") }), hex("#ffe0a0"), 1.2, "r");
  hang(46, 214, S.neon("夢", hex("#6ff0d8"), { font: "s8" }), hex("#6ff0d8"), 1.4, "r");
  // big orange ramen sign on the left building
  sign(84, 118, 24.8, S.neon("拉麺", hex("#ff9a3c"), { vertical: true, font: "s12", scale: 2, pad: 5, frame: hex("#ff7a2c") }), hex("#ff8f35"), 1.2, "neonC");
  hang(18.5, 262, S.lightbox("薬", { font: "s12", bg: hex("#e8f6ee"), fg: hex("#1f8a5a") }), hex("#c8ffe0"), 0.9, "l");
  hang(21, 132, S.lightbox("カラオケ", { vertical: true, font: "s12", bg: hex("#2a4ad0"), fg: hex("#fff4d0") }), hex("#6a8aff"), 1.1, "r");
  hang(31, 150, S.lightbox("まんが", { vertical: true, font: "s10", bg: hex("#f0a8c8"), fg: hex("#5a1a4a") }), hex("#ffa8d0"), 1.1, "r");
  hang(41, 170, S.neon("バー", hex("#6ff0d8"), { font: "s8", vertical: true }), hex("#6ff0d8"), 1.3, "l");
  for (const [z, y] of [[17, 292], [21, 294], [26, 296], [32, 297]] as const) { const h = Math.round(250 / z), l = S.lantern(Math.round(h * 0.75), h, hex("#f2603a")); w.paste(l, Math.round(CX + (F * 6.35) / z) - l.img.w, y, z, { group: "lantern", gain: 1.2 }); w.bulb(6.1, py(y + h / 2, z), z - 0.3, 0.12, hex("#ff8a4a"), 0.6, "lantern"); }
  sign(160, 140, 30.6, S.neon("旅館", hex("#7affc8"), { vertical: true, font: "s12" }), hex("#7affc8"), 1.1);
  sign(300, 116, 35.8, S.neon("バー", hex("#ff5a70"), { vertical: true, font: "s12" }), hex("#ff5a70"), 1.3);

  // ── right corner: a small izakaya ──
  const zr = 13;
  const bx = px(613, zr);
  const block = new S.Wall(new Px(190, 330));
  block.add(aged(D.block(190, 330, hex("#7c6f86"), 61, { floor: 38, col: 44, top: 9, balcony: 0.42, lit: 0.5, wash: 0.25 }), 941, hex("#7c6f86"), { things: 11, wires: 4, to: 226 }), 0, 0);
  w.paste({ img: block.img.crop(0, 0, 190, 312), emit: block.emit.crop(0, 0, 190, 312) }, 613, 60, zr, { gain: 0.8 });
  sign(620, 104, zr - 0.3, S.lightbox("喫茶", { vertical: true, font: "s12", scale: 2, pad: 4, bg: hex("#1f7f88"), fg: hex("#ffeec4") }), hex("#5fd8d8"), 0.8, undefined, 0.7);
  // ground floor front
  const izu = new S.Wall(S.plaster(190, 79, hex("#4a2f2a"), 63));
  for (let x = 0; x < 190; x += 6) izu.rect(x, 0, 1, 79, hex("#2f1c1a"));
  izu.add(S.windowPane(52, 34, { lit: hex("#ffc166"), kind: "shoji", frame: hex("#3a2018") }), 12, 26);
  izu.add(S.windowPane(26, 52, { lit: hex("#ffb858"), kind: "shoji", frame: hex("#3a2018") }), 70, 28).add(S.windowPane(26, 52, { lit: hex("#ffb858"), kind: "shoji", frame: hex("#3a2018") }), 96, 28);
  izu.add(S.windowPane(44, 34, { lit: hex("#ffc166"), kind: "shoji", frame: hex("#3a2018") }), 132, 26);
  // the dishes of the day on strips of paper, and bottles on the sill
  for (const [x0, n] of [[14, 7], [134, 6]] as const) for (let k = 0; k < n; k++) { const x = x0 + k * 7, c = k % 3 === 1 ? hex("#f2d27a") : hex("#f4ecd8"); izu.rect(x, 20, 5, 13, (a, b) => mul(c, a === x + 4 || b === 32 ? 0.78 : 1)); for (let j = 22; j < 31; j += 2) izu.rect(x + 1 + ((k + j) % 2), j, 2, 1, hex("#6a2a20")); }
  izu.add(D.bottleRow(48, 9, 33), 14, 50);
  w.paste(izu.painted, 613, 294, zr - 0.02, { gain: 1 });
  w.paste(S.noren(56, 18, hex("#3a4f9a"), "よる鳥"), 682, 318, zr - 0.25);
  for (const [x, c, s] of [[626, hex("#f2503a"), "酒"], [664, hex("#f2503a"), "鳥"], [744, hex("#f2503a"), "飯"]] as const) {
    w.paste(S.lantern(18, 26, c, s), x, 316, zr - 0.45, { group: "lantern", gain: 1.2 });
    w.bulb(px(x + 9, zr - 0.6), py(329, zr - 0.6), zr - 0.75, 0.2, hex("#ff8a4a"), 0.9, "lantern");
  }
  w.area([bx + 0.4, py(320, zr), zr - 0.06], [5, 0, 0], [0, -1.2, 0], hex("#ffb860"), 0.42);
  const board = S.lightbox("焼き鳥 よる鳥", { font: "s12", bg: hex("#f3c878"), fg: hex("#5a1a10"), edge: hex("#7a4a28"), w: 132, h: 19 });
  sign(628, 292, zr - 0.14, board, hex("#ffcf80"), 0.7, undefined, 0.66);
  // ── left corner: vending machines in front of a shutter ──
  const zl = 13.7;
  const left = new S.Wall(new Px(125, 330));
  left.add(aged(D.block(125, 330, hex("#6a7292"), 81, { floor: 40, col: 40, top: 12, balcony: 0.35, lit: 0.45, wash: 0.25 }), 942, hex("#6a7292"), { things: 8, wires: 3, to: 240 }), 0, 0);
  left.add(S.shutter(96, 74, hex("#7d8798")), 8, 252);
  w.paste({ img: left.img.crop(0, 0, 125, 329), emit: left.emit.crop(0, 0, 125, 329) }, -4, 40, zl, { gain: 0.75 });
  w.side(px(121, zl), py(40, zl), zl, zl + 8, py(40, zl) - curb, 1, { ...D.block(230, 300, hex("#5a6280"), 83, { lit: 0.35, col: 32, floor: 36, wash: 0.2 }), gain: 0.7 });
  w.paste(D.directory(["3F 占い", "2F バー", "B1 酒"], 12, 40), 84, 246, zl - 0.2, { gain: 0.8 });
  sign(88, 96, zl - 0.3, S.neon("拉麺", hex("#ff9a3c"), { vertical: true, font: "s12", scale: 2, pad: 5, frame: hex("#ff7a2c") }), hex("#ff8f35"), 0.9, "neonC");
  [[18, "#c93a30", "ドリンク", 3], [54, "#2c6c9c", "つめたい", 8], [90, "#e9e5da", "コーヒー", 12]].forEach(([x, c, s, seed]) => {
    const v = S.vending(34, 66, hex(c as string), seed as number, s as string);
    w.paste(v, x as number, 304, zl - 0.75, { gain: 0.95 });
    const k = (zl - 0.75) / F;
    w.box(px(x as number, zl - 0.75), py(304, zl - 0.75), zl - 0.74, 34 * k, 66 * k, 0.7, { side: { color: mul(hex(c as string), 0.7) }, top: { color: mul(hex(c as string), 0.8) } });
    w.area([px((x as number) + 3, zl - 0.75), py(318, zl - 0.75), zl - 0.8], [28 * k, 0, 0], [0, -28 * k, 0], hex("#eaf6ff"), 0.75, x === 54 ? "vend" : "static");
  });

  // what people leave in the side street
  const kerb = (p: Px, x: number, z: number) => w.paste(p, Math.round(CX + (F * x) / z), Math.round(HZ + ((EYE - curb) * F) / z) - p.h, z);
  kerb(D.planter(20, 5, hex("#e86a7a")), 2.12, 15.4); kerb(D.crates(1, hex("#c8a03a"), 7), 2.14, 17.6); kerb(D.menuBoard("酒", 5, 14, 22), 2.16, 20.5); kerb(D.planter(16, 9), 2.16, 24); kerb(D.trash(1, 11), 2.14, 29);
  kerb(D.planter(18, 12, hex("#f0b84a")), 5.92, 17.2); kerb(D.menuBoard("肉", 8, 15, 24), 5.96, 19.4); kerb(D.crates(1, hex("#3a6ab0"), 14), 5.94, 22.4); kerb(D.planter(16, 17), 5.98, 27);

  // ── street furniture ──
  // traffic light: red while focusing, green on a break
  const zt = 11.9;
  const tx = px(112, zt);
  w.pole(tx, zt, 0.08, curb, 5.3, { color: hex("#5a6078") });
  w.front(tx, 5.2, zt, 1.7, 0.08, { color: hex("#5a6078") });
  const bxz = zt - 0.1;
  const head = new Px(46, 17);
  head.round(0, 0, 46, 17, 4, hex("#20242f")).frame(3, 0, 40, 1, hex("#5a6078"));
  for (const cx of [8.5, 23, 37.5]) head.ellipse(cx, 9, 5.4, 5.4, hex("#0e1016"));
  w.paste(head, 136, 184, bxz);
  const lamp = (cx: number, c: RGB, group: string) => {
    const p = new Px(11, 11).ellipse(5.5, 5.5, 5, 5, (x, y) => mix(c, [255, 255, 255], Math.max(0, 0.5 - Math.hypot(x - 4, y - 4) / 9)));
    w.paste({ img: p, emit: p }, 136 + cx - 5.5, 187, bxz - 0.02, { group, gain: 1.5 }, { noOutline: true });
    w.bulb(px(136 + cx, bxz), py(193, bxz), bxz - 0.2, 0.16, c, 1.1, group);
  };
  lamp(8.5, hex("#2fe6a0"), "go");
  lamp(23, hex("#ffb02e"), "wait");
  lamp(37.5, hex("#ff3a34"), "stop");
  // guard rail and bollards on the kerb
  for (const x of [px(236, 12.6), px(300, 12.6)]) w.pole(x, 12.6, 0.05, curb, 0.95, { color: hex("#c8ccd6") });
  w.front(px(236, 12.6), 0.92, 12.6, px(300, 12.6) - px(236, 12.6), 0.07, { color: hex("#c8ccd6") });
  w.front(px(236, 12.6), 0.6, 12.6, px(300, 12.6) - px(236, 12.6), 0.05, { color: hex("#c8ccd6") });
  // utility pole with transformer
  const zu = 12.9;
  const ux = px(600, zu);
  w.pole(ux, zu, 0.13, 0, 11, { color: hex("#6a6876") });
  for (const y of [9.6, 8.8]) w.front(ux - 1.2, y, zu - 0.12, 2.4, 0.12, { color: hex("#585666") });
  w.paste(D.transformer(), 606, 112, zu - 0.2).paste(D.transformer(), 572, 116, zu - 0.1).paste(D.fuseBox(18, 24), 591, 262, zu - 0.2).paste(D.mirror(), 566, 226, zu - 0.2).paste(D.plate("よる町二丁目", hex("#2f5aa8"), [255, 255, 255], { vertical: true }), 594, 196, zu - 0.2);
  w.front(ux - 1.3, 5.1, zu - 0.1, 1.3, 0.07, { color: hex("#8a8c9c") });
  w.paste(new Px(22, 7).round(0, 0, 22, 6, 2, hex("#c8ccd8")).rect(2, 5, 18, 2, hex("#fff2d0")), 548, 209, zu - 0.12, { emit: 0.7 }); w.bulb(px(558, zu), 4.9, zu - 0.2, 0.12, hex("#ffe8c0"), 2.6);
  w.front(ux - 0.2, 3.3, zu - 0.15, 0.4, 0.9, { img: S.poster(12, 27, 71) });
  // the corner of the grilled chicken place
  const by = (p: Px, sx: number, z: number) => w.paste(p, sx, Math.round(HZ + ((EYE - curb) * F) / z) - p.h, z);
  by(D.crates(2, hex("#c8382e"), 4), 616, 12.85); by(D.crates(1, hex("#3a6ab0"), 9), 640, 12.8); by(D.menuBoard("本日", 3), 738, 12.7); by(D.scooter(hex("#d8d4c8"), hex("#d23a2e")), 756, 12.62); by(D.flag("やきとり", hex("#a82a24"), hex("#ffe8c0"), 2), 780, 12.9);
  w.paste(D.gasMeter(), 662, 356, zr - 0.05).paste(D.plate("営業中", hex("#8a5a34"), hex("#fff0d0"), { vertical: true }), 668, 322, zr - 0.06);
  // bins and a sandwich board by the door
  w.box(px(402, Z - 0.6), curb + 0.95, Z - 0.6, 0.62, 0.95, 0.5, { front: { img: (() => { const p = new Px(19, 29); p.rect(0, 0, 19, 29, hex("#3f6fae")).rect(3, 4, 13, 5, hex("#14203a")).rect(5, 14, 9, 8, hex("#dfe8f2")); return p; })() }, top: { color: hex("#5a88c4") } });
  w.box(px(424, Z - 0.6), curb + 0.95, Z - 0.6, 0.62, 0.95, 0.5, { front: { img: (() => { const p = new Px(19, 29); p.rect(0, 0, 19, 29, hex("#c8503c")).rect(3, 4, 13, 5, hex("#3a1410")).rect(5, 14, 9, 8, hex("#f6e8dc")); return p; })() }, top: { color: hex("#e06a54") } });
  return w;
}

/** Far skyline with a lattice radio tower, softened by rain haze. */
function skyline(): { img: Px; beacons: Px } {
  const img = new Px(W, 330);
  const beacons = new Px(W, 330);
  const r = rng(77);
  const back = ramp("#232a52", "#262d58", "#2a3160");
  const front = ramp("#1a2042", "#1c2247", "#20264e");
  const put = (x: number, w: number, h: number, c: RGB, p: number, seed: number) => {
    const t = S.tower(w, h, c, seed, { p, sx: r.pick([3, 4]), sy: r.pick([4, 5]), warm: ramp("#c79a62", "#a98a6a", "#7f93bd", "#d8b070") });
    img.blit(t.img, x, 330 - h);
    if (r.chance(0.5)) { const a = r.int(6, 16); img.rect(x + (w >> 1), 330 - h - a, 1, a, c); beacons.rect(x + (w >> 1), 330 - h - a - 1, 2, 2, hex("#ff4a4a")); }
    else img.rect(x + 3, 330 - h - 4, r.int(5, w - 6), 4, mul(c, 0.9));
  };
  for (let x = -10; x < W; ) { const w = r.int(26, 52); put(x, w, r.int(120, 230), r.pick(back), 0.26, x + 900); x += w - r.int(0, 8); }
  // radio tower
  const tx = 446;
  const red = hex("#b8433f");
  for (let y = 22; y < 330; y++) {
    const k = (y - 22) / 308;
    const half = 1 + Math.pow(k, 1.9) * 34;
    const c = Math.floor(y / 22) % 2 ? red : hex("#a99ab0");
    img.rect(Math.round(tx - half), y, 2, 1, c).rect(Math.round(tx + half) - 1, y, 2, 1, c);
    if (y > 50) { const z = (y % 14) / 14; img.set(Math.round(tx - half + 2 * half * z), y, mul(c, 0.75)); img.set(Math.round(tx + half - 2 * half * z), y, mul(c, 0.75)); if (y % 14 === 0) img.rect(Math.round(tx - half), y, Math.round(half * 2), 1, mul(c, 0.8)); }
  }
  img.rect(tx, 6, 1, 18, red).rect(tx - 9, 126, 19, 6, hex("#c9b9c4")).rect(tx - 9, 128, 19, 2, hex("#ffd98a"));
  beacons.rect(tx - 1, 4, 3, 3, hex("#ff4a4a"));
  for (let x = -20; x < W; ) { const w = r.int(30, 64); if (x > 390 && x < 500) { x += 60; continue; } put(x, w, r.int(90, 180), r.pick(front), 0.34, x + 300); x += w + r.int(-6, 6); }
  // haze rising from the street
  img.map((c, x, y) => mix(c, hex("#3a3668"), Math.max(0, (y - 90) / 330) * 0.75));
  return { img, beacons };
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("tokyo/konbini", W, H);
  const b = await bake(world(), ["ground", "main"], q, { exposure: 1.5, glow: 1.15 });
  addBaked(art, b);

  art.add("sky", skyGradient(W, 330, ramp("#0c1030", "#10153a", "#151a44", "#1c2050", "#26275c", "#332f68", "#433a74")), { trim: false });
  art.add("cloudsFar", cloudBank(900, 150, ramp("#141a40", "#1b2350", "#243062", "#2f3c74"), { seed: 5, cover: 0.56, sx: 150, sy: 30, ly: 3, lx: 0 }), { trim: false });
  art.add("cloudsNear", cloudBank(1000, 130, ramp("#101434", "#171d44", "#1f2856", "#33396f", "#4a4482"), { seed: 19, cover: 0.5, sx: 200, sy: 26, ly: 4, lx: 0 }), { trim: false });
  const city = skyline();
  art.add("city", city.img).add("beacons", city.beacons);

  // cables between the poles, in front of everything
  const wires = new Px(W, 260);
  const line = hex("#0b0d1c");
  for (const [y0, y1, sag] of [[64, 40, 26], [66, 52, 34], [92, 70, 30]] as const) wires.cable(-10, y1, 598, y0, sag, line).cable(601, y0, 812, y1 - 14, 12, line);
  for (const [y0, y1, sag] of [[78, 58, 30], [81, 63, 38], [106, 96, 24]] as const) wires.cable(-10, y1, 598, y0, sag, line).cable(601, y0, 812, y1 - 8, 16, line);
  wires.cable(601, 110, 640, 296, 10, line);
  wires.cable(598, 92, 455, 196, 20, line).cable(598, 66, 520, 150, 10, line).cable(598, 100, 455, 214, 26, line);
  // thinner ones across the side street
  for (const [x0, y0, x1, y1, sag] of [[470, 150, 604, 176, 12], [468, 206, 603, 196, 9], [478, 246, 592, 250, 7], [494, 128, 566, 122, 6], [482, 180, 560, 214, 8]] as const) wires.cable(x0, y0, x1, y1, sag, hex("#14172c"));
  for (const [x, y] of [[566, 64], [580, 64], [616, 64], [630, 64], [566, 90], [630, 90]] as const) wires.rect(x, y - 4, 2, 4, hex("#8a90a8"));
  art.add("wires", wires);

  // the advert: a rice ball that has just come out, and what is said about it
  const navy = hex("#2b3070"), jade = hex("#1fa58a");
  const mascot = (p: Px, y: number) => {
    const body: [number, number][] = [[20, 2], [22, 1], [24, 1], [26, 2], [41, 29], [42, 33], [40, 36], [37, 38], [9, 38], [6, 36], [4, 33], [5, 29]];
    const at = body.map(([a, b]) => [a, b + y] as const), grow = body.map(([a, b]) => [23 + (a - 23) * 1.09, y + 21 + (b - 21) * 1.08] as const);
    p.poly(grow, navy);
    p.poly(at, (a, b) => { const v = b - y, side = (a - 23) / (6 + v * 0.42), k = side > 0.62 ? 0.84 : side > 0.4 && v > 12 ? 0.92 : 1; return mul(hex(k < 1 ? "#dfe4f4" : "#fffdf4"), (k < 0.9 ? 0.94 : 1) * (0.95 + hash2(a >> 1, b >> 1, 7) * 0.07)); });
    // nori with a shine, cheeks and mouth
    p.rect(14, y + 24, 18, 14, (a, b) => (b === y + 24 ? hex("#4d6088") : (a + b) % 9 < 2 ? hex("#33436a") : hex("#1f2944"))).rect(14, y + 37, 18, 1, navy);
    p.rect(13, y + 18, 4, 2, hex("#ffb8b0")).rect(29, y + 18, 4, 2, hex("#ffb8b0")).rect(21, y + 18, 4, 1, BRAND[0]).rect(22, y + 19, 2, 1, BRAND[0]);
    return p;
  };
  const eyes = (kind: "open" | "shut" | "joy") => { const p = new Px(12, 4), c = navy; for (const x of [0, 9]) { p.rect(x, 0, 3, 4, hex("#fdfbf2")); if (kind === "open") p.rect(x, 0, 2, 3, c).set(x, 0, hex("#8a92c8")); else if (kind === "shut") p.rect(x, 2, 3, 1, c); else p.set(x, 2, c).set(x + 1, 1, c).set(x + 2, 2, c); } return p; };
  art.frames("eyes", [eyes("open"), eyes("shut"), eyes("joy")]);
  // the time left is on the price tag: how long until the next ones are ready
  const face = mascot(new Px(SIGN.w - 12, 44), 3), red = hex("#d8242f");
  text(face, "s10", "できあがりまで", 100, 3, navy, { align: "center", gap: 1, bold: true });
  const X = 53, Y = 17, WW = 94, HH = 27;
  face.round(X + 1, Y + 2, WW, HH - 1, 4, hex("#c9c2b4")).round(X, Y, WW, HH, 4, red).round(X + 1, Y + 1, WW - 2, HH - 2, 3, (x, y) => (x < X + 14 ? red : y === Y + 1 ? hex("#fff6c2") : mix(hex("#ffe05a"), hex("#ffc42e"), (y - Y) / HH)));
  text(face, "s8", "あと", X + 3, Y + 5, hex("#fff8ea"), { vertical: true, gap: 1, bold: true });
  art.add("adClock", face, { trim: false });
  // figures of a price: red, with a white edge
  const price: Paint = (_, y, o) => (o.side < -0.35 ? hex("#f4483f") : o.side > 0.35 ? hex("#b8142c") : y < 11 ? hex("#e02a34") : hex("#cc1e30"));
  addNumerals(art, { w: 12, h: 20, t: 3, round: 3, foot: true, pad: 1, paint: price, finish: (p) => p.outline(hex("#fffdf2"), true) }, smallWord((p) => text(p, "s10", "min", 0, 0, hex("#c81c30"), { bold: true, gap: 1 }), 30, 14));
  // without the time, the sign says that they are fresh
  const ad = mascot(new Px(SIGN.w - 12, 44), 3);
  ad.blit(bigText("s12", "おにぎり", navy), 50, 5);
  ad.round(52, 29, 48, 13, 3, BRAND[0]).round(104, 29, 40, 13, 3, jade);
  text(ad, "s10", "できたて", 76, 30, hex("#fff8ea"), { gap: 1, align: "center" });
  text(ad, "s10", "24h", 124, 30, hex("#fff8ea"), { gap: 1, bold: true, align: "center" });
  art.add("ad", ad, { trim: false });
  // the band of the phase, with a small picture: a tomato, a cup of tea, the moon
  const cup = new Px(14, 13).round(1, 4, 9, 8, 2, hex("#fff8ea")).rect(10, 5, 2, 1, hex("#fff8ea")).rect(12, 6, 1, 3, hex("#fff8ea")).rect(10, 9, 2, 1, hex("#fff8ea")).rect(2, 5, 7, 1, hex("#8ed8b8")).rect(3, 0, 1, 3, hex("#d8f4e4")).rect(6, 1, 1, 2, hex("#d8f4e4"));
  const moon = new Px(13, 13).ellipse(6.5, 6.5, 5.5, 5.5, hex("#fff2b8")).ellipse(9, 5, 4.6, 4.6, hex("#3f74d0")).set(10, 3, hex("#ffffff")).set(9, 8, hex("#ffffff"));
  const mark = (en: string, jp: string, c: RGB, icon: Px) => {
    const p = new Px(SIGN.w - 8, 16);
    p.rect(0, 0, p.w, 16, (_, y) => (y === 0 ? mix(c, [255, 255, 255], 0.45) : y === 15 ? mul(c, 0.7) : mul(c, 1.03 - y * 0.008)));
    for (let x = -10; x < p.w; x += 8) p.line(x, 14, x + 13, 1, (a, b) => (a < 20 || a > p.w - 21 ? mix(p.get(a, b), [255, 255, 255], 0.13) : null), 3);
    const jw = textWidth("s12", jp, 2), ew = textWidth("s12", en, 2), x = Math.round((p.w - jw - ew - 27) / 2);
    p.blit(icon, x, 8 - (icon.h >> 1));
    text(p, "s12", jp, x + 19, 2, hex("#fff8ea"), { gap: 2 });
    text(p, "s12", en, x + jw + 28, 2, hex("#fff8ea"), { gap: 2, bold: true });
    return p;
  };
  art.add("phaseFocus", mark("FOCUS", "集中", BRAND[0], tomato(12)), { trim: false }).add("phaseShort", mark("BREAK", "休憩", jade, cup), { trim: false }).add("phaseLong", mark("REST", "休息", hex("#3f74d0"), moon), { trim: false });
  art.add("bulb", glow(5, hex("#ffcf7a"), 0.75), { trim: false });

  // people under umbrellas; the shop behind them throws a warm edge
  const looks: A.Look[] = [
    { coat: hex("#8a2f48"), trousers: hex("#2b2f45"), umbrella: hex("#d8343f"), skirt: true },
    { coat: hex("#3f5a78"), trousers: hex("#23273a"), umbrella: "clear", bag: hex("#7a5236") },
    { coat: hex("#5a5148"), trousers: hex("#2a2734"), umbrella: hex("#3a7fae") },
    { coat: hex("#d0a24a"), trousers: hex("#30344c"), umbrella: "clear", hood: true },
  ];
  looks.forEach((l, i) => art.frames(`walker${i}_`, Array.from({ length: 8 }, (_, f) => A.walker(l, f).rim(1, 0, (c) => mix(c, hex("#ffd9a0"), 0.28)))));
  for (const [i, body, stripe] of [[0, "#d6a22e", "#c23a30"], [1, "#27304a", "#8fa3c8"]] as const) art.frames(`taxi${i}_`, [0, 0.42, 0.84].map((a) => A.taxi(hex(body), a, { stripe: hex(stripe), left: i === 1 })));
  // headlight beam on the wet road and the glow of the tail lamps
  const beam = new Px(150, 34);
  beam.each((x, y, i) => {
    const v = (1 - x / 150) ** 1.6 * Math.max(0, 1 - Math.abs(y - 14 - x * 0.05) / (6 + x * 0.09));
    const s = Math.floor(v * 7 + ((x + y * 2) % 4) / 4) / 7;
    if (s > 0) { beam.d.set([210 * s, 190 * s, 130 * s, 255], i); }
  });
  art.add("beam", beam, { trim: false });
  art.add("lampRed", glow(17, hex("#ff3a30"), 0.75), { trim: false }).add("lampWarm", glow(20, hex("#ffdf9a"), 0.85), { trim: false });
  art.frames("ripple", [0, 1, 2, 3].map((i) => A.ripple(i, hex("#b4ccf0"))));
  art.frames("puff", puffs(hex("#c9cfe4")));
  return art;
}
