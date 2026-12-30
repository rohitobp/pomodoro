import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import * as K from "../lib/clutter";
import { cup } from "../lib/coffee";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { sunlight } from "../lib/daylight";
import { crack, etch } from "../lib/detail";
import { bigText, text } from "../lib/font";
import { house } from "../lib/furniture";
import { potted } from "../lib/house";
import * as N from "../lib/nature";
import { fbm, hash2, rng, vnoise } from "../lib/noise";
import { type NumeralStyle, addNumerals, smallWord } from "../lib/numerals";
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

function windowWall(): { img: Px; emit: Px } {
  const k = 120;
  const w = Math.round(5.6 * k);
  const h = Math.round(TOP * k);
  const p = S.plaster(w, h, WALL, 5, { stain: 0.2 });
  const row = (m: number) => Math.round((TOP - m) * k);
  const r = rng(733);
  for (let i = 0; i < 6; i++) crack(p, r, r.int(0, w), row(r.range(0.94, 2.98)), r.int(14, 40), r.range(0, 3), hex("#9a8c74"), hex("#fffaf0"), { k: 0.6 });
  // panels under the sill: grain, seams, nails and the knocks of the chairs
  p.rect(0, row(0.86), w, h, (x, y) => mul(hex("#d2b083"), (y < row(0.86) + 2 ? 1.2 : 0.8 + fbm(x / 3, y / 46, 3, 71) * 0.24) * (x % 60 < 2 ? 0.76 : x % 60 === 2 ? 1.1 : 1) * (x % 60 === 30 && (y - row(0.86) === 9 || y === h - 26) ? 0.5 : 1)));
  p.rect(0, h - 16, w, 16, (x, y) => mul(hex("#a87e52"), y === h - 16 ? 1.3 : 0.9 + hash2(x >> 2, y, 5) * 0.1));
  for (let i = 0; i < 46; i++) { const x = r.int(0, w), y = r.int(row(0.7), h - 20); p.line(x, y, x + r.int(4, 22), y + r.int(-2, 2), (a, b) => mul(p.get(a, b), r.chance(0.5) ? 0.82 : 1.14)); }
  const frame = hex("#f4f2ec");
  for (let x = 12; x < w - 120; x += 216) {
    for (const [y0, y1] of [[row(2.86), row(2.42)], [row(2.34), row(0.92)]] as const) {
      p.rect(x - 6, y0 - 6, 200, y1 - y0 + 12, mul(frame, 0.8)).rect(x - 4, y0 - 4, 196, y1 - y0 + 8, frame);
      // the rail of the sash, and rubber where the glass goes in
      p.frame(x - 4, y0 - 4, 196, y1 - y0 + 8, mul(frame, 1.05)).frame(x - 1, y0 - 1, 190, y1 - y0 + 2, mul(frame, 0.66));
      p.rect(x + 90, y0, 9, y1 - y0, (a) => mul(frame, a < x + 92 ? 1.05 : a === x + 94 ? 0.6 : a > x + 96 ? 0.72 : 0.94));
      p.rect(x + 46, y0, 2, y1 - y0, (a) => mul(frame, a === x + 46 ? 1 : 0.7)).rect(x + 140, y0, 2, y1 - y0, (a) => mul(frame, a === x + 140 ? 1 : 0.7));
      for (let b = y0; b < y1; b++) for (let a = x; a < x + 188; a++) if (Math.abs(a - x - 94) > 4 && a >> 1 !== (x + 46) >> 1 && a >> 1 !== (x + 140) >> 1) p.erase(a, b);
      // screws in the corners
      for (const [sx, sy] of [[x - 3, y0 + 8], [x + 190, y0 + 8], [x - 3, y1 - 9], [x + 190, y1 - 9]] as const) p.rect(sx, sy, 2, 2, hex("#8f8d88"));
    }
    // the crescent that locks both sashes, and the grips to slide them
    const ly = row(1.56);
    p.rect(x + 90, ly - 8, 9, 18, hex("#9aa0a8")).rect(x + 90, ly - 8, 9, 1, hex("#e2e6ea")).ellipse(x + 94.5, ly, 4, 5, hex("#dfe3e8")).ellipse(x + 95.5, ly + 1, 2.4, 3, hex("#7a828c")).rect(x + 94, ly - 13, 3, 10, hex("#565e6a"));
    p.rect(x + 91, row(1.2), 2, 16, hex("#7d8188")).rect(x + 97, row(1.2), 2, 16, hex("#7d8188"));
    p.rect(x - 8, row(0.92) + 6, 204, 8, mul(frame, 1.02)).rect(x - 8, row(0.92) + 14, 204, 2, hex("#a88a62"));
    // dust in the lower corners of the glass runs down as dirt over the wall
    for (let i = 0; i < 26; i++) { const a = x - 6 + r.int(0, 200), n = r.int(2, 9); p.rect(a, row(0.92) + 16, 1, n, (c, d) => (p.alpha(c, d) ? mul(p.get(c, d), 0.84) : null)); }
  }
  // shapes of thin paper stuck on the glass for the school fair: the sky shines through them
  const plain = p.clone();
  const star = (x: number, y: number, s: number, c: RGB) => p.poly(Array.from({ length: 10 }, (_, i): Pt => [x + Math.sin((i * Math.PI) / 5) * s * (i % 2 ? 0.45 : 1) * 1.5, y - Math.cos((i * Math.PI) / 5) * s * (i % 2 ? 0.45 : 1)]), (a) => mul(c, a < x ? 1.12 : 0.94));
  const flower = (x: number, y: number, s: number, c: RGB) => { for (let i = 0; i < 5; i++) p.ellipse(x + Math.sin((i * Math.PI) / 2.5) * s * 0.95, y - Math.cos((i * Math.PI) / 2.5) * s * 0.62, s * 0.75, s * 0.5, mul(c, 0.94 + (i % 2) * 0.1)); p.ellipse(x, y, s * 0.42, s * 0.3, hex("#ffe27a")); };
  flower(586, row(2.14), 12, hex("#ff8fb4")); star(620, row(1.86), 10, hex("#ffd84a")); star(500, row(2.16), 9, hex("#5fc4f0")); flower(278, row(2.12), 10, hex("#ff8fb4")); star(238, row(2.0), 9, hex("#ffd84a"));
  const emit = new Px(w, h);
  p.each((x, y, i) => { if (p.d[i + 3] && (p.d[i] !== plain.d[i] || p.d[i + 1] !== plain.d[i + 1] || !plain.d[i + 3])) emit.set(x, y, [255, 255, 255]); });
  // the rail of the curtains with its runners
  p.rect(0, row(2.94), w, 5, (_, y) => mul(hex("#c4c8ce"), y === row(2.94) ? 1.2 : y === row(2.94) + 4 ? 0.6 : 0.95));
  for (let x = 5; x < w; x += 19) p.rect(x, row(2.94) + 4, 2, 4, hex("#7d838c"));
  return { img: p, emit };
}

