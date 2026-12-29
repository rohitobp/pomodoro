import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { addFigures } from "../lib/brand";
import * as K from "../lib/clutter";
import { cup } from "../lib/coffee";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { sunlight } from "../lib/daylight";
import { bigText, text } from "../lib/font";
import { house } from "../lib/furniture";
import { potted } from "../lib/house";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import * as P from "../lib/props";
import { type Pt, Px } from "../lib/px";
import { type Mat, type Quality, World } from "../lib/rt";
import { type Pupil, blackboard, chalk, deskSet, pupil } from "../lib/school";
import { billow, skyGradient } from "../lib/sky";
import * as S from "../lib/street";

/** The classroom after the last lesson. The time is written on the blackboard in chalk. */
export const W = 800;
export const H = 520;
const CX = 520;
const HZ = 240;
const EYE = 1.45;
const Z = 6.6;
const F = 78 * Z;
const at = (x: number, y: number, z: number): Pt => [CX + (F * x) / z, HZ - (F * (y - EYE)) / z];
const LEFT = -2.9;
const RIGHT = 4.1;
const TOP = 3;
const GIRL = { x: -1, z: 4.3 };

const WALL = hex("#efe6d2");

const STUDENT: Pupil = { hair: hex("#5a3a3a"), shine: hex("#c98a6a"), top: hex("#fdfbf6"), collar: hex("#35508c"), skirt: hex("#35508c"), ribbon: hex("#e8505a"), tail: "pony" };
const LIGHT = { ambient: hex("#d8c8d4"), rim: hex("#fff2cc"), side: -1 as const, k: 1.2 };

function windowWall(): Px {
  const k = 60;
  const w = Math.round(5.6 * k);
  const h = Math.round(TOP * k);
  const p = S.plaster(w, h, WALL, 5, { stain: 0.2 });
  const row = (m: number) => Math.round((TOP - m) * k);
  p.rect(0, row(0.86), w, h, (x, y) => mul(hex("#d2b083"), (y === row(0.86) ? 1.2 : 0.92) * (x % 30 === 0 ? 0.86 : 1)));
  const frame = hex("#f4f2ec");
  for (let x = 6; x < w - 60; x += 108) {
    for (const [y0, y1] of [[row(2.86), row(2.42)], [row(2.34), row(0.92)]] as const) {
      p.rect(x - 3, y0 - 3, 100, y1 - y0 + 6, mul(frame, 0.8)).rect(x - 2, y0 - 2, 98, y1 - y0 + 4, frame);
      for (let b = y0; b < y1; b++) for (let a = x; a < x + 94; a++) if (Math.abs(a - x - 47) > 2 && a !== x + 23 && a !== x + 70) p.erase(a, b);
    }
    p.rect(x - 4, row(0.92) + 3, 102, 4, mul(frame, 1.02)).rect(x - 4, row(0.92) + 7, 102, 1, hex("#a88a62"));
  }
  return p;
}

