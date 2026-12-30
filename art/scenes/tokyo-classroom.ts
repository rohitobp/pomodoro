import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { tomato } from "../lib/brand";
import { bake } from "../lib/bake";
import { mast, skyline } from "../lib/city";
import * as D from "../lib/clutter";
import { type RGB, bayer4, hex, mix, mul, ramp } from "../lib/color";
import { bigText, text, textWidth } from "../lib/font";
import { house } from "../lib/furniture";
import { hash2, rng } from "../lib/noise";
import { type Paint, addNumerals, smallWord } from "../lib/numerals";
import * as P from "../lib/props";
import { type Pt, Px, glow } from "../lib/px";
import { inhabited } from "../lib/roofs";
import { type Mat, type PrimOpts, type Quality, World } from "../lib/rt";
import { type Pupil, deskSet, pupilSide, turned } from "../lib/school";
import { cloudBank, moon, skyGradient } from "../lib/sky";
import * as S from "../lib/street";
import { bare } from "../lib/wear";

/** A classroom high over the city after dark. The clock is the big screen on the tower across the street. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 262;
const EYE = 1.4;
const Z = 5.4;
const F = 100 * Z;
const at = (x: number, y: number, z: number): Pt => [CX + (F * x) / z, HZ - (F * (y - EYE)) / z];
const LEFT = -4.4;
const RIGHT = 4.4;
const TOP = 3.05;
/** Panes of the window wall, in art pixels. The city behind keeps its big screen inside the second one. */
export const PANES = [[-24, 184], [204, 412], [432, 640], [660, 868]] as const;
const GLASS = { y0: 112, y1: 302 };
export const SCREEN = { x: 222, y: 150, w: 172, h: 84 };
export const SHOW = { x: 470, y: 158, cols: 9, rows: 17, dx: 7, dy: 8 };
const BOY = { x: 0.95, z: 4.2 };

const GUY: Pupil = { hair: hex("#4a3a5a"), shine: hex("#8a7ab8"), top: hex("#e8b04a"), collar: hex("#d89a3a"), skirt: hex("#3a4270"), cups: hex("#ff5a8a") };
const LIGHT = { ambient: hex("#8a80b8"), rim: hex("#8fb8ff"), glow: hex("#ffcf8a"), k: 1.28 };

