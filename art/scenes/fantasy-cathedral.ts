import { SceneArt, addBaked, addDigits } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs, spark } from "../lib/bits";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, shade, smooth } from "../lib/color";
import { stonework, sunlight } from "../lib/daylight";
import { text } from "../lib/font";
import { Mason } from "../lib/gothic";
import { fbm, hash2, rng } from "../lib/noise";
import { Outline } from "../lib/outline-font";
import { Px, glow } from "../lib/px";
import { type Light, Relief } from "../lib/relief";
import { type Mat, type Quality, type Vec, World } from "../lib/rt";
import { cloudBank } from "../lib/sky";

/** A cathedral over a dark valley, seen from the river at its feet. Its rose window fills with light as the session goes on. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 404;
const EYE = 2.6;
const F = 460;
const PETALS = 12;
/** Texture pixels per metre of wall. */
const T = 8;
/** The clock hangs in the sky to the left of the towers. */
export const C = 292;

const STONE = ramp("#6e678c", "#7d759b", "#8d85a9", "#9e96b6", "#b2abc6");
const ROCK = ramp("#2c2742", "#38314e", "#463e5c", "#554b69");
const WARM = hex("#ffb657");

// ───────────────────────── building ─────────────────────────

/** Which petal of the rose a point belongs to, or -1 for stone. */
function petal(dx: number, dy: number): number {
  const d = Math.hypot(dx, dy);
  if (d < 5) return PETALS;
  const a = Math.atan2(dx, -dy);
  const i = Math.floor((((a / (Math.PI * 2)) * PETALS + 0.5) % PETALS + PETALS) % PETALS);
  const mid = (i / PETALS) * Math.PI * 2;
  // coordinates along and across the petal
  const u = dx * Math.sin(mid) - dy * Math.cos(mid);
  const v = dx * Math.cos(mid) + dy * Math.sin(mid);
  if (Math.hypot(u - 26.2, v) < 4.1) return i;
  if (u > 8 && u < 21.5 && Math.abs(v) < Math.min(u * 0.2, 0.9 + (21.5 - u) * 0.62)) return i;
  return -1;
}

function rose(R: Relief, m: Mason, cx: number, cy: number) {
  const r = 33;
  const ring = R.newId();
  const web = R.newId();
  const big = r + 5;
  for (let y = cy - big; y <= cy + big; y++)
    for (let x = cx - big; x <= cx + big; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > big) continue;
      const nx = dx / d;
      const ny = dy / d;
      if (d > r - 1) {
        // moulded ring: outer slope, bright ridge, inner slope into the wall
        const t = (d - r + 1) / 6;
        const s = t > 0.62 ? 0.75 : t > 0.35 ? 0 : -0.8;
        m.dot(x, y, 14 + Math.sin(t * Math.PI) * 4, [nx * s, ny * s, 0.65], ring, t > 0.35 && t < 0.62 ? 1.35 : t < 0.18 ? 0.55 : 1);
        continue;
      }
      if (petal(dx, dy) >= 0) R.dot(x, y, 0, 0, 1, 2, { c: mix(hex("#0e0c20"), hex("#25234a"), hash2(x >> 1, y >> 1, 5) * 0.7), spec: 0.5, gloss: 10 }, web);
      else m.dot(x, y, 6, [nx * 0.12, ny * 0.12 - 0.05, 1], web, 1.12);
    }
}

/** A wall carved flat, ready to be hung on the ray tracer. Lit windows give light of their own. */
function carve(w: number, h: number, draw: (m: Mason, R: Relief) => void, seed: number): { img: Px; emit: Px } {
  const R = new Relief(w, h);
  draw(new Mason(R, STONE, seed), R);
  const out = R.light([{ color: hex("#ffffff"), power: 0.62, dir: [-0.5, -0.62, 0.6], wrap: 0.1, shadow: 0.7 }], { sky: hex("#ffffff"), ground: hex("#b8b0c8"), ambient: 0.5, exposure: 1.1, ao: 1.2, outline: 0.4, size: 6 });
  const emit = new Px(w, h);
  const lit = out.groups.win;
  if (lit) lit.each((x, y, i) => { const k = Math.max(lit.d[i], lit.d[i + 1], lit.d[i + 2]); if (!lit.d[i + 3] || k < 40) return; out.base.set(x, y, lit.get(x, y)); emit.set(x, y, [255, 255, 255]); emit.d[i + 3] = 235; });
  return { img: out.base, emit };
}

const dark = (R: Relief, c: string) => (x: number, y: number, _d: number, z: number) => R.dot(x, y, 0, 0, 1, z, { c: hex(c) }, 0);
const TW = 9;
const TH = 27;
const NW = 11;
const NH = 19;