function frontWall(): Px {
  const w = Math.round((RIGHT - LEFT) * 78);
  const h = Math.round(TOP * 78);
  const p = S.plaster(w, h, WALL, 9, { stain: 0.22 });
  const X = (m: number) => Math.round((m - LEFT) * 78);
  const Y = (m: number) => Math.round((TOP - m) * 78);
  p.rect(0, Y(0.9), w, h, (x, y) => mul(hex("#d2b083"), (x % 24 === 0 ? 0.84 : 1) * (0.92 + hash2(x, y >> 3, 4) * 0.08)));
  p.rect(0, Y(0.9), w, 2, hex("#e8cc9c")).rect(0, Y(0.9) + 2, w, 1, hex("#8a6a44")).rect(0, h - 6, w, 6, hex("#9a7650"));
  // notice board between the windows and the blackboard
  const nx = X(-2.72);
  p.rect(nx, Y(2.2), 66, 92, hex("#a87a4a")).rect(nx + 3, Y(2.2) + 3, 60, 86, (x, y) => mul(hex("#c8955e"), 0.9 + hash2(x, y, 5) * 0.16));
  const notes = ramp("#fffdf4", "#fff0b8", "#cfe8f6", "#ffd8dc", "#d8f0cc");
  const r = rng(12);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
    const q = new Px(16, 18).rect(0, 0, 16, 18, notes[(i * 2 + j) % 5]);
    if ((i + j) % 4 === 1) q.ellipse(8, 9, 5, 5, hex("#f08a6a")).rect(2, 14, 12, 1, hex("#7a8aa0"));
    else for (let y = 4; y < 16; y += 3) q.rect(2, y, r.int(6, 12), 1, hex("#8a93a8"));
    q.rect(7, 0, 2, 2, r.pick(ramp("#e8505a", "#4a86d8", "#f0b83c")));
    p.blit(q, nx + 5 + i * 20 + r.int(-1, 1), Y(2.2) + 5 + j * 21);
  }
  // loudspeaker, clock without hands (the time is on the board) and a framed motto
  p.rect(X(0.35), Y(2.86), 46, 28, hex("#a87a4a")).rect(X(0.35) + 2, Y(2.86) + 2, 42, 24, (x, y) => ((x + y) % 2 ? hex("#4a3a30") : hex("#6a5442")));
  const motto = new Px(108, 30).rect(0, 0, 108, 30, hex("#8a5f38")).rect(2, 2, 104, 26, hex("#fbf6e6"));
  text(motto, "s12", "一歩ずつ前へ", 54, 9, hex("#2a2430"), { align: "center", gap: 4, bold: true });
  p.blit(motto, X(1.3), Y(2.87));
  // brush writing of the class above the board, each with its red mark
  for (const [i, s] of ["希望", "青空", "友情", "努力", "春風"].entries()) {
    const q = new Px(26, 42).rect(0, 0, 26, 42, hex("#fffdf4")).rect(0, 0, 26, 2, hex("#8a5f38")).rect(0, 40, 26, 2, hex("#8a5f38"));
    text(q, "s12", s, 7, 6, hex("#1c1824"), { vertical: true, gap: 3, bold: true }).ellipse(13, 20, 11, 15, (x, y) => (Math.abs(Math.hypot((x - 13) / 11, (y - 20) / 15) - 0.93) < 0.07 && i % 2 === 0 ? hex("#f0705a") : null)).rect(2, 33, 3, 5, hex("#d8404a"));
    p.rect(X(-1.74) + i * 33 + 2, 9, 26, 43, mul(WALL, 0.7)).blit(q, X(-1.74) + i * 33, 7);
  }
  p.blit(P.noticeBoard(44, 60, 7), X(2.86) + 62, Y(2.15)).blit(K.fuseBox(12, 16), X(-1.72) - 24, 26);
  // timetable on the right
  p.rect(X(2.86), Y(2.1), 56, 70, hex("#fffdf6")).frame(X(2.86), Y(2.1), 56, 70, hex("#b8a888"));
  text(p, "s8", "時間割", X(2.86) + 28, Y(2.1) + 3, hex("#c8404a"), { align: "center" });
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) p.rect(X(2.86) + 4 + i * 10, Y(2.1) + 14 + j * 9, 8, 7, notes[(i * 3 + j * 2) % 5]);
  return p;
}

const floorboards = (w: number, h: number) => {
  const p = house(w, h, hex("#c08a54"), 4, { upright: true, board: 9 });
  for (let b = 0; b < w; b += 9) for (let y = Math.floor(hash2(b, 2) * 80); y < h; y += 90) p.rect(b, y, 9, 1, hex("#7a5230"));
  return p;
};