/** Everything outside, in the size of the window wall. Lights come in four sheets that switch on one after another. */
function city() {
  const h = 200;
  const y0 = 108;
  const base = new Px(W, h);
  const lights = [0, 1, 2, 3].map(() => new Px(W, h));
  const add = (img: Px, e: Px | undefined, x: number, y: number, k = 1, steady = false) => {
    base.blit(img, x, y, { map: (c, a, b) => (e?.alpha(a, b) ? (steady ? c : mul(mix(c, hex("#20224a"), 0.86), 0.9)) : mul(c, k)) });
    if (!steady) e?.each((a, b, i) => { if (e.d[i + 3]) lights[Math.floor(hash2((x + a) >> 3, (y + b) >> 3, 5) * 4)].set(x + a, y + b, img.get(a, b)); });
  };
  const far = skyline(W, 90, { seed: 33, tones: { wall: hex("#34366e"), shade: hex("#2a2c60"), light: hex("#4a4488"), pane: hex("#2c2e62"), lit: ramp("#ffd58a", "#bcd8ff", "#ffe6b8") }, min: 26, max: 74, wmin: 12, wmax: 30, detail: 0.4, glow: 0.45 });
  inhabited(far, { seed: 611, tones: { shade: hex("#2a2c60"), light: hex("#4a4488"), pane: hex("#2c2e62") }, far: true, roofs: 0.6 });
  add(far.img, far.lights, 0, 84);
  const m = mast(150, 26, hex("#8a4a5a"), hex("#ff9a5a"));
  add(m.img, undefined, 560, 26);
  const ml = new Px(W, h).blit(m.lights, 560, 26);
  lights[0].blit(ml, 0, 0);
  const warm = ramp("#ffd48a", "#ffe8b8", "#c4e0ff", "#ffc070");
  const body = ramp("#2a2c58", "#33305e", "#26305a", "#3a3464");
  const r = rng(51);
  for (const [x, w, t, p] of [[-10, 70, 126, 0.5], [66, 52, 96, 0.6], [124, 60, 150, 0.45], [410, 50, 104, 0.6], [548, 44, 88, 0.6], [612, 66, 134, 0.5], [684, 50, 100, 0.6], [738, 72, 158, 0.42]] as const) {
    const q = S.tower(w, t, r.pick(body), r.int(1, 999), { warm, p, sx: 4, sy: 5 });
    q.img.rect(0, 0, w, 1, hex("#6a68a8"));
    add(q.img, q.emit, x, h - t);
    if (r.chance(0.6)) base.rect(x + (w >> 1), h - t - 12, 1, 12, hex("#1a1c40"));
  }
  // the tower with the screen
  const host = S.tower(200, 176, hex("#24264e"), 77, { warm, p: 0.5, sx: 5, sy: 6 });
  add(host.img, host.emit, 208, h - 172);
  const sx = SCREEN.x;
  const sy = SCREEN.y - y0;
  base.rect(sx - 5, sy - 5, SCREEN.w + 10, SCREEN.h + 10, hex("#10122a")).frame(sx - 5, sy - 5, SCREEN.w + 10, SCREEN.h + 10, hex("#4a4c80")).rect(sx, sy, SCREEN.w, SCREEN.h, hex("#0a0c20"));
  for (const l of lights) for (let y = sy - 5; y < sy + SCREEN.h + 5; y++) for (let x = sx - 5; x < sx + SCREEN.w + 5; x++) l.erase(x, y);
  steelwork(base, lights, sx, sy);
  // the tower whose windows dance on a break
  const wx = SHOW.x - 6;
  const wy = SHOW.y - y0 - 8;
  const ww = SHOW.cols * SHOW.dx + 11;
  base.rect(wx, wy, ww, h - wy, (x) => mul(hex("#2c2a5a"), x < wx + 2 ? 1.4 : x > wx + ww - 3 ? 0.7 : 1)).rect(wx, wy, ww, 1, hex("#7a78b8"));
  for (const l of lights) for (let y = wy; y < h; y++) for (let x = wx; x < wx + ww; x++) l.erase(x, y);
  for (let j = 0; j < SHOW.rows; j++) for (let i = 0; i < SHOW.cols; i++) {
    const x = SHOW.x + i * SHOW.dx;
    const y = SHOW.y - y0 + j * SHOW.dy;
    base.rect(x, y, 5, 5, hex("#1a1a3e"));
    // the edge of each floor, and the sky in the dark panes
    base.rect(x - 1, y + 6, 7, 1, hex("#3a3870"));
    if (hash2(i, j, 21) > 0.7) base.set(x, y, hex("#4a4a86")).set(x + 1, y, hex("#33336a")).set(x, y + 1, hex("#33336a"));
    if (hash2(i, j, 9) > 0.45) {
      const l = lights[Math.floor(hash2(i, j, 4) * 4)], c = warm[Math.floor(hash2(i, j, 7) * 4)], q = hash2(i, j, 23);
      l.rect(x, y, 5, 5, c);
      // blinds, curtains, a plant, a lamp, somebody who works late
      if (q < 0.2) l.rect(x, y, 5, 2, mul(c, 0.62)).rect(x, y + 1, 5, 1, mul(c, 0.8));
      else if (q < 0.36) l.rect(x, y, 1, 5, mul(c, 0.6)).rect(x + 4, y, 1, 5, mul(c, 0.6));
      else if (q < 0.5) l.rect(x + 1, y + 3, 1, 2, mul(c, 0.34)).rect(x, y + 2, 3, 1, mul(c, 0.5));
      else if (q < 0.64) l.rect(x + 3, y + 1, 1, 1, [255, 255, 255]).rect(x + 2, y + 2, 3, 1, mix(c, [255, 255, 255], 0.5));
      else if (q < 0.8) l.rect(x + 2, y + 2, 2, 3, mul(c, 0.3)).set(x + 2, y + 1, mul(c, 0.4));
    }
  }
  const roof = new Px(W, h);
  inhabited({ img: base, lights: roof }, { seed: 612, tones: { shade: hex("#1f2148"), light: hex("#6a68a8"), pane: hex("#010101") }, roofs: 0.85 });
  lights[3].blit(roof, 0, 0);
  // neon on the lower blocks
  const wall = new S.Wall(new Px(W, h));
  const block = (x: number, w: number, t: number) => { wall.rect(x, h - t, w, t, (a, b) => mul(hex("#1e1c40"), (b === h - t ? 1.9 : 1) * (0.9 + hash2(a >> 3, b >> 2, 3) * 0.2))); };
  block(0, 122, 44); block(118, 96, 34); block(400, 150, 40); block(552, 128, 30); block(664, 140, 46);
  // small fronts, one beside the other, with their windows, awnings and boxes
  const low = rng(613), top = new Px(W, h);
  for (const [x0, w, t] of [[0, 122, 44], [118, 96, 34], [400, 150, 40], [552, 128, 30], [664, 140, 46]] as const) for (let x = x0; x < x0 + w - 8; ) {
    const n = Math.min(low.int(22, 38), x0 + w - x), c = low.pick(ramp("#26244e", "#2c2650", "#222a50", "#302a52"));
    const f = S.facade(n, t - 1, c, low.int(1, 999), { floor: 13, col: low.pick([9, 11, 13]), litChance: 0.5, ac: 0, margin: 2, warm: ramp("#e8b86a", "#c89a68", "#a8b8dc", "#d8a058") });
    wall.add({ img: f.img }, x, h - t + 1);
    wall.rect(x, h - t + 1, 1, t, mul(c, 0.55));
    x += n;
  }
  inhabited({ img: wall.img, lights: top }, { seed: 614, tones: { shade: hex("#1e1c40"), light: hex("#4c4884"), pane: hex("#010101") }, roofs: 0.8 });
  wall.img.blit(top, 0, 0);
  const n = (s: string, c: string, x: number, y: number, v = false) => wall.add(S.neon(s, hex(c), { font: "s12", vertical: v, pad: 4 }), x, y);
  n("カラオケ", "#ff4f9a", 20, h - 62); n("ゲーム", "#4fd8ff", 88, h - 50); n("薬", "#5af0a0", 150, h - 52); n("ホテル", "#ffb03a", 424, h - 58); n("居酒屋", "#ffd34a", 676, h - 66); n("占い", "#b07aff", 742, h - 58); n("本", "#5ab8ff", 590, h - 48);
  const s = wall.painted;
  return { base, lights, y0, signs: s.img };
}