const towerFace = (seed: number, door: boolean) => carve(TW * T, TH * T, (m, R) => {
  const w = TW * T;
  const h = TH * T;
  const cx = w / 2;
  m.block(0, w, 0, h, 4);
  for (const s of [-1, 1]) m.arch(cx + s * 11.5, 10, 74, 20, 4, { orders: 2, step: 2, fill: dark(R, "#0c0a1c") });
  for (const s of [-1, 1]) { m.shaft(cx + s * 23, 6, 78, 8, 3); }
  m.shaft(cx, 6, 78, 8, 3);
  m.ledge(0, w, 0, 10, 5).ledge(0, w, 80, 9, 5);
  m.gallery(11, w - 11, 87, 101, 5, 6).ledge(6, w - 6, 101, 8, 4);
  m.arch(cx, 110, 156, 30, 4, { orders: 2, lights: 2, glass: { lit: WARM, group: "win", strength: 0.9 } });
  for (const s of [-1, 1]) m.shaft(cx + s * 19, 108, 157, 8);
  m.ledge(0, w, 160, 9, 5);
  if (door) { m.gable(cx, 198, 46, 34, 9, { eye: 5 }); m.arch(cx, 180, h, 30, 9, { orders: 3, fill: dark(R, "#1c1424") }); }
  else m.arch(cx, 172, h - 6, 24, 4, { orders: 2, lights: 2, glass: { lit: WARM, group: "win", strength: 0.75 } });
  for (const s of [-1, 1]) {
    const e = cx + s * (w / 2 - 6);
    m.block(e - 5, e + 5, 0, 84, 12).block(e - 6, e + 6, 84, 164, 14).block(e - 6, e + 6, 164, h, 17);
    m.ledge(e - 6, e + 6, 82, 15, 5).ledge(e - 6, e + 6, 162, 18, 5);
    m.arch(e, 96, 122, 8, 14, { orders: 0, fill: dark(R, "#17132a") }).statue(e, 121, 17, 13);
    m.gable(e, 20, 10, 14, 14);
  }
}, seed);

/** Front of the nave: portal, rose window, gallery and the gable of the roof. */
const nave0 = () => carve(NW * T, (NH + 7) * T, (m, R) => {
  const w = NW * T;
  const h = (NH + 7) * T;
  const cx = w / 2;
  const top = 7 * T;
  m.gable(cx, top + 2, w + 6, top - 2, 6, { eye: 9 });
  m.block(0, w, top, h, 4, { bevel: 0 });
  m.gallery(2, w - 2, top + 4, top + 22, 9, 6).ledge(0, w, top + 1, 8, 4).ledge(0, w, top + 22, 8, 4);
  rose(R, m, cx, top + 66);
  m.ledge(0, w, top + 106, 9, 4);
  m.gable(cx, h - 20, 62, 40, 14, { eye: 7 });
  for (const s of [-1, 1]) m.pinnacle(cx + s * 32, h, 8, 50, 14);
  m.arch(cx, h - 46, h, 46, 15, { orders: 4, fill: (x, y, _d, z) => R.dot(x, y, 0, 0, 1, z, { c: Math.abs(x + 0.5 - cx) < 1 ? hex("#120c16") : mul((x + 60) % 4 === 0 ? hex("#33202c") : hex("#5a3a44"), y % 14 < 2 ? 0.5 : 1) }, 0) });
}, 7);

/** Side of the nave, five bays, each with a tall lit window. */
const BAY = 8;
const BAYS = 5;
const sideWall = () => carve(BAY * BAYS * T, NH * T, (m) => {
  const w = BAY * BAYS * T;
  m.block(0, w, 0, NH * T, 4, { bevel: 0 });
  for (let k = 0; k < BAYS; k++) { const cx = (k + 0.5) * BAY * T; m.arch(cx, 20, 86, 40, 4, { orders: 2, lights: 2, glass: { lit: WARM, group: "win", strength: 0.95 } }).gable(cx, 22, 44, 22, 5, { eye: 4 }); }
  m.ledge(0, w, 0, 9, 4).ledge(0, w, 92, 8, 4);
  for (let x = 2; x < w; x += 6) m.block(x, x + 2, 4, 12, 8, { bevel: 0 });
}, 11);
const aisle = () => carve(BAY * BAYS * T, 9 * T, (m) => {
  const w = BAY * BAYS * T;
  m.block(0, w, 0, 9 * T, 4, { bevel: 0 });
  for (let k = 0; k < BAYS; k++) m.arch((k + 0.5) * BAY * T, 14, 60, 30, 4, { orders: 2, lights: 2, glass: { lit: WARM, group: "win", strength: 0.8 } });
  m.ledge(0, w, 0, 9, 5).ledge(0, w, 64, 9, 4);
}, 13);

const slate = (w: number, h: number) => new Px(w, h).rect(0, 0, w, h, (x, y) => mul(hex("#4a4670"), ((y % 5 === 0 ? 0.6 : 1) * ((x + (Math.floor(y / 5) % 2) * 3) % 6 === 0 ? 0.8 : 1)) * (0.85 + hash2(x >> 2, y >> 2, 4) * 0.3)));

