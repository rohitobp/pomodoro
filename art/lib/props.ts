import { clerk } from "./clutter";
import { type RGB, hex, mix, mul, ramp } from "./color";
import { text } from "./font";
import { fbm, hash2, rng } from "./noise";
import { type Pt, Px } from "./px";
import { type Painted, Wall, awning, lantern, lightbox } from "./street";

/** Things for rooms and fairs, drawn larger than the ones of the street (about 100 to 140 pixels to the metre). */

const WHITE: RGB = [255, 255, 255];
const INK = hex("#1c1620");
const BRASS = hex("#c9973f");
const wood = (c: RGB, seed: number) => (x: number, y: number) => mul(c, 0.86 + fbm(x / 2.2, y / 16, 3, seed) * 0.32);
const round = (c: RGB, x0: number, w: number) => (x: number) => mul(c, 0.6 + 0.62 * Math.sin(Math.min(1, (x - x0) / w + 0.12) * Math.PI));

// ── coffee house ──

export function register(): Px {
  const p = new Px(46, 48), c = hex("#8a5a2c");
  p.rect(3, 30, 40, 15, wood(hex("#6a3a22"), 3)).rect(3, 30, 40, 1, hex("#c08a50")).rect(1, 44, 44, 4, wood(hex("#8a5030"), 4)).rect(19, 36, 8, 3, BRASS);
  p.poly([[6, 30], [9, 14], [37, 14], [40, 30]], (x, y) => mul(c, y < 16 ? 1.5 : x < 11 ? 1.25 : x > 35 ? 0.7 : 1));
  for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) p.rect(10 + x * 4 - (y >> 1), 17 + y * 3, 3, 2, y === 3 && x > 4 ? hex("#c83a34") : hex("#f4ead4"));
  p.round(8, 1, 30, 13, 3, mul(c, 1.15)).frame(9, 2, 28, 11, BRASS).rect(12, 4, 22, 7, INK);
  return text(p, "s8", "¥450", 23, 4, hex("#ffd87a"), { align: "center" });
}

export function vase(c: RGB, bloom: RGB, seed: number): Px {
  const p = new Px(26, 44), r = rng(seed), g = ramp("#2f5a38", "#4a7a40", "#7aa04c");
  for (let i = 0; i < 6; i++) { const x = 13 + (i - 2.5) * 3.6, y = 6 + r.int(0, 9); p.line(13, 28, x, y, r.pick(g)); p.ellipse(x, y, 3, 2.8, mul(bloom, 0.9 + (i % 3) * 0.12)).rect(x - 1, y - 1, 2, 2, mix(bloom, WHITE, 0.6)); p.rect(x - 3, y + 7, 3, 2, r.pick(g)); }
  return p.poly([[10, 26], [16, 26], [17, 30], [20, 38], [17, 44], [9, 44], [6, 38], [9, 30]], round(c, 6, 14)).rect(10, 26, 6, 1, mix(c, WHITE, 0.6)).rect(8, 35, 2, 4, mix(c, WHITE, 0.5));
}

/** Napkins, sugar and the card. */
export function tableSet(): Px {
  const p = new Px(34, 24);
  p.rect(0, 9, 11, 15, (x, y) => mul(hex("#a8b0b8"), x === 0 ? 1.4 : x > 8 ? 0.65 : y === 9 ? 1.4 : 1)).rect(2, 6, 7, 5, hex("#fbf6ea")).rect(3, 14, 5, 6, hex("#6a7078"));
  p.rect(14, 12, 8, 12, round(hex("#d8e8ec"), 14, 8)).rect(15, 15, 6, 8, hex("#fff8ea")).rect(13, 10, 10, 2, hex("#b8bfc8")).rect(17, 8, 2, 2, hex("#b8bfc8"));
  return p.rect(25, 2, 9, 22, hex("#7a2a30")).rect(26, 3, 7, 20, hex("#8f343a")).rect(27, 6, 5, 1, BRASS).rect(27, 9, 5, 5, hex("#f4ead4")).rect(27, 17, 5, 1, BRASS);
}

/** Paper slips with what there is to eat, the way old places pin them up. */
export function slips(list: readonly string[], seed: number): Px {
  const w = 17, h = Math.max(...list.map((s) => [...s].length)) * 12 + 10, p = new Px(list.length * (w + 4), h + 3), r = rng(seed);
  list.forEach((s, i) => { const x = i * (w + 4), dy = r.int(0, 3), c = r.pick(ramp("#f4ead0", "#f0e0b8", "#f6f0e0", "#f0d890")); p.rect(x, dy, w, h, (a, b) => mul(c, 1 - (b - dy) * 0.0016 - (a === x + w - 1 ? 0.14 : 0))).rect(x + (w >> 1), dy + 2, 1, 1, hex("#c83a34")); text(p, "s12", s, x + 3, dy + 5, i % 3 === 1 ? hex("#a82a2c") : hex("#3a2220"), { vertical: true }); });
  return p;
}