/** What holds a big screen: arms with lamps over it, a footway with its rail under it and a ladder at its side. */
function steelwork(p: Px, lights: readonly Px[], sx: number, sy: number) {
  const steel = hex("#5a5c92"), dark = hex("#161834"), foot = sy + SCREEN.h + 12;
  const clear = (x: number, y: number, w: number, h: number) => { for (const l of lights) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) l.erase(i, j); };
  clear(sx - 9, foot - 7, SCREEN.w + 18, 10);
  p.rect(sx - 9, foot - 7, SCREEN.w + 18, 1, steel).rect(sx - 9, foot - 4, SCREEN.w + 18, 1, mul(steel, 0.7)).rect(sx - 9, foot, SCREEN.w + 18, 2, (x, y) => (y === foot ? steel : dark));
  for (let x = sx - 9; x <= sx + SCREEN.w + 8; x += 10) p.rect(x, foot - 7, 1, 7, steel);
  for (let x = sx - 4; x < sx + SCREEN.w; x += 30) p.line(x, foot + 2, x + 5, foot + 8, mul(steel, 0.6)).rect(x + 5, foot + 2, 1, 7, mul(steel, 0.6));
  // bolts along the frame, and the box of the technicians
  for (let x = sx - 3; x < sx + SCREEN.w + 4; x += 12) p.set(x, sy - 3, hex("#7a7cb4")).set(x, sy + SCREEN.h + 2, hex("#7a7cb4"));
  for (let y = sy + 6; y < sy + SCREEN.h; y += 12) p.set(sx - 3, y, hex("#7a7cb4")).set(sx + SCREEN.w + 2, y, hex("#7a7cb4"));
  for (let x = sx + 14; x < sx + SCREEN.w; x += 29) { clear(x - 3, sy - 11, 7, 6); p.rect(x, sy - 9, 1, 5, steel).rect(x - 3, sy - 11, 6, 2, mul(steel, 0.8)).rect(x - 3, sy - 9, 6, 1, hex("#e8dcff")); }
}

/** A timetable, in five colours. */
const timetable = (seed: number) => {
  const p = new Px(15, 21).rect(0, 0, 15, 21, hex("#f0ead8")).rect(0, 0, 15, 3, hex("#4a6a9a")), c = ramp("#e8a0a0", "#a0c8a8", "#e8d490", "#a0b8dc", "#d0b0dc");
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) p.rect(1 + x * 3 + (x > 1 ? 1 : 0), 5 + y * 3, 2, 2, c[Math.floor(hash2(x, y, seed) * 5)]);
  return p.rect(6, 1, 3, 1, hex("#f0ead8")).set(7, 0, hex("#d84a3a"));
};
const thermometer = () => { const p = new Px(5, 19).round(0, 0, 5, 19, 2, hex("#ece6d8")).rect(2, 2, 1, 12, hex("#b8b0a8")).rect(2, 7, 1, 8, hex("#d8382e")).rect(1, 15, 3, 2, hex("#d8382e")); for (let y = 3; y < 13; y += 2) p.set(4, y, hex("#6a6478")); return p; };