const FEET = 11;
const ANG = 0.62;
const U: Vec = [-Math.cos(ANG), 0, Math.sin(ANG)];
const V: Vec = [Math.sin(ANG), 0, Math.cos(ANG)];
const CORNER: Vec = [22.5, FEET, 72];
/** From the corner of the near tower: `a` metres along the front (to the left), `b` along the nave (away), `y` up. */
const at = (a: number, b: number, y: number): Vec => [CORNER[0] + U[0] * a + V[0] * b, FEET + y, CORNER[2] + U[2] * a + V[2] * b];
const sub3 = (p: Vec, q: Vec): Vec => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];

function world(): { w: World; path: [number, number, number][] } {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.2, 0.16, 0.36];
  w.ground = [0.2, 0.07, 0.2];
  w.fog = { color: [110, 52, 130], density: 0.0042, start: 52 };
  // walls between two points, seen from the front (texture runs from p to q)
  const wall = (p: Vec, q: Vec, h: number, mat: Mat, o = {}) => w.quad([p[0], p[1] + h, p[2]], sub3(q, p), [0, -h, 0], mat, o);
  const tri = (p: Vec, q: Vec, tip: Vec, mat: Mat) => { const e = sub3(q, p); const o: Vec = [tip[0] - e[0] / 2, tip[1], tip[2] - e[2] / 2]; w.quad(o, e, sub3(p, o), mat, { noOutline: true }); };
  const spireTex = (wd: number, h: number, seed: number) => carve(wd, h, (m) => { m.spire(wd / 2, h, wd - 2, h - 2, 4, { crockets: 7, vents: wd > 40 }); }, seed).img;
  /** Pointed roof over a square, `s` metres wide, with its corner at (a, b). */
  const cone = (a: number, b: number, s: number, y: number, h: number, tex: Px) => {
    const tip = at(a + s / 2, b + s / 2, y + h);
    tri(at(a + s, b, y), at(a, b, y), tip, { img: tex });
    tri(at(a, b, y), at(a, b + s, y), tip, { img: tex });
    tri(at(a + s, b + s, y), at(a + s, b, y), tip, { img: tex });
  };
  const block = (a: number, b: number, sa: number, sb: number, y: number, h: number, front: Mat, side: Mat) => {
    wall(at(a + sa, b, y), at(a, b, y), h, front);
    wall(at(a, b, y), at(a, b + sb, y), h, side);
    wall(at(a + sa, b + sb, y), at(a + sa, b, y), h, side);
    wall(at(a, b + sb, y), at(a + sa, b + sb, y), h, side);
  };
  const plain = (wd: number, h: number, seed: number) => ({ img: carve(Math.max(4, Math.round(wd * T)), Math.round(h * T), (m) => m.block(0, Math.round(wd * T), 0, Math.round(h * T), 4, { bevel: 1 }), seed).img });
  const needle = spireTex(14, 46, 5);
  const pinnacle = (a: number, b: number, y: number, s: number, h: number) => { const p = plain(s, h * 0.4, 9); block(a, b, s, s, y, h * 0.4, p, p); cone(a - s * 0.1, b - s * 0.1, s * 1.2, y + h * 0.4, h * 0.6, needle); };

  // towers with their spires
  const big = spireTex(72, 150, 3);
  for (const a of [0, TW + NW]) {
    const f = towerFace(17 + a, true);
    const s = towerFace(23 + a, false);
    block(a, 0, TW, TW, 0, TH, { ...f, group: "win", gain: 1.7 }, { ...s, group: "win", gain: 1.7 });
    cone(a + 0.7, 0.7, TW - 1.4, TH, 19, big);
    for (const [x, z] of [[0, 0], [TW - 1.6, 0], [0, TW - 1.6], [TW - 1.6, TW - 1.6]] as const) pinnacle(a + x, z, TH, 1.6, 7.5);
  }
  // front of the nave
  const f0 = nave0();
  wall(at(TW + NW, 0.8, 0), at(TW, 0.8, 0), NH + 7, { ...f0, group: "win", gain: 1.7 });
  const petals = Array.from({ length: PETALS }, () => [new Px(NW * T, (NH + 7) * T), new Px(NW * T, (NH + 7) * T)] as const);
  const glass = ramp("#2f6bff", "#5a4bff", "#a63cf0", "#ff3f86", "#ff6a3c", "#ffb63c");
  const cx = (NW * T) / 2;
  const cy = 7 * T + 66;
  petals[0][0].each((x, y) => {
    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    const k = petal(dx, dy);
    if (k < 0 || Math.hypot(dx, dy) > 32) return;
    const i = Math.min(PETALS - 1, k);
    const d = Math.hypot(dx, dy);
    const c = k === PETALS ? hex("#ffe9a0") : d > 21.6 ? glass[(i % 2) * 3 + 2 - (Math.floor(d) % 2)] : glass[clamp(Math.floor(((21 - d) / 13) * 6), 0, 5)];
    petals[i][0].set(x, y, mix(c, [255, 255, 255], 0.12));
    petals[i][1].set(x, y, [255, 255, 255]);
  });
  petals.forEach(([img, emit], i) => wall(at(TW + NW, 0.77 - i * 0.001, 0), at(TW, 0.77 - i * 0.001, 0), NH + 7, { img, emit, gain: 1.5, group: `petal${i}` }, { noShadow: true, noOutline: true }));

  // nave, aisle and the buttresses that hold them up
  const L = BAY * BAYS;
  const b0 = TW;
  const side: Mat = { ...sideWall(), group: "win", gain: 1.7 };
  wall(at(TW, b0, 0), at(TW, b0 + L, 0), NH, side);
  const ridge = NH + 8.5;
  const p0 = at(TW, b0 - 6, NH);
  const r0 = at(TW + NW / 2, b0 - 6, ridge);
  w.quad(r0, sub3(at(TW + NW / 2, b0 + L, ridge), r0), sub3(p0, r0), { img: slate(300, 70) });
  const out = 4.6;
  const low: Mat = { ...aisle(), group: "win", gain: 1.7 };
  wall(at(TW - out, b0, 0), at(TW - out, b0 + L, 0), 9, low);
  const e0 = at(TW, b0, 12.5);
  w.quad(e0, sub3(at(TW, b0 + L, 12.5), e0), sub3(at(TW - out, b0, 9), e0), { img: slate(300, 40) });
  const fly = new Px(60, 74);
  fly.each((x, y) => { const v = x / 60; const up = 4 + v * v * 40; const lo = up + 7 + (v > 0.82 ? (v - 0.82) * 190 : 0); if (y > up && y < lo) fly.set(x, y, mul(STONE[2], y < up + 2 ? 1.25 : y > lo - 2 ? 0.55 : 0.92)); });
  for (let k = 0; k <= BAYS; k++) {
    const b = b0 + k * BAY - 0.5;
    const pier = plain(1.3, 13, 31 + k);
    block(TW - out - 1.6, b, 1.6, 1.3, 0, 13, pier, pier);
    pinnacle(TW - out - 1.5, b, 13, 1.3, 7);
    const s = at(TW, b + 0.6, 0);
    wall([s[0], s[1] + 8.5, s[2]], [at(TW - out - 0.8, b + 0.6, 0)[0], s[1] + 8.5, at(TW - out - 0.8, b + 0.6, 0)[2]], 9.5, { img: fly });
  }
  // little spire over the crossing
  pinnacle(TW + NW / 2 - 1.2, b0 + 22, ridge - 1, 2.4, 17);

  // terrace on its high wall, with stairs down to the valley
  const D = 9;
  const a0 = -9;
  const a1 = TW * 2 + NW + 9;
  const paving = stonework(300, 200, ramp("#5c5676", "#686284", "#746e90"), 41, 9);
  w.quad(at(a1, b0 + L, 0), sub3(at(a0, b0 + L, 0), at(a1, b0 + L, 0)), sub3(at(a1, -D, 0), at(a1, b0 + L, 0)), { img: paving });
  const rampart = (len: number, seed: number) => carve(Math.round(len * T), FEET * T + 8, (m, R) => {
    const wd = Math.round(len * T);
    m.block(0, wd, 8, FEET * T + 8, 4, { bevel: 0 });
    for (let x = 0; x < wd; x += 40) { m.arch(x + 20, 22, FEET * T, 26, 4, { orders: 2, fill: dark(R, "#1c1730") }); m.block(x - 4, x + 4, 4, FEET * T + 8, 10); }
    for (let x = 0; x < wd; x += 8) m.block(x, x + 5, 0, 9, 7);
    m.ledge(0, wd, 9, 10, 5);
  }, seed).img;
  const mid = TW + NW / 2;
  const half = 5.2;
  wall(at(a1, -D, -FEET), at(mid + half, -D, -FEET), FEET + 1, { img: rampart(a1 - mid - half, 51) });
  wall(at(mid - half, -D, -FEET), at(a0, -D, -FEET), FEET + 1, { img: rampart(mid - half - a0, 53) });
  wall(at(a0, -D, -FEET), at(a0, b0 + L, -FEET), FEET + 1, { img: rampart(D + b0 + L, 57) });
  const RUN = 20;
  const steps = new Px(88, 200).rect(0, 0, 88, 200, (x, y) => mul(hex("#8d86a8"), (y % 5 === 0 ? 1.4 : y % 5 === 1 ? 1.1 : y % 5 === 4 ? 0.5 : 0.85) * (0.9 + hash2(x >> 3, y >> 2, 3) * 0.16)));
  const s0 = at(mid + half, -D, 0);
  w.quad(s0, sub3(at(mid - half, -D, 0), s0), sub3(at(mid + half, -D - RUN, -FEET), s0), { img: steps });
  for (const a of [mid + half, mid - half]) {
    // side walls of the stairs with a lamp at each end
    const t = new Px(100, 60).each(() => {}).rect(0, 0, 100, 60, (x, y) => (y < (x / 100) * 52 ? null : mul(STONE[1], (y < (x / 100) * 52 + 3 ? 1.4 : 0.8) * (0.9 + hash2(x >> 2, y >> 2, 6) * 0.2))));
    const p = at(a, -D, 0);
    const q = at(a, -D - RUN, 0);
    w.quad([p[0], p[1] + 1.4, p[2]], sub3(q, p), [0, -FEET - 1.4, 0], { img: t }, {});
    for (const [d, y] of [[D, 1], [D + RUN, -FEET + 1]] as const) { const c = at(a, -d, y); w.pole(c[0], c[2], 0.5, FEET + y - 2, FEET + y + 1.2, { color: STONE[2] }); w.ball(c[0], FEET + y + 2, c[2], 0.7, 0.9, 0.7, { color: hex("#ffd080"), emit: 1, group: "lamp" }, { noShadow: true }); w.bulb(c[0], FEET + y + 2, c[2] - 1, 0.7, hex("#ffb04a"), 26, "lamp"); }
  }
  const door = at(mid, -2.5, 3);
  w.bulb(door[0], door[1], door[2], 1.4, hex("#ffb24e"), 120, "door");

  // valley floor: a river between banks of dark grass
  const bank = new Px(400, 700);
  const wet = new Px(400, 700);
  bank.rect(0, 0, 400, 700, (x, y) => {
    const river = Math.abs(x - 214 - Math.sin(y / 70) * 26 - Math.sin(y / 23) * 6) - 34 - 12 * fbm(y / 14, 3, 2, 5);
    const water = river < 0;
    const v = water ? 215 : 0;
    wet.set(x, y, [v, v, v]);
    return water ? hex("#241c44") : mul(river < 5 ? hex("#5c5474") : ramp("#30323f", "#383a48", "#42404f")[Math.floor(fbm(x / 9, y / 9, 3, 7) * 3)], 0.86 + hash2(x, y, 3) * 0.26);
  });
  w.floor(-46, 0, 3, 100, 90, { img: bank, wet }, { noOutline: true });

  sunlight(w, [-0.78, 0.5, -0.5], hex("#b4c0ff"), 1.15, { soft: 0.05 });
  sunlight(w, [0.9, 0.24, 0.12], hex("#ff4a9e"), 1.35, { soft: 0.12 });
  const st = at(mid + 26, -34, 46);
  w.bulb(st[0], st[1], st[2], 3, hex("#ffd38a"), 420, "star");

  // the way of the procession: along the river, to the stairs and up to the door
  const foot = at(mid, -D - RUN, -FEET);
  const way: Vec[] = [[-7.5, 0, 13], [-6.4, 0, 17], [-7.6, 0, 23], [-9, 0, 30], [-6, 0, 37], foot, at(mid, -D, 0), at(mid, -0.5, 0)];
  const path = way.map(([x, y, z]): [number, number, number] => { const [a, b] = w.project(x, y, z); return [Math.round(a), Math.round(b), Math.round((F / z) * 1.75 * 10) / 10]; });
  return { w, path };
}