/** Record in its frame. */
export function record(c: RGB, label: RGB): Px {
  const p = new Px(38, 38).rect(0, 0, 38, 38, hex("#3a2218")).frame(0, 0, 38, 38, hex("#a8703c")).rect(3, 3, 32, 32, c);
  p.ellipse(19, 19, 14, 14, (x, y) => { const d = Math.hypot(x - 18.5, y - 18.5), a = Math.atan2(y - 19, x - 19); return mul(hex("#2a262e"), (Math.floor(d) % 2 ? 1.1 : 0.75) * (Math.abs(Math.sin(a - 0.7)) > 0.93 ? 2.2 : 1)); });
  return p.ellipse(19, 19, 5, 5, label).rect(18, 18, 2, 2, INK);
}

/** Bentwood stand with a coat, a scarf and a hat. */
export function coatStand(): Px {
  const p = new Px(64, 200), c = hex("#6a3a22"), pole = (pts: Pt[], t: number, k = 1) => p.path(pts, mul(c, k), t);
  pole([[31, 14], [31, 186]], 4, 1.1); p.rect(33, 14, 1, 172, mul(c, 0.55));
  for (const s of [-1, 1]) { pole([[32, 172], [32 + s * 14, 186], [32 + s * 22, 198]], 3); pole([[32, 22], [32 + s * 13, 26], [32 + s * 19, 16], [32 + s * 24, 14]], 3, 1.2); pole([[32, 10], [32 + s * 7, 2]], 2, 1.2); }
  const coat = hex("#5a6a52");
  p.poly([[10, 26], [30, 22], [35, 34], [38, 128], [30, 132], [8, 130], [4, 60]], (x, y) => mul(coat, 0.74 + 0.3 * Math.sin(x * 0.55 + y * 0.012) + (hash2(x >> 1, y >> 1, 4) - 0.5) * 0.1));
  p.poly([[4, 44], [12, 34], [16, 96], [8, 104], [2, 98]], (x) => mul(coat, x < 8 ? 1.1 : 0.62)).line(24, 32, 25, 130, mul(coat, 0.45)).rect(27, 52, 2, 2, BRASS).rect(27, 72, 2, 2, BRASS).rect(27, 92, 2, 2, BRASS).rect(12, 88, 11, 1, mul(coat, 0.5));
  const scarf = hex("#b8483a");
  p.poly([[44, 22], [54, 18], [56, 92], [47, 94]], (x, y) => mul(scarf, (Math.floor(y / 7) % 3 === 0 ? 0.62 : 1) * (x % 4 === 0 ? 0.85 : 1.05)));
  for (let x = 47; x < 56; x += 2) p.rect(x, 93, 1, 6, scarf);
  return p.ellipse(36, 10, 15, 4, hex("#4a3a34")).poly([[26, 9], [28, 0], [42, 0], [45, 9]], (x) => mul(hex("#5a4840"), x < 31 ? 1.25 : x > 40 ? 0.7 : 1)).rect(26, 7, 19, 2, hex("#a83a34"));
}

/** Standing board with today's coffee, drawn in chalk. */
export function chalkBoard(): Px {
  const w = 62, h = 104, p = new Px(w, h), c = hex("#8a5030"), chalk = hex("#ece6d8");
  p.rect(0, 0, w, h - 8, wood(c, 6)).frame(0, 0, w, h - 8, mul(c, 1.3)).rect(5, 5, w - 10, h - 18, (x, y) => mul(hex("#2c3a36"), 0.85 + fbm(x / 9, y / 6, 3, 5) * 0.4));
  for (const x of [3, w - 8]) p.rect(x, h - 8, 5, 8, mul(c, 0.7));
  text(p, "s8", "本日の一杯", w >> 1, 10, hex("#ffd87a"), { align: "center" }); p.rect(10, 21, w - 20, 1, chalk);
  p.poly([[19, 32], [41, 32], [38, 46], [22, 46]], chalk).poly([[21, 34], [39, 34], [37, 44], [23, 44]], hex("#2c3a36")).ellipse(30, 32, 11, 2.4, chalk).path([[41, 34], [46, 35], [45, 41], [39, 43]], chalk).rect(17, 49, 26, 1, chalk);
  for (const x of [25, 30, 35]) p.path([[x, 28], [x - 1, 26], [x + 1, 24]], mul(chalk, 0.8));
  for (const [i, s] of ["ブレンド", "プリン", "ケーキ"].entries()) text(p, "s8", s, 9, 55 + i * 11, i === 1 ? hex("#ffb0a0") : chalk).rect(45, 59 + i * 11, 8, 1, chalk);
  return p;
}

