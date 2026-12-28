import { type RGB, clamp, mix, smooth } from "../lib/color";
import { cloth, folds, leather, mail, rock, steel } from "../lib/armour";
import { fbm, hash2, noise3, vnoise } from "../lib/noise";
import { type Field, type Model, type P3, type Part, type Surface, any, ball, bar, both, box, cut, drum, egg, hose, part, put, relief, ring, shell, side, soft } from "../lib/sdf";
import { sword } from "./knight-model";

/**
 * A cathedral on a rock over an abyss. A bridge with steps goes straight to its door, and a knight with a
 * torn cape looks at it from the near end. The front of the church is at z = 0; we stand at z = 1500.
 */
export const EYE: P3 = [9, -112, 1500], Q = 1.25;
export const ROSE: P3 = [0, 236 * Q, 4 * Q], ROSE_R = 60 * Q;
/** The floor of the bridge: long steps that climb to the door. */
export const deck = (z: number) => { const s = 21, k = (z - 60) / s; return z < 60 ? 0 : -(Math.floor(k) + smooth(0.86, 1, k - Math.floor(k))) * 2.12; };

/** The line of the slope, for what does not follow each step. */
const slope = (z: number) => (z < 60 ? 0 : -((z - 60) / 21) * 2.12);
const ashlar = (c: RGB, seed: number, bw = 26, bh = 12): Surface => ({
  c: (x, y, z) => {
    const u = x + z, row = Math.floor(y / bh), n = hash2(Math.floor((u + (row & 1) * bw * 0.5) / bw), row, seed);
    const f = fbm(u * 0.02, y * 0.012, 4, seed), run = smooth(0.52, 0.8, vnoise(u * 0.11, y * 0.012, seed + 2));
    const k = (0.5 + 0.86 * f) * (0.95 + 0.1 * n) * (1 - 0.5 * run);
    return [c[0] * k, c[1] * k, c[2] * k * (1.02 - 0.06 * n)];
  },
  rough: 0.92,
  bump: (x, y, z) => { const u = x + z, row = Math.floor(y / bh), a = Math.abs((((u + (row & 1) * bw * 0.5) / bw) % 1 + 1) % 1 - 0.5), b = Math.abs(((y / bh) % 1 + 1) % 1 - 0.5); return (fbm(u * 0.09, y * 0.09, 3, seed + 1) - 0.5) * 3 - 0.38 * smooth(0.42, 0.5, Math.max(a, b)); },
});
const STONE = ashlar([112, 114, 122], 31), PALE = ashlar([138, 136, 138], 37, 18, 9), FIGURE: Surface = { ...rock([122, 122, 130], 39, 0.5, 1), bump: (x, y, z) => (fbm((x + z) * 0.35, y * 0.3, 3, 40) - 0.5) * 0.7 }, ROCK = rock([92, 94, 102], 15, 4);

/** A pointed arch: straight up to `h`, then two arcs. */
const point = (x: number, y: number, w: number, h: number) => (y < h ? Math.abs(x) - w : Math.hypot(Math.abs(x) + w, y - h) - w * 2);
const hole = (cx: number, y0: number, w: number, h: number, z0: number, deep: number): Field => (x, y, z) => Math.max(point(x - cx, y - y0, w, h), y0 - y, Math.abs(z - z0) - deep);
/** The frame around it. */
const frame = (cx: number, y0: number, w: number, h: number, z0: number, t: number, deep: number): Field => (x, y, z) => Math.max(Math.abs(point(x - cx, y - y0, w, h)) - t, y0 - y, Math.abs(z - z0) - deep);

/** A thin tower with a sharp roof and knobs up its edges. */
const pinnacle = (x: number, y: number, z: number, w: number, h: number): Field => any(
  box([x, y + h * 0.19, z], [w, h * 0.19, w], 0.6), box([x, y + h * 0.38, z], [w * 1.35, 1.6, w * 1.35], 0.5),
  bar([x, y + h * 0.38, z], [x, y + h, z], w * 0.98, 0.5),
  ...[0.5, 0.62, 0.74, 0.86].flatMap((t) => [-1, 1].map((s) => ball([x + s * w * (1.06 - (t - 0.38) * 1.5), y + h * t, z], 1.7))), ball([x, y + h, z], 2.1),
);