/** What the class has pushed in above its books: notes, rolls of paper, bags on a hook, a cap. */
function stuffed(p: Px, seed: number): Px {
  const r = rng(seed), c = ramp("#d8584a", "#4a86b8", "#e8b84a", "#5a9a6a", "#a86ab8", "#e8e0d0", "#e88aa0");
  const put = (q: Px, x: number, y: number) => { if (!bare({ img: p }, x, y, q.w, q.h)) return false; p.blit(q, x, y); return true; };
  for (let j = 0; j < 2; j++) for (let x = 2; x < p.w - 40; x += 43) {
    const y = j * 44 + 3, foot = y + 39;
    // a tag with a name under the edge of every cell
    p.rect(x + 13, foot + 1, 12, 3, hex("#e8e0cc")).rect(x + 15, foot + 2, r.int(5, 8), 1, hex("#6a5a58"));
    for (let k = 0; k < 14; k++) {
      const q = r.pick(c), kind = r.int(0, 4), a = x + r.int(1, 28);
      if (kind === 0) put(new Px(7, 9).rect(0, 0, 7, 9, hex("#e8e2d0")).rect(1, 2, 5, 1, mul(q, 0.8)).rect(1, 4, 4, 1, hex("#a8a0a0")).rect(1, 6, 5, 1, hex("#a8a0a0")).set(3, 0, q), a, y + r.int(2, 14));
      else if (kind === 1) put(new Px(11, 16).line(1, 0, 5, 4, mul(q, 0.7)).line(9, 0, 5, 4, mul(q, 0.7)).round(0, 4, 11, 12, 3, (i, b) => mul(q, i < 3 ? 1.15 : i > 7 ? 0.65 : b < 6 ? 0.8 : 0.95)), a, y + 1);
      else if (kind === 2) { const n = r.int(12, 22), t = new Px(4, n).rect(0, 0, 4, n, (i) => mul(mix(q, hex("#f4ecd8"), 0.55), i === 0 ? 1.1 : i === 3 ? 0.6 : 0.92)).rect(1, 0, 2, 1, hex("#5a4a48")); put(t, a, foot - n); }
      else if (kind === 3) put(new Px(12, 7).ellipse(5, 5, 5, 5, (i, b) => mul(q, i < 4 ? 1.15 : b > 5 ? 0.7 : 0.95)).rect(5, 5, 7, 2, mul(q, 0.75)), a, foot - 7);
      else { const t = new Px(14, 5); for (let i = 0; i < 2; i++) t.rect(i, 3 - i * 2, 13 - i, 2, (_, b) => mul(i ? q : hex("#e8e2d0"), b === 3 - i * 2 ? 1 : 0.7)); put(t, a, foot - 5); }
    }
  }
  return p;
}

function windowWall(): Px {
  const h = 306;
  const p = S.plaster(W, h, hex("#b8b0bc"), 5, { stain: 0.25 });
  const top = 97;
  const y = (v: number) => v - top;
  const frame = hex("#8f94a8");
  p.rect(0, y(310), W, h, (x, v) => mul(hex("#9a7a64"), (x % 26 === 0 ? 0.8 : 1) * (0.92 + hash2(x, v >> 3, 4) * 0.08)));
  for (const [x0, x1] of PANES) {
    p.rect(x0 - 4, y(GLASS.y0) - 4, x1 - x0 + 8, GLASS.y1 - GLASS.y0 + 8, mul(frame, 0.7)).rect(x0 - 3, y(GLASS.y0) - 3, x1 - x0 + 6, GLASS.y1 - GLASS.y0 + 6, frame);
    for (let b = y(GLASS.y0); b < y(GLASS.y1); b++) for (let a = x0; a < x1; a++) p.erase(a, b);
    p.rect(x0 - 5, y(GLASS.y1) + 4, x1 - x0 + 10, 3, mul(frame, 1.25)).rect(x0 - 5, y(GLASS.y1) + 7, x1 - x0 + 10, 1, mul(frame, 0.5));
  }
  p.blit(stuffed(P.lockers(W, 88, 6, hex("#a8805c")), 615), 0, y(313));
  p.rect(0, h - 6, W, 6, hex("#5a4438"));
  return p;
}