/** Plant with large leaves. */
export function monstera(seed: number, w = 60, h = 84): Px {
  const p = new Px(w, h), r = rng(seed), t = ramp("#1f4230", "#2c5a3a", "#3f7a48", "#64a058");
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * (0.08 + 0.84 * ((i * 0.618) % 1)), d = r.range(0.4, 0.9) * w * 0.5, x = w / 2 + Math.cos(a) * d, y = h - 34 + Math.sin(a) * d * 1.35, s = r.range(6, 10), c = t[Math.min(3, Math.floor(i / 4))], dir = Math.cos(a);
    p.line(w / 2, h - 18, x, y, mul(t[0], 1.1));
    p.ellipse(x, y, s, s * 0.8, (px, py) => { const u = px - x, v = py - y; return Math.abs(v - u * dir * 0.3) < 0.8 ? mix(c, WHITE, 0.25) : (Math.floor(u + v * 0.6 + 40) % 5 === 0 && Math.abs(v) > s * 0.3 ? null : mul(c, v < 0 ? 1.15 : 0.8)); });
  }
  return p.poly([[w / 2 - 13, h - 20], [w / 2 + 13, h - 20], [w / 2 + 9, h], [w / 2 - 9, h]], round(hex("#b8653c"), w / 2 - 13, 26)).rect(w / 2 - 15, h - 23, 30, 4, round(hex("#d07a48"), w / 2 - 15, 30));
}

// ── classroom ──

/** Open lockers with bags, shoes and books. */
export function lockers(w: number, h: number, seed: number, c: RGB): Px {
  const p = new Px(w, h), r = rng(seed), cw = 43, ch = Math.floor(h / 2);
  p.rect(0, 0, w, h, wood(c, seed));
  const goods = ramp("#c8504a", "#3a5a8a", "#e0b04a", "#4a8a6a", "#8a6ab0", "#d8d0c0", "#3a3a4e");
  for (let j = 0; j < 2; j++) for (let x = 2; x < w; x += cw) {
    const y = j * ch + 3, iw = cw - 4, ih = ch - 5, foot = y + ih;
    p.rect(x, y, iw, ih, (a, b) => mul(c, 0.3 + (b - y) * 0.004 + (a === x ? 0.12 : 0))).rect(x, foot, iw, 1, mul(c, 1.35));
    const k = r.int(0, 5), q = r.pick(goods);
    if (k === 0) { p.round(x + 6, foot - 24, 26, 24, 6, (a, b) => mul(q, a < x + 10 ? 1.2 : a > x + 27 ? 0.65 : b < foot - 20 ? 1.15 : 0.95)).round(x + 10, foot - 12, 18, 11, 3, mul(q, 0.75)).rect(x + 10, foot - 13, 18, 1, mul(q, 1.4)).rect(x + 16, foot - 27, 6, 4, mul(q, 0.6)); }
    else if (k <= 2) for (let a = x + 2; a < x + iw - 6; ) { const t = r.int(3, 6), bh = r.int(14, ih - 6), z = r.pick(goods); p.rect(a, foot - bh, t, bh, (i) => mul(z, i === a ? 1.25 : 0.95)).rect(a, foot - bh + 3, t, 2, mix(z, WHITE, 0.6)); a += t + (r.chance(0.2) ? 2 : 0); }
    else if (k === 3) { p.round(x + 5, foot - 9, 13, 9, 3, hex("#f0ece4")).round(x + 20, foot - 9, 13, 9, 3, hex("#e0dcd4")).rect(x + 5, foot - 3, 13, 2, q).rect(x + 20, foot - 3, 13, 2, q); }
    else if (k === 4) { p.ellipse(x + 18, foot - 10, 10, 10, (a, b) => mul(hex("#d87a3a"), 1.15 - Math.hypot(a - x - 14, b - foot + 14) * 0.035)).line(x + 8, foot - 10, x + 28, foot - 10, mul(hex("#d87a3a"), 0.4)).line(x + 18, foot - 20, x + 18, foot - 1, mul(hex("#d87a3a"), 0.4)); }
    else { p.rect(x + 4, foot - 12, 28, 12, mul(q, 0.9)).rect(x + 4, foot - 12, 28, 2, mul(q, 1.3)).rect(x + 8, foot - 7, 9, 4, hex("#f4ecd8")); }
    p.rect(x + (iw >> 1) - 6, y - 2, 12, 1, hex("#f0e8d4"));
  }
  return p;
}

/** Curtain drawn aside and tied. */
export function curtain(w: number, h: number, c: RGB, seed: number, tie = 0.62): Px {
  const p = new Px(w, h), at = h * tie;
  for (let y = 0; y < h; y++) {
    const pinch = 1 - 0.45 * Math.exp(-(((y - at) / 26) ** 2)), half = (w / 2) * pinch;
    for (let x = Math.round(w / 2 - half); x < Math.round(w / 2 + half); x++) { const u = (x - w / 2) / half; p.set(x, y, mul(c, 0.78 + 0.3 * Math.sin(u * 7.5 + seed + Math.sin(y / 40) * 0.6) - (y > h - 3 ? 0.2 : 0))); }
  }
  return p.rect(Math.round(w / 2 - w * 0.3), Math.round(at) - 2, Math.round(w * 0.6), 4, mul(c, 0.55));
}