function room(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.56, 0.55, 0.56];
  w.ground = [0.46, 0.4, 0.34];
  w.floor(LEFT - 0.05, 0, 1.2, RIGHT - LEFT + 0.1, Z - 1.2, { img: floorboards(620, 480), wet: 0.16 }, { noOutline: true });
  const ceil = S.plaster(420, 320, hex("#f2efe6"), 8, { stain: 0.05 });
  for (let x = 0; x < 420; x += 28) ceil.rect(x, 0, 1, 320, hex("#cfcabc"));
  for (let y = 0; y < 320; y += 28) ceil.rect(0, y, 420, 1, hex("#cfcabc"));
  w.ceil(LEFT, TOP, 1.2, RIGHT - LEFT, Z - 1.2, { img: ceil });
  w.front(LEFT, TOP, Z, RIGHT - LEFT, TOP, { img: frontWall() });
  w.side(LEFT, TOP, 1, Z, TOP, 1, { img: windowWall() });
  w.side(RIGHT, TOP, 1, Z, TOP, -1, { color: WALL });
  // pillars and sills give the window wall some thickness
  const cream: Mat = { color: hex("#f6efe0") };
  for (let k = 0; k < 4; k++) { const z = 1 + 1.72 + k * 1.8 - 0.02; if (z < Z - 0.2) w.box(LEFT, TOP, z, 0.13, TOP, 0.16, { front: cream, side: cream }); }
  w.box(LEFT, 0.95, 1, 0.16, 0.05, Z - 1, { front: cream, top: { color: hex("#d9b27c") }, side: { color: hex("#c49a66") } });
  // lamps on the ceiling, switched off
  for (const z of [3.2, 5.2]) for (const x of [-1.6, 0.4, 2.4]) w.box(x, TOP - 0.04, z, 1.25, 0.08, 0.2, { front: { color: hex("#dcdcd6") }, side: { color: hex("#dcdcd6") }, bottom: { color: hex("#fbfbf6") } });

  // blackboard, platform and the teacher's desk
  const bw = 344;
  const bh = 102;
  w.box(-1.9, 2.3, Z - 0.07, bw / 78, bh / 78, 0.07, { front: { img: blackboard(bw, bh) }, side: { color: hex("#a87a48") }, top: { color: hex("#d8ac74") } }, { noOutline: true });
  w.box(-1.5, 0.16, Z - 1.1, 4.4, 0.16, 1.1, { front: { img: house(340, 14, hex("#a8733f"), 6) }, top: { img: house(340, 80, hex("#c4904f"), 7, { board: 12 }) }, side: { color: hex("#8a5f38") } });
  const td = house(110, 62, hex("#c99a5e"), 11);
  td.frame(3, 3, 104, 56, hex("#8f6638")).frame(4, 4, 102, 54, hex("#e2b87c"));
  w.box(1.8, 1.02, Z - 0.95, 1.3, 0.86, 0.5, { front: { img: td }, top: { color: hex("#e0b478") }, side: { color: hex("#a87c48") } });
  // vase with flowers, books and a globe
  const vx = 2.85;
  w.pole(vx, Z - 0.7, 0.055, 1.02, 1.24, { color: hex("#6fa8d8") });
  const bunch = new Px(34, 34);
  const r = rng(4);
  for (let k = 0; k < 26; k++) { const a = r.range(-2.6, -0.5); const d = r.range(4, 16); const x = 17 + Math.cos(a) * d; const y = 32 + Math.sin(a) * d * 1.7; bunch.line(17, 33, x, y, hex("#5a9a4a")); const c = r.pick(ramp("#ffd84a", "#ff9ab4", "#ffffff", "#ffb04a")); bunch.ellipse(x, y, 2.6, 2.3, c).rect(x, y, 1, 1, hex("#e87a3a")); }
  w.paste(bunch, ...at(vx - 0.22, 1.66, Z - 0.7), Z - 0.7, {}, { noOutline: true });
  for (const [i, c] of ramp("#d8584a", "#4a86b8", "#f0c050").entries()) w.box(1.86, 1.06 + i * 0.045, Z - 0.8, 0.3 - i * 0.03, 0.042, 0.22, { front: { color: c }, top: { color: mul(c, 1.2) }, side: { color: hex("#f6f0e0") } });

  // the back corner: shelves with bags, and what the class keeps on them
  const put = (img: Px, x: number, y: number, z: number, noShadow = false) => { const [a, b] = at(x, y, z); w.paste(img, Math.round(a) - (img.w >> 1), Math.round(b) - img.h, z, {}, { noOutline: true, noShadow }); };
  w.box(-2.68, 0.92, Z - 0.42, 0.72, 0.92, 0.4, { front: { img: P.lockers(86, 104, 5, hex("#c08a54")) }, top: { color: hex("#dcb074") }, side: { color: hex("#a87c48") } });
  put(P.globe(), -2.52, 0.92, Z - 0.3); put(P.trophy(), -2.2, 0.92, Z - 0.3); put(P.bookPile(3, 8, 26), -2.04, 0.92, Z - 0.34);
  // pots along the windows, a fish bowl and small treasures
  for (const [z, seed, pot, bloom] of [[6.1, 3, "#c2663c", "#ffd84a"], [5.5, 8, "#5a8ab0", ""], [4.5, 11, "#e0d4c0", "#ff8ab0"], [3.9, 15, "#c2663c", ""]] as const) put(potted(seed, hex(pot), Math.round(120 / z), Math.round(170 / z), bloom ? hex(bloom) : undefined), LEFT + 0.1, 0.95, z);
  const bowl = new Px(26, 22).ellipse(13, 12, 12, 10, (x, y) => (y < 7 ? hex("#e4f4fc") : mix(hex("#8ad0ec"), hex("#4a9cc8"), (y - 7) / 15))).rect(6, 1, 14, 2, hex("#ffffff")).ellipse(10, 13, 3, 1.8, hex("#ff7a3a")).poly([[13, 13], [17, 10], [17, 16]], hex("#ff9a5a")).ellipse(17, 17, 2, 1.2, hex("#e84a3a")).rect(5, 19, 16, 2, hex("#e8d8a8")).rect(5, 6, 2, 6, hex("#ffffff"));
  put(bowl, LEFT + 0.12, 0.95, 5.0);
  // paper flags and strings of cranes left over from the school fair
  const flags = P.pennants(420, 15, 0);
  w.paste(flags, 300, 94, 5.3, {}, { noShadow: true });
  for (const [x, n, s] of [[318, 4, 3], [330, 3, 6], [728, 4, 9], [742, 3, 12]] as const) w.paste(P.cranes(n, s), x, 96, 5.6, {}, { noShadow: true });
  // the teacher's corner: mug, pointer, attendance book
  put(cup(hex("#fffaf0"), hex("#d8584a"), 4), 2.42, 1.02, Z - 0.8);
  w.box(2.2, 1.05, Z - 0.86, 0.02, 0.03, 0.02, { front: { color: hex("#3a3a4e") } });
  // bin, broom and bucket under the board
  const bin = new Px(26, 30).poly([[1, 3], [25, 3], [22, 30], [4, 30]], (x, y) => mul(hex("#5a9ab0"), (x % 4 === 0 ? 0.76 : 1) * (y < 6 ? 1.2 : 1))).poly([[5, 3], [9, -2], [14, 3]], hex("#ffffff")).poly([[13, 3], [18, 0], [21, 3]], hex("#f0e0b0"));
  put(bin, 3.35, 0, Z - 0.5); put(bin, -1.72, 0, Z - 0.6);
  const broom = new Px(16, 92).rect(7, 0, 2, 70, hex("#d8a45a")).poly([[4, 68], [12, 68], [15, 91], [1, 91]], (x) => mul(hex("#c8903c"), x % 3 ? 1 : 0.7)).rect(4, 70, 8, 2, hex("#d8404a"));
  put(broom, 3.6, 0, Z - 0.2);

  // what is lying on the desks: seen from above on the wood, and standing on it
  const flat = (x: number, z: number, wd: number, d: number, img: Px) => w.floor(x - wd / 2, 0.733, z - d / 2, wd, d, { img }, { noOutline: true });
  const notes2 = (c: string, seed: number) => { const p = new Px(60, 40).rect(0, 0, 60, 40, hex("#fffdf6")).rect(29, 0, 2, 40, hex("#c8c0b4")).rect(0, 0, 60, 1, hex(c)).rect(0, 39, 60, 1, hex(c)); const q = rng(seed); for (let y = 5; y < 37; y += 4) for (const a of [4, 34]) if (q.chance(0.85)) p.rect(a, y, q.int(8, 21), 2, q.chance(0.16) ? hex("#e8606a") : hex("#8a92b0")); if (seed % 2) p.rect(36, 18, 18, 14, hex("#cfe8f6")).ellipse(45, 25, 5, 5, hex("#f08a6a")); return p; };
  const sketch = new Px(60, 44).rect(0, 0, 60, 44, hex("#fffdf6")).rect(4, 4, 52, 24, hex("#9ad8ff")).rect(4, 24, 52, 14, hex("#8ad08a")).ellipse(44, 12, 6, 6, hex("#ffd84a")).ellipse(20, 20, 9, 8, hex("#ff9fc4")).rect(19, 24, 3, 10, hex("#8a5a3a"));
  const cloth = new Px(60, 44).rect(0, 0, 60, 44, (x, y) => ((x >> 3) + (y >> 3)) % 2 ? hex("#e8606a") : hex("#fff0ec"));
  flat(0.24, 3.06, 0.3, 0.22, notes2("#4a86d8", 5)); flat(-2.1, 3.08, 0.3, 0.22, notes2("#5aa86a", 8)); flat(1.2, 4.28, 0.3, 0.22, notes2("#e8a03a", 3)); flat(1.36, 3.08, 0.34, 0.26, sketch); flat(0.1, 2.02, 0.36, 0.28, cloth); flat(-1.05, 2.04, 0.34, 0.24, notes2("#d8584a", 7)); flat(-2.2, 4.3, 0.3, 0.22, sketch); flat(-1.05, 5.04, 0.3, 0.22, notes2("#4a86d8", 4)); flat(2.5, 4.28, 0.3, 0.22, notes2("#8a6ab0", 6));
  const bottle = (c: string, k = 1) => new Px(Math.round(12 * k), Math.round(36 * k)).each(() => undefined).rect(0, 8 * k, 12 * k, 28 * k, (x) => mul(hex(c), x < 3 * k ? 1.3 : x > 9 * k ? 0.7 : 1)).rect(2 * k, 2 * k, 8 * k, 6 * k, hex("#f4f4f4")).rect(1 * k, 18 * k, 10 * k, 5 * k, hex("#ffffff"));
  const pencils = new Px(34, 12).round(0, 2, 34, 9, 4, (_, y) => mul(hex("#f0b83c"), y < 5 ? 1.2 : 0.95)).rect(3, 5, 28, 1, hex("#8a5a20")).rect(28, 5, 3, 3, hex("#fff6dc"));
  const bento = new Px(46, 24).round(1, 6, 44, 17, 3, (x, y) => mul(hex("#3a6a9a"), y < 9 ? 1.25 : (x + y) % 9 < 2 ? 1.3 : 1)).poly([[14, 7], [23, 1], [32, 7], [23, 11]], hex("#5a90c0")).poly([[8, 5], [22, 4], [14, 9]], hex("#4a7aac"));
  const cap = new Px(38, 20).ellipse(19, 11, 14, 9, hex("#f4e8c8")).ellipse(19, 14, 18, 4, hex("#e8d4a4")).rect(6, 10, 26, 3, hex("#e8505a"));
  const paperCrane = (c: string) => new Px(22, 18).poly([[11, 14], [1, 3], [8, 16]], mul(hex(c), 0.8)).poly([[11, 14], [21, 2], [14, 16]], hex(c)).poly([[6, 14], [16, 14], [11, 18]], mul(hex(c), 0.65)).line(16, 14, 20, 9, hex(c));
  put(bottle("#6ac0d8", 1), 0.42, 0.73, 3.12); put(pencils, 0.0, 0.73, 2.98); put(bottle("#ff9ab0", 0.8), 1.56, 0.73, 4.3); put(P.bookPile(4, 21, 36), -2.32, 0.73, 3.14); put(cap, 1.12, 0.73, 3.14); put(bento, -2.05, 0.73, 2.14); put(pencils, -0.8, 0.73, 2.12);
  put(paperCrane("#ff8aa8"), 1.52, 0.73, 3.02); put(paperCrane("#6ab8e8"), 1.1, 0.73, 5.0); put(P.bookPile(3, 25, 24), 2.4, 0.73, 5.05); put(bottle("#8ad08a", 0.7), 0.34, 0.73, 5.05); put(paperCrane("#ffd84a"), -2.36, 0.73, 4.32);
  // ball and sports bag in the aisle
  const ball = new Px(32, 32).ellipse(16, 16, 15, 15, (x, y) => mul(hex("#e8803a"), 1.2 - Math.hypot(x - 11, y - 9) * 0.032)).rect(15, 1, 1, 30, hex("#6a3018")).rect(1, 15, 30, 1, hex("#6a3018")).path([[6, 4], [11, 15], [6, 27]] as Pt[], hex("#6a3018"), 1).path([[26, 4], [21, 15], [26, 27]] as Pt[], hex("#6a3018"), 1);
  put(ball, 0.72, 0, 4.0);
  const sports = new Px(62, 34).round(2, 10, 58, 23, 7, (x, y) => mul(hex("#d8484a"), y < 14 ? 1.25 : x > 48 ? 0.72 : 1)).path([[16, 12], [20, 2], [40, 2], [45, 12]], hex("#fff0e0"), 2).rect(12, 10, 3, 23, hex("#fff0e0")).rect(46, 10, 3, 23, hex("#fff0e0")).rect(22, 19, 17, 7, hex("#fff0e0"));
  put(sports, -1.62, 0, 3.5);

  // desks in rows; hers is pushed back a little
  for (const [j, z] of [5.05, GIRL.z, 3.1, 2.05].entries())
    for (const [i, x] of [-2.15, GIRL.x, 0.15, 1.3, 2.45].entries()) {
      const hers = j === 1 && i === 1;
      deskSet(w, x, z, j * 7 + i * 3 + 1, { out: hers ? 0.1 : hash2(i, j, 5) * 0.06, turn: (hash2(i, j, 8) - 0.5) * 0.05, chair: !(j === 1 && i === 2), chairOpt: hers ? { layer: "chair" } : undefined, things: hers ? 2 : hash2(i, j, 6) > 0.8 ? 1 : 0 });
    }
  // she is drawn by the site; here she only throws a shadow
  const [gx, gy] = at(GIRL.x, 0.46, GIRL.z - 0.5);
  w.paste(pupil(STUDENT, "write", 0, LIGHT), gx - 66, gy - 141, GIRL.z - 0.5, {}, { hidden: true });

  sunlight(w, [-0.8, 0.62, 0.1], hex("#fff0d0"), 2.6, { group: "day", soft: 0.012 });
  w.area([LEFT + 0.3, 2.4, 1.2], [0, 0, 4.6], [0, -1.5, 0], hex("#d8e8ff"), 1.7, "day");
  sunlight(w, [-0.86, 0.36, -0.16], hex("#ff9a4a"), 3, { group: "gold", soft: 0.014 });
  w.area([LEFT + 0.3, 2.4, 1.2], [0, 0, 4.6], [0, -1.5, 0], hex("#ffb070"), 0.8, "gold");
  return w;
}