export function parts(): Part[] {
  const out: Part[] = [];
  const add = (name: string, f: Field, at: P3, s: Surface, reach = 0) => out.push(part(name, (x, y, z) => f(x / Q, y / Q, z / Q) * Q, [at[0] * Q, at[1] * Q, at[2] * Q], s, reach * Q));
  // ── the front ──
  const gable: Field = (x, y, z) => Math.max((Math.abs(x) * 0.86 + (y - 398) * 0.5), 296 - y, Math.abs(z + 26) - 22);
  const nave: Field = any(box([0, 160, -30], [84, 160, 30], 1), gable);
  const niches = [-60, -45, -30, -15, 0, 15, 30, 45, 60];
  add("nave", cut(nave, hole(0, -10, 39, 74, 4, 22), (x, y, z) => Math.max(Math.hypot(x, y - 236) - 59, Math.abs(z) - 13), ...niches.map((x) => hole(x, 146, 5.6, 17, 2, 7)), ...[-10, 10].map((x) => hole(x, 316, 5, 22, 0, 8))), [0, 190, -28], STONE);
  // three arches one inside the other, and the doors
  add("portal", any(frame(0, -10, 40, 74, 0, 2.6, 8), frame(0, -10, 34, 72, -5, 2.4, 6), frame(0, -10, 28, 70, -10, 2.2, 6), (x, y, z) => Math.max((Math.abs(x) * 0.9 + (y - 184) * 0.42), 74 - y, Math.abs(z - 2) - 5, -point(x, y + 10, 42, 74))), [0, 70, -2], PALE);
  add("statues", any(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => soft(2, bar([s * (48 + i * 9), 4, 6], [s * (48 + i * 9), 34, 5], 4.4, 3), ball([s * (48 + i * 9), 40, 6], 3)))), ...niches.map((x) => soft(1.6, bar([x, 148, -1], [x, 162, -1], 3.4, 2.4), ball([x, 167.4, -0.6], 2.3)))), [0, 100, 0], PALE);
  add("doors", box([0, 50, -20], [30, 70, 2]), [0, 50, -20], { c: [96, 58, 32], rough: 0.8, emit: 0.5 } as Surface);
  add("bands", any(...[142, 178, 304].map((y) => box([0, y, 2], [86, 2, 3.4], 0.8)), (x, y, z) => Math.max(Math.abs(Math.abs(x) * 0.86 + (y - 400) * 0.5) - 1.8, 296 - y, Math.abs(z + 2) - 5)), [0, 260, 0], PALE);
  add("top", any(bar([0, 398, -4], [0, 430, -4], 3, 1.2), box([0, 420, -4], [8, 1.6, 1.6], 0.5)), [0, 414, -4], PALE);

  // ── the rose ──
  const RY = 236;
  const lace: Field = (x, y, z) => {
    const dx = x, dy = y - RY, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy), n = 12, w = (Math.PI * 2) / n, q = a - Math.round(a / w) * w, h = a - w / 2 - Math.round((a - w / 2) / w) * w;
    const d = Math.min(Math.abs(r - 58) - 2.6, Math.abs(r - 13) - 1.7, r < 58 && r > 13 ? Math.abs(Math.sin(h) * r) - 1.05 : 9, Math.abs(Math.hypot(Math.sin(q) * r, Math.cos(q) * r - 46) - 9.4) - 1, Math.abs(Math.hypot(dx, dy) - 5) - 0.9);
    return Math.max(d, r - 62, Math.abs(z + 5) - 3.2) * 0.8;
  };
  add("lace", lace, [0, RY, -5], PALE);
  add("rose-rim", any((x, y, z) => { const r = Math.hypot(x, y - RY); return Math.max(Math.abs(r - 63) - 2.4, Math.abs(z - 1) - 4) ; }), [0, RY, 1], PALE);
  add("rose", (x, y, z) => Math.max(Math.hypot(x, y - RY) - 59, Math.abs(z + 9) - 1), [0, RY, -9], glass(0, RY * Q, Q));

  // ── two towers ──
  for (const s of [-1, 1]) {
    const c = s * 128, slits: Field[] = [], frames: Field[] = [];
    for (const [y, w, h] of [[96, 7, 58], [196, 7, 62], [306, 9, 70]] as const) for (const k of [-13, 13]) { slits.push(hole(c + k, y, w, h, 6, 12)); frames.push(frame(c + k, y, w, h, 6, 1.3, 3)); }
    add(`tower${s}`, cut(any(box([c, 210, -40], [42, 210, 44], 1), ...[-1, 1].flatMap((e) => [box([c + e * 40, 120, 2], [8, 122, 13], 0.8), box([c + e * 40, 290, 0], [6, 62, 10], 0.8)])), ...slits, hole(c, -10, 20, 52, 6, 14)), [c, 210, -36], STONE);
    add(`frames${s}`, any(...frames, frame(c, -10, 21, 52, 5, 2, 5), frame(c, -10, 16, 50, 0, 1.6, 5), ...[84, 184, 292, 404, 420].map((y) => box([c, y, -36], [46, 2.2, 47], 0.8)), ...[0, 1, 2, 3, 4, 5].map((i) => box([c - 37.5 + i * 15, 425, 6], [3.4, 6, 2], 0.5))), [c, 220, -20], PALE);
    add(`lights${s}`, any(...[[96, 7, 58], [196, 7, 62], [306, 9, 70]].flatMap(([y, w, h]) => [-13, 13].map((k) => (x: number, yy: number, z: number) => Math.max(point(x - c - k, yy - y, w, h), y - yy, Math.abs(z + 3) - 1)))), [c, 240, -3], { ...glass(0, 0, Q), group: "windows" });
    // the roof of the tower: eight sides and four small ones at the corners
    const spire: Field = (x, y, z) => { const X = Math.abs(x - c), Z = Math.abs(z + 40), w = Math.max(0, (560 - y) * 0.262), d = Math.max(X, Z, (X + Z) * 0.7072) - w; return Math.max(d * 0.94, 420 - y); };
    add(`spire${s}`, relief(spire, (_x, y) => 0.9 * Math.abs(Math.sin(y * 0.3)), 0.8), [c, 486, -40], ashlar([92, 98, 112], 41, 12, 8));
    add(`knobs${s}`, any(...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const y = 432 + i * 17, w = (560 - y) * 0.262; return [-1, 0, 1].map((e) => ball([c + e * w * (e ? 1 : 0), y, -40 + (e ? 0 : w)], 2.4)); }), bar([c, 552, -40], [c, 580, -40], 2, 0.8), box([c, 572, -40], [6, 1.3, 1.3], 0.4)), [c, 500, -30], PALE);
    for (const e of [-1, 1]) add(`pin${s}${e}`, pinnacle(c + e * 40, 420, 2, 6.4, 72), [c + e * 40, 456, 2], PALE);
    // the lower side, with buttresses that lean on it like ribs
    add(`aisle${s}`, cut(any(box([s * 210, 80, -70], [42, 90, 40], 1), (x, y, z) => Math.max((y - 214) * 0.8 + (Math.abs(x) - 168) * 0.55, 168 - y, Math.abs(z + 70) - 40, 166 - Math.abs(x))), hole(s * 206, 30, 15, 66, -30, 12)), [s * 210, 100, -70], STONE);
    add(`aisle-frame${s}`, any(frame(s * 206, 30, 15.6, 66, -29, 1.8, 3), bar([s * 206, 30, -36], [s * 206, 118, -36], 1), box([s * 210, 170, -30], [44, 2, 3], 0.6)), [s * 206, 90, -30], PALE);
    add(`aisle-glass${s}`, (x, y, z) => Math.max(point(x - s * 206, y - 30, 15, 66), 30 - y, Math.abs(z + 40) - 1), [s * 206, 80, -40], { ...glass(0, 0, Q), group: "windows" });
    for (const [px, pz, ph] of [[262, -34, 200], [318, -80, 150]] as const) {
      add(`post${s}${px}`, any(box([s * px, ph / 2 - 30, pz], [11, ph / 2 + 30, 18], 1), pinnacle(s * px, ph, pz, 8, 82)), [s * px, ph / 2 + 10, pz], STONE);
      add(`fly${s}${px}`, (x, y, z) => { const u = Math.abs(x) - (px - 90), v = y - ph + 44; return Math.max(Math.abs(z - pz) - 5, Math.abs(Math.hypot(u * 0.92, v) - 92) - 6 - Math.max(0, u - 30) * 0.05, -v, u - 92, -u - 6); }, [s * (px - 46), ph + 6, pz], PALE);
    }
    add(`outer${s}`, cut(box([s * 300, 40, -120], [58, 60, 40], 1), hole(s * 290, 10, 12, 40, -80, 10)), [s * 300, 40, -120], STONE);
  }
  // the thin spire over the crossing
  add("middle", any((x, y, z) => { const X = Math.abs(x), Z = Math.abs(z + 230), w = Math.max(0, (640 - y) * 0.13); return Math.max(Math.max(X, Z, (X + Z) * 0.7072) - w, 420 - y); }, box([0, 400, -230], [34, 34, 34], 1), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [-1, 1].map((e) => ball([e * (640 - 446 - i * 30) * 0.13, 446 + i * 30, -230], 2.6)))), [0, 510, -230], ashlar([92, 98, 112], 43, 12, 8));

  // ── the rock and the bridge, in the measure of the world ──
  out.push(part("rock", relief(soft(60, egg([0, -150, -90], [600, 142, 170]), egg([-470, -210, -40], [170, 130, 120]), egg([500, -230, -60], [180, 150, 120]), egg([-150, -330, -90], [260, 260, 130]), egg([190, -300, -110], [240, 260, 130]), egg([0, -420, -60], [190, 420, 120])), (x, y, z) => (fbm(x * 0.012, y * 0.004 + z * 0.01, 4, 71) - 0.5) * 64 + (fbm(x * 0.05, y * 0.018, 3, 73) - 0.5) * 22, 0.5, 40), [0, -260, -90], ROCK, 900));
  const HALF = 47;
  const floor: Field = (x, y, z) => Math.max((y - deck(z)) * 0.7, deck(z) - 26 - y, Math.abs(x) - HALF, 20 - z, z - 1560);
  const arches: Field = (x, y, z) => { const u = (((z - 60) % 260) + 260) % 260 - 130, top = deck(z) - 22; return Math.max(Math.abs(x) - HALF + 4, y - top, -point(u, y - top + 150, 92, 0) * 0.8, 20 - z, z - 1480, -720 - y) * 0.8; };
  // worn slabs, a dark line under the nose of each step and a path that many feet have polished
  const slab = (x: number, z: number) => { const row = Math.floor((z - 60) / 21), u = (x + (row & 1) * 7 + hash2(row, 1, 9) * 5) / 14.5; return { row, n: Math.floor(u), e: Math.abs(u - Math.floor(u) - 0.5), v: (((z - 60) / 21) % 1 + 1) % 1 }; };
  const paving: Surface = {
    c: (x, _y, z) => { const q = slab(x, z), h = hash2(q.n, q.row, 7), f = fbm(x * 0.07, z * 0.05, 4, 49), walk = Math.exp(-((x / 20) ** 2)), k = (0.5 + 0.5 * f + 0.26 * h + 0.14 * walk) * (1 - 0.62 * smooth(0.9, 0.98, q.v)) * (1 - 0.28 * smooth(0.45, 0.5, q.e)); return [92 * k, 92 * k, 97 * k]; },
    rough: 0.72,
    bump: (x, _y, z) => { const q = slab(x, z); return (fbm(x * 0.2, z * 0.2, 4, 48) - 0.5) * 1.5 - 0.22 * smooth(0.44, 0.5, q.e); },
  };
  out.push(part("deck", floor, [0, -80, 800], paving, 860));
  out.push(part("arches", arches, [0, -360, 760], STONE, 980));
  for (const s of [-1, 1]) {
    out.push(part(`wall${s}`, any((x, y, z) => Math.max(Math.abs(x - s * (HALF - 2)) - 2.6, Math.abs(y - slope(z) - 7.4) - 1.2, 30 - z, z - 1540) * 0.7, (x, y, z) => { const u = (((z / 9) % 1) + 1) % 1 - 0.5; return Math.max(Math.hypot(x - s * (HALF - 2), u * 9) - 1.5, y - slope(z) - 7, deck(z) - 1 - y, 30 - z, z - 1540) * 0.6; }), [s * HALF, -70, 780], PALE, 780));
    // stone guards with their swords, and a lamp at their feet
    for (const z of [1180, 900, 640, 400, 190]) {
      const y = deck(z), x = s * (HALF + 1), k = 1.18;
      const f = (g: Field): Field => (a, b, c) => g((a - x) / k, (b - y) / k, (c - z) / k) * k;
      out.push(part(`guard${s}${z}`, f(any(box([0, 5, 0], [7.5, 8, 7.5], 0.6), box([0, 14, 0], [8.6, 1.4, 8.6], 0.5), relief(soft(2, hose([[0, 15, 0, 6.2], [0, 25, 0, 4.7], [0, 35, 0, 4.5], [0, 42, 0, 2.6]], 3), bar([-5, 38.6, 0], [5, 38.6, 0], 2.9), bar([-6.6, 37, 0.4], [-1, 33.5, 5.6], 2.3, 1.7), bar([6.6, 37, 0.4], [1, 33.5, 5.6], 2.3, 1.7), ball([0, 46, 0.8], 2.9), bar([0, 46.4, 0.2], [0, 50.4, -0.8], 2.7, 0.8)), (a, b, c) => 0.55 * Math.sin(Math.atan2(a, c) * 8 + b * 0.05) * smooth(40, 30, b), 0.7, 1), bar([0, 16, 6.4], [0, 38, 6.4], 0.8, 1), box([0, 35, 6.4], [3.4, 0.6, 0.6], 0.2))), [x, y + 30, z], FIGURE));
      out.push(part(`lamp${s}${z}`, f(ball([s * -5.4, 17.6, 5], 1.5)), [x - s * 6, y + 21, z + 6], { c: [255, 196, 110], emit: 5, rough: 1 } as Surface));
    }
  }

  // ── a knight looks at it, near us ──
  const k = 0.126, KZ = 1390, at: P3 = [-27, deck(KZ), KZ];
  const me = (g: Field): Field => (x, y, z) => g((x - at[0]) / k, (y - at[1]) / k, (z - at[2]) / k) * k, p = ([x, y, z]: P3): P3 => [at[0] + x * k, at[1] + y * k, at[2] + z * k];
  const sc = (s: Surface): Surface => {
    const { c, bump } = s, X = (x: number) => (x - at[0]) / k, Y = (y: number) => (y - at[1]) / k, Z = (z: number) => (z - at[2]) / k;
    return { ...s, c: typeof c === "function" ? (x, y, z, ...n) => c(X(x), Y(y), Z(z), ...n) : c, bump: bump ? (x, y, z) => bump(X(x), Y(y), Z(z)) * k : undefined };
  };
  const plate = sc(steel([84, 86, 94], { rough: 0.26, rust: 0.14, rustC: [58, 50, 46] })), ink = sc(steel([54, 56, 62], { rough: 0.32, rust: 0.14, seed: 13, rustC: [50, 42, 38] }));
  const cape: Field = (x, y, z) => {
    const h = 262 - y, wind = 0.0011 * h * h, rx = 48 + h * 0.13, rz = 32 + h * 0.13, X = x + wind * 0.6, cz = 4 + h * 0.03;
    const a = Math.atan2(X / rx, (z - cz) / rz), e = Math.hypot(X / rx, (z - cz) / rz), d = (e - 1) * Math.min(rx, rz) - folds(a, h, 6.5, 8 + h * 0.03, 5);
    return Math.max(Math.abs(d) - 2.2, (Math.abs(a) - 1.8) * 50, y - 264, 34 + 34 * vnoise(a * 3.4, 2, 6) + 15 * vnoise(a * 13, 5, 8) - y) * 0.5;
  };
  out.push(part("k-cape", me(cape), p([0, 140, 10]), sc(cloth([44, 26, 28], { worn: [104, 64, 58], seed: 31 }))));
  out.push(part("k-body", me(soft(12, egg([0, 210, 0], [44, 56, 30]), egg([0, 150, 0], [38, 40, 28]))), p([0, 180, 0]), sc(mail([84, 86, 92], 6))));
  for (const s of [-1, 1]) {
    out.push(part(`k-leg${s}`, me(any(bar([s * 18, 150, 0], [s * 24, 78, -4], 19, 14), bar([s * 24, 78, -4], [s * 26, 10, 2], 14, 10), egg([s * 27, 5, -10], [9, 7, 20]))), p([s * 22, 80, 0]), ink));
    out.push(part(`k-arm${s}`, me(any(bar([s * 52, 236, 0], [s * 68, 180, 4], 15, 12), bar([s * 68, 180, 4], [s * 62, 128, -12], 12.5, 9), ball([s * 61, 118, -14], 9.5))), p([s * 62, 180, 0]), ink));
    for (const i of [0, 1, 2]) out.push(part(`k-sh${s}${i}`, me(put([s * (47 + i * 8), 250 - i * 15, 0], [0, 0, s * (-20 - i * 14)], any(both(shell(egg([0, 0, 0], [30 - i * 3, 19, 32 - i * 3]), 1.6), side([0, -4, 0], [0, -1, 0])), bar([s * 16, 8, 0], [s * 34, 15, 2], 5, 0.8)))), p([s * 52, 240, 0]), i ? ink : plate));
  }
  out.push(part("k-fur", me(relief(soft(9, bar([-50, 252, 10], [0, 264, 22], 13, 17), bar([0, 264, 22], [50, 252, 10], 17, 13)), (x, y, z) => 6 * (noise3(x * 0.16, y * 0.09, z * 0.16, 5) - 0.4), 0.55)), p([0, 256, 14]), sc(cloth([52, 48, 48], { worn: [120, 112, 106], seed: 35 }))));
  out.push(part("k-helm", me(any(relief(egg([0, 296, 0], [22, 27, 26]), (x, _y, z) => (z > -10 ? 2.6 * Math.exp(-((x / 3) ** 2)) : 0) + 0.8 * Math.sin(Math.abs(x) * 0.5)), both(shell(egg([0, 280, 0], [27, 18, 29]), 1.6), side([0, 284, 0], [0, 1, 0]), side([0, 270, 0], [0, -1, 0])), ...[-1, 1].map((s) => hose([[s * 18, 308, 0, 5], [s * 34, 322, 2, 4.4], [s * 42, 342, 0, 3], [s * 40, 362, -6, 0.6]], 3)))), p([0, 302, 0]), plate));
  // the great sword on his back
  const len = 236;
  for (const [n, f, s] of sword(len, 1.2, [122, 104, 78], 0.78)) out.push(part(`k-${n}`, me(put([48, 92, 58], [0, 0, 27], f)), p([48 - (n === "blade" ? 96 : len * 0.86) * 0.454, 92 + (n === "blade" ? 96 : len * 0.86) * 0.891, 58]), sc(s)));
  out.push(part("k-strap", me(both(shell(egg([0, 206, 4], [50, 66, 40]), 2), side([-3.8, 206, 0], [-0.83, 0.55, 0]), side([3.8, 206, 0], [0.83, -0.55, 0]))), p([0, 206, 4]), sc(leather([84, 58, 42]))));
  return out;
}

