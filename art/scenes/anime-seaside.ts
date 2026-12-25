import * as A from "../lib/actors";
import { SceneArt, addBaked, addDigits } from "../lib/atlas";
import { bake } from "../lib/bake";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { breadShelves, cloudDigits, rooftiles, stonework, sunlight } from "../lib/daylight";
import { numerals } from "../lib/digits";
import { text } from "../lib/font";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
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
      R.ellipsoid(x, y, s, s * 0.86, { c: (a, b) => mul(c, hash2(a >> 1, b >> 1, seed) > 0.72 ? 1.24 : hash2(a, b, seed + 2) > 0.8 ? 0.8 : 1), z: cr * 0.8 + 6, id });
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
  // name of the shop
  const sign = new Px(150, 23);
  sign.rect(0, 0, 150, 23, (x, y) => mul(hex("#3a6f9a"), 0.95 + hash2(x >> 3, y, 2) * 0.08)).frame(0, 0, 150, 23, hex("#fbf1dc"));
  text(sign, "s12", "うみねこ", 30, 6, CREAM, { gap: 2 });
  text(sign, "s12", "BAKERY", 92, 6, hex("#ffd884"), { gap: 1, bold: true });
  sign.line(6, 13, 12, 8, CREAM).line(12, 8, 16, 12, CREAM).line(16, 12, 20, 8, CREAM).line(20, 8, 26, 13, CREAM).line(6, 14, 12, 9, CREAM).line(20, 9, 26, 14, CREAM);
  wall.add(sign, 150, 86, { shadow: 2 });
  // shop window and door
  const wood = hex("#8a5430");
  wall.rect(136, 118, 126, 68, wood).rect(136, 118, 126, 2, mul(wood, 1.3));
  const inside = breadShelves(118, 58, 7);
  wall.img.blit(inside, 140, 122, { map: (c, x, y) => mix(mul(c, 0.92), hex("#ffcf8a"), 0.12 + 0.1 * Math.max(0, 1 - Math.hypot((x - 59) / 60, y / 30))) });
  for (const x of [178, 220]) wall.rect(x, 120, 3, 62, wood);
  for (let y = 122; y < 180; y++) for (let x = 140; x < 258; x++) { const k = (x + y * 0.8) % 74; if (k < 9 || (k > 13 && k < 16)) wall.img.set(x, y, mix(wall.img.get(x, y), hex("#e6f6ff"), 0.34)); }
  wall.emit.rect(140, 122, 118, 58, hex("#ffffff"));
  wall.rect(272, 112, 40, 82, wood).rect(276, 116, 32, 56, (x, y) => mix(hex("#6a4a34"), hex("#ffd79a"), 0.32 + 0.3 * (1 - (y - 116) / 56) + ((x + y) % 31 < 4 ? 0.25 : 0))).rect(276, 176, 32, 14, mul(wood, 0.86)).rect(303, 150, 3, 12, hex("#e8c46a"));
  const open = new Px(22, 13).rect(0, 0, 22, 13, CREAM).frame(0, 0, 22, 13, wood);
  text(open, "s8", "営業", 11, 3, RED, { align: "center", gap: 1 });
  wall.add(open, 281, 128);
  // letterbox, lamp and meter
  wall.rect(116, 132, 12, 16, RED).rect(118, 136, 8, 2, hex("#5a1418"));
  return wall.painted;
}

function awningCloth(w: number, h: number, stripe: number, scallop: boolean): Px {
  const p = new Px(w, h);
  return p.rect(0, 0, w, h, (x, y) => {
    const k = Math.floor(x / stripe);
    if (scallop && y > h * 0.45 && Math.hypot((x % stripe) - stripe / 2 + 0.5, (y - h * 0.45) * (stripe / h)) > stripe / 2) return null;
    return mul(k % 2 ? CREAM : RED, 0.96 + (scallop ? 0 : 0.06 * Math.sin((x / stripe) * Math.PI)));
  });
}