export function globe(): Px {
  const p = new Px(30, 38), sea = hex("#3a78b0"), land = hex("#6aa05a");
  p.ellipse(15, 14, 13.5, 13.5, hex("#c9973f")).ellipse(15, 14, 12, 12, (x, y) => mul(fbm(x / 6, y / 6, 3, 9) > 0.52 ? land : sea, 1.25 - Math.hypot(x - 10, y - 9) * 0.045));
  return p.rect(14, 27, 3, 7, BRASS).ellipse(15, 35, 9, 2.6, hex("#7a4a2a"));
}

/** Folded paper cranes on a thread. */
export function cranes(n: number, seed: number): Px {
  const p = new Px(20, n * 15 + 6), r = rng(seed);
  p.rect(10, 0, 1, p.h - 4, hex("#8a88a0"));
  for (let i = 0; i < n; i++) { const y = 6 + i * 15, c = r.pick(ramp("#f06a7a", "#f0c04a", "#5ab8d8", "#8ad08a", "#c08ae0", "#f4f0e8")); p.poly([[10, y + 4], [2, y - 3], [7, y + 7]], mul(c, 0.8)).poly([[10, y + 4], [18, y - 4], [13, y + 7]], c).poly([[6, y + 6], [14, y + 6], [10, y + 10]], mul(c, 0.65)).line(6, y + 6, 1, y + 3, mul(c, 1.1)).line(14, y + 6, 18, y + 9, mul(c, 0.7)); }
  return p;
}

export function bookPile(n: number, seed: number, w = 30): Px {
  const p = new Px(w, n * 5), r = rng(seed);
  for (let i = 0; i < n; i++) { const c = r.pick(ramp("#c8504a", "#3a5a8a", "#e0b04a", "#4a8a6a", "#8a6ab0", "#c87a3a")), y = p.h - (i + 1) * 5, x = r.int(0, 5), l = w - 6 - r.int(0, 4); p.rect(x, y, l, 5, (_, b) => mul(c, b === y ? 1.3 : b === y + 4 ? 0.6 : 1)).rect(x + l - 3, y + 1, 3, 3, hex("#f4ecd8")).rect(x + 4, y + 2, 6, 1, mix(c, WHITE, 0.6)); }
  return p;
}

export function trophy(): Px {
  const p = new Px(20, 32);
  return p.poly([[4, 2], [16, 2], [14, 13], [11, 17], [9, 17], [6, 13]], round(hex("#e0b04a"), 4, 12)).frame(0, 4, 5, 8, BRASS).frame(15, 4, 5, 8, BRASS).rect(9, 17, 2, 6, BRASS).rect(5, 23, 10, 3, mul(BRASS, 1.2)).rect(3, 26, 14, 6, hex("#4a2a20")).rect(6, 28, 8, 2, hex("#f0d890"));
}

/** Notices one over another. */
export function noticeBoard(w: number, h: number, seed: number): Px {
  const p = new Px(w, h).rect(0, 0, w, h, (x, y) => mul(hex("#a87a4c"), 0.85 + hash2(x, y, seed) * 0.25)).frame(0, 0, w, h, hex("#7a5234")), r = rng(seed);
  for (let i = 0; i < (w * h) / 260; i++) { const a = r.int(9, 17), b = r.int(11, 20), x = r.int(1, Math.max(2, w - a - 1)), y = r.int(1, Math.max(2, h - b - 1)), c = r.pick(ramp("#f4f0e4", "#f0d890", "#c8e0e8", "#f0b8b8", "#d8e8c8")); p.rect(x + 1, y + 1, a, b, hex("#5a3c28")).rect(x, y, a, b, c).rect(x + 2, y + 3, a - 4, 2, mul(c, 0.45)); for (let k = y + 7; k < y + b - 1; k += 2) p.rect(x + 2, k, r.int(3, a - 4), 1, mul(c, 0.68)); p.rect(x + (a >> 1), y, 1, 1, hex("#d83a34")); }
  return p;
}

// ── train ──

