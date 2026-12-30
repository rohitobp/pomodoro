import { furred, sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import * as C from "../lib/coffee";
import { type RGB, hex, mix, mul, ramp } from "../lib/color";
import { etch } from "../lib/detail";
import { vine } from "../lib/house";
import { bigText, text } from "../lib/font";
import { house, rug, wainscot } from "../lib/furniture";
import { fbm, hash2, rng } from "../lib/noise";
import { type Paint, numeral } from "../lib/numerals";
import * as P from "../lib/props";
import { type Pt, Px, glow } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import { type Pupil, pupil } from "../lib/school";
import * as S from "../lib/street";

/** An old coffee house in a side street. The clock is a flip clock on the shelf behind the counter. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 236;
const EYE = 1.38;
const Z = 4.6;
const F = 100 * Z;
const at = (x: number, y: number, z: number): Pt => [CX + (F * x) / z, HZ - (F * (y - EYE)) / z];
const px = (sx: number, z = Z) => ((sx - CX) * z) / F;
const py = (sy: number, z = Z) => EYE - ((sy - HZ) * z) / F;
export const FLIP = { x: 312, y: 128, w: 176, h: 62 };
const PANE = { x0: 14, x1: 186, y0: 112, y1: 268 };
const BAR = { z0: 3.05, z1: 3.55, h: 1.04 };

const WOOD = hex("#7a4428");
const DARK = hex("#4c2a1c");

function backWall(): Px {
  const w = 900;
  const h = 300;
  const p = new Px(w, h);
  const paper = hex("#7a3a34");
  // old wallpaper above, panelling below
  p.rect(0, 0, w, h, (x, y) => { const u = ((x + (Math.floor(y / 16) % 2) * 8) % 16) - 8; const v = (y % 16) - 8; const d = Math.abs(u) + Math.abs(v); return mul(d < 3 || (d > 6 && d < 8) ? hex("#a85a44") : paper, 0.9 + fbm(x / 30, y / 30, 2, 3) * 0.2); });
  p.blit(wainscot(w, 132, WOOD, 6, 46), 0, h - 132);
  p.rect(0, 0, w, 8, DARK).rect(0, 8, w, 1, hex("#a86a3c"));
  const ox = 50;
  const oy = Math.round(100 * (3.06 - EYE) - HZ + 0);
  const X = (sx: number) => sx + ox;
  const Y = (sy: number) => sy + oy;
  // shop window
  p.rect(X(PANE.x0) - 9, Y(PANE.y0) - 9, PANE.x1 - PANE.x0 + 18, PANE.y1 - PANE.y0 + 18, DARK).rect(X(PANE.x0) - 7, Y(PANE.y0) - 7, PANE.x1 - PANE.x0 + 14, PANE.y1 - PANE.y0 + 14, hex("#8f5430"));
  for (let b = PANE.y0; b < PANE.y1; b++) for (let a = PANE.x0; a < PANE.x1; a++) if (Math.abs(a - 100) > 2 && Math.abs(b - 150) > 1) p.erase(X(a), Y(b));
  // recess with shelves behind the counter
  p.blit(C.backboard(372, 196, hex("#8f5232"), 9), X(214), Y(84)).frame(X(214), Y(84), 372, 196, DARK, 4).frame(X(214) + 4, Y(84) + 4, 364, 188, hex("#b87848"));
  // framed prints on the right
  const print = (x: number, y: number, pw: number, ph: number, k: number) => {
    const q = new Px(pw, ph).rect(0, 0, pw, ph, hex("#c9973f")).rect(2, 2, pw - 4, ph - 4, hex("#f0e4c8"));
    if (k === 0) { q.rect(5, 5, pw - 10, ph - 10, (_, b) => mix(hex("#f0b070"), hex("#8a4a6a"), b / ph)).ellipse(pw / 2, ph * 0.45, 7, 7, hex("#fff0c8")).poly([[5, ph - 5], [5, ph * 0.66], [pw * 0.4, ph * 0.5], [pw - 5, ph * 0.72], [pw - 5, ph - 5]], hex("#3a2c4a")); }
    else { q.rect(5, 5, pw - 10, ph - 10, hex("#b8453a")); text(q, "s12", "珈琲", pw / 2, 9, hex("#fff0d0"), { align: "center", bold: true }); q.blit(C.cup(hex("#fff4e0"), hex("#3a5a9a"), 1), pw / 2 - 10, ph - 24); }
    p.blit(q, X(x), Y(y));
  };
  print(602, 100, 50, 38, 0); print(607, 146, 40, 50, 1);
  p.blit(P.slips(["ココア", "紅茶", "ソーダ", "プリン", "トースト"], 3), X(664), Y(98));
  p.blit(P.record(hex("#d86a4a"), hex("#f0c84a")), X(664), Y(176)).blit(P.record(hex("#3a6a8a"), hex("#f0e0c0")), X(706), Y(180));
  p.blit(S.poster(30, 42, 34), X(774), Y(110));
  return p;
}

function floorTiles(w: number, h: number): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => mul((Math.floor(x / 26) + Math.floor(y / 26)) % 2 ? hex("#d8c8a8") : hex("#5a2c26"), (x % 26 === 0 || y % 26 === 0 ? 0.7 : 1) * (0.9 + fbm(x / 11, y / 11, 2, 7) * 0.2)));
}

const GUEST: Pupil = { hair: hex("#3a2a34"), shine: hex("#9a6a72"), top: hex("#5a7a8a"), skirt: hex("#4a3a3a"), tail: "bob", sock: hex("#2a2430"), shoe: hex("#5a2a22") };
const LIGHT = { ambient: hex("#d0a098"), rim: hex("#ffd08a"), side: 1 as const, k: 1.55 };

/** Papers, tins and bags that end up on the front of an old counter. */
const morning = () => {
  const p = new Px(58, 46).rect(0, 0, 58, 46, (x, y) => mul(hex("#f4e4bc"), 0.96 + fbm(x / 9, y / 9, 2, 5) * 0.08 - (x === 57 || y === 45 ? 0.2 : 0))).frame(1, 1, 55, 43, hex("#b8453a"));
  text(p, "s10", "モーニング", 4, 4, hex("#a8302c"));
  // toast with butter, a boiled egg and a cup
  p.round(5, 18, 15, 14, 3, (x, y) => mul(hex("#d89a50"), x === 5 || y === 18 ? 1.2 : 1)).round(7, 20, 11, 10, 2, hex("#f2cc84")).rect(10, 23, 5, 4, hex("#fff2b0"));
  p.ellipse(28, 26, 4, 5, hex("#fffaf0")).ellipse(29, 27, 2, 3, hex("#e8dcc8")).rect(24, 29, 9, 3, hex("#8fb4c8"));
  p.blit(C.cup(hex("#fffaf0"), hex("#b8453a"), 1), 35, 18);
  return text(p, "s8", "450円", 53, 34, hex("#4a2a24"), { align: "right" });
};
const soda = () => {
  const p = new Px(42, 48).round(0, 0, 42, 48, 3, (x, y) => mul(hex("#d8ecdf"), y < 2 ? 1.1 : x > 39 || y > 45 ? 0.75 : 1)).frame(2, 2, 38, 44, hex("#2f8a62"));
  p.poly([[6, 15], [22, 15], [19, 34], [9, 34]], (x) => mul(hex("#3fc07a"), x < 10 ? 1.25 : x > 18 ? 0.8 : 1)).ellipse(14, 13, 7, 5, hex("#fff6dc")).ellipse(16, 14, 4, 3, hex("#ecdcb8")).ellipse(12, 7, 2.4, 2.4, hex("#d8303c")).line(13, 5, 17, 2, hex("#5a3a2a")).rect(13, 34, 3, 3, hex("#b8d8d0")).rect(9, 37, 11, 2, hex("#b8d8d0"));
  for (const [x, y] of [[10, 22], [15, 26], [12, 30], [17, 20]] as const) p.set(x, y, hex("#d0ffe4"));
  // chipped enamel at the edges
  for (let i = 0; i < 26; i++) { const e = Math.floor(hash2(i, 1, 3) * 88), x = e < 42 ? e : i % 2 ? 0 : 41, y = e < 42 ? (i % 2 ? 0 : 47) : e - 42; p.set(x, y, hex("#6a4030")); }
  return text(p, "s8", "ソーダ水", 27, 6, hex("#1f6a48"), { vertical: true, gap: 1 });
};
const brass = (s: string, w: number) => text(new Px(w, 12).rect(0, 0, w, 12, (x, y) => mul(hex("#c9973f"), y === 0 ? 1.35 : y === 11 || x === w - 1 ? 0.6 : 0.95 + fbm(x / 6, y / 2, 2, 3) * 0.16)).set(1, 5, hex("#5a3a18")).set(w - 2, 5, hex("#5a3a18")), "s8", s, Math.round(w / 2), 2, hex("#4a2c14"), { align: "center" });
const hook = () => new Px(5, 8).rect(1, 0, 3, 3, hex("#e8b85a")).rect(2, 3, 1, 4, hex("#c9973f")).rect(2, 6, 3, 1, hex("#c9973f")).set(4, 5, hex("#f0cc88"));
const handbag = () => {
  const p = new Px(22, 32), c = hex("#8a4a34");
  p.path([[4, 16], [5, 6], [9, 1], [13, 1], [17, 6], [18, 16]], mul(c, 1.25), 1);
  p.poly([[2, 15], [20, 15], [22, 30], [20, 32], [2, 32], [0, 30]], (x, y) => mul(c, (x < 4 ? 1.25 : x > 17 ? 0.7 : 1) * (y < 23 ? 1.12 : 0.92))).path([[2, 23], [11, 25], [20, 23]], mul(c, 0.55)).rect(9, 22, 4, 5, hex("#e8b85a")).rect(10, 24, 2, 1, hex("#6a4218"));
  return p;
};
const newspaper = () => { const p = new Px(38, 10).poly([[2, 0], [36, 0], [38, 8], [0, 8]], hex("#ece4d2")).rect(0, 8, 38, 2, hex("#b8ae9c")); for (let i = 0; i < 9; i++) p.rect(4 + (i % 3) * 11, 2 + Math.floor(i / 3) * 2, 8 - (i % 2) * 2, 1, hex("#8a8290")); return p.rect(26, 1, 8, 5, hex("#a89c98")); };
const water = () => new Px(9, 14).poly([[0, 0], [9, 0], [8, 14], [1, 14]], (x, y) => (y < 3 ? hex("#c8dce0") : mul(hex("#a8c8d4"), x < 2 ? 1.2 : x > 6 ? 0.75 : 0.95))).rect(0, 0, 9, 1, hex("#f0fafc")).rect(3, 5, 3, 3, hex("#dff0f4"));
/** Somebody important in a small frame. */
const photo = (seed: number) => { const p = new Px(15, 18).rect(0, 0, 15, 18, hex("#3a2218")).frame(0, 0, 15, 18, hex("#b8803c")).rect(2, 2, 11, 14, hex("#d8c8a4")), c = mix(hex("#6a5a4c"), hex("#4a3a3a"), hash2(seed, 1)); p.ellipse(7.5, 7, 2.6, 3, c).poly([[3, 16], [4, 11], [11, 11], [12, 16]], mul(c, 0.85)); if (seed % 2) p.rect(5, 3, 5, 2, mul(c, 0.7)); return p; };

function room(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.2, 0.155, 0.14];
  w.ground = [0.2, 0.145, 0.12];
  w.floor(-4.6, 0, 1, 9.2, Z - 1, { img: floorTiles(920, 360), wet: 0.24 }, { noOutline: true });
  w.ceil(-4.6, 3.06, 1, 9.2, Z - 1, { img: house(700, 300, hex("#6a4430"), 12, { board: 40 }) });
  for (const z of [1.9, 2.9, 3.9]) w.box(-4.6, 3.06, z, 9.2, 0.16, 0.16, { front: { color: DARK }, bottom: { color: DARK }, side: { color: DARK } });
  w.front(-4.5, 3.06, Z, 9, 3, { img: backWall() });

  // shelves with cups and jars; the clock stands in the middle one
  const shelf = (sy: number, x0 = 220, x1 = 580) => w.box(px(x0, 4.42), py(sy, 4.42), 4.38, px(x1, 4.42) - px(x0, 4.42), 0.035, 0.22, { front: { color: hex("#a8663c") }, top: { color: hex("#c08050") }, side: { color: WOOD }, bottom: { color: DARK } });
  const row = (sx: number, sy: number, pw: number, h: number, seed: number, kind: "cups" | "jars" | "mixed") => w.paste(C.pantry(pw, h, seed, kind), sx, sy - h, 4.46, {}, { noOutline: true });
  shelf(120); shelf(192); shelf(228); shelf(262);
  row(224, 119, 352, 14, 11, "cups");
  row(222, 191, 82, 30, 12, "jars"); row(496, 191, 84, 30, 13, "mixed");
  row(222, 156, 82, 14, 21, "cups"); row(496, 156, 84, 14, 22, "cups");
  shelf(156, 220, 306); shelf(156, 494, 580);
  row(224, 227, 352, 28, 14, "mixed");
  row(224, 261, 352, 26, 15, "jars");
  // prices on the edges of the shelves
  const tags = rng(701);
  for (const [sy, x0, x1] of [[120, 224, 574], [156, 224, 300], [156, 498, 574], [192, 224, 300], [192, 498, 574], [228, 224, 574], [262, 224, 574]] as const) for (let x = x0 + tags.int(2, 14); x < x1; x += tags.int(22, 50)) w.paste(new Px(9, 6).rect(0, 0, 9, 6, tags.pick(ramp("#d8caa8", "#d0b878", "#dcd2c0"))).rect(1, 2, tags.int(4, 7), 1, hex("#8a4a3a")).rect(1, 4, 5, 1, hex("#a89080")), x, sy - 1, 4.375, {}, { noOutline: true });
  // flip clock: a wooden case with a dark face
  const zc = 4.3;
  const face = house(FLIP.w + 12, FLIP.h + 12, hex("#9a5a34"), 17);
  face.frame(0, 0, face.w, face.h, hex("#d89a5a")).round(5, 5, FLIP.w + 2, FLIP.h + 2, 3, hex("#1a1418"));
  // corners of brass, each with its screw
  for (const [x, y, s, u] of [[0, 0, 1, 1], [face.w - 1, 0, -1, 1], [0, face.h - 1, 1, -1], [face.w - 1, face.h - 1, -1, -1]] as const) {
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9 - j; i++) if (i < 4 || j < 4) face.set(x + i * s, y + j * u, mul(hex("#d8a84a"), i === 0 || j === 0 ? 1.3 : i + j === 8 ? 0.6 : 0.95));
    face.set(x + 2 * s, y + 2 * u, hex("#5a3a18"));
  }
  w.box(px(FLIP.x - 6, zc), py(FLIP.y - 6, zc), zc, px(FLIP.x + FLIP.w + 6, zc) - px(FLIP.x - 6, zc), (face.h * zc) / F, 0.2, { front: { img: face }, side: { color: WOOD }, top: { color: hex("#c08050") } });

  // counter with a brass rail
  const front = wainscot(466, 158, hex("#a05a34"), 21, 58);
  // carved diamonds in the panels, studs along the top, and the marks of sixty years of shoes
  for (let x = 0; x < 466; x += 58) { const m = x + 29; for (const [r2, k] of [[12, 0.62], [11, 1.26], [6, 0.7], [5, 1.2]] as const) front.path([[m, 78 - r2 * 1.7], [m + r2, 78], [m, 78 + r2 * 1.7], [m - r2, 78]], (a, b) => (front.alpha(a, b) ? mul(front.get(a, b), k) : null), 1, true); front.rect(m - 1, 77, 2, 2, hex("#d8a84a")); }
  for (let x = 5; x < 466; x += 9) front.rect(x, 4, 2, 2, hex("#8a5a24")).set(x, 4, hex("#f0c878"));
  etch(front, 0, 100, 466, 58, (c, x, y) => { const n = fbm(x / 15, y / 3, 3, 71) - 0.66 + (y - 100) / 260; return n > 0 ? mix(c, hash2(x >> 2, y, 5) > 0.5 ? hex("#c88a58") : hex("#2c1610"), Math.min(0.5, n * 3)) : null; });
  w.box(-2.15, BAR.h, BAR.z0 - 0.06, 3.7, 0.05, 0.62, { front: { color: hex("#b87444") }, top: { img: house(700, 90, hex("#b06c3e"), 23), wet: 0.3 }, side: { color: WOOD }, bottom: { color: DARK } });
  w.box(-2.08, BAR.h - 0.05, BAR.z0, 3.56, BAR.h - 0.05, 0.5, { front: { img: front }, side: { img: wainscot(80, 158, hex("#8a4c2c"), 22, 40) } });
  w.box(-2.1, 0.17, BAR.z0 - 0.14, 3.6, 0.035, 0.035, { front: { color: hex("#e8b85a") }, top: { color: hex("#ffe08a") }, side: { color: hex("#e8b85a") } });
  const pin = (p: Px, sx: number, sy: number) => w.paste(p, sx, sy, BAR.z0 - 0.02, {}, { noOutline: true });
  pin(morning(), 196, 311); pin(soda(), 523, 309); pin(brass("SINCE 1962", 58), 368, 311);
  for (const x of [183, 262, 361, 432, 512, 577]) pin(hook(), x, 303);
  pin(handbag(), 429, 309); pin(P.longUmbrella(hex("#8a3a4a")).crop(0, 0, 20, 92), 353, 307);
  // stools with red velvet
  for (const [i, x] of [-1.42, -0.5, 0.42, 1.2].entries()) {
    const z = 2.55;
    w.pole(x, z, 0.03, i === 1 ? 0.062 : 0.03, 0.7, { color: hex("#c9973f") }, { layer: i === 1 ? "stool" : "main" });
    w.ball(x, 0.03, z, 0.18, 0.03, 0.18, { color: hex("#a87a34") });
    w.pole(x, z, 0.19, 0.66, 0.7, { color: hex("#d8a84a") }, { layer: i === 1 ? "stool" : "main" });
    w.ball(x, 0.72, z, 0.19, 0.055, 0.19, { color: hex("#b82c38") }, { layer: i === 1 ? "stool" : "main" });
  }

  // on the counter: siphons, sugar and the cloche with cake
  const put = (img: Px, sx: number, z: number, hidden = false) => { const y = at(0, BAR.h, z)[1]; w.paste(img, sx, Math.round(y) - img.h, z, {}, { hidden }); };
  put(C.siphon(0.5), 520, 3.2, true); put(C.siphon(0.5), 560, 3.2, true);
  const zk = 3.22;
  const [cx0, cy0] = at(-1.62, BAR.h, zk);
  const cake = new Px(56, 44);
  cake.ellipse(28, 24, 23, 22, hex("#9ab8c0")).ellipse(28, 24, 21.4, 20.4, hex("#4a3a38")).rect(4, 24, 48, 16, hex("#4a3a38")).rect(10, 26, 36, 13, hex("#f4dcae")).rect(10, 30, 36, 3, hex("#d8505a")).rect(10, 24, 36, 3, hex("#fff6e4"));
  for (let i = 0; i < 5; i++) cake.ellipse(14 + i * 7, 22, 2.4, 2.4, hex("#d8303c"));
  cake.rect(9, 12, 2, 18, hex("#d8f0f4")).rect(27, 0, 3, 4, hex("#e8b85a")).rect(2, 39, 52, 3, hex("#e8dcc8")).rect(20, 42, 16, 2, hex("#b8ac98"));
  w.paste(cake, Math.round(cx0) - 28, Math.round(cy0) - 44, zk, {}, { noOutline: true });

  // booth by the window
  const red = hex("#a8283a");
  w.box(-4.4, 1.12, 3.95, 1.75, 0.68, 0.24, { front: { img: house(180, 70, red, 31, { upright: true, board: 18 }) }, side: { color: mul(red, 0.7) }, top: { color: mul(red, 1.2) } });
  w.box(-4.4, 0.47, 3.4, 1.75, 0.35, 0.58, { front: { color: mul(red, 0.72) }, top: { img: house(180, 60, red, 32, { upright: true, board: 18 }) }, side: { color: mul(red, 0.6) } });
  w.box(-4.3, 0.74, 2.95, 1.35, 0.045, 0.55, { front: { color: hex("#c08050") }, top: { img: house(140, 60, hex("#a86a40"), 33), wet: 0.2 }, side: { color: WOOD } });
  w.pole(-3.6, 3.2, 0.04, 0, 0.72, { color: hex("#8a6428") });
  // table lamp and a cup left by somebody
  const lamp = ramp("#ffb84a", "#ff8a3c", "#e8d06a", "#7ac08a", "#ff6a5a", "#ffd88a");
  const shade = C.tiffany(66, 30, 41, lamp);
  const zt = 3.2;
  const tx = at(-3.32, 0, zt)[0];
  const ty = at(0, 0.74, zt)[1];
  w.pole(px(tx, zt), zt, 0.018, 0.74, 1.02, { color: hex("#c9973f") });
  w.paste(shade, Math.round(tx) - 33, Math.round(ty) - 66, zt - 0.02, { gain: 0.95, group: "lamp" }, { noShadow: true });
  w.bulb(px(tx, zt), 1.0, zt - 0.02, 0.05, hex("#ffb45a"), 0.62, "lamp");
  w.paste(C.cup(hex("#f4ecdc"), hex("#3a5a9a"), 3), Math.round(tx) - 78, Math.round(ty) - 11, 3.1, {}, { noOutline: true });

  // hanging lamps
  for (const [i, x] of [-2.55, -1.3, 1.3, 2.55].entries()) {
    const z = 3.1;
    const [lx, ly] = at(x, 2.0, z);
    const q = C.tiffany(80, 36, 50 + i, i % 2 ? ramp("#ffb84a", "#ff7a4a", "#8ac07a", "#ffe08a", "#ff5a5a") : ramp("#ffb84a", "#5ab8c8", "#ffe08a", "#ff8a3c", "#c86ab0"));
    w.paste(q, Math.round(lx) - 40, Math.round(ly) - 36, z, { gain: 1, group: "lamp" }, { noShadow: true });
    w.pole(x, z, 0.008, 2.24, 3.05, { color: hex("#8a6428") });
    w.bulb(x, 1.97, z, 0.05, hex("#ffb866"), 1.35, "lamp");
  }
  // the till, sugar and flowers at the ends of the counter
  put(P.register(), 588, 3.18); put(P.tableSet(), 196, 3.16); put(P.vase(hex("#5a8ab0"), hex("#f08a9a"), 3), 134, 3.24); put(P.bookPile(3, 5), 424, 3.42);
  put(newspaper(), 232, 3.18); put(water(), 272, 3.3);
  // the family, over the records, and a switch by the window
  for (const [i, x, y] of [[0, 606, 203], [1, 625, 206], [2, 644, 201]] as const) w.paste(photo(i + 4), x, y, Z - 0.02);
  w.paste(new Px(7, 10).round(0, 0, 7, 10, 1, hex("#e8dcc4")).rect(3, 3, 2, 4, hex("#a89880")), 200, 214, Z - 0.02);
  // on the floor: the board, somebody's coat, a plant and an umbrella
  const stand = (p: Px, sx: number, z: number) => w.paste(p, sx, Math.round(at(0, 0, z)[1]) - p.h, z);
  { const q = P.chalkBoard(); w.paste(q, 366, Math.round(at(0, 0, 2.86)[1]) - q.h, 2.86, { emit: 0.06 }); } stand(P.coatStand(), 738, 4.05); stand(P.monstera(3), 4, 2.9); stand(P.longUmbrella(hex("#34508a")), 716, 3.72);
  // ivy that has been climbing over the shelves for years
  w.paste(vine(120, 34, 5, { bushy: 2.4 }), 214, 84, 4.28).paste(vine(90, 44, 9, { bushy: 2.4 }), 500, 84, 4.28).paste(vine(40, 70, 13), 186, 96, 4.4);
  // jukebox on the right
  const jb = C.jukebox();
  const zj = 4.0;
  const [jx] = at(2.42, 0, zj);
  const jy = at(0, 0, zj)[1];
  w.paste({ img: jb.body, emit: jb.arch }, Math.round(jx) - 48, Math.round(jy) - 164, zj, { gain: 0.9, group: "juke" });
  w.box(px(Math.round(jx) - 46, zj), 1.0, zj + 0.01, 0.8, 1.0, 0.5, { side: { color: hex("#4a2418") } }, { noOutline: true });
  w.area([px(jx - 40, zj), 1.35, zj - 0.03], [0.7, 0, 0], [0, -1.1, 0], [255, 255, 255], 0.75, "juke");
  // under-shelf light on the bottles, and the street outside
  w.area([px(222, 4.36), 2.42, 4.3], [3.1, 0, 0], [0, 0, 0.12], hex("#ffb060"), 2.4, "shelf");
  w.area([px(PANE.x0), py(PANE.y0), Z + 0.02], [1.72, 0, 0], [0, -1.5, 0], hex("#6a7aff"), 0.8, "street");
  // the carpet by the booth
  w.floor(-3.9, 0.01, 1.5, 2.6, 1.3, { img: rug(180, 100, hex("#8a2c34"), hex("#2c3a5a"), hex("#d8a85a")) }, { noOutline: true });
  return w;
}