/** What a post between two windows collects: a thermometer, a switch, a notice, a cable. `n` tells them apart. */
function post(n: number): Px {
  const w = 26, h = 600, p = S.plaster(w, h, hex("#f6efe0"), 40 + n, { stain: 0.3 }), r = rng(90 + n), y = (m: number) => Math.round((TOP - m) * 200);
  p.rect(0, 0, 1, h, hex("#fffdf4")).rect(w - 2, 0, 2, h, mul(hex("#f6efe0"), 0.86));
  for (let i = 0; i < 5; i++) crack(p, r, r.int(3, w - 3), r.int(20, h - 40), r.int(16, 46), 1.6, hex("#a89a80"), hex("#fffdf6"), { k: 0.55 });
  p.rect(w - 7, 0, 3, y(1.32), (x) => (x === w - 7 ? hex("#fffdf4") : x === w - 5 ? hex("#a89f8c") : hex("#ddd6c6")));
  for (let b = 40; b < y(1.32); b += 78) p.rect(w - 9, b, 7, 3, (_, d) => (d === b ? hex("#ded8ca") : hex("#b3ab9a")));
  p.rect(w - 13, y(1.32), 11, 17, hex("#fbfaf4")).frame(w - 13, y(1.32), 11, 17, hex("#b9b2a2")).rect(w - 10, y(1.32) + 4, 5, 9, hex("#d9d5c8")).rect(w - 10, y(1.32) + 4, 5, 4, hex("#ffffff"));
  if (n === 0) {
    // the thermometer of the class
    const t = y(1.92);
    p.rect(4, t + 1, 9, 46, hex("#8d8474")).rect(3, t, 9, 46, (x, b) => mul(hex("#c89458"), (x === 3 ? 1.24 : 0.94) + hash2(x, b >> 2, 4) * 0.1)).rect(5, t + 4, 5, 37, hex("#fbf8ec")).rect(7, t + 7, 1, 30, hex("#c9d4dc")).rect(7, t + 20, 1, 17, hex("#e0383a")).ellipse(7.5, t + 38, 1.8, 1.8, hex("#e0383a"));
    for (let i = 0; i < 9; i++) p.set(i % 2 ? 6 : 5, t + 7 + i * 3, hex("#5a5a68"));
  } else {
    const t = y(1.86);
    p.rect(3, t + 1, 12, 20, hex("#a89f8c")).rect(2, t, 12, 20, hex("#fff6c8")).rect(2, t, 12, 4, hex("#e8705a")).rect(4, t + 7, 8, 1, hex("#6a7a94")).rect(4, t + 10, 6, 1, hex("#6a7a94")).rect(4, t + 13, 7, 1, hex("#6a7a94")).rect(6, t - 1, 3, 2, hex("#4a86d8"));
  }
  // pencil marks: who has grown the most this year
  for (let i = 0; i < 6; i++) p.rect(2, y(1.62) + i * 7 + r.int(0, 3), 5 + (i % 3), 1, hex("#8a8172"));
  // tape that nobody has scraped off, and the skirting
  for (let i = 0; i < 4; i++) p.rect(r.int(2, 12), y(r.range(1.05, 2.6)), r.int(4, 8), 3, hex("#e6d8a8"));
  return p.rect(0, h - 24, w, 24, (_, b) => mul(hex("#a87e52"), b === h - 24 ? 1.3 : 0.92));
}

function frontWall(): Px {
  const w = Math.round((RIGHT - LEFT) * 78);
  const h = Math.round(TOP * 78);
  const p = S.plaster(w, h, WALL, 9, { stain: 0.22 });
  const X = (m: number) => Math.round((m - LEFT) * 78);
  const Y = (m: number) => Math.round((TOP - m) * 78);
  lived(p, X, Y);
  p.rect(0, Y(0.9), w, h, (x, y) => mul(hex("#d2b083"), (x % 24 === 0 ? 0.78 : x % 24 === 1 ? 1.08 : 1) * (0.84 + fbm(x / 1.7, y / 24, 3, 40 + Math.floor(x / 24)) * 0.2) * (0.95 + hash2(Math.floor(x / 24), 4, 9) * 0.09)));
  carved(p, Y(0.9));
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
    pinned(q, i, j);
    const px = nx + 5 + i * 20 + r.int(-1, 1), py = Y(2.2) + 5 + j * 21;
    p.rect(px + 1, py + 1, 16, 18, (a, b) => mul(p.get(a, b), 0.66)).blit(q, px, py);
  }
  p.rect(nx, Y(2.2), 66, 1, hex("#d0a06c")).rect(nx + 65, Y(2.2), 1, 92, hex("#7a5430")).rect(nx, Y(2.2) + 91, 66, 1, hex("#7a5430"));
  // loudspeaker, clock without hands (the time is on the board) and a framed motto
  p.blit(speaker(), X(0.35), Y(2.86));
  const motto = new Px(108, 30).rect(0, 0, 108, 30, hex("#8a5f38")).rect(2, 2, 104, 26, hex("#fbf6e6"));
  // gilded edge, folds of the paper, the seal of the head teacher and the cord it hangs from
  motto.rect(2, 2, 104, 26, (x, y) => mul(hex("#fbf6e6"), 0.95 + fbm(x / 9, y / 3, 3, 8) * 0.1)).frame(0, 0, 108, 30, hex("#a87646")).frame(2, 2, 104, 26, hex("#d8b050")).frame(3, 3, 102, 24, hex("#e9dfc4"));
  text(motto, "s12", "一歩ずつ前へ", 54, 9, hex("#2a2430"), { align: "center", gap: 4, bold: true });
  motto.rect(99, 19, 5, 6, hex("#d8404a")).rect(100, 21, 3, 1, hex("#ffd8cc")).rect(101, 20, 1, 4, hex("#ffd8cc"));
  p.line(X(1.3) + 24, Y(2.87), X(1.3) + 54, Y(2.87) - 7, hex("#8a7a64")).line(X(1.3) + 54, Y(2.87) - 7, X(1.3) + 84, Y(2.87), hex("#8a7a64")).rect(X(1.3) + 53, Y(2.87) - 8, 2, 2, hex("#c9a95c"));
  p.rect(X(1.3) + 2, Y(2.87) + 30, 108, 2, (x, y) => mul(p.get(x, y), 0.72)).blit(motto, X(1.3), Y(2.87));
  // brush writing of the class above the board, each with its red mark
  for (const [i, s] of ["希望", "青空", "友情", "努力", "春風"].entries()) {
    const q = new Px(26, 42).rect(0, 0, 26, 42, hex("#fffdf4")).rect(0, 0, 26, 2, hex("#8a5f38")).rect(0, 40, 26, 2, hex("#8a5f38"));
    text(q, "s12", s, 7, 6, hex("#1c1824"), { vertical: true, gap: 3, bold: true });
    // the folds that keep the lines straight, the name of who wrote it, a drop of ink
    for (const y of [11, 21, 31]) q.rect(1, y, 24, 1, (a, b) => mul(q.get(a, b), 0.94));
    for (let k = 0; k < 3; k++) q.rect(3, 22 + k * 4, 2, 1, hex("#8d8894")).rect(4 - (hash2(i, k, 8) > 0.5 ? 1 : 0), 23 + k * 4, 1, 1, hex("#8d8894"));
    if (i % 2) q.set(21, 36, hex("#5a5460")).set(22, 38, hex("#8d8894"));
    q.ellipse(13, 20, 11, 15, (x, y) => (Math.abs(Math.hypot((x - 13) / 11, (y - 20) / 15) - 0.93) < 0.07 && i % 2 === 0 ? hex("#f0705a") : null)).rect(2, 33, 3, 5, hex("#d8404a")).set(3, 35, hex("#ffd0c8"));
    q.rect(4, 3, 2, 2, ramp("#4a86d8", "#e8505a", "#f0b83c")[i % 3]).rect(20, 3, 2, 2, ramp("#4a86d8", "#e8505a", "#f0b83c")[i % 3]);
    p.rect(X(-1.74) + i * 33 + 2, 9, 26, 43, mul(WALL, 0.7)).blit(q, X(-1.74) + i * 33, 7);
  }
  p.blit(P.noticeBoard(44, 60, 7), X(2.86) + 62, Y(2.15)).blit(K.fuseBox(12, 16), X(-1.72) - 24, 26);
  // timetable on the right
  p.rect(X(2.86), Y(2.1), 56, 70, hex("#fffdf6")).frame(X(2.86), Y(2.1), 56, 70, hex("#b8a888"));
  text(p, "s8", "時間割", X(2.86) + 28, Y(2.1) + 3, hex("#c8404a"), { align: "center" });
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) p.rect(X(2.86) + 4 + i * 10, Y(2.1) + 14 + j * 9, 8, 7, notes[(i * 3 + j * 2) % 5]).rect(X(2.86) + 5 + i * 10, Y(2.1) + 16 + j * 9, 3 + ((i + j) % 4), 1, hex("#7a7a90")).rect(X(2.86) + 5 + i * 10, Y(2.1) + 18 + j * 9, 2 + ((i * j) % 4), 1, hex("#9a9ab0"));
  // the cable of the bell: from the fuse box along the ceiling to the loudspeaker
  const fx = X(-1.72) - 18;
  K.pipe(p, [[fx, 26], [fx, 3], [X(0.35) + 23, 3], [X(0.35) + 23, 11]], hex("#ddd2bc"), 1);
  for (const x of [fx + 40, fx + 96, fx + 150]) p.rect(x, 2, 3, 4, hex("#b0a48c"));
  return p;
}