/** Pencil cases, bottles, notebooks, half a drink. */
function belongings(w: World, x: number, z: number, seed: number, opt: PrimOpts) {
  const c = ramp("#d8584a", "#4a86b8", "#e8b84a", "#5a9a6a", "#a86ab8", "#e88aa0"), k = (n: number) => hash2(seed, n, 17), y = 0.76;
  if (k(1) > 0.3) w.box(x - 0.24 + k(2) * 0.1, y + 0.045, z - 0.12, 0.19, 0.045, 0.07, { front: { color: c[seed % 6] }, top: { color: mul(c[seed % 6], 1.25) }, side: { color: mul(c[seed % 6], 0.7) } }, opt);
  if (k(3) > 0.45) { const q = c[(seed + 2) % 6], bx = x + 0.2; w.pole(bx, z + 0.1, 0.032, y, y + 0.16, { color: q }, opt).pole(bx, z + 0.1, 0.02, y + 0.16, y + 0.2, { color: hex("#e8e8f0") }, opt); }
  if (k(4) > 0.4) for (let i = 0; i < 2 + Math.floor(k(5) * 3); i++) w.box(x - 0.02 + k(i + 6) * 0.03, y + 0.022 * (i + 1), z - 0.1, 0.18, 0.022, 0.24, { front: { color: hex("#f0ead8") }, top: { color: c[(seed + i) % 6] }, side: { color: hex("#d8d0c0") } }, opt);
  if (k(7) > 0.5) w.box(x - 0.2, y + 0.004, z + 0.02, 0.2, 0.004, 0.14, { front: { color: hex("#f4f0e4") }, top: { img: new Px(26, 18).rect(0, 0, 26, 18, (a, b) => (b % 3 === 1 && a > 2 && a < 22 - (b % 4) ? hex("#8a90b0") : hex("#f4f0e4"))) } }, opt);
}

const GUPPY = { x: 676, y: 244, w: 92, h: 54 };