/** What the windows look out on: the tops of the cherry trees and the town below the school. */
function view(gold: boolean): Px {
  const w = 360;
  const h = 330;
  const p = skyGradient(w, h, gold ? ramp("#5a5aa8", "#8a68b0", "#d8809a", "#ffa070", "#ffc87a", "#ffe6a8") : ramp("#2f7fe0", "#4a98ea", "#72b6f2", "#a4d4f8", "#d0ecfc", "#eef9ff"), { curve: 1.1 });
  const tones = gold ? ramp("#b8688a", "#e08a84", "#ffb07a", "#ffd49a", "#fff0c4") : ramp("#8ab0e8", "#b0ccf4", "#d4e6fb", "#f0f8ff", "#ffffff");
  p.blit(billow(w, 170, { seed: 71, peaks: [[0.2, 0.16, 0.5], [0.5, 0.14, 0.92], [0.78, 0.16, 0.6], [1, 0.12, 0.8]], tones, lx: gold ? -0.7 : -0.4, ly: -0.7 }), 0, 60);
  p.blit(N.mountains(w, 60, { seed: 9, tones: gold ? ramp("#7a5a90", "#9a6a92", "#c07a8a") : ramp("#6a9ac8", "#7aacd4", "#94c0e0"), peak: 0.7, scale: 90 }), 0, 190);
  const r = rng(6);
  for (let x = -6; x < w; x += r.int(10, 22)) { const c = r.pick(gold ? ramp("#8a5a7a", "#a06a7a", "#74506e") : ramp("#a8c0d8", "#c8d4e0", "#98b4d0")); const t = r.int(14, 34); p.rect(x, 246 - t, r.int(12, 24), t + 90, c).rect(x, 246 - t, 20, 1, mul(c, 1.25)); for (let y = 250 - t; y < 246; y += 4) for (let a = x + 2; a < x + 16; a += 4) if (r.chance(0.4)) p.rect(a, y, 2, 2, gold ? hex("#ffe08a") : hex("#e8f6ff")); }
  const pink = gold ? ramp("#b85a80", "#e07a94", "#ff9e9a", "#ffc8a8") : ramp("#e88ab4", "#f8a8c8", "#ffc4dc", "#ffe4ee");
  for (let k = 0; k < 2600; k++) { const x = r.range(-10, w + 10); const top = 236 + Math.sin(x / 34) * 12 + fbm(x / 24, 1, 3, 3) * 26; const y = top + Math.pow(r(), 1.2) * 90; const d = clamp((y - top) / 60 + r.range(-0.25, 0.25)); p.ellipse(x, y, r.range(1.5, 3.4), r.range(1.2, 2.6), pink[clamp(Math.floor((1 - d) * 4), 0, 3)]); }
  // the first window reaches higher than the painted sky
  return new Px(w, h + 40).rect(0, 0, w, 41, (x) => p.get(x, 0) ?? null).blit(p, 0, 40);
}