/** Years of posters and chairs on plaster that is still bare: cracks, tape, holes of pins, paler squares. */
function lived(p: Px, X: (m: number) => number, Y: (m: number) => number) {
  const r = rng(841), low = Y(0.9);
  for (const [x, y, n, a] of [[X(-1.9), Y(2.3), 26, -2.2], [X(2.52), Y(2.3), 34, -0.8], [X(2.55), Y(1.3), 30, 0.5], [X(0.98), Y(2.96), 30, 1.3], [X(-2.4), Y(2.95), 38, 1.2], [X(2.6), Y(2.6), 30, 1.9], [X(-1.95), Y(1.02), 18, 2.6], [X(1.25), Y(2.42), 22, 0.2]] as const) crack(p, r, x, y, n, a, hex("#b0a288"), hex("#fffaf0"), { k: 0.6, fork: 0.05 });
  for (const [x, y, w, h] of [[X(-2.62), Y(2.78), 22, 30], [X(2.62), Y(2.02), 24, 34], [X(0.98), Y(2.84), 20, 26]] as const) {
    p.rect(x, y, w, h, (a, b) => mul(p.get(a, b), 1.05));
    for (const [a, b] of [[x - 2, y - 1], [x + w - 4, y - 1], [x - 2, y + h - 2], [x + w - 4, y + h - 2]] as const) p.rect(a, b, 6, 3, hex("#e4d6a6")).rect(a, b + 2, 6, 1, hex("#c8b888"));
  }
  for (let i = 0; i < 44; i++) p.set(r.int(4, p.w - 4), r.int(20, low - 6), hex("#9a8c74"));
  // filler that has dried in another white, and damp under the ceiling
  for (const [x, y] of [[X(-2.1), Y(2.42)], [X(3.3), Y(2.5)], [X(1.16), Y(2.46)]] as const) p.ellipse(x, y, 7, 4, (a, b) => (hash2(a, b, 3) > 0.16 ? mix(p.get(a, b), hex("#f7f0e2"), 0.45) : null));
  etch(p, 0, 0, p.w, 18, (c, x, y) => (fbm(x / 26, y / 9, 3, 77) - y / 40 > 0.46 ? mix(c, hex("#b89a6a"), 0.2) : null));
  etch(p, 0, low - 9, p.w, 9, (c, x, y) => (hash2(x >> 1, 7, 78) * 9 > low - y ? mul(c, 0.93) : null));
}

/** The panels below: nails, knots, the marks of brooms and shoes, and an umbrella somebody cut with a compass. */
function carved(p: Px, y0: number) {
  const r = rng(913), foot = p.h - 6;
  for (let x = 12; x < p.w; x += 24) for (const y of [y0 + 5, foot - 6]) p.rect(x - 4, y, 1, 1, hex("#6a4c2c")).rect(x + 5, y, 1, 1, hex("#6a4c2c"));
  for (let i = 0; i < 16; i++) { const x = r.int(4, p.w - 6), y = r.int(y0 + 12, foot - 10); p.ellipse(x, y, 1.6, 3, hex("#9a744a")).set(x, y, hex("#6a4a2a")); }
  for (let i = 0; i < 70; i++) { const x = r.int(0, p.w), y = foot - Math.floor(r() ** 2 * 34) - 2, n = r.int(3, 12), k = r.chance(0.5) ? 0.8 : 1.14; p.line(x, y, x + n, y + r.int(-1, 1), (a, b) => (p.alpha(a, b) ? mul(p.get(a, b), k) : null)); }
  const lit = (x: number, y: number) => mul(p.get(x, y), 1.32), cut = (l: readonly Pt[]) => p.path(l.map(([x, y]): Pt => [x + 1, y + 1]), (x, y) => mul(p.get(x, y), 0.66)).path(l, lit);
  cut([[176, y0 + 24], [187, y0 + 13], [198, y0 + 24], [176, y0 + 24]]); cut([[187, y0 + 13], [187, y0 + 42]]);
  for (const x of [180, 192]) { cut([[x, y0 + 29], [x + 3, y0 + 29]]); cut([[x + 1, y0 + 32], [x + 1, y0 + 38]]); cut([[x, y0 + 35], [x + 3, y0 + 35]]); }
  cut([[185, y0 + 8], [187, y0 + 11], [189, y0 + 8], [187, y0 + 9], [185, y0 + 8]]);
}

/** What the lines on a note are about: stamps, a chart, a face on the sun that somebody painted. */
function pinned(q: Px, i: number, j: number) {
  const n = i + j * 3, red = hex("#e8505a"), ink = hex("#6a7490");
  if ((i + j) % 4 === 1) { q.set(6, 8, ink).set(10, 8, ink).rect(7, 11, 3, 1, ink); for (const [x, y] of [[2, 9], [14, 9], [4, 5], [12, 5]] as const) q.set(x, y, hex("#f4a07a")); }
  else if (n % 5 === 0) q.ellipse(12.5, 14, 2.4, 2.4, red).ellipse(12.5, 14, 1.2, 1.2, hex("#fff4ec"));
  else if (n % 5 === 2) q.rect(9, 10, 5, 6, hex("#9ad0ea")).rect(9, 13, 5, 3, hex("#8ac88a")).set(12, 11, hex("#ffd84a"));
  else if (n % 5 === 3) for (let k = 0; k < 4; k++) q.rect(9 + k, 15 - k - (k === 2 ? 2 : 0), 1, 1 + k + (k === 2 ? 2 : 0), ramp("#e8505a", "#4a86d8", "#f0b83c", "#5aa86a")[k]);
  q.rect(15, 16, 1, 2, mul(q.get(14, 15), 0.82)).rect(14, 17, 2, 1, mul(q.get(14, 15), 0.82));
}

/** Loudspeaker of the bell: a wooden case, cloth stretched over the cone, a plate and a knob. */
function speaker(): Px {
  const p = new Px(46, 28).rect(0, 0, 46, 28, (x, y) => mul(hex("#a87a4a"), 0.88 + fbm(x / 9, y / 1.6, 3, 5) * 0.26));
  p.rect(0, 0, 46, 1, hex("#d2a26a")).rect(0, 27, 46, 1, hex("#6a4626")).rect(45, 0, 1, 28, hex("#7a5430"));
  p.rect(2, 2, 42, 24, hex("#33261e")).rect(3, 3, 40, 22, (x, y) => {
    const d = Math.hypot((x + 0.5 - 17) / 12, (y + 0.5 - 14) / 10), ring = d < 1 ? (d > 0.86 ? 0.62 : d < 0.36 ? 0.7 : 0.82) : 1;
    return mul((x + y) % 2 ? hex("#4a3a30") : hex("#78604a"), ring);
  });
  p.rect(33, 6, 8, 5, hex("#d8b468")).rect(34, 8, 6, 1, hex("#6a4a24")).ellipse(37, 18, 3.4, 3.4, hex("#241a16")).ellipse(36.6, 17.4, 2.2, 2.2, hex("#c9b89a")).rect(36, 15, 1, 3, hex("#3a2a20"));
  for (const [x, y] of [[1, 1], [44, 1], [1, 26], [44, 26]] as const) p.set(x, y, hex("#f0dca0"));
  return p;
}