/** Craggy stone: `top` gives its upper edge at each column. */
function crag(R: Relief, x0: number, x1: number, top: (x: number) => number, z: number, seed: number, lean = 0) {
  R.field(x0, 200, x1 - x0, H - 200, (x, y) => {
    if (y < top(x)) return undefined;
    const u = x + (y - 360) * lean;
    const ridge = 1 - Math.abs(fbm(u / 27, y / 64, 3, seed) * 2 - 1);
    const block = 1 - Math.abs(fbm(u / 12 + 7, y / 30, 3, seed + 6) * 2 - 1);
    return z + ridge * 30 + block * 13 + fbm(u / 7, y / 10, 2, seed + 4) * 3;
  }, {
    c: (x, y) => mul(ROCK[clamp(Math.floor(fbm(x / 11, y / 19, 4, seed + 9) * 5 - 0.4), 0, 3)], (y - top(x) < 3 ? 1.25 : 1) * (0.9 + hash2(x, y, seed) * 0.2) * (fbm((x + (y - 360) * lean) / 12 + 7, y / 30, 3, seed + 6) > 0.485 && fbm((x + (y - 360) * lean) / 12 + 7, y / 30, 3, seed + 6) < 0.515 ? 0.5 : 1)),
    spec: 0.1, gloss: 5,
  });
}