/** The side street in the rain, out of focus behind the glass. */
function street(): Px {
  const w = 190;
  const h = 176;
  const p = new Px(w, h).rect(0, 0, w, h, (_, y) => mix(hex("#141638"), hex("#2e2450"), y / h));
  const r = rng(3);
  const wall = new S.Wall(p);
  wall.add(S.facade(84, 150, hex("#4a4670"), 5, { litChance: 0.4 }), 0, 26).add(S.facade(70, 124, hex("#54466a"), 8, { litChance: 0.5 }), 122, 52);
  wall.add(S.neon("スナック", hex("#ff4f9a"), { font: "s12", pad: 4 }), 14, 92).add(S.lightbox("喫煙具", { font: "s10", vertical: true, bg: hex("#8fe0ff"), fg: hex("#1a3a6a") }), 74, 60);
  const src = wall.img;
  const out = new Px(w, h);
  // rough glass: every pixel is taken from a little to one side
  out.each((x, y) => { const dx = Math.round((fbm(x / 5, y / 7, 2, 4) - 0.5) * 3); const dy = Math.round((fbm(x / 5 + 40, y / 7, 2, 4) - 0.5) * 3); out.set(x, y, mul(src.get(x + dx, y + dy), 1.12)); });
  for (let i = 0; i < 260; i++) { const x = r.int(0, w); const y = r.int(0, h); out.set(x, y, mix(out.get(x, y), hex("#b8c8ff"), 0.5)); if (r.chance(0.3)) out.rect(x, y, 1, r.int(2, 6), mix(out.get(x, y), hex("#b8c8ff"), 0.35)); }
  // gold letters, seen from behind
  const t = new Px(24, 90);
  text(t, "s12", "純喫茶", 0, 0, hex("#f0c060"), { scale: 2, gap: 2, vertical: true });
  out.blit(t, 124, 62, { flipX: true, a: 0.92 });
  return out;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("tokyo/kissaten", W, H);
  addBaked(art, await bake(room(), ["main", "stool"], q, { exposure: 1.15, outline: 0.44, glow: 0.5 }));
  art.add("street", street(), { x: 6, y: 102, trim: false });

  (["polish", "pour"] as const).forEach((pose) => art.frames(pose, [0, 1, 2, 3].map((f) => C.master(pose, f, { shirt: hex("#f4ecdc"), vest: hex("#3a2a3a"), hair: hex("#b0a8a4") }, hex("#e8bc92")))));
  (["write", "dream"] as const).forEach((pose) => art.frames(`guest-${pose}`, [0, 1].map((f) => pupil(GUEST, pose, f, LIGHT))));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => furred(sittingCat(hex("#c8783a"), hex("#ffd890"), f), { coat: "tabby", mark: hex("#8a4a24") })));
  art.frames("siphon", [0, 0.2, 0.4, 0.6, 0.8, 1].map((l) => C.siphon(l).map((c) => mul(c, 0.86))));
  art.frames("cup", [[hex("#f4ecdc"), hex("#b8453a"), 0], [hex("#8fb4c8"), hex("#f4ecdc"), 1], [hex("#e8c86a"), hex("#7a3a2a"), 3], [hex("#d87a5a"), hex("#fff0d8"), 4]].map(([a, b, s]) => C.cup(a as RGB, b as RGB, s as number).map((c) => mul(c, 0.94))));
  art.frames("puff", puffs(hex("#e8d8d0")));
  art.add("lampGlow", glow(80, hex("#ffb060"), 0.4), { trim: false });
  const flameBlue = (f: number) => { const p = new Px(7, 7); const s = f % 2; p.poly([[1, 7], [2 - s * 0.5, 4], [3.5 + s, 0.5], [5, 4], [6, 7]], hex("#4a9aff")).rect(3, 4, 2, 3, hex("#c8ecff")); return p; };
  art.frames("flame", [flameBlue(0), flameBlue(1)]);
  const note = new Px(9, 12).rect(3, 0, 1, 9, [255, 255, 255]).rect(3, 0, 5, 2, [255, 255, 255]).rect(7, 1, 1, 6, [255, 255, 255]).ellipse(2, 9.6, 2, 1.8, [255, 255, 255]).ellipse(6.4, 7.6, 2, 1.8, [255, 255, 255]);
  art.add("note", note, { trim: false });

  // the name of the house, on enamel
  const plate = new Px(FLIP.w - 27, 50).round(0, 0, FLIP.w - 27, 50, 3, (_, y) => mul(hex("#2f2430"), 1.2 - y / 90));
  plate.frame(3, 3, plate.w - 6, 44, hex("#b8894a"));
  // with the clock, the name stands on the left and the figures turn on small cards
  const short = plate.clone();
  text(short, "s12", "喫茶", 9, 6, hex("#fff6e2"), { gap: 1, bold: true });
  text(short, "s12", "月光", 9, 20, hex("#ecd9b0"), { gap: 1, bold: true });
  text(short, "s8", "COFFEE", 22, 36, hex("#d8a85a"), { align: "center", gap: 0 });
  short.rect(41, 8, 1, 34, hex("#6a5040"));
  art.add("plateClock", short, { trim: false });
  // each card is two leaves on a pin: the upper half of a figure (u) and the lower one (l)
  const ivory: Paint = (_, y, o) => mul(hex("#fff4dc"), (y < 12 ? 1 : 0.9) * (o.side > 0.4 ? 0.9 : 1));
  for (let d = 0; d < 10; d++) {
    const p = new Px(20, 32).round(0, 0, 20, 32, 2, (_, y) => mul(hex("#2e2733"), y < 15 ? 1.32 - y * 0.024 : 0.86 - (y - 16) * 0.014));
    p.rect(2, 0, 16, 1, hex("#75606e")).rect(0, 16, 20, 1, hex("#463a48")).rect(2, 31, 16, 1, hex("#120d15"));
    p.blit(numeral(d, { w: 14, h: 24, t: 3, round: 4, foot: true, pad: 0, paint: ivory }), 3, 4).rect(0, 15, 20, 1, hex("#07050a"));
    art.add(`u${d}`, p.crop(0, 0, 20, 16), { trim: false }).add(`l${d}`, p.crop(0, 16, 20, 16), { trim: false });
  }
  // the hole they turn in, with the leaves that wait under them, and the pins at its sides
  const well = new Px(24, 38).round(0, 0, 24, 38, 2, hex("#0b080e")).rect(3, 34, 18, 1, hex("#5a4a58")).rect(4, 36, 16, 1, hex("#3a2f3c"));
  const pins = new Px(24, 6); for (const x of [0, 22]) pins.rect(x, 0, 2, 6, (a, b) => mul(hex("#c9973f"), b === 0 ? 1.35 : b === 5 ? 0.6 : a === x ? 1.05 : 0.8));
  const dots = new Px(5, 32); for (const y of [9, 20]) dots.rect(1, y, 3, 3, hex("#e8b85a")).set(1, y, hex("#fff0c0")).set(3, y + 2, hex("#8a6428"));
  art.add("well", well, { trim: false }).add("pins", pins, { trim: false }).add("dots", dots, { trim: false });
  art.add("minutes", text(new Px(24, 32), "s10", "min", 2, 19, hex("#ecd9b0"), { gap: 1 }), { trim: false });
  const name = bigText("s12", "喫茶 月光", (_, y) => (y < 12 ? hex("#fff6e2") : hex("#ecd9b0")), { gap: 1 });
  plate.blit(name, Math.round((plate.w - name.w) / 2), 7);
  text(plate, "s8", "COFFEE & MUSIC", Math.round(plate.w / 2), 35, hex("#d8a85a"), { align: "center", gap: 1 });
  art.add("plate", plate, { trim: false });
  const mark = (jp: string, c: RGB) => { const p = new Px(16, 50).round(0, 0, 16, 50, 2, c).rect(1, 1, 14, 1, mix(c, [255, 255, 255], 0.35)); for (const y of [3, 45]) p.rect(7, y, 2, 2, mix(c, [255, 255, 255], 0.55)); return text(p, "s12", jp, 2, 12, hex("#fff6e2"), { vertical: true, gap: 2, bold: true }); };
  art.add("phaseFocus", mark("集中", hex("#b8382f")), { trim: false }).add("phaseShort", mark("休憩", hex("#2f7a5a")), { trim: false }).add("phaseLong", mark("休息", hex("#3a5a9a")), { trim: false });
  return art;
}