function room(seen: Px): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.09, 0.09, 0.17];
  w.ground = [0.06, 0.055, 0.1];
  const boards = house(700, 420, hex("#8a6248"), 4, { board: 10 });
  w.floor(LEFT - 0.6, 0, 1.4, RIGHT - LEFT + 1.2, Z - 1.4, { img: boards, wet: 0.42 }, { noOutline: true });
  const ceil = S.plaster(500, 260, hex("#a8a4b4"), 8, { stain: 0.05 });
  for (let x = 0; x < 500; x += 28) ceil.rect(x, 0, 1, 260, hex("#7a7688"));
  for (let y = 0; y < 260; y += 28) ceil.rect(0, y, 500, 1, hex("#7a7688"));
  w.ceil(LEFT - 0.6, TOP, 1.4, RIGHT - LEFT + 1.2, Z - 1.4, { img: ceil });
  // the city, for the reflection in the floor only
  w.paste(seen, 0, 108, Z + 0.1, { flat: true }, { hidden: true, noShadow: false });
  w.paste(windowWall(), 0, 97, Z);
  const cream: Mat = { color: hex("#9a94a4") };
  for (const x of [194, 422, 650]) { const [a] = at(0, 0, Z); void a; const wx = ((x - 9 - CX) * Z) / F; w.box(wx, TOP, Z - 0.2, 0.18, TOP, 0.2, { front: cream, side: cream }); }
  w.box(LEFT - 0.4, 0.99, Z - 0.26, RIGHT - LEFT + 0.8, 0.045, 0.26, { front: cream, top: { color: hex("#b8a894") }, side: cream });
  for (const z of [2.6, 4.2]) for (const x of [-3.2, -0.62, 1.96]) w.box(x, TOP - 0.05, z, 1.3, 0.08, 0.18, { front: { color: hex("#8a8898") }, side: { color: hex("#8a8898") }, bottom: { color: hex("#a8a6b4") } });

  // rows of desks that look at the blackboard, on the left
  for (const [j, z] of [4.2, 3.05, 2.1].entries()) for (const [i, x] of [-3.45, -2, -0.55, BOY.x - 0.42, 2.0, 3.4].entries()) {
    const his = j === 0 && i === 3;
    if (j === 2 && (i === 0 || i === 5)) continue;
    deskSet(turned(w, x, z), x, z, j * 9 + i * 5 + 2, { things: his ? 2 : hash2(i, j, 6) > 0.45 ? 1 : 0, out: hash2(i, j, 3) * 0.05, opt: j ? { layer: "near" } : undefined, chairOpt: his ? { layer: "chair" } : j ? { layer: "near" } : undefined });
    if (!his) belongings(w, x, z, j * 7 + i * 3, j ? { layer: "near" } : {});
  }
  // the sill is where everything ends up
  const zs = Z - 0.17;
  const sill = (q: Px, sx: number) => w.paste(q, sx, Math.round(at(0, 1.0, zs)[1]) - q.h, zs);
  sill(P.globe(), 118); sill(P.bookPile(4, 9), 82); sill(P.monstera(8, 44, 58), 28); sill(P.trophy(), 158); sill(P.bookPile(3, 14), 548); sill(P.vase(hex("#e8e0d0"), hex("#f0c04a"), 6), 520); sill(P.trophy(), 582); sill(P.monstera(12, 38, 48), 600); sill(P.bookPile(5, 21), 778);
  // curtains tied at the pillars, and what the class has pinned there
  const cloth = hex("#8a86a8");
  for (const [i, x] of [178, 206, 406, 434, 634, 662].entries()) { const q = P.curtain(20, 208, cloth, i); w.paste(q, x - 4, 102, Z - 0.1); }
  for (const [i, x] of [179, 416, 653].entries()) {
    w.paste(D.plate(["整理整頓", "静かに", "元気よく"][i], hex("#f0e8d4"), hex("#2a2438"), { vertical: true, font: "s10", pad: 2 }), x, 128, Z - 0.215); w.paste(S.poster(14, 20, 31 + i), x, 204, Z - 0.215);
    w.paste(timetable(i + 3), x, 229, Z - 0.215).paste(i % 2 ? D.fuseBox(9, 12) : thermometer(), x + (i % 2 ? 2 : 4), i % 2 ? 181 : 181, Z - 0.215).paste(new Px(6, 8).rect(0, 0, 6, 8, hex("#e4dcd0")).rect(2, 2, 2, 4, hex("#a8a098")), x + 4, 262, Z - 0.215);
  }
  // a thousand cranes, begun and not finished
  for (const [x, n, s] of [[232, 3, 3], [378, 4, 5], [452, 5, 7], [584, 4, 9], [676, 3, 11], [60, 4, 13], [40, 3, 15]] as const) w.paste(P.cranes(n, s), x, 97, Z - 0.3, {}, { noShadow: true });
  // food for the fish, pencils, a cactus and a paper plane that did not get far
  sill(new Px(8, 12).rect(0, 2, 8, 10, (a) => mul(hex("#e86a4a"), a < 2 ? 1.2 : a > 5 ? 0.7 : 1)).rect(0, 0, 8, 2, hex("#f0ead8")).rect(1, 5, 6, 4, hex("#ffe08a")).rect(3, 6, 3, 2, hex("#2f6a9a")), 660);
  sill(new Px(9, 16).line(2, 0, 3, 8, hex("#e8b84a")).line(5, 1, 5, 8, hex("#d8584a")).line(8, 2, 6, 8, hex("#4a86b8")).rect(1, 8, 7, 8, (a) => mul(hex("#7a8ac0"), a < 3 ? 1.2 : a > 5 ? 0.7 : 1)), 70);
  sill(new Px(9, 15).round(2, 0, 5, 10, 2, (a) => mul(hex("#5a9a62"), a < 4 ? 1.15 : 0.75)).rect(0, 3, 2, 3, hex("#5a9a62")).rect(7, 2, 2, 3, hex("#4a7a52")).set(4, 0, hex("#ff9ab8")).rect(1, 9, 7, 6, (a, b) => mul(hex("#c8704a"), b === 9 ? 1.2 : a > 5 ? 0.7 : 1)), 208);
  w.quad([-1.02, 0.02, 3.36], [0.3, 0, 0.1], [0.1, 0.02, -0.16], { img: new Px(24, 16).poly([[0, 3], [24, 8], [0, 13], [3, 8]], hex("#f4f0e6")).line(0, 8, 23, 8, hex("#a8a4b0")) }, { noOutline: true });
  w.ball(0.38, 0.035, 3.5, 0.04, 0.035, 0.04, { color: hex("#f0ece0") });
  // speaker and projector
  w.box(-0.21, TOP - 0.1, 3.75, 0.42, 0.13, 0.32, { front: { color: hex("#b8b4c4") }, side: { color: hex("#8a8698") }, bottom: { color: hex("#a09cb0") } }); w.pole(0, 3.9, 0.025, TOP - 0.1, TOP, { color: hex("#8a8698") });
  // his lamp
  const lx = BOY.x - 0.62;
  const lz = BOY.z + 0.18;
  w.ball(lx, 0.755, lz, 0.06, 0.02, 0.06, { color: hex("#d8505a") });
  w.pole(lx, lz, 0.01, 0.75, 1.08, { color: hex("#d8505a") });
  w.ball(lx + 0.06, 1.09, lz, 0.1, 0.055, 0.08, { color: hex("#e85a62") });
  w.ball(lx + 0.06, 1.055, lz, 0.075, 0.02, 0.06, { color: [255, 236, 190], emit: 1.5, group: "desk" }, { noShadow: true });
  w.area([lx - 0.02, 1.03, lz - 0.06], [0.16, 0, 0], [0, 0, 0.12], hex("#ffcf8a"), 16, "desk");
  w.bulb(lx - 0.1, 1.0, lz - 0.25, 0.04, hex("#ffcf8a"), 0.18, "desk");

  // a fish tank glows on the sill
  const k = Z / F;
  const gx = (GUPPY.x - CX) * k;
  const top = EYE - (GUPPY.y - HZ) * k;
  const tank = new Px(GUPPY.w, GUPPY.h);
  tank.rect(0, 0, GUPPY.w, GUPPY.h, (_, y) => mix(hex("#2f9fd0"), hex("#1a4f9a"), y / GUPPY.h)).rect(0, GUPPY.h - 7, GUPPY.w, 7, (x, y) => ramp("#e8d0a0", "#c8a878", "#f4e4c0")[Math.floor(hash2(x, y, 3) * 3)]);
  const r = rng(8);
  for (let i = 0; i < 9; i++) { const x = r.int(4, GUPPY.w - 6); const t = r.int(12, 34); for (let y = 0; y < t; y++) tank.rect(x + Math.round(Math.sin(y / 4 + i) * 1.6), GUPPY.h - 7 - y, 2, 1, r.pick(ramp("#2fae6a", "#4fd08a", "#1f8a5a"))); }
  tank.ellipse(62, GUPPY.h - 9, 8, 5, hex("#6a6a94")).ellipse(68, GUPPY.h - 8, 5, 4, hex("#8a8ab0")).rect(0, 0, GUPPY.w, 2, hex("#c8f4ff"));
  w.box(gx, top, Z - 0.24, GUPPY.w * k, GUPPY.h * k, 0.2, { front: { img: tank, emit: 0.62, group: "tank" }, side: { color: hex("#3aa0d0"), emit: 0.3, group: "tank" }, top: { color: hex("#20243a") } });
  w.box(gx - 0.02, top + 0.06, Z - 0.26, GUPPY.w * k + 0.04, 0.06, 0.24, { front: { color: hex("#2a2c44") }, top: { color: hex("#3a3c5a") }, side: { color: hex("#2a2c44") } });
  w.area([gx, top, Z - 0.26], [GUPPY.w * k, 0, 0], [0, -0.5, 0], hex("#4fc8ff"), 2.2, "tank");

  // light from outside: the screen, pink neon on the left, blue night everywhere
  w.area([(SCREEN.x - CX) * k, 2.4, Z + 0.06], [SCREEN.w * k, 0, 0], [0, -0.84, 0], hex("#ffffff"), 1.9, "screen");
  w.area([-4.2, 1.9, Z + 0.05], [2, 0, 0], [0, -0.7, 0], hex("#ff4f9a"), 1.5, "neon");
  w.area([2.4, 1.8, Z + 0.05], [2, 0, 0], [0, -0.6, 0], hex("#ffb04a"), 0.7, "neon");
  w.area([-4.2, 2.6, Z + 0.04], [8.4, 0, 0], [0, -1.5, 0], hex("#5a6ae0"), 0.3);
  return w;
}