/** The board after the last lesson: what the rubber left of it, dust that has fallen on the ledge, magnets, a worn frame. */
function wiped(w: number, h: number): Px {
  const p = blackboard(w, h), r = rng(311), chalky = hex("#e8f4ea");
  const ghost = (s: string, x: number, y: number, k: number, o: { times?: number; vertical?: boolean } = {}) => {
    const q = new Px(150, 90);
    text(q, "s12", s, 1, 1, chalky, { scale: o.times ?? 1, vertical: o.vertical, gap: 1 });
    q.each((a, b, i) => { const X = x + a, Y = y + b; if (q.d[i + 3] && X > 3 && Y > 3 && X < w - 3 && Y < h - 6 && fbm(X / 9, Y / 3, 3, 21) > 0.4) p.set(X, Y, mix(p.get(X, Y), chalky, k)); });
  };
  ghost("y=2x+3", 214, 8, 0.12, { times: 2 }); ghost("(3,9)", 262, 34, 0.12); ghost("x=5", 226, 62, 0.13); ghost("春はあけぼの", 42, 14, 0.11, { vertical: true }); ghost("y=13", 268, 68, 0.13); ghost("to be", 70, 82, 0.1);
  // axes and the line that was drawn on them
  const faint = (k: number) => (x: number, y: number) => (hash2(x, y, 23) > 0.3 ? mix(p.get(x, y), chalky, k) : null);
  p.line(292, 56, 338, 56, faint(0.14)).line(304, 30, 304, 88, faint(0.14)).line(294, 78, 326, 30, faint(0.16));
  // the wide strokes of the rubber
  for (let i = 0; i < 26; i++) { const x = r.int(4, w - 60), y = r.int(6, h - 20), n = r.int(26, 90), t = r.int(5, 9), k = r.range(0.02, 0.06), lean = r.range(-0.16, 0.16); for (let a = 0; a < n; a++) for (let b = 0; b < t; b++) { const X = x + a, Y = Math.round(y + b + a * lean); if (X < w - 4 && Y > 3 && Y < h - 6 && (b === 0 || b === t - 1 || hash2(X, Y, 29) > 0.4)) p.set(X, Y, mix(p.get(X, Y), chalky, b === 0 || b === t - 1 ? k * 1.8 : k)); } }
  // dust under the writing, thicker at the ledge
  etch(p, 4, h - 16, w - 8, 11, (c, x, y) => { const t = ((y - h + 17) / 12) ** 1.7 + (fbm(x / 5, y / 4, 3, 31) - 0.5) * 0.5; return t > 0.12 && t > bayer4(x, y) ? mix(c, chalky, 0.05 + t * 0.12) : null; });
  // the frame: grain, corners cut at an angle, screws; on the ledge chalk, stubs, crumbs and two rubbers
  for (const y of [0, 1, 2]) p.rect(0, y, w, 1, (x) => mul(p.get(x, y), 0.92 + fbm(x / 16, y, 3, 33) * 0.2));
  for (const x of [1, w - 2]) for (const y of [4, h >> 1, h - 9]) p.set(x, y, hex("#f0dca0"));
  p.set(2, 2, hex("#5a3c20")).set(w - 3, 2, hex("#5a3c20")).set(1, 1, hex("#5a3c20")).set(w - 2, 1, hex("#5a3c20"));
  for (let i = 0; i < 90; i++) p.set(r.int(4, w - 4), h - 4, r.pick(ramp("#fbfbf0", "#f0e6c8", "#ffd8e0", "#dcecf4")));
  for (const [x, n, c] of [[78, 6, "#ffffff"], [92, 3, "#ffe08a"], [130, 7, "#ffffff"], [212, 4, "#ff9ab0"], [240, 5, "#ffffff"]] as const) p.rect(x, h - 5, n, 1, hex(c)).rect(x, h - 4, n, 1, mul(hex(c), 0.74));
  p.rect(150, h - 9, 17, 3, hex("#b0603a")).rect(150, h - 9, 17, 1, hex("#e0946a")).rect(150, h - 6, 17, 2, hex("#e4e0d4")).rect(153, h - 8, 11, 1, hex("#7a3c22"));
  // magnets that hold nothing today, and one that does
  for (const [x, y, c] of [[9, 12, "#e8505a"], [9, 21, "#f0c040"], [9, 30, "#4a9ad8"], [334, 12, "#e8505a"], [334, 21, "#5ab87a"]] as const) p.ellipse(x + 0.5, y + 1, 3.2, 3.2, hex("#173a2e")).ellipse(x, y, 3, 3, (a, b) => mul(hex(c), a + b < x + y - 1 ? 1.3 : 0.92)).set(x - 1, y - 1, hex("#ffffff"));
  return p.rect(4, 62, 17, 22, hex("#173a2e")).rect(3, 60, 17, 22, hex("#fdfbf2")).rect(5, 63, 13, 3, hex("#f0a05a")).rect(5, 68, 11, 1, hex("#8a92aa")).rect(5, 71, 13, 1, hex("#8a92aa")).rect(5, 74, 8, 1, hex("#8a92aa")).rect(5, 77, 11, 1, hex("#8a92aa")).ellipse(12, 60, 2.4, 2.4, hex("#e8505a")).set(11, 59, hex("#ffd0c8"));
}

/** Boards with the dirt of their joints, nails at each end, and the varnish gone where everybody walks. */
const floorboards = (w: number, h: number) => {
  const p = house(w, h, hex("#c08a54"), 4, { upright: true, board: 18 }), r = rng(57);
  for (let b = 0; b < w; b += 18) for (let y = Math.floor(hash2(b / 2, 2) * 80) * 2; y < h; y += 180) {
    p.rect(b, y, 18, 2, hex("#7a5230")).rect(b, y + 2, 18, 1, (a, c) => mul(p.get(a, c), 1.18));
    for (const [dx, dy] of [[5, -5], [13, -5], [5, 7], [13, 7]] as const) p.rect(b + dx, y + dy, 2, 1, hex("#5a3a20"));
  }
  etch(p, 0, 0, w, h, (c, x, y) => { const aisle = Math.max(0, 1 - Math.abs(((x / w) * 7.1 + LEFT - 0.72) / 0.36)) + Math.max(0, 1 - Math.abs(((x / w) * 7.1 + LEFT + 0.42) / 0.3)), t = fbm(x / 30, y / 70, 3, 58) * 0.5 + aisle * 0.34; return t > 0.42 ? mul(c, 1 + (t - 0.42) * 0.5) : null; });
  // what the chairs have scratched, always in the same short arcs
  for (let i = 0; i < 240; i++) { const x = r.int(0, w), y = r.int(0, h), n = r.int(5, 26), k = r.chance(0.6) ? 1.2 : 0.78, bend = r.range(-0.3, 0.3); for (let j = 0; j < n; j++) { const a = Math.round(x + bend * j * j * 0.1), b = y + j; if (p.inside(a, b)) p.set(a, b, mul(p.get(a, b), k)); } }
  return p;
};

/** Tiles with the small holes that swallow the noise, and one that got wet. */
function ceiling(): Px {
  const w = 840, h = 640, p = S.plaster(w, h, hex("#f2efe6"), 8, { stain: 0.05 });
  p.rect(0, 0, w, h, (x, y) => { const c = p.get(x, y), n = hash2(x >> 1, y, 12), worm = vnoise(x / 3.4, y / 2.6, 13 + Math.floor(x / 56) + Math.floor(y / 56) * 19); return worm > 0.72 && n > 0.25 ? mul(c, 0.86) : n > 0.965 ? mul(c, 0.8) : c; });
  for (let x = 0; x < w; x += 56) p.rect(x, 0, 2, h, hex("#c2bdac")).rect(x + 2, 0, 1, h, hex("#fffdf4"));
  for (let y = 0; y < h; y += 56) p.rect(0, y, w, 2, hex("#c2bdac")).rect(0, y + 2, w, 1, hex("#fffdf4"));
  return etch(p, 330, 470, 110, 90, (c, x, y) => { const d = Math.hypot(x - 384, (y - 516) * 1.2) + fbm(x / 9, y / 9, 3, 3) * 22; return d < 44 ? mix(c, hex("#c8a878"), d > 37 ? 0.5 : 0.18) : null; });
}