/** Cliffs close by on both sides, dark against the valley. */
function cliffs(): Relief {
  const R = new Relief(W, H);
  const jag = (x: number, s: number, a: number) => (1 - Math.abs(fbm(x / 21, 3, 4, s) * 2 - 1)) * a + (fbm(x / 5, 9, 2, s) - 0.5) * 7;
  crag(R, 0, 200, (x) => 262 - jag(x, 41, 46) + 310 * smooth(60, 196, x) ** 1.5, 40, 41, 0.12);
  crag(R, 562, W, (x) => 300 - jag(x, 47, 54) + 300 * smooth(724, 566, x) ** 1.4, 34, 47, -0.12);
  return R;
}

const LIGHTS: Light[] = [
  // cold light from the planets on the left, magenta from the cloud behind
  { color: hex("#a9b8ff"), power: 1.25, dir: [-0.74, -0.5, 0.42], wrap: 0.04, shadow: 0.9 },
  { color: hex("#ff4a9e"), power: 1.7, dir: [0.92, -0.12, -0.12], wrap: 0.06, shadow: 0.5 },
  { color: hex("#d24ad0"), power: 0.7, dir: [-0.94, -0.05, -0.1], wrap: 0.04 },
];
const LIT = { sky: hex("#6a55b0"), ground: hex("#5a2360"), ambient: 0.4, exposure: 1.25, ao: 1.35, outline: 0.46, size: 7 };