function asphalt(w: number, h: number, seed: number): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => mul(hex("#bdb6ad"), 0.94 + (fbm(x / 40, y / 40, 3, seed) - 0.5) * 0.26 + (hash2(x, y, seed) - 0.5) * 0.1));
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
  w.side(x1, top, Z, 17.4, top + 2, 1, { img: (() => { const s = new S.Wall(S.plaster(170, 210, CREAM, 15, { stain: 0.5 })); s.rect(0, 0, 170, 6, hex("#e9d5b0")).rect(0, 78, 170, 4, hex("#ead7b4")); for (const x of [30, 100]) s.rect(x, 22, 30, 44, hex("#fffaf0")).rect(x + 2, 24, 26, 40, hex("#5f9ec6")).rect(x + 14, 24, 2, 40, hex("#fffaf0")); s.add(S.acUnit(30, 22, hex("#d8dcd8")), 60, 118, { shadow: 3 }).add(S.poster(24, 34, 12, ["海"]), 110, 112); return s.img; })() });
  w.floor(-13, top, Z, x1 + 13, 5.4, { color: hex("#d8c39c") });
  w.box(-12, top + 0.5, Z + 1, 2.4, 0.5, 2, { front: { color: hex("#d8c39c") } });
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

  // ── right-hand side: a low wall with a rail, gardens and roofs further down ──
  const wallTone = ramp("#b8ac98", "#c8bda8", "#d6cbb6");
  const wx = 3.45;
  const rail = hex("#f2f4f4");
  // flat by the shop, then it follows the slope of the street
  for (const [z0, y0, z1, y1, seed] of [[2.4, 0, 12, 0, 5], [12, 0, 26, drop(26), 6]] as const) {
    const d = z0 - z1;
    const n = Math.round(-d * 32);
    w.quad([wx, 0.55 + y1, z1], [0, y0 - y1, d], [0, -0.75, 0], { img: stonework(n, 26, wallTone, seed, 13) });
    w.quad([wx, 0.55 + y1, z1], [0.42, 0, 0], [0, y0 - y1, d], { color: hex("#ded3bf") });
    for (const y of [1.25, 0.92]) w.quad([wx + 0.19, y + y1, z1], [0, y0 - y1, d], [0, -0.055, 0], { color: rail });
  }
  for (let z = 3.4; z < 26; z += 1.9) { const y = z < 12 ? 0 : drop(z); w.pole(wx + 0.21, z, 0.035, y + 0.5, y + 1.25, { color: rail }); }
  // a gate pillar with a cap, warm enough for a cat
  w.box(px(516, 9.4), 1.42, 9.4, 0.86, 1.8, 0.8, { front: { img: stonework(39, 82, wallTone, 8, 11) }, side: { img: stonework(34, 82, wallTone, 9, 11) }, top: { color: hex("#e8dcc6") } });
  w.box(px(516, 9.4) - 0.06, 1.52, 9.34, 0.98, 0.12, 0.92, { front: { color: hex("#e8dcc6") }, side: { color: hex("#cfc3ad") }, top: { color: hex("#efe4d0") } });
  w.floor(wx + 0.4, 0.3, 2.2, 10, 9.8, { img: new Px(300, 300).rect(0, 0, 300, 300, (x, y) => mul(ramp("#4f8f3c", "#62a344", "#7ab850")[Math.floor(fbm(x / 12, y / 12, 3, 4) * 2.99)], 0.8 + hash2(x, y) * 0.4)) }, { noOutline: true });
  w.paste(hydrangea(150, 66, 11, ramp("#5f86f0", "#7f9cff", "#b07af0", "#f08ac0"), 8), 566, 334, 9.3, { flat: true });
  w.paste(hydrangea(170, 78, 12, ramp("#f08ac0", "#ff9fc8", "#b07af0", "#7f9cff"), 9), 660, 338, 8.1, { flat: true });
  w.paste(hydrangea(84, 38, 13, ramp("#6f8cf0", "#a9b8ff", "#b07af0"), 5), 468, 336, 15.5, { flat: true });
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

  art.add("sky", skyGradient(W, 306, ramp("#1f5cc4", "#2668d0", "#2f78dc", "#4290e8", "#62abf0", "#8ac8f6", "#b6e0fa", "#dcf2fc"), { curve: 1.1 }), { trim: false });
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

  addDigits(art, cloudDigits(numerals(57, 12, hex("#ffffff"), { width: 36 }), ramp("#8fb0e6", "#b4cdf2", "#d6e5fa", "#eef5fe", "#ffffff", "#ffffff"), { seed: 5 }));
  const mark = (en: string, jp: string) => { const p = new Px(120, 16); for (const [d, c] of [[1, hex("#2a62b8")], [0, hex("#ffffff")]] as const) { text(p, "s12", jp, 34 + d, 1 + d, c, { align: "center", gap: 2 }); text(p, "s12", en, 82 + d, 1 + d, c, { align: "center", gap: 2, bold: true }); } return p; };
  art.add("phaseFocus", mark("FOCUS", "集中"), { trim: false }).add("phaseShort", mark("BREAK", "休憩"), { trim: false }).add("phaseLong", mark("REST", "休息"), { trim: false });
  const bit = (r: number, sd: number) => new Px(r * 2 + 3, r * 2 + 3).each(() => undefined).ellipse(r + 1.5, r + 1.5, r, r * 0.8, (x, y) => (hash2(x, y, sd) > 0.86 ? null : y > r + 2 ? hex("#d6e5fa") : hex("#ffffff")));
  art.frames("bit", [bit(6, 1), bit(4, 2), bit(3, 3), bit(2, 4)]);
  return art;
}