/** A lamp for two tubes: its case from the front, and what is seen from below. */
const lampCase = () => { const p = new Px(160, 10).rect(0, 0, 160, 10, (_, y) => mul(hex("#dcdcd6"), 1.08 - y * 0.03)).rect(0, 7, 160, 1, hex("#a9a9a4")).rect(0, 0, 160, 1, hex("#f4f4ee")); for (const x of [0, 154]) p.rect(x, 0, 6, 10, hex("#c0c0ba")).rect(x + 2, 3, 2, 2, hex("#7d7d7a")); for (const x of [52, 106]) p.rect(x, 0, 1, 7, hex("#b9b9b4")); return p.rect(76, 2, 10, 4, hex("#f8f8f2")).rect(78, 4, 6, 1, hex("#8a94a8")); };
const lampBelow = () => { const p = new Px(160, 26).rect(0, 0, 160, 26, hex("#e6e6e0")); for (const y of [5, 16]) p.rect(6, y + 4, 148, 2, hex("#b4b4ae")).rect(6, y, 148, 5, (_, b) => (b === y + 1 || b === y + 2 ? hex("#ffffff") : hex("#f4f6f6"))).rect(5, y, 6, 5, hex("#9a9c9e")).rect(149, y, 6, 5, hex("#9a9c9e")).rect(12, y, 3, 5, hex("#d0d2d0")).rect(145, y, 3, 5, hex("#d0d2d0")); return p.frame(0, 0, 160, 26, hex("#bdbdb7")); };