const fish = (c: RGB, c2: RGB, f: number) => { const p = new Px(13, 8); p.ellipse(5, 4, 3.6, 2.4, c).poly([[8, 4], [12, 1 + f], [12, 7 - f]], c2).set(3, 3, hex("#1a1a2a")).rect(4, 1, 3, 1, c2).rect(5, 4, 2, 1, mix(c, [255, 255, 255], 0.5)); return p; };

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("tokyo/classroom", W, H);
  const dusk = skyGradient(W, 210, ramp("#2a2a72", "#4a3a8a", "#8a4a94", "#d0608a", "#ff8a6a", "#ffb870"), { curve: 1.05 });
  const night = skyGradient(W, 210, ramp("#080a26", "#0e1034", "#181844", "#2a2258", "#443068", "#5e3c74"), { curve: 1.1 });
  const r = rng(40);
  for (let i = 0; i < 110; i++) night.set(r.int(0, W), Math.floor(r() ** 1.4 * 120), mul(r.pick(ramp("#ffffff", "#cfd8ff", "#ffe6c8")), r.range(0.3, 0.95)));
  art.add("dusk", dusk, { x: 0, y: 100, trim: false }).add("night", night, { x: 0, y: 100, trim: false });
  art.add("clouds", cloudBank(960, 60, ramp("#3a3078", "#5a4290", "#8a5aa0", "#b878ac"), { seed: 14, cover: 0.5, sx: 170, sy: 13, lx: -1, ly: 3, top: 0.4, bottom: 0.4 }), { trim: false });
  art.add("moon", moon(12, ramp("#b8b4c4", "#d8d0c8", "#f2e8d0", "#fff8e4"), { seed: 4 }), { trim: false }).add("moonGlow", glow(46, hex("#8f8ad0"), 0.42), { trim: false });
  const c = city();
  art.add("city", c.base, { y: c.y0 });
  c.lights.forEach((l, i) => art.add(`lit${i}`, l, { y: c.y0 }));
  art.add("signs", c.signs, { y: c.y0 });
  const seen = new Px(W, 200).blit(night, 0, -8).blit(c.base, 0, 0);
  for (const l of c.lights) seen.blit(l, 0, 0);
  seen.blit(c.signs, 0, 0).rect(SCREEN.x, SCREEN.y - c.y0, SCREEN.w, SCREEN.h, hex("#c85a78"));
  addBaked(art, await bake(room(seen), ["main", "chair", "near"], q, { exposure: 1.5, outline: 0.42, glow: 0.4 }));

  const wide = "write up rest".split(" ") as ("write" | "up" | "rest")[];
  wide.forEach((p) => art.frames(p, [0, 1, 2, 3].map((f) => pupilSide(GUY, p, f, LIGHT))));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#120e1c"), hex("#8fb0ff"), f)));
  [ramp("#ff8a3a", "#ffc06a"), ramp("#ffe05a", "#ffb03a"), ramp("#ff6a9a", "#ffb0c8")].forEach(([a, b], i) => art.frames(`fish${i}_`, [fish(a, b, 0), fish(a, b, 1)]));

  const cheer = (s: string) => bigText("s12", s, hex("#fff8f0"), { gap: 1 });
  art.add("wordFocus", cheer("がんばれ!"), { trim: false }).add("wordShort", cheer("お茶の時間"), { trim: false }).add("wordLong", cheer("おつかれ!"), { trim: false });
  // smaller over the time, between two lines
  const cap = (s: string) => {
    const p = new Px(150, 14), n = textWidth("s12", s, 2);
    text(p, "s12", s, 75, 1, hex("#fff8f0"), { align: "center", gap: 2 });
    for (const k of [-1, 1]) { const x = 75 + k * (n / 2 + 8); p.rect(k < 0 ? x - 24 : x, 7, 24, 1, hex("#ffd9d4")).rect(x - 1, 6, 3, 3, hex("#fff8f0")); }
    return p;
  };
  art.add("capFocus", cap("がんばれ!"), { trim: false }).add("capShort", cap("お茶の時間"), { trim: false }).add("capLong", cap("おつかれ!"), { trim: false });
  // figures made of the same lamps as the rest of the screen
  const led: Paint = (x, y) => (x % 3 === 2 || y % 3 === 2 ? hex("#f0dfe0") : hex("#ffffff"));
  const min = new Px(20, 12);
  min.blit(smallWord((p) => text(p, "s12", "min", 0, 0, hex("#fff8f0"), { gap: 1 }), 30, 14), 0, 2);
  addNumerals(art, { w: 16, h: 28, t: 4, round: 4, pad: 1, colon: 4, paint: led }, min);
  art.add("runner", tomato(12), { trim: false });
  const mark = (jp: string, en: string, a: RGB, b: RGB) => {
    const p = new Px(SCREEN.w, SCREEN.h);
    p.rect(0, 0, SCREEN.w, SCREEN.h, (x, y) => { const k = mix(a, b, x / SCREEN.w); return mul(k, (x % 3 === 2 || y % 3 === 2 ? 0.62 : 1) * (y > SCREEN.h - 22 ? 0.42 : 1) * (0.88 + bayer4(x, y) * 0.14) * ((x + Math.floor(y / 3) * 3 + 6) % 54 < 21 && y <= SCREEN.h - 22 ? 1.09 : 1)); });
    text(p, "s12", jp, 56, SCREEN.h - 17, hex("#ffffff"), { align: "center", gap: 3, bold: true });
    text(p, "s12", en, 112, SCREEN.h - 17, hex("#ffffff"), { align: "center", gap: 2 });
    return p;
  };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#e8386a"), hex("#ff7a3a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#0f9a8a"), hex("#3ac8d8")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#4a4ae0"), hex("#a85af0")), { trim: false });
  art.add("bloom", glow(120, hex("#ffffff"), 0.34), { trim: false });
  const line = new Px(220, 9);
  for (let i = 0; i < 4; i++) { const x = i * 55; line.round(x, 0, 53, 8, 2, hex("#5a6490")).rect(x + 1, 5, 51, 1, hex("#6ae0a0")); for (let a = 3; a < 50; a += 6) line.rect(x + a, 1, 4, 3, hex("#fff0c0")); }
  art.add("train", line, { trim: false });
  // light lying on the panes
  const glass = new Px(W, 200);
  for (const [x0, x1] of PANES) for (let y = 4; y < 194; y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { const u = (((x - x0 + y * 0.6) % 208) + 208) % 208; const v = u < 30 ? 1 : u > 40 && u < 50 ? 0.7 : 0; if (v * (0.9 - y / 230) > bayer4(x, y) * 0.95) glass.set(x, y, [16, 16, 30]); }
  art.add("glass", glass, { y: 108 });
  return art;
}