/** Advert that hangs from the ceiling of a train: the cover of a magazine that does not exist. */
export function hanger(i: number): Px {
  const w = 94, h = 54, p = new Px(w, h), [a, b, c] = [ramp("#f4efe0", "#d83a34", "#24345a"), ramp("#f0c83a", "#24345a", "#c83a5a"), ramp("#2a7a8a", "#fff0d0", "#f0a03a"), ramp("#f4d8dc", "#7a2a5a", "#d85a7a")][i % 4];
  p.rect(0, 0, w, h, (x, y) => mul(a, 1 - (y / h) * 0.08 - (x === 46 ? 0.1 : 0))).rect(0, 0, w, 2, hex("#8f949c"));
  const title = ["週刊ねこ", "夜の散歩", "温泉手帖", "喫茶の本"][i % 4];
  text(p, "s12", title, 4, 5, b).rect(4, 19, 50, 1, b);
  text(p, "s8", ["特集 昼寝道", "月と猫と坂道", "雪見の宿 百選", "プリン大図鑑"][i % 4], 4, 22, c);
  const r = rng(i + 4);
  for (let y = 33; y < h - 4; y += 3) p.rect(4, y, r.int(22, 46), 1, mix(a, INK, 0.55));
  for (let k = 0; k < 3; k++) p.rect(4 + k * 17, 44, 14, 7, k % 2 ? c : b).rect(6 + k * 17, 47, 9, 1, a);
  const X = 74, Y = 28;
  if (i % 4 === 0) p.ellipse(X, Y + 6, 15, 12, hex("#3a3038")).poly([[X - 13, Y], [X - 11, Y - 14], [X - 2, Y - 4]], hex("#3a3038")).poly([[X + 13, Y], [X + 11, Y - 14], [X + 2, Y - 4]], hex("#3a3038")).rect(X - 7, Y + 3, 4, 2, hex("#ffe08a")).rect(X + 4, Y + 3, 4, 2, hex("#ffe08a")).rect(X - 1, Y + 8, 2, 1, hex("#e88a8a"));
  if (i % 4 === 1) p.rect(X - 16, 5, 33, 44, (x, y) => mix(hex("#1a2250"), hex("#4a3a80"), y / 50 + (hash2(x, y, 3) > 0.97 ? 0.8 : 0))).ellipse(X + 3, 17, 8, 8, hex("#fff0c0")).poly([[X - 16, 49], [X - 16, 40], [X, 32], [X + 17, 42], [X + 17, 49]], hex("#141430"));
  if (i % 4 === 2) p.ellipse(X, 34, 17, 12, hex("#c8ecf0")).ellipse(X, 36, 13, 8, hex("#8ad0d8")).ellipse(X, 30, 5, 5, hex("#f0c8a0")).rect(X - 6, 23, 12, 3, WHITE).path([[X - 10, 18], [X - 12, 13], [X - 9, 8]], WHITE).path([[X + 8, 18], [X + 6, 13], [X + 9, 8]], WHITE);
  if (i % 4 === 3) p.poly([[X - 13, 42], [X - 9, 20], [X + 9, 20], [X + 13, 42]], hex("#f0c050")).rect(X - 9, 18, 18, 6, hex("#8a4a20")).ellipse(X, 17, 4, 3, hex("#fff6e8")).ellipse(X, 13, 2.4, 2.4, hex("#d83a34")).ellipse(X, 43, 17, 3, hex("#d8e0e8"));
  return p.frame(0, 0, w, h, mul(a, 0.62));
}

/** Shopping left on the seat: leeks, bread and something for tea. */
export function shopping(): Px {
  const p = new Px(74, 82), r = rng(6);
  for (const [x, l] of [[10, 0], [15, -6], [20, 2]] as const) { p.rect(x, 26 + l, 4, 34, (a) => mul(hex("#eef0dc"), a === x ? 1.05 : 0.85)).rect(x, 12 + l, 4, 16, (a) => mul(hex("#7aa860"), a === x ? 1.2 : 0.85)).line(x + 1, 13 + l, x - 5, 2 + l, hex("#4a8a4a"), 2).line(x + 2, 13 + l, x + 6, l + 4, hex("#5a9a50"), 2); }
  p.ellipse(33, 34, 7, 7, hex("#d8483a")).rect(32, 26, 2, 3, hex("#4a7a3a"));
  const bag = hex("#c8a06a");
  p.poly([[2, 40], [40, 38], [42, 82], [4, 82]], (x, y) => mul(bag, 0.84 + 0.26 * fbm(x / 7, y / 9, 2, 3) + (x < 8 ? 0.14 : x > 36 ? -0.2 : 0)));
  for (let x = 2; x < 41; x += 3) p.rect(x, 39 + (x % 2), 2, 2, mul(bag, 1.2));
  p.ellipse(22, 60, 9, 9, hex("#8a3a30")).poly([[14, 58], [15, 50], [20, 54], [24, 54], [29, 50], [30, 58]], hex("#8a3a30")).rect(18, 59, 2, 2, bag).rect(25, 59, 2, 2, bag);
  const tote = hex("#e8e0d0");
  p.path([[47, 52], [48, 36], [58, 32], [66, 38], [67, 52]], mul(tote, 0.7), 2).poly([[42, 50], [72, 50], [73, 82], [41, 82]], (x, y) => mul(tote, 0.88 + 0.12 * Math.sin(x * 0.5) + (hash2(x, y, 2) - 0.5) * 0.08 + (x > 68 ? -0.2 : 0)));
  for (let i = 0; i < 14; i++) p.rect(46 + r.int(0, 20), 58 + r.int(0, 18), 3, 2, r.pick(ramp("#5a8ab0", "#d8705a", "#e0b04a")));
  return p.ellipse(52, 47, 5, 6, hex("#f0a03a")).ellipse(61, 47, 5, 6, hex("#e8923a")).rect(41, 50, 32, 2, mul(tote, 1.1));
}