/** Glass in many colours; it shines only in its own light. */
function glass(cx: number, cy: number, q: number): Surface {
  const tint = (x: number, y: number): RGB => {
    const dx = (x - cx) / q, dy = (y - cy) / q, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy), n = Math.round((a / Math.PI) * 6 + 12) % 12, h = hash2(Math.floor(dx / 4.2 + dy / 9), Math.floor(dy / 5), 3);
    const list: RGB[] = [[255, 170, 70], [226, 70, 52], [255, 204, 110], [84, 132, 214]];
    const c = cy ? (r < 13 ? list[2] : r > 36 && r < 56 ? list[n % 2 ? 1 : 0] : list[n % 2 ? 2 : 3]) : list[h < 0.55 ? 0 : h < 0.85 ? 2 : 1];
    const k = 0.72 + 0.56 * h;
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  return { c: (x, y) => tint(x, y), rough: 0.35, emit: 1.5, group: "rose" } as Surface;
}

/** A cold night with a moon behind the clouds, high at the left. */
const night: Model["env"] = (x, y, z) => {
  const moon = Math.max(0, x * -0.5 + y * 0.72 - z * 0.3) ** 8 * 1.1;
  const c = mix([0.02, 0.026, 0.036], [0.17, 0.215, 0.27], smooth(-0.45, 0.9, y));
  return [c[0] + moon * 0.72, c[1] + moon * 0.86, c[2] + moon];
};
export const model = (): Model => ({
  parts: parts(),
  camera: { eye: EYE, to: [0, 92, 0], tall: 1180 },
  lamps: [
    { dir: [-0.62, 0.7, 0.3], color: [176, 204, 236], power: 1.5, size: 0.12 },
    { at: [0, 60, 20], color: [255, 160, 74], power: 1.5, reach: 90, size: 0.3, shadow: false },
    { group: "rose", at: [0, ROSE[1] - 20, 130], color: [255, 176, 92], power: 1.7, reach: 200, size: 0.4 },
    { group: "rose", at: [0, 20, 700], color: [255, 178, 96], power: 0.9, reach: 360, size: 0.4, shadow: false },
    { group: "rose", dir: [0.12, 0.3, -0.95], color: [255, 170, 88], power: 0.9, size: 0.2 },
  ],
  env: night,
});
void [clamp, drum, ring];