function room(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.56, 0.55, 0.56];
  w.ground = [0.46, 0.4, 0.34];
  w.floor(LEFT - 0.05, 0, 1.2, RIGHT - LEFT + 0.1, Z - 1.2, { img: floorboards(1240, 960), wet: 0.16 }, { noOutline: true });
  w.ceil(LEFT, TOP, 1.2, RIGHT - LEFT, Z - 1.2, { img: ceiling() });
  w.front(LEFT, TOP, Z, RIGHT - LEFT, TOP, { img: frontWall() });
  w.side(LEFT, TOP, 1, Z, TOP, 1, { ...windowWall(), gain: 0.62 });
  w.side(RIGHT, TOP, 1, Z, TOP, -1, { color: WALL });
  // pillars and sills give the window wall some thickness
  const cream: Mat = { color: hex("#f6efe0") };
  for (let k = 0; k < 4; k++) { const z = 1 + 1.72 + k * 1.8 - 0.02; if (z < Z - 0.2) w.box(LEFT, TOP, z, 0.13, TOP, 0.16, { front: { img: post(k) }, side: { img: S.plaster(32, 600, hex("#f6efe0"), 60 + k, { stain: 0.35 }).rect(0, 576, 32, 24, hex("#a07850")) } }); }
  w.box(LEFT, 0.95, 1, 0.16, 0.05, Z - 1, { front: cream, top: { color: hex("#d9b27c") }, side: { color: hex("#c49a66") } });
  // lamps on the ceiling, switched off
  for (const z of [3.2, 5.2]) for (const x of [-1.6, 0.4, 2.4]) w.box(x, TOP - 0.04, z, 1.25, 0.08, 0.2, { front: { img: lampCase() }, side: { color: hex("#dcdcd6") }, bottom: { img: lampBelow() } });
  // the smoke detector
  w.pole(0.92, 5.42, 0.075, TOP - 0.03, TOP, { color: hex("#f8f6ee") }, { noOutline: true }).pole(0.92, 5.42, 0.045, TOP - 0.06, TOP - 0.03, { color: hex("#dedcd2") }, { noOutline: true });

  // blackboard, platform and the teacher's desk
  const bw = 344;
  const bh = 102;
  w.box(-1.9, 2.3, Z - 0.07, bw / 78, bh / 78, 0.07, { front: { img: wiped(bw, bh) }, side: { color: hex("#a87a48") }, top: { color: hex("#d8ac74") } }, { noOutline: true });
  w.box(-1.5, 0.16, Z - 1.1, 4.4, 0.16, 1.1, { front: { img: house(340, 14, hex("#a8733f"), 6) }, top: { img: house(340, 80, hex("#c4904f"), 7, { board: 12 }) }, side: { color: hex("#8a5f38") } });
  const td = house(110, 62, hex("#c99a5e"), 11);
  td.frame(3, 3, 104, 56, hex("#8f6638")).frame(4, 4, 102, 54, hex("#e2b87c")).rect(5, 5, 100, 52, (x, y) => mul(td.get(x, y), 0.94 + fbm(x / 30, y / 3, 3, 14) * 0.14));
  { // a dust cloth on its hook, the plan of the seats, scuffs of shoes and screws
    const q = rng(66);
    td.rect(14, 12, 24, 17, hex("#8f6a42")).rect(13, 11, 24, 17, hex("#fdf8e8"));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) td.rect(15 + i * 4, 13 + j * 5, 3, 3, hex(j === 1 && i === 1 ? "#e8707a" : "#b8c4d4"));
    td.rect(90, 9, 3, 3, hex("#c8ccd2")).poly([[85, 12], [97, 12], [99, 31], [94, 33], [90, 30], [84, 32]], (x, y) => mul(hex("#f4e08a"), (x + y) % 6 === 0 ? 0.8 : x > 93 ? 0.88 : 1));
    for (let i = 0; i < 26; i++) { const x = q.int(6, 96), y = 57 - Math.floor(q() ** 2 * 18); td.line(x, y, x + q.int(2, 9), y + q.int(-1, 1), (a, b) => mul(td.get(a, b), i % 2 ? 0.8 : 1.16)); }
    for (const x of [6, 103]) for (const y of [6, 55]) td.set(x, y, hex("#5a4020"));
  }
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
  const flat = (x: number, z: number, wd: number, d: number, img: Px, y = 0.7306) => w.floor(x - wd / 2, y, z - d / 2, wd, d, { img }, { noOutline: true });
  const notes2 = (c: string, seed: number) => {
    const p = new Px(120, 40).rect(0, 0, 120, 40, (x) => mul(hex("#fffdf6"), 1 - Math.max(0, 1 - Math.abs(x - 60) / 9) * 0.2)).rect(59, 0, 2, 40, hex("#c8c0b4")).rect(0, 0, 120, 1, hex(c)).rect(0, 39, 120, 1, hex(c)).rect(0, 0, 1, 40, hex(c)).rect(119, 0, 1, 40, hex(c)), q = rng(seed);
    // the lines of a hand that writes fast: words, not bars
    for (let y = 5; y < 37; y += 4) for (const a of [8, 68]) if (q.chance(0.85)) {
      const n = q.int(8, 21) * 2, ink = q.chance(0.16) ? hex("#e8606a") : hex("#7a82a4");
      p.rect(a, y, n, 2, (x, b) => (vnoise(x / 2.1, y, seed) < 0.3 ? null : b === y && hash2(x, y, seed) > 0.55 ? mix(ink, hex("#fffdf6"), 0.6) : ink));
    }
    for (let i = 0; i < 9; i++) p.set(57, 3 + i * 4, hex("#9a9284")).set(62, 3 + i * 4, hex("#9a9284"));
    if (seed % 2) { p.rect(72, 18, 36, 14, hex("#cfe8f6")).frame(72, 18, 36, 14, hex("#9ab8cc")).ellipse(90, 25, 10, 5, hex("#f08a6a")).ellipse(87, 24, 4, 2, hex("#ffc0a0")); for (let k = 0; k < 8; k++) p.rect(90 + Math.cos(k * 0.785) * 14, 25 + Math.sin(k * 0.785) * 6, 2, 1, hex("#e8705a")); }
    else p.rect(76, 24, 1, 10, hex("#5a6a94")).rect(76, 33, 30, 1, hex("#5a6a94")).path([[78, 32], [88, 28], [96, 29], [105, 22]], hex("#e8606a"), 2);
    return p;
  };
  // what is always lying about: a pencil, an eraser with its crumbs, a ruler, a note folded for somebody else
  const pencil = (c: string) => new Px(44, 4).rect(0, 0, 44, 4, (x, y) => (x < 4 ? hex("#f0a0b0") : x < 7 ? hex("#c8ccd2") : x < 36 ? mul(hex(c), y === 0 ? 1.3 : y === 3 ? 0.7 : 1) : x < 42 ? hex("#f0d8a8") : hex("#3a3440")));
  const rubber = new Px(26, 10).rect(4, 0, 18, 7, (x) => (x < 9 ? hex("#ffffff") : x < 13 ? hex("#3a5ab0") : x < 17 ? hex("#ffffff") : hex("#3a3a44")));
  for (const [x, y] of [[0, 8], [3, 9], [8, 8], [13, 9], [19, 8], [24, 6], [25, 9]] as const) rubber.set(x, y, hex("#5a5464"));
  const rule = new Px(80, 6).rect(0, 0, 80, 6, (x, y) => (y < 3 && x % 4 === 0 ? hex("#5a7a94") : y === 5 ? hex("#a8d0de") : hex("#d8f0f6")));
  const folded = new Px(18, 12).rect(0, 0, 18, 12, hex("#ffe0e8")).poly([[0, 0], [18, 0], [9, 7]], hex("#ffc4d4")).rect(8, 5, 2, 2, hex("#e8505a"));
  const sketch = new Px(120, 44).rect(0, 0, 120, 44, hex("#fffdf6")).rect(8, 4, 104, 24, (x, y) => mul(hex("#9ad8ff"), 0.94 + fbm(x / 14, y / 3, 3, 6) * 0.14)).rect(8, 24, 104, 14, (x, y) => mul(hex("#8ad08a"), 0.84 + fbm(x / 8, y / 2, 3, 7) * 0.3)).ellipse(88, 12, 12, 6, hex("#ffd84a")).ellipse(86, 11, 6, 3, hex("#fff0a0"));
  sketch.ellipse(60, 10, 13, 3, hex("#f4fbff")).ellipse(68, 12, 10, 3, hex("#ffffff")).rect(38, 24, 6, 10, hex("#8a5a3a")).ellipse(40, 20, 18, 8, (x, y) => mul(hex("#ff9fc4"), hash2(x >> 1, y, 5) > 0.72 ? 1.16 : hash2(x >> 1, y, 5) < 0.2 ? 0.86 : 1)).rect(66, 24, 20, 8, hex("#f4ead0")).poly([[62, 25], [76, 19], [90, 25]], hex("#d8584a")).rect(74, 27, 5, 5, hex("#6a4a3a")).rect(8, 38, 104, 1, hex("#d8d0c0"));
  const cloth = new Px(120, 44).rect(0, 0, 120, 44, (x, y) => mul(((x >> 4) + (y >> 3)) % 2 ? hex("#e8606a") : hex("#fff0ec"), (x % 40 === 0 || y === 22 ? 0.88 : 1) * (x < 2 || x > 117 || y === 0 || y === 43 ? 0.8 : 1) * ((x % 4 === 0) !== (y % 2 === 0) ? 1 : 0.965)));
  flat(0.24, 3.06, 0.3, 0.22, notes2("#4a86d8", 5)); flat(-2.1, 3.08, 0.3, 0.22, notes2("#5aa86a", 8)); flat(1.2, 4.28, 0.3, 0.22, notes2("#e8a03a", 3)); flat(1.36, 3.08, 0.34, 0.26, sketch); flat(0.1, 2.02, 0.36, 0.28, cloth); flat(-1.05, 2.04, 0.34, 0.24, notes2("#d8584a", 7)); flat(-2.2, 4.3, 0.3, 0.22, sketch); flat(-1.05, 5.04, 0.3, 0.22, notes2("#4a86d8", 4)); flat(2.5, 4.28, 0.3, 0.22, notes2("#8a6ab0", 6));
  flat(-0.72, 2.03, 0.16, 0.014, pencil("#f0b83c"), 0.7312); flat(-0.68, 1.95, 0.075, 0.05, rubber, 0.7312); flat(0.3, 2.94, 0.16, 0.014, pencil("#4aa86a"), 0.7312); flat(-0.1, 3.12, 0.07, 0.045, rubber, 0.7312); flat(-2.02, 2.94, 0.24, 0.026, rule, 0.7312); flat(1.05, 2.96, 0.16, 0.014, pencil("#e8505a"), 0.7312);
  flat(0.36, 1.98, 0.07, 0.05, folded, 0.7312); flat(2.32, 3.06, 0.3, 0.22, notes2("#e8505a", 9)); flat(2.58, 3.0, 0.16, 0.014, pencil("#4a86d8"), 0.7312); flat(-1.2, 3.06, 0.24, 0.026, rule); flat(-0.86, 3.1, 0.07, 0.05, folded); flat(0.02, 4.16, 0.075, 0.05, rubber); flat(1.0, 4.2, 0.16, 0.014, pencil("#e8a03a")); flat(-2.0, 4.16, 0.16, 0.014, pencil("#d8584a"), 0.7312);
  // on the floor: another eraser, a pencil that rolled away, a ball of paper, petals that came in with the wind
  flat(0.62, 3.3, 0.075, 0.05, rubber, 0.0006); flat(-0.36, 3.66, 0.16, 0.014, pencil("#4a86d8"), 0.0006); flat(0.92, 5.2, 0.16, 0.014, pencil("#f0b83c"), 0.0006);
  { const p = new Px(9, 8).ellipse(4.5, 4.4, 4, 3.6, (x, y) => mul(hex("#f8f4ea"), 0.72 + hash2(x, y, 3) * 0.4 + (y < 4 ? 0.1 : -0.1))); put(p, 1.86, 0, 3.5); }
  const fell = rng(377), petal = (x: number, y: number, z: number) => { const s = fell.range(0.018, 0.03); w.floor(x, y, z, s, s * 0.9, { color: fell.pick(ramp("#ffc4dc", "#ffdcea", "#f8a8c8")) }, { noOutline: true, noShadow: true }); };
  for (let i = 0; i < 54; i++) petal(LEFT + 0.3 + fell() ** 1.5 * 5, 0.0008, fell.range(2.2, 5.4));
  for (let i = 0; i < 16; i++) petal(LEFT + fell.range(0.02, 0.13), 0.9508, fell.range(2.6, 6.4));
  for (const [x, z] of [[-2.36, 3.0], [-1.98, 3.24], [-1.24, 2.0], [-0.98, 2.2], [-2.3, 4.2], [-1.86, 4.42], [0.0, 2.16], [1.44, 3.24], [-1.9, 5.1], [0.34, 3.26]] as const) petal(x, 0.7312, z);
  // a doll that asks for good weather, in the window
  const doll = new Px(15, 44).rect(7, 0, 1, 20, hex("#b8a88a")).poly([[7, 26], [13, 41], [10, 39], [7, 43], [4, 39], [1, 41]], (x) => mul(hex("#f8f6f0"), x > 9 ? 0.82 : x === 5 ? 0.88 : 1)).ellipse(7.5, 23, 5, 5, (x, y) => mul(hex("#fffdf8"), x + y > 34 ? 0.88 : 1)).set(5, 22, hex("#3a3440")).set(9, 22, hex("#3a3440")).set(5, 24, hex("#d8705a")).rect(6, 25, 3, 1, hex("#d8705a")).set(9, 24, hex("#d8705a")).set(4, 24, hex("#ffc0b8")).set(10, 24, hex("#ffc0b8")).rect(4, 27, 7, 1, hex("#e8505a")).rect(8, 28, 1, 3, hex("#e8505a"));
  { const [a, b] = at(LEFT + 0.14, 2.9, 5.0); w.paste(doll, Math.round(a) - 7, Math.round(b), 5.0, { emit: 0.62 }, { noOutline: true, noShadow: true }); }
  const bottle = (c: string, k = 1) => new Px(Math.round(12 * k), Math.round(36 * k)).each(() => undefined).rect(0, 8 * k, 12 * k, 28 * k, (x) => mul(hex(c), x < 3 * k ? 1.3 : x > 9 * k ? 0.7 : 1)).rect(2 * k, 2 * k, 8 * k, 6 * k, (_, y) => mul(hex("#f4f4f4"), y % 2 ? 0.86 : 1)).rect(1 * k, 18 * k, 10 * k, 5 * k, hex("#ffffff")).rect(3 * k, 20 * k, 6 * k, 1, mul(hex(c), 0.8)).rect(3 * k, 10 * k, 1, 6 * k, hex("#ffffff")).rect(0, 8 * k, 12 * k, 1, mul(hex(c), 0.66)).rect(2 * k, 27 * k, 7 * k, 1, mul(hex(c), 1.24)).rect(0, Math.round(36 * k) - 1, 12 * k, 1, mul(hex(c), 0.55)).rect(9 * k, 25 * k, 2, 2, hex("#ffe08a"));
  const pencils = new Px(34, 12).round(0, 2, 34, 9, 4, (_, y) => mul(hex("#f0b83c"), y < 5 ? 1.2 : 0.95)).rect(3, 5, 28, 1, hex("#8a5a20")).rect(3, 4, 28, 1, (x) => (x % 2 ? hex("#ffe9a8") : hex("#b8862a"))).rect(28, 5, 3, 3, hex("#fff6dc")).rect(4, 10, 26, 1, (x) => (x % 3 ? hex("#a8781e") : null)).ellipse(11, 8, 2, 1.4, hex("#e8705a")).rect(31, 7, 1, 3, hex("#c8ccd2")).ellipse(31, 10.5, 1.5, 1.4, hex("#e8505a"));
  const bento = new Px(46, 24).round(1, 6, 44, 17, 3, (x, y) => mul(hex("#3a6a9a"), y < 9 ? 1.25 : (x + y) % 9 < 2 ? 1.3 : 1)).poly([[14, 7], [23, 1], [32, 7], [23, 11]], hex("#5a90c0")).poly([[8, 5], [22, 4], [14, 9]], hex("#4a7aac"));
  const straw = (c: RGB) => (x: number, y: number) => mul(c, ((x + y) % 3 === 0 ? 0.86 : (x - y + 60) % 4 === 0 ? 1.08 : 1) * (x > 28 ? 0.88 : 1));
  const cap = new Px(38, 20).ellipse(19, 11, 14, 9, straw(hex("#f4e8c8"))).ellipse(19, 14, 18, 4, straw(hex("#e8d4a4"))).rect(4, 17, 30, 1, (x) => (x % 4 ? hex("#c4a870") : null)).rect(6, 10, 26, 3, (x, y) => mul(hex("#e8505a"), y === 10 ? 1.2 : x > 26 ? 0.8 : 1)).rect(24, 9, 4, 5, hex("#c83a48")).rect(27, 13, 3, 3, hex("#e8505a"));
  // folded: the far wing, tail and neck, the near wing with its crease, the head bent down
  const paperCrane = (c: string) => { const q = hex(c); return new Px(26, 20).poly([[13, 14], [19, 1], [18, 14]], mul(q, 0.72)).poly([[15, 15], [25, 5], [18, 17]], mul(q, 0.86)).poly([[11, 15], [3, 5], [8, 17]], mul(q, 0.95)).poly([[3, 4], [0, 8], [4, 7]], mul(q, 0.8)).poly([[7, 14], [19, 14], [13, 20]], mul(q, 0.6)).poly([[8, 15], [11, 0], [17, 15]], mul(q, 1.12)).line(11, 1, 13, 14, mul(q, 0.84)).rect(7, 14, 12, 1, mul(q, 1.3)); };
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
      deskSet(w, x, z, j * 7 + i * 3 + 1, { out: hers ? 0.1 : hash2(i, j, 5) * 0.06, turn: (hash2(i, j, 8) - 0.5) * 0.05, chair: !(j === 1 && i === 2), chairOpt: hers ? { layer: "chair" } : undefined, fine: true, things: hers ? 2 : hash2(i, j, 6) > 0.8 ? 1 : 0 });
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
  const r = rng(6), own = rng(606), roofs: { x: number; y: number; w: number; c: RGB }[] = [];
  for (let x = -6; x < w; x += r.int(10, 22)) { const c = r.pick(gold ? ramp("#8a5a7a", "#a06a7a", "#74506e") : ramp("#a8c0d8", "#c8d4e0", "#98b4d0")); const t = r.int(14, 34); const wide = r.int(12, 24); roofs.push({ x, y: 246 - t, w: wide, c }); p.rect(x, 246 - t, wide, t + 90, c).rect(x, 246 - t, 20, 1, mul(c, 1.25)); for (let y = 250 - t; y < 246; y += 4) for (let a = x + 2; a < x + 16; a += 4) if (r.chance(0.4)) p.rect(a, y, 2, 2, gold ? hex("#ffe08a") : hex("#e8f6ff")); }
  for (const { x, y, w: n, c } of roofs) {
    // each side of a block has its own light; balconies, a stair house, a tank, aerials, a sign
    p.rect(x + n - 3, y, 3, 60, (a, b) => mul(p.get(a, b), 0.88));
    if (own.chance(0.4)) for (let b = y + 5; b < 246; b += 4) p.rect(x + 1, b, n - 5, 1, mul(c, gold ? 1.16 : 1.1));
    const k = own.int(0, 5), a = x + own.int(2, Math.max(3, n - 10));
    if (k < 2) p.rect(a, y - 4, 7, 4, mul(c, 0.94)).rect(a, y - 4, 7, 1, mul(c, 1.24)).rect(a + 5, y - 3, 1, 3, mul(c, 0.78));
    else if (k === 2) p.rect(a, y - 6, 5, 4, mul(c, 1.12)).rect(a, y - 2, 1, 2, mul(c, 0.7)).rect(a + 4, y - 2, 1, 2, mul(c, 0.7)).rect(a, y - 6, 5, 1, mul(c, 1.3));
    else if (k === 3) p.rect(a, y - 5, n - 6 > 8 ? 9 : 6, 4, gold ? hex("#d8706a") : hex("#e08a94")).rect(a + 1, y - 4, 4, 1, hex("#fff4ec"));
    if (own.chance(0.6)) { const m = x + own.int(1, n - 2), up = own.int(5, 11); p.rect(m, y - up, 1, up, mul(c, 0.7)).rect(m - 1, y - up + 2, 3, 1, mul(c, 0.7)); }
  }
  for (const [x, y, s] of [[214, 118, 3], [222, 123, 2], [207, 126, 2], [262, 98, 3], [271, 102, 2]] as const) p.line(x - s, y - 1, x, y + 1, mul(p.get(x, y), 0.62)).line(x, y + 1, x + s, y - 1, mul(p.get(x, y), 0.62));
  const pink = gold ? ramp("#b85a80", "#e07a94", "#ff9e9a", "#ffc8a8") : ramp("#e88ab4", "#f8a8c8", "#ffc4dc", "#ffe4ee");
  for (let k = 0; k < 2600; k++) { const x = r.range(-10, w + 10); const top = 236 + Math.sin(x / 34) * 12 + fbm(x / 24, 1, 3, 3) * 26; const y = top + Math.pow(r(), 1.2) * 90; const d = clamp((y - top) / 60 + r.range(-0.25, 0.25)); p.ellipse(x, y, r.range(1.5, 3.4), r.range(1.2, 2.6), pink[clamp(Math.floor((1 - d) * 4), 0, 3)]); }
  // boughs that show between the blossom, and petals with the sun on them
  const bough = mix(pink[0], hex("#5a3040"), 0.72);
  for (let k = 0; k < 34; k++) { const x = own.int(0, w), y = 250 + own.int(0, 66), n = own.int(8, 22), up = own.range(-0.5, 0.2); for (let i = 0; i < n; i++) if (vnoise((x + i) / 3, y / 3, 61) > 0.42) p.set(x + i, y + Math.round(i * up), bough); }
  for (let k = 0; k < 520; k++) { const x = own.int(0, w), y = 236 + Math.floor(own() ** 1.4 * 90); if (y > 238 + Math.sin(x / 34) * 12 + fbm(x / 24, 1, 3, 3) * 26) p.set(x, y, own.chance(0.6) ? mix(pink[3], hex("#ffffff"), 0.5) : mul(pink[0], 0.9)); }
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