/** Umbrella and briefcase of somebody who has had a long day. */
export function briefcase(): Px {
  const p = new Px(64, 62), c = hex("#5a3224");
  p.path([[20, 22], [21, 14], [39, 14], [40, 22]], mul(c, 1.3), 3);
  p.round(2, 22, 56, 38, 3, (x, y) => mul(c, (0.9 + fbm(x / 6, y / 6, 2, 3) * 0.24) * (y < 25 ? 1.35 : x < 5 ? 1.2 : x > 53 ? 0.65 : 1))).rect(2, 38, 56, 1, mul(c, 0.5)).rect(12, 34, 7, 8, BRASS).rect(41, 34, 7, 8, BRASS).rect(14, 38, 3, 2, INK).rect(43, 38, 3, 2, INK);
  return p.rect(3, 60, 54, 2, INK);
}

export function longUmbrella(c: RGB): Px {
  const p = new Px(20, 104);
  return p.path([[12, 14], [12, 6], [8, 2], [4, 4], [4, 9]], hex("#8a5a34"), 3).rect(11, 12, 3, 12, hex("#8a5a34")).poly([[8, 24], [17, 24], [15, 86], [10, 86]], (x, y) => mul(c, 0.7 + 0.45 * Math.sin((x - 8) * 0.9 + y * 0.05))).rect(9, 46, 7, 3, mul(c, 0.5)).rect(12, 86, 1, 16, hex("#a8b0be"));
}

/** Emergency intercom. */
export function intercom(): Px {
  const p = new Px(14, 36);
  return p.round(0, 0, 14, 36, 2, hex("#e8e4d8")).rect(1, 1, 12, 9, hex("#d8342e")).rect(3, 3, 8, 1, WHITE).rect(5, 6, 4, 1, WHITE).ellipse(7, 17, 4, 4, hex("#8a8a90")).ellipse(7, 17, 2.6, 2.6, hex("#d8342e")).rect(3, 25, 8, 1, hex("#6a6a70")).rect(3, 27, 8, 1, hex("#6a6a70")).rect(3, 29, 8, 1, hex("#6a6a70")).rect(3, 32, 3, 1, hex("#3aa86a"));
}

// ── temple fair ──

const mask = (p: Px, x: number, y: number, k: number) => {
  if (k === 0) p.ellipse(x + 5, y + 6, 5, 5.4, hex("#fbf4e8")).poly([[x, y + 4], [x + 1, y - 2], [x + 4, y + 2]], hex("#fbf4e8")).poly([[x + 10, y + 4], [x + 9, y - 2], [x + 6, y + 2]], hex("#fbf4e8")).rect(x + 2, y + 5, 2, 1, INK).rect(x + 6, y + 5, 2, 1, INK).rect(x + 4, y + 9, 2, 1, hex("#d8342e")).rect(x + 1, y + 8, 2, 1, hex("#d8342e")).rect(x + 7, y + 8, 2, 1, hex("#d8342e"));
  else if (k === 1) p.ellipse(x + 5, y + 5, 5, 5.4, hex("#d8342e")).ellipse(x + 5, y + 6, 3.4, 3, hex("#f8e0c0")).rect(x + 3, y + 5, 1, 2, INK).rect(x + 6, y + 5, 1, 2, INK).rect(x + 4, y + 10, 3, 1, hex("#f0c83a"));
  else p.ellipse(x + 5, y + 5, 5, 5.4, hex("#4a8a6a")).rect(x + 2, y + 4, 2, 2, hex("#fff0b0")).rect(x + 6, y + 4, 2, 2, hex("#fff0b0")).rect(x + 3, y + 8, 4, 2, hex("#f0b03a"));
};