// ───────────────────────── heavens ─────────────────────────

function nebula(): Px {
  const p = new Px(W, 460);
  const deep = ramp("#04030d", "#080616", "#0f0a24", "#180d33", "#220f40", "#2c1149");
  const gas = ramp("#2c1149", "#431354", "#661865", "#8f1f70", "#b92d77", "#dd457d", "#f46a88", "#ff9a94");
  return p.rect(0, 0, W, 460, (x, y) => {
    const wx = (fbm(x / 80, y / 80, 3, 71) - 0.5) * 70;
    const wy = (fbm(x / 80 + 9, y / 80, 3, 72) - 0.5) * 52;
    const n = fbm((x + wx) / 84, (y + wy) / 54, 6, 73) + (fbm(x / 9, y / 8, 3, 79) - 0.5) * 0.16;
    const band = Math.exp(-(((y - 318 + (x - 400) * 0.1) / 86) ** 2));
    const plume = Math.exp(-(((x - 676) / 108) ** 2) - ((y - 232) / 104) ** 2) + 0.75 * Math.exp(-(((x - 178) / 120) ** 2) - ((y - 262) / 70) ** 2);
    const quiet = 1 - 0.75 * Math.exp(-(((x - C) / 100) ** 2) - ((y - 160) / 56) ** 2);
    const env = clamp(band * 0.8 + plume) * quiet;
    const v = clamp((n - 0.36) * 2.1 * env + env * 0.2 - 0.06);
    // dark lanes of dust in front of the glowing gas
    const dust = smooth(0.55, 0.68, fbm((x - wx) / 44, (y + wy) / 25, 4, 77));
    const lit = v * (1 - dust * 0.62);
    return lit < 0.045 ? shade(deep, y / 430, x, y, 1) : shade(gas, lit * 1.04, x, y, 0.9);
  });
}

function stars(): { calm: Px; lively: Px } {
  const calm = new Px(W, 380);
  const lively = new Px(W, 380);
  const r = rng(505);
  const tones = ramp("#ffffff", "#ffe2b0", "#ffc46a", "#b8c8ff", "#8fa4ff", "#ffb0c8");
  for (let i = 0; i < 1500; i++) {
    const x = r.int(0, W - 1);
    const y = Math.floor(Math.pow(r(), 1.2) * 379);
    const c = mul(r.pick(tones), 0.18 + Math.pow(r(), 2.2) * 0.82);
    const t = r.chance(0.35) ? lively : calm;
    t.set(x, y, c);
    if (r.chance(0.035)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) t.set(x + a, y + b, mul(c, 0.5));
  }
  return { calm, lively };
}

/** A world hanging in the sky, lit from below by the nebula. */
function planet(r: number, tones: RGB[], seed: number, o: { ring?: RGB[]; bands?: boolean } = {}): Px {
  const pad = o.ring ? Math.ceil(r * 0.95) : 1;
  const s = Math.ceil(r) * 2 + pad * 2 + 1;
  const p = new Px(s, s);
  const c = s / 2;
  const ringAt = (dx: number, dy: number) => {
    const u = dx * 0.94 + dy * 0.34;
    const v = (-dx * 0.34 + dy * 0.94) / 0.24;
    return Math.hypot(u, v) / r;
  };
  const band = (d: number) => (d > 1.24 && d < 1.86 && !(d > 1.5 && d < 1.56));
  p.each((x, y) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    const d = Math.hypot(dx, dy) / r;
    const ring = o.ring ? ringAt(dx, dy) : 0;
    const front = -dx * 0.34 + dy * 0.94 > 0;
    if (o.ring && band(ring) && (d > 1 || front)) { p.set(x, y, mul(o.ring[Math.floor(hash2(Math.floor(ring * 26), 3, seed) * o.ring.length)], (front ? 1 : 0.55) * (0.75 + 0.35 * clamp((dx / r + 1.6) / 3)))); return; }
    if (d > 1) return;
    const nz = Math.sqrt(1 - d * d);
    const nx = dx / r;
    const ny = dy / r;
    const l = clamp(nx * 0.62 + ny * 0.42 + nz * 0.42);
    const tex = o.bands ? fbm(nx * 1.4 + 3, ny * 7 + fbm(nx * 3, ny * 3, 2, seed) * 1.6, 4, seed) : fbm(nx * 2.6 / (0.5 + nz) + 5, ny * 2.6 / (0.5 + nz), 5, seed);
    const crater = !o.bands && fbm(nx * 6, ny * 6, 2, seed + 5) > 0.66 ? 0.8 : 1;
    const t = clamp(0.06 + l * (0.55 + tex * 0.75));
    p.set(x, y, mul(shade(tones, t, x, y, 0.8), crater));
  });
  return p;
}