/** Figures that somebody has taken their time over: rubbed in with colour, a white line around, a hatched shadow. */
const figures = (fill: RGB, dark: RGB): NumeralStyle => ({
  w: 17, h: 26, t: 6, round: 5, pad: 2, colon: 6,
  paint: (x, y, { d }) => {
    const grain = hash2(x, y, 9);
    return d > 0.6 ? (grain > 0.9 ? hex("#c9dacf") : hex("#fdfdf4")) : grain > 0.87 ? mul(fill, 0.74) : (x + y) % 4 === 0 ? mix(fill, hex("#ffffff"), 0.45) : fill;
  },
  finish: (p) => {
    const q = new Px(p.w, p.h);
    p.each((x, y, i) => { if (p.d[i + 3]) for (const k of [1, 2]) if (q.inside(x + k, y + k) && (x + y) % 2 === 0) q.set(x + k, y + k, dark, 0.9); });
    return q.blit(p, 0, 0);
  },
});

/** A wavy line under them, drawn as far as the session has gone. */
function wave(c: RGB, k: number): Px {
  const p = new Px(88, 6);
  for (let x = 0; x < 88; x++) { const y = 2 + Math.round(Math.sin((x / 88) * Math.PI * 11) * 1.4); for (const j of [0, 1]) if (hash2(x, y + j, 15) > 0.1) p.set(x, y + j, mul(c, 0.86 + hash2(x, y + j, 16) * 0.14), k); }
  return p;
}