/** Stall at a night fair. `kind` 0 sells charms and masks, 1 sells things on skewers. */
export function market(w: number, h: number, sign: string, a: RGB, seed: number, kind: 0 | 1 = 0): Painted {
  const wall = new Wall(new Px(w, h).rect(0, 0, w, h, wood(hex("#6a4030"), seed)));
  const r = rng(seed), top = 27, foot = h - 26, iw = w - 8, ih = foot - top;
  const img = new Px(iw, ih), emit = new Px(iw, ih).rect(0, 0, iw, ih, [150, 150, 150]);
  img.rect(0, 0, iw, ih, (x, y) => mul(hex("#f0b870"), 1.08 - y / ih * 0.4 + (x % 11 === 0 ? -0.1 : 0)));
  if (kind === 0) {
    for (let x = 1; x < iw - 10; x += 13) mask(img, x, 3 + (((x / 13) | 0) % 2), ((x / 13) | 0) % 3);
    for (let y = 26; y < ih - 8; y += 13) { img.rect(0, y, iw, 2, hex("#7a4a30")); for (let x = 2; x < iw - 5; x += 7) { const c = r.pick(ramp("#d8342e", "#f0c83a", "#3a7ab0", "#8a4ab0", "#f4ead8", "#4a9a6a")); if (r.chance(0.5)) img.rect(x, y + 2, 4, 7, c).rect(x + 1, y + 4, 2, 3, hex("#fff0d0")).rect(x + 1, y + 9, 2, 2, mul(c, 0.7)); else img.ellipse(x + 2, y - 3, 2.8, 3, c).rect(x + 1, y - 4, 2, 2, hex("#fff0d8")); } }
  } else {
    for (let x = 2; x < iw - 12; x += 16) { img.rect(x, 2, 12, 20, hex("#fbf0d8")); text(img, "s8", ["団子", "焼鳥", "甘酒", "お茶", "煎餅"][(x >> 4) % 5], x + 2, 3, hex("#a8242a"), { vertical: true, gap: 1 }); }
    for (let x = 2; x < iw - 6; x += 6) img.rect(x, ih - 24, 1, 16, hex("#e8d0a0")).ellipse(x + 0.5, ih - 23, 2.4, 2.4, hex("#f0a8b8")).ellipse(x + 0.5, ih - 18, 2.4, 2.4, hex("#fbf4e8")).ellipse(x + 0.5, ih - 13, 2.4, 2.4, hex("#8ab06a"));
  }
  const who = clerk(kind ? hex("#3a5a8a") : hex("#a83a4a"), kind ? hex("#e8e0d0") : hex("#f0d8b0"), hex("#2a1c24"), { long: !kind, cap: kind ? hex("#f4f0e4") : undefined });
  img.blit(who, Math.round(iw * 0.52), ih - 27); emit.blit(who.clone().map(() => [70, 70, 70]), Math.round(iw * 0.52), ih - 27);
  wall.add({ img, emit }, 4, top);
  wall.rect(0, foot, w, 26, (x, y) => mul(hex("#9a5a38"), (x % 12 === 0 ? 0.62 : 0.94 + hash2(x, y >> 2, seed) * 0.12) * (y < foot + 2 ? 1.5 : 1)));
  for (let x = 4; x < w - 12; x += 13) { const c = r.pick(ramp("#d8342e", "#f0c83a", "#4a9a6a", "#f4ead8", "#d87aa0")); wall.rect(x, foot - 5, 11, 5, mul(hex("#8a5a3a"), 1.1)); for (let k = 0; k < 4; k++) wall.rect(x + 1 + k * 2, foot - 7 + (k % 2), 2, 3, mul(c, 0.85 + k * 0.08)); }
  wall.rect(6, foot + 8, w - 12, 13, a).rect(6, foot + 8, w - 12, 1, mul(a, 1.4)); text(wall.img, "s8", sign, w >> 1, foot + 11, hex("#fff0d8"), { align: "center", gap: 2 });
  wall.add(awning(w, 14, a, hex("#fff4e4"), 6), 0, 14);
  const l = lightbox(sign, { font: "s10", bg: hex("#fff0c8"), fg: hex("#a8242a") }); wall.add(l, (w - l.img.w) >> 1, 0);
  for (const x of [2, w - 12]) wall.add(lantern(10, 14, hex("#f0583a")), x, 26);
  return wall.painted;
}

/** Name slips that pilgrims paste on the pillars. */
export function pilgrims(w: number, h: number, seed: number): Px {
  const p = new Px(w, h), r = rng(seed), names = [..."山川松竹梅鶴亀福寿月光海星風花雪"];
  for (let i = 0; i < (w * h) / 170; i++) { const x = r.int(0, Math.max(0, w - 10)), y = r.int(0, h - 24), dark = r.chance(0.3), c = dark ? hex("#2a2430") : r.pick(ramp("#e8dcc0", "#d8c8a8", "#f0e8d4")); p.rect(x, y, 10, 22, (a, b) => mul(c, 0.8 + hash2(a >> 1, b >> 2, seed) * 0.24)).frame(x, y, 10, 22, mul(c, 0.55)); text(p, "s8", r.pick(names) + r.pick(names), x + 1, y + 2, dark ? hex("#e8dcc0") : INK, { vertical: true, gap: 1 }); }
  return p;
}