/** Thin white curtain that fills with wind. Frame 0 hangs almost still. */
function curtain(f: number, n: number): Px {
  const w = 130;
  const h = 236;
  const p = new Px(w, h);
  const ph = (f / n) * Math.PI * 2;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const wind = 0.55 + 0.45 * Math.sin(ph - v * 2.2);
    const l = 6 + Math.pow(v, 1.5) * 16 * wind;
    const r = 34 + Math.sin(Math.pow(v, 1.25) * Math.PI * 0.86) * 52 * wind + v * 22 * Math.sin(ph - v * 3.4);
    for (let x = Math.floor(l); x < r; x++) {
      const u = (x - l) / (r - l);
      const fold = Math.sin(u * 19 + v * 2.4 + Math.sin(ph + v * 3) * 0.8) * 0.5 + Math.sin(u * 8 - v * 3 + ph) * 0.35;
      const k = clamp(0.8 + fold * 0.24 + u * 0.05);
      const q = Math.floor(k * 6 + bayer4(x, y) * 0.8) / 6;
      p.set(x, y, mix(hex("#a8bce0"), hex("#ffffff"), clamp(q)), y > h - 4 ? 1 : 0.88);
    }
  }
  return p;
}

const DOODLES: Pt[][][] = [
  // sun, flower, cat, cloud with rain, rice ball, star, heart, ghost
  [[[6, 3], [10, 3], [13, 6], [13, 10], [10, 13], [6, 13], [3, 10], [3, 6], [6, 3]], [[8, 0], [8, 1]], [[8, 15], [8, 16]], [[0, 8], [1, 8]], [[15, 8], [16, 8]], [[2, 2], [3, 3]], [[14, 2], [13, 3]], [[2, 14], [3, 13]], [[14, 14], [13, 13]], [[6, 7], [6, 8]], [[10, 7], [10, 8]], [[6, 10], [8, 11], [10, 10]]],
  [[[8, 5], [10, 3], [8, 0], [6, 3], [8, 5]], [[8, 5], [11, 6], [14, 4], [11, 3], [9, 4]], [[8, 5], [5, 6], [2, 4], [5, 3], [7, 4]], [[8, 6], [10, 9], [8, 10], [6, 9], [8, 6]], [[8, 10], [8, 17]], [[8, 15], [12, 12]], [[8, 16], [4, 13]]],
  [[[2, 6], [2, 0], [6, 3], [11, 3], [15, 0], [15, 6], [16, 10], [13, 14], [4, 14], [1, 10], [2, 6]], [[5, 7], [5, 8]], [[12, 7], [12, 8]], [[7, 10], [8, 11], [9, 10]], [[-2, 9], [2, 10]], [[-2, 12], [2, 11]], [[19, 9], [15, 10]], [[19, 12], [15, 11]]],
  [[[3, 8], [0, 6], [2, 3], [5, 3], [8, 0], [12, 2], [15, 3], [17, 6], [14, 8], [3, 8]], [[4, 11], [3, 13]], [[8, 11], [7, 13]], [[12, 11], [11, 13]], [[6, 14], [5, 16]], [[10, 14], [9, 16]]],
  [[[8, 0], [15, 11], [14, 14], [2, 14], [1, 11], [8, 0]], [[5, 14], [5, 9], [11, 9], [11, 14]], [[6, 6], [6, 6]], [[10, 6], [10, 6]]],
  [[[8, 0], [10, 6], [16, 6], [11, 10], [13, 16], [8, 12], [3, 16], [5, 10], [0, 6], [6, 6], [8, 0]]],
  [[[8, 14], [1, 7], [1, 3], [4, 0], [8, 4], [12, 0], [15, 3], [15, 7], [8, 14]]],
  [[[2, 15], [2, 5], [5, 1], [11, 1], [14, 5], [14, 15], [11, 12], [8, 15], [5, 12], [2, 15]], [[6, 5], [6, 6]], [[10, 5], [10, 6]], [[7, 9], [9, 9]]],
];