/** The tomato of the class: with a headband while there is work, a cup of tea on a break, asleep at the end. */
function chum(mood: "Focus" | "Short" | "Long"): Px {
  const p = new Px(36, 34), red = hex("#ff6f60"), line = hex("#fff3ec"), leaf = hex("#8fdc84"), X = 16, Y = 20;
  const rough = (c: RGB, seed: number) => (x: number, y: number) => (hash2(x, y, seed) > 0.93 ? mul(c, 0.7) : c);
  p.ellipse(X, Y, 13, 11.4, (x, y) => {
    const e = Math.hypot((x + 0.5 - X) / 13, (y + 0.5 - Y) / 11.4), g = hash2(x, y, 31);
    return e > 0.88 ? (g > 0.92 ? null : line) : g > 0.9 ? mul(red, 0.66) : (x - y + 60) % 5 === 0 ? mix(red, line, 0.4) : red;
  });
  p.rect(X - 8, Y - 5, 3, 2, line).rect(X - 9, Y - 3, 2, 2, line);
  // calyx
  for (const [x, y] of [[-8, 1], [-4, 3], [1, 4], [5, 3], [9, 0]] as const) p.line(X, Y - 12, X + x, Y - 11 + y, rough(leaf, 32)).line(X, Y - 11, X + x, Y - 10 + y, rough(mul(leaf, 0.86), 33));
  p.path([[X, Y - 12], [X + 1, Y - 16], [X + 4, Y - 18]], rough(leaf, 34), 2);
  const ink = hex("#24443a");
  if (mood === "Focus") {
    p.rect(X - 12, Y - 5, 24, 4, (x, y) => (Math.abs(x + 0.5 - X) > 12.6 ? null : y === Y - 5 ? hex("#ffffff") : hex("#eef4ee"))).ellipse(X, Y - 3, 2, 2, hex("#e8404a")).line(X + 12, Y - 4, X + 17, Y - 8, line).line(X + 12, Y - 3, X + 18, Y - 4, line);
    p.rect(X - 6, Y + 1, 2, 3, ink).rect(X + 4, Y + 1, 2, 3, ink).set(X - 6, Y + 1, line).set(X + 4, Y + 1, line).path([[X - 3, Y + 5], [X, Y + 7], [X + 3, Y + 5]], ink);
  } else if (mood === "Short") {
    for (const s of [-6, 3]) p.path([[X + s, Y + 2], [X + s + 1, Y + 1], [X + s + 3, Y + 1], [X + s + 4, Y + 2]], ink);
    p.path([[X - 2, Y + 5], [X, Y + 6], [X + 2, Y + 5]], ink);
    p.rect(X + 8, Y + 5, 9, 7, rough(hex("#bfe6ff"), 35)).rect(X + 8, Y + 5, 9, 1, line).rect(X + 17, Y + 7, 2, 3, hex("#bfe6ff")).path([[X + 11, Y + 3], [X + 12, Y + 1], [X + 11, Y - 1], [X + 12, Y - 3]], line).path([[X + 15, Y + 3], [X + 16, Y + 1], [X + 15, Y - 1]], line);
  } else {
    for (const s of [-6, 3]) p.path([[X + s, Y + 1], [X + s + 1, Y + 2], [X + s + 3, Y + 2], [X + s + 4, Y + 1]], ink);
    p.ellipse(X + 0.5, Y + 5.5, 1.5, 1.5, ink);
    for (const [x, y, n] of [[X + 12, Y - 8, 3], [X + 15, Y - 15, 4]] as const) p.path([[x, y], [x + n, y], [x, y + n], [x + n, y + n]], line);
  }
  for (const s of [-9, 7]) p.rect(X + s, Y + 4, 3, 2, hex("#ffb8a8"));
  return p;
}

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

  // chalk: figures with a white line around them, coloured inside, and a hatched shadow
  for (const [prefix, name, fill, dark] of [["d", "Focus", "#ffd95e", "#5fae9a"], ["e", "Short", "#8fdcff", "#5fa0b8"], ["f", "Long", "#ffa6c0", "#7f9a9e"]] as const) {
    addNumerals(art, figures(hex(fill), hex(dark)), smallWord((p) => text(p, "s12", "min", 0, 0, (x, y) => (hash2(x, y, 9) > 0.9 ? mul(hex(fill), 0.8) : hex(fill)), { gap: 1 }), 34, 14), prefix);
    art.add(`line${name}`, wave(hex(fill), 1), { trim: false });
  }
  art.add("lineOff", wave(hex("#dff0e4"), 0.2), { trim: false });
  for (const mood of ["Focus", "Short", "Long"] as const) art.add(`chum${mood}`, chum(mood), { trim: false });
  const white = hex("#fbfbf0");
  const chalked = (s: string) => bigText("s12", s, (x, y) => (hash2(x, y, 9) > 0.88 ? hex("#b8ccc0") : hash2(x >> 1, y, 4) > 0.9 ? hex("#d8e4da") : white), { gap: 1 });
  art.add("wordFocus", chalked("がんばろう"), { trim: false }).add("wordShort", chalked("ひとやすみ"), { trim: false }).add("wordLong", chalked("おつかれさま"), { trim: false });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(124, 14); const f = (x: number, y: number) => mul(c, 0.84 + hash2(x, y, 6) * 0.16); text(p, "s12", jp, 36, 1, f, { align: "center", gap: 3 }); text(p, "s12", en, 86, 1, f, { align: "center", gap: 2 }); return p; };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ffe08a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#9ae0ff")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#ffb0c4")), { trim: false });
  const cols = ramp("#ffe08a", "#ffa8bc", "#ffffff", "#9ad8ff", "#ffffff", "#ffe08a", "#ff9ab0", "#c8f0d0");
  art.frames("doodle", DOODLES.map((d, i) => {
    // rubbed in with the side of the chalk first, then the line
    const p = new Px(30, 26), body = d[0].map(([x, y]): Pt => [4 + x * 1.25, 2 + y * 1.25]);
    const soft = mix(hex("#2c5a48"), cols[i], 0.36);
    if (i !== 1) p.poly(body, (x, y) => (hash2(x, y, 70 + i) > 0.22 ? soft : null));
    else for (const l of d.slice(0, 4)) p.poly(l.map(([x, y]): Pt => [4 + x * 1.25, 2 + y * 1.25]), (x, y) => (hash2(x, y, 71) > 0.24 ? soft : null));
    return chalk(p, d, cols[i], 30 + i, 4, 2, 1.25);
  }));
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