/** Stone needles standing in mist. */
function needles(h: number, o: { seed: number; tones: RGB[]; mist: RGB; n: number; min: number; max: number; w: number }): Px {
  const p = new Px(W, h);
  const r = rng(o.seed);
  for (let i = 0; i < o.n; i++) {
    const cx = ((i + r.range(0.1, 0.9)) / o.n) * (W + 40) - 20;
    const away = 0.55 + 0.45 * smooth(60, 260, Math.abs(cx - 440));
    const tall = r.range(o.min, o.max) * away;
    const wd = o.w * r.range(0.7, 1.4) * (0.7 + tall / o.max);
    const tip = h - tall;
    for (let y = Math.floor(tip); y < h; y++) {
      const t = (y - tip) / tall;
      // broken shoulders instead of a smooth cone
      const stepAt = Math.floor(t * 7 + hash2(i, 5, o.seed)) / 7;
      const e = (Math.pow(t, 0.9) * 0.55 + stepAt * 0.45) * wd * (0.8 + fbm(y / 5, i, 3, o.seed) * 0.5) + 0.6;
      const off = (fbm(y / 24, i + 40, 2, o.seed) - 0.5) * 5;
      for (let x = Math.floor(cx + off - e); x <= cx + off + e; x++) {
        const u = (x - cx - off) / e;
        const g = fbm(x / 5, y / 15, 3, o.seed + 3);
        const c = shade(o.tones, clamp(0.34 + u * 0.36 + (g - 0.5) * 0.9), x, y, 0.8);
        p.set(x, y, mix(c, o.mist, Math.round(clamp(smooth(0.36, 1, y / h) + (bayer4(x, y) - 0.5) * 0.12) * 10) / 10));
      }
    }
  }
  return p;
}

/** Exploding star: long rays in gold and blue with sparks between them. */
function nova(): Px {
  const s = 190;
  const p = new Px(s, s);
  const c = s / 2;
  p.each((x, y, i) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    const d = Math.hypot(dx, dy) / (s / 2);
    if (d >= 1) return;
    const a = Math.atan2(dy, dx);
    const ray = Math.pow(Math.abs(Math.sin(a * 6 + 0.4)), 9) * 0.42 + Math.pow(Math.abs(Math.sin(a * 11 + 1.3)), 14) * 0.34 + Math.pow(Math.abs(Math.cos(a * 2)), 60) * 0.7;
    const v = Math.pow(1 - d, 3.1) * 0.9 + ray * Math.pow(1 - d, 2) * 0.62 + (hash2(x, y, 6) > 0.955 ? (1 - d) * 0.6 : 0);
    const q = Math.floor(v * 9 + bayer4(x, y)) / 9;
    if (q <= 0) return;
    const col = mix(hex("#ffcf88"), hex("#6f7cff"), smooth(0.12, 0.62, d));
    p.d.set([col[0] * Math.min(1, q), col[1] * Math.min(1, q), col[2] * Math.min(1, q), 255], i);
  });
  return p;
}

// ───────────────────────── small things ─────────────────────────