const plane = (f: number): Px => {
  const p = new Px(28, 18);
  const d = [0, 1, 2, 1][f];
  p.poly([[1, 7 + d], [27, 3], [10, 12]], hex("#ffffff")).poly([[10, 12], [27, 3], [13, 16]], hex("#c8d4ec")).poly([[6, 10 + d * 0.5], [27, 3], [10, 12]], hex("#e8eefa"));
  return p;
};

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("anime/classroom", W, H);
  addBaked(art, await bake(room(), ["main", "chair"], q, { exposure: 1.0, outline: 0.4, glow: 0 }));
  art.add("viewDay", view(false), { x: 0, y: 0, trim: false }).add("viewGold", view(true), { x: 0, y: 0, trim: false });
  art.frames("curtain", Array.from({ length: 8 }, (_, f) => curtain(f, 8)));

  (["write", "dream", "stretch"] as const).forEach((pose) => art.frames(pose, [0, 1, 2, 3].map((f) => pupil(STUDENT, pose, f, LIGHT))));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#3a2c38"), hex("#ffe2b8"), f)));

  addFigures(art, (x, y) => (hash2(x, y, 9) > 0.92 ? hex("#c8dcd0") : hex("#fffdf2")));
  // chalk
  const white = hex("#fbfbf0");
  const chalked = (s: string) => bigText("s12", s, (x, y) => (hash2(x, y, 9) > 0.88 ? hex("#b8ccc0") : hash2(x >> 1, y, 4) > 0.9 ? hex("#d8e4da") : white), { gap: 1 });
  art.add("wordFocus", chalked("がんばろう"), { trim: false }).add("wordShort", chalked("ひとやすみ"), { trim: false }).add("wordLong", chalked("おつかれさま"), { trim: false });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(124, 14); const f = (x: number, y: number) => mul(c, 0.84 + hash2(x, y, 6) * 0.16); text(p, "s12", jp, 36, 1, f, { align: "center", gap: 3 }); text(p, "s12", en, 86, 1, f, { align: "center", gap: 2 }); return p; };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ffe08a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#9ae0ff")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#ffb0c4")), { trim: false });
  const cols = ramp("#ffe08a", "#ffa8bc", "#ffffff", "#9ad8ff", "#ffffff", "#ffe08a", "#ff9ab0", "#c8f0d0");
  art.frames("doodle", DOODLES.map((d, i) => chalk(new Px(30, 26), d, cols[i], 30 + i, 4, 2, 1.25)));
  // a tally for the sessions of the day: the five strokes of 正
  const stroke: Pt[][] = [[[1, 1], [12, 1]], [[7, 1], [7, 12]], [[7, 6], [12, 6]], [[3, 6], [3, 12]], [[0, 12], [14, 12]]];
  art.frames("tally", stroke.map((s, i) => chalk(new Px(16, 15), [s, s.map(([x, y]): Pt => [x + (s[0][0] === s[1][0] ? 1 : 0), y + (s[0][0] === s[1][0] ? 0 : 1)])], white, 60 + i)));
  const duty = new Px(20, 78);
  const cf = (x: number, y: number) => mul(white, 0.84 + hash2(x, y, 12) * 0.16);
  text(duty, "s10", "日直", 5, 2, cf, { vertical: true, gap: 1 });
  duty.rect(9, 27, 1, 5, cf);
  text(duty, "s10", "春野", 5, 36, cf, { vertical: true, gap: 1 });
  art.add("duty", duty, { trim: false });
  art.frames("plane", [0, 1, 2, 3].map(plane));
  // beams of light full of dust
  const beam = new Px(420, 330);
  beam.each((x, y) => { let v = 0; for (const [a, wd] of [[0, 60], [96, 50], [180, 40]] as const) { const u = (x - a - y * 0.95) / wd; if (u > 0 && u < 1) v += Math.sin(u * Math.PI) * (1 - y / 330) * smooth(0, 60, x); } if (v * 0.85 > bayer4(x, y)) beam.set(x, y, [30, 26, 16]); });
  art.add("beam", beam, { trim: false });
  return art;
}