/** Rack of wooden plaques with wishes. */
export function emaRack(w: number, h: number, seed: number): Px {
  const p = new Px(w, h), r = rng(seed), red = hex("#b83a2e");
  p.poly([[0, 9], [w / 2, 0], [w, 9], [w, 12], [0, 12]], (_, y) => mul(hex("#4a5470"), y < 3 ? 1.4 : y > 9 ? 0.6 : 1)).rect(4, 12, 3, h - 12, red).rect(w - 7, 12, 3, h - 12, mul(red, 0.75));
  for (let y = 16; y < h - 18; y += 12) {
    p.rect(4, y, w - 8, 2, mul(red, 0.9));
    for (let x = 8; x < w - 15; x += 8) { const c = r.pick(ramp("#d8a868", "#c89454", "#e0b878")), d = r.int(0, 2); p.poly([[x, y + 5 + d], [x + 5, y + 2 + d], [x + 10, y + 5 + d], [x + 10, y + 11 + d], [x, y + 11 + d]], mul(c, r.range(0.85, 1.12))).rect(x + 5, y + 1, 1, 3, hex("#d83a34")).rect(x + 2, y + 7 + d, 5, 1, mul(c, 0.55)).rect(x + 2, y + 9 + d, 3, 1, mul(c, 0.6)); }
  }
  return p;
}

/** Strings where bad fortunes are tied and left behind. */
export function fortunes(w: number, h: number, seed: number): Px {
  const p = new Px(w, h), r = rng(seed), c = hex("#6a4030");
  p.rect(0, 0, 3, h, mul(c, 1.2)).rect(w - 3, 0, 3, h, mul(c, 0.8)).rect(0, 0, w, 2, c);
  for (let y = 7; y < h - 12; y += 8) { p.rect(3, y, w - 6, 1, hex("#a8a0a8")); for (let x = 4; x < w - 5; x += 3) if (r.chance(0.85)) p.rect(x, y - 1, 2, r.int(4, 7), mul(hex("#fbf6ec"), r.range(0.7, 1))); }
  return p;
}

export function pigeon(flip: boolean, peck: boolean): Px {
  const p = new Px(13, 9), c = hex("#8a90a8");
  p.ellipse(6, 5, 4.4, 2.6, c).rect(0, 4, 3, 2, mul(c, 0.6)).rect(4, 4, 4, 1, mul(c, 0.7));
  if (peck) p.rect(9, 5, 3, 3, mul(c, 0.7)).rect(12, 8, 1, 1, hex("#e8a03a")); else p.rect(9, 1, 3, 4, hex("#5a7a7a")).rect(12, 2, 1, 1, hex("#e8a03a")).rect(10, 2, 1, 1, hex("#f08a3a"));
  p.rect(5, 7, 1, 2, hex("#d87a6a")).rect(7, 7, 1, 2, hex("#d87a6a"));
  return flip ? new Px(13, 9).blit(p, 0, 0, { flipX: true }) : p;
}

/** Rope of small flags. */
export function pennants(w: number, sag: number, seed: number): Px {
  const p = new Px(w, sag + 14), c = ramp("#e8484a", "#fffaf0", "#3f8fb8", "#ffc84a", "#5fae7a");
  p.cable(0, 1, w - 1, 1, sag, hex("#8a7a68"));
  for (let x = 3, i = seed; x < w - 7; x += 11, i++) { const u = x / w, y = Math.round(1 + sag * 4 * u * (1 - u)); p.poly([[x, y], [x + 8, y], [x + 4, y + 10]], (a) => mul(c[i % 5], a < x + 4 ? 1.06 : 0.86)); }
  return p;
}

const lay = (list: (Px | Painted)[], w: number, h: number) => { const o = new Px(w, h); let x = 2, y = 2, t = 0; for (const q of list) { const i = q instanceof Px ? q : q.img; if (x + i.w > w) { x = 2; y += t + 3; t = 0; } o.blit(i, x, y); x += i.w + 4; t = Math.max(t, i.h); } return o; };
export const sheetA = () => lay([coatStand(), chalkBoard(), monstera(3), register(), vase(hex("#5a8ab0"), hex("#f08a9a"), 3), tableSet(), slips(["珈琲", "紅茶", "焼きそば", "プリン"], 3), record(hex("#d86a4a"), hex("#f0c84a")), shopping(), briefcase(), longUmbrella(hex("#34508a")), intercom(), globe(), trophy(), bookPile(5, 4), cranes(4, 2), curtain(16, 100, hex("#d8cfb8"), 2)], 420, 420);
export const sheetB = () => lay([hanger(0), hanger(1), hanger(2), hanger(3), market(90, 100, "お守り", hex("#c8402f"), 3, 0), market(90, 100, "だんご", hex("#2f6a8a"), 5, 1), emaRack(70, 74, 4), fortunes(50, 60, 5), pilgrims(26, 110, 3), pigeon(false, false), pigeon(true, true), lockers(220, 88, 6, hex("#a8805c")), noticeBoard(60, 60, 5)], 420, 340);