/** Hooded monk with a lantern on a staff, `h` pixels tall, walking away to the right. */
function monk(f: number, h: number): Px {
  const k = h / 60;
  const p = new Px(Math.ceil(44 * k) + 2, Math.ceil(66 * k) + 2);
  const robe = hex("#b02c40");
  const s = Math.sin((f / 4) * Math.PI * 2) * 1.6;
  const P = (l: readonly (readonly [number, number])[], m: number) => p.poly(l.map(([x, y]) => [x * k + 1, y * k + 1] as const), (x) => mul(robe, m * (x < 10 * k ? 0.62 : x < 18 * k ? 0.88 : 1.12)));
  P([[8, 20], [22, 18], [27, 32], [31 + s, 65], [2 + s, 65], [5, 34]], 1);
  if (k > 0.5) for (const x of [9, 15, 22]) p.line((x + 1) * k, 34 * k, (x + s) * k, 63 * k, mul(robe, 0.5));
  P([[8, 22], [7, 8], [14, 1], [22, 6], [24, 18], [20, 24], [11, 25]], 0.84);
  P([[16, 27], [30, 28], [32, 34], [18, 38]], 1.16);
  const w = Math.max(1, Math.round(1.6 * k));
  p.rect(32 * k, 8 * k, w, 57 * k, hex("#6a4a34")).rect(32 * k, 8 * k, 8 * k, w, hex("#6a4a34"));
  p.rect(36 * k, 10 * k, Math.max(2, 7 * k), Math.max(3, 10 * k), hex("#ffc85a")).rect(38 * k, 12 * k, Math.max(1, 3 * k), Math.max(1, 6 * k), hex("#fff6d8"));
  return p.rim(-1, 0, (c) => mix(c, hex("#a9b8ff"), 0.4));
}
/** Heights in which the monks are painted, nearest first. */
export const SIZES = [62, 50, 40, 31, 24, 18, 13, 9] as const;

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/cathedral", W, H);
  const st = stars();
  art.add("sky", nebula(), { trim: false }).add("stars", st.calm).add("twinkle", st.lively);
  art.add("nova", nova(), { trim: false });
  art.add("planet", planet(36, ramp("#0b0a1e", "#1c1a38", "#39355c", "#5f5a80", "#8a86a2", "#b9b4c0", "#e2d8d2"), 12), { x: 158 - 37, y: 158 - 37 });
  art.add("ringed", planet(17, ramp("#1a0f26", "#4a2440", "#8a4454", "#c87a62", "#f0b482"), 23, { bands: true, ring: ramp("#d8a07a", "#a86a6a", "#e8c49a", "#7a4a62") }), { x: 676 - 34, y: 122 - 34 });
  art.add("moonlet", planet(8, ramp("#0e0c20", "#3a3a60", "#7a7ea8", "#c8cce0"), 31), { x: 232, y: 98 });

  const mist = hex("#5a2f7a");
  art.add("needlesFar", needles(170, { seed: 61, tones: ramp("#2a1550", "#3a1c60", "#552570", "#7c3080"), mist: hex("#7a3088"), n: 34, min: 50, max: 138, w: 11 }), { x: 0, y: 232 });
  art.add("needlesNear", needles(170, { seed: 67, tones: ramp("#150d30", "#1f1240", "#301850", "#4c2060"), mist, n: 19, min: 50, max: 128, w: 18 }), { x: 0, y: 274 });
  art.add("mistFar", cloudBank(900, 60, ramp("#5a2a7c", "#7a3a92", "#a452a4", "#cc74ae"), { seed: 81, cover: 0.6, sx: 150, sy: 15, ly: -2, lx: 0, top: 0.4, bottom: 0.5 }), { trim: false });
  art.add("mistNear", cloudBank(900, 74, ramp("#2c1850", "#43246c", "#623488", "#8a4c9c"), { seed: 85, cover: 0.62, sx: 180, sy: 17, ly: -2, lx: 0, top: 0.35, bottom: 0.4 }), { trim: false });

  const { w, path } = world();
  if (process.env.SHOW_PATH) console.log(JSON.stringify(path));
  addBaked(art, await bake(w, ["main"], q, { exposure: 1.2, outline: 0.42, glow: 0.8 }));
  art.add("cliffs", cliffs().light(LIGHTS, { ...LIT, exposure: 0.92 }).base);
  art.add("roseGlow", glow(76, hex("#c06aff"), 0.62), { trim: false });
  art.add("doorGlow", glow(64, hex("#ffb24e"), 0.7), { trim: false });
  const digits = new Outline(new URL("../fonts/UnifrakturCook-Bold.ttf", import.meta.url))
    .digits(56, (_, y) => (y < 15 ? hex("#fff6d2") : y < 31 ? hex("#ffdc8a") : y < 45 ? hex("#f2b04e") : hex("#c87a34")), { pad: 2, width: 32, outline: hex("#1a0a20") });
  addDigits(art, digits);
  SIZES.forEach((h, i) => art.frames(`monk${i}_`, [0, 1, 2, 3].map((f) => monk(f, h))));
  const mark = (t: string) => { const p = new Px(100, 14); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]] as const) text(p, "s12", t, 50 + a, 1 + b, hex("#1a0a20"), { align: "center", gap: 6 }); return text(p, "s12", t, 50, 1, hex("#f2c478"), { align: "center", gap: 6 }); };
  art.add("phaseFocus", mark("FOCUS"), { trim: false }).add("phaseShort", mark("BREAK"), { trim: false }).add("phaseLong", mark("REST"), { trim: false });
  art.add("lamp", glow(13, hex("#ffb85c"), 0.85), { trim: false });
  art.add("spark", spark(), { trim: false });
  art.frames("puff", puffs(hex("#b98ad0")));
  return art;
}
