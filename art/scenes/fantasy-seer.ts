import { BALL, seer } from "../figures/seer";
import { SceneArt } from "../lib/atlas";
import { puffs, spark } from "../lib/bits";
import { type RGB, bayer4, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { Ink, type Stuff } from "../lib/ink";
import { fbm, hash2, rng, vnoise } from "../lib/noise";
import { Px, glow } from "../lib/px";

/** A wizard bent over a ball of glass in his library. The ball lights up while you work. */
const W = 640, H = 400, CX = 320, TY = 304;
const BX = CX + BALL.x, BY = TY + BALL.y;
const CANDLE = { x: 136, y: 272 };

const BOOKS = ["#5a1f2a", "#6e3524", "#2f3d2c", "#2b2f52", "#4b2648", "#7a5a2c", "#3b2320", "#1f3a42", "#5c4438"].map(hex);

/** The light of the room for a place: from the ball or from the candle, 0..1 */
const fall = (lit: boolean, x: number, y: number) => (lit ? clamp(1.12 - Math.hypot(x - BX, (y - BY) * 1.1) / 330) : clamp(1.02 - Math.hypot(x - CANDLE.x, (y - CANDLE.y) * 1.15) / 330));
/** Puts a surface in the light of the room, in steps. */
function light(p: Px, lit: boolean, k = 1) {
  const c: RGB = lit ? [0.42, 1.12, 1.2] : [1.35, 0.86, 0.5], low: RGB = lit ? [0.3, 0.27, 0.5] : [0.3, 0.22, 0.36];
  return p.map((q, x, y) => {
    const v = fall(lit, x, y) ** 1.35 * k * 7, s = (Math.floor(v) + (v % 1 > bayer4(x, y) ? 1 : 0)) / 7;
    return [q[0] * (low[0] + (c[0] - low[0]) * s) , q[1] * (low[1] + (c[1] - low[1]) * s), q[2] * (low[2] + (c[2] - low[2]) * s)];
  });
}

function shelves(p: Px, x0: number, x1: number, seed: number) {
  const r = rng(seed), wood = ramp("#1c0f0e", "#33201a", "#4e3326", "#6e4a34", "#94694a");
  p.rect(x0, 0, x1 - x0, 330, (x, y) => shade(ramp("#0d0709", "#170d0e", "#221412"), 0.4 + (vnoise(x / 3, y / 30, seed) - 0.5) * 0.8, x, y));
  for (let y = 46, row = 0; y < 330; y += 47, row++) {
    let x = x0 + 9 + r.int(0, 3);
    while (x < x1 - 14) {
      const k = r();
      if (k < 0.055) { // a skull
        p.ellipse(x + 7, y - 9, 6.5, 6.5, (a, b) => shade(ramp("#5c4a44", "#97836c", "#cdbb98", "#efe3c2"), 0.8 - (a - x) / 22 - (b - y + 14) / 26, a, b));
        p.rect(x + 4, y - 5, 7, 4, hex("#bba888")).rect(x + 3, y - 10, 3, 3, hex("#1a0d10")).rect(x + 8, y - 10, 3, 3, hex("#1a0d10")).rect(x + 6, y - 6, 2, 1, hex("#1a0d10"));
        for (let i = 4; i < 11; i += 2) p.rect(x + i, y - 3, 1, 2, hex("#4a3834"));
        x += 17; continue;
      }
      if (k < 0.12) { // a bottle
        const c = r.pick(["#2f7a5a", "#6a3f8c", "#a2632a"].map(hex));
        p.rect(x + 3, y - 22, 3, 8, mix(c, [255, 255, 255], 0.2)).rect(x + 2, y - 24, 5, 2, hex("#8a6a44"));
        p.ellipse(x + 4.5, y - 7.5, 5, 7, (a, b) => (b < y - 9 ? mul2(c, 0.55) : a < x + 3 ? mix(c, [255, 255, 255], 0.45) : c));
        x += 12; continue;
      }
      if (k < 0.18) { // books lying down
        let h = 0;
        for (let i = 0; i < 3; i++) { const c = r.pick(BOOKS), w = 22 - i * 3; h += 5; p.rect(x + i, y - h, w, 5, c).rect(x + i, y - h, w, 1, mix(c, [255, 230, 190], 0.3)).rect(x + i, y - h + 4, w, 1, mul2(c, 0.5)).rect(x + i + 3, y - h + 1, 1, 3, hex("#b98c44")); }
        x += 25; continue;
      }
      const w = r.int(5, 9), h = r.int(24, 37), c = mix(r.pick(BOOKS), [120, 90, 70], r() * 0.25), lean = r.chance(0.08) ? 4 : 0;
      for (let j = 0; j < h; j++) {
        const sx = x + Math.round((lean * j) / h);
        for (let i = 0; i < w; i++) p.set(sx + i, y - 1 - j, i === 0 ? mul2(c, 1.45) : i >= w - 1 ? mul2(c, 0.42) : i === w - 2 ? mul2(c, 0.7) : mul2(c, 0.94 + (hash2(sx + i, j >> 2, 5) - 0.5) * 0.22));
      }
      const g = r.chance(0.65) ? hex("#c69a4c") : mul2(c, 1.7), top = y - h;
      if (!lean) { for (const at of [3, 5, h - 6]) if (r.chance(0.75)) p.rect(x + 1, top + at, w - 2, 1, g); if (w > 6 && r.chance(0.5)) { p.rect(x + 2, top + 10, w - 4, 7, mul2(c, 0.5)); p.rect(x + 3, top + 12, Math.max(1, w - 6), 1, g).rect(x + 3, top + 14, Math.max(1, w - 6), 1, g); } }
      x += w + lean + (r.chance(0.1) ? r.int(2, 5) : 0);
    }
    p.rect(x0, y, x1 - x0, 6, (a, b) => shade(wood, (b === y ? 0.95 : 0.5 - (b - y) * 0.07) + (vnoise(a / 9, b, seed + 3) - 0.5) * 0.35, a, b)).rect(x0, y + 6, x1 - x0, 3, hex("#0b0607"));
  }
  for (const x of [x0, x1 - 8]) { p.rect(x, 0, 8, 330, (a, b) => shade(wood, 0.62 - (a - x) * 0.075 + (vnoise(a / 1.5, b / 24, seed + 8) - 0.5) * 0.4, a, b)); p.rect(x + 8, 0, 2, 330, hex("#0b0607")); }
}
const mul2 = (c: RGB, k: number): RGB => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

function room(lit: boolean): Px {
  const p = new Px(W, H), STONE = ramp("#17101a", "#2a1e2c", "#42313f", "#604a56", "#866c74", "#b19799", "#d9c4bb");
  // wall of cut stone
  p.rect(0, 0, W, H, (x, y) => {
    const row = Math.floor(y / 19), X = x + (row % 2) * 17, u = X % 34, v = y % 19, id = hash2(Math.floor(X / 34), row, 3);
    if (u === 0 || v === 0) return STONE[0];
    return shade(STONE, 0.36 + (id - 0.5) * 0.18 + (fbm(x / 9, y / 9, 3, 5) - 0.5) * 0.45 + (v === 1 || u === 1 ? 0.14 : 0) - (v === 18 || u === 33 ? 0.12 : 0), x, y, 0.5);
  });
  shelves(p, 0, 168, 21); shelves(p, 472, 640, 33);
  // pillars
  const f = new Ink(W, H), S: Stuff = { tones: STONE, mid: 0.5, gain: 0.75, grit: 0.16, back: 0.2, line: hex("#0c080e") };
  f.light = lit ? { x: 0.2, y: 0.55, z: 0.6 } : { x: -0.7, y: 0.2, z: 0.6 };
  for (const [x, s] of [[192, 1], [448, -1]] as const) {
    f.light.x = lit ? 0.7 * s : -0.7;
    f.piece([[x - 13, 30, 1], [x + 13, 30, 1], [x + 13, 330, 1], [x - 13, 330, 1]], S, { round: 11 });
    for (const d of [-7, 0, 7]) f.seam([[x + d, 34], [x + d, 330]], STONE[1], STONE[4], 1, 0);
    f.piece([[x - 21, 14, 1], [x + 21, 14, 1], [x + 16, 30], [x + 12, 38, 1], [x - 12, 38, 1], [x - 16, 30]], S, { round: 6 });
    for (const d of [-12, -4, 4, 12]) f.piece([[x + d - 4, 34, 1], [x + d - 3, 22], [x + d, 17, 1], [x + d + 3, 22], [x + d + 4, 34, 1]], S, { round: 3 });
    f.piece([[x - 24, 4, 1], [x + 24, 4, 1], [x + 24, 14, 1], [x - 24, 14, 1]], S, { round: 3 });
  }
  // the high back of his chair, carved, with an eye at the top
  f.light = lit ? { x: 0.05, y: 0.6, z: 0.6 } : { x: -0.6, y: -0.3, z: 0.6 };
  f.piece([[222, 330, 1], [222, 120], [234, 72], [266, 38], [320, 20, 1], [374, 38], [406, 72], [418, 120], [418, 330, 1]], S, { round: 9 });
  f.piece([[236, 330, 1], [236, 124], [247, 82], [274, 53], [320, 37, 1], [366, 53], [393, 82], [404, 124], [404, 330, 1]], { ...S, mid: 0.26 }, { round: 6 });
  for (let i = 0; i <= 22; i++) { const a = Math.PI * (i / 22), x = 320 - Math.cos(a) * 91, y = 128 - Math.sin(a) * 90 + (Math.abs(i - 11) < 2 ? -2 : 0); f.oval(x, y, 3.4, 3.4, S, { round: 3 }); }
  for (const s of [-1, 1]) for (let y = 140; y < 320; y += 13) { f.oval(320 + s * 91, y, 3, 5, S, { round: 3 }); }
  // thorny tracery inside the arch
  for (const s of [-1, 1]) {
    f.band([[320 + s * 62, 200, 5], [320 + s * 66, 140, 5], [320 + s * 48, 96, 4], [320 + s * 20, 74, 3], [320 + s * 6, 60, 2]], S, { round: 3 });
    f.band([[320 + s * 66, 150, 4], [320 + s * 78, 128, 3], [320 + s * 74, 108, 2], [320 + s * 66, 112, 1]], S, { round: 2 });
    f.band([[320 + s * 48, 96, 4], [320 + s * 58, 80, 3], [320 + s * 50, 68, 2], [320 + s * 44, 74, 1]], S, { round: 2 });
  }
  f.piece([[300, 30], [320, 14, 1], [340, 30], [320, 46, 1]], S, { round: 5 });
  f.oval(320, 30, 6, 6, { tones: lit ? ramp("#0c3038", "#1f7a80", "#5fd8d4", "#e0fff8") : ramp("#2a0a14", "#6a1a24", "#a8342e", "#eaa070"), mid: 0.5, gain: 0.8, shine: 0.5 }, { round: 5 });
  p.blit(f.p, 0, 0);
  // candles on iron arms at both sides
  for (const x of [212, 428]) { p.rect(x - 8, 150, 17, 2, hex("#1a1014")).rect(x - 1, 152, 2, 16, hex("#1a1014")); for (const d of [-7, 0, 7]) p.rect(x + d - 1, 140 - (d ? 0 : 5), 3, 10 + (d ? 0 : 5), shade(ramp("#8a7466", "#cbb79a"), 0.6, x, d)); }
  light(p, lit);
  // darkness gathers in the corners
  p.map((c, x, y) => mul2(c, 1 - 0.42 * smooth(0.5, 1.2, Math.hypot((x - CX) / 330, (y - 230) / 250))));

  // the wizard, with the table between him and his arms
  const { body, arms } = seer(lit), c = lit ? hex("#7ff0ea") : hex("#ffb060");
  for (const f of [body, arms]) f.edge(null, { dx: lit ? 0 : -1, dy: lit ? 1 : 0, c, k: 0.55 });
  p.blit(body.p, CX - 140, TY - 214);
  table(p, lit);
  for (const s of [-1, 1]) for (let y = TY - 4; y < TY + 24; y++) for (let x = 60; x < 134; x++) { const d = Math.hypot((x - 96) / 40, (y - TY - 11) / 10); if (d < 1) p.set(CX + x * s, y, mix(p.get(CX + x * s, y), [10, 5, 14], 0.5 * (1 - d * d))); }
  p.blit(arms.p, CX - 140, TY - 214);
  return p;
}

function table(p: Px, lit: boolean) {
  const q = new Px(W, H), S = ramp("#1d1420", "#33253a", "#513e52", "#76606e", "#a08a90", "#cbb6b2", "#ead9cc"), r = rng(5);
  const rx = 268, ry = 22, cy = TY + 6, deep = 40;
  // rim
  for (let x = CX - rx; x <= CX + rx; x++) {
    const u = (x - CX) / rx, e = Math.sqrt(1 - u * u) * ry;
    for (let j = 0; j < deep; j++) {
      const y = Math.round(cy + e + j), band = j < 4 ? 0.78 : j < 6 ? 0.12 : j > deep - 6 ? (j === deep - 6 ? 0.1 : 0.6) : 0.42;
      q.set(x, y, shade(S, band - Math.abs(u) ** 3 * 0.25 + (fbm(x / 8, j / 6, 3, 9) - 0.5) * 0.42, x, y, 0.4));
    }
    for (let j = 0; j < 34; j++) q.set(x, Math.round(cy + e + deep + j), shade(S, 0.2 - Math.abs(u) * 0.1 + (fbm(x / 10, j / 7, 3, 4) - 0.5) * 0.3 - j * 0.004, x, j, 0.4));
  }
  // runes cut into it, narrower towards the sides
  const cut = (x: number, y: number, k = 1) => { const u = (x - CX) / rx, X = Math.round(CX + rx * Math.sin(Math.asin(clamp(u, -1, 1)))), Y = Math.round(cy + Math.sqrt(Math.max(0, 1 - u * u)) * ry + 9 + y); if (k) { q.set(X, Y, lit ? hex("#8ff4ea") : S[0]); q.set(X, Y + 1, lit ? hex("#2f8f96") : S[5]); } };
  const RUNES: number[][][] = [[[0, 0, 0, 18], [0, 2, 7, 8], [7, 8, 0, 12]], [[0, 0, 0, 18], [8, 0, 8, 18], [0, 6, 8, 12]], [[4, 0, 4, 18], [4, 0, 0, 6], [4, 0, 8, 6]], [[4, 0, 0, 9], [0, 9, 4, 18], [4, 18, 8, 9], [8, 9, 4, 0]], [[0, 0, 0, 18], [0, 0, 7, 5], [0, 7, 7, 12]], [[0, 0, 8, 18], [8, 0, 0, 18]], [[0, 0, 0, 18], [0, 9, 7, 0], [0, 9, 7, 18]], [[4, 0, 4, 18], [0, 5, 8, 9], [0, 13, 8, 9]]];
  for (let i = -13; i <= 13; i++) {
    const a = (i / 13.6) * 1.42, x0 = CX + Math.sin(a) * rx, squeeze = Math.cos(a);
    if (squeeze < 0.2) continue;
    for (const [ax, ay, bx, by] of r.pick(RUNES)) for (let k = 0; k <= 22; k++) cut(x0 + (ax + ((bx - ax) * k) / 22 - 4) * 1.15 * squeeze, ay + ((by - ay) * k) / 22);
  }
  // top
  q.ellipse(CX, cy, rx, ry, (x, y) => {
    const e = Math.hypot((x - CX) / rx, (y - cy) / ry), ring = Math.abs(e - 0.9) < 0.012 || Math.abs(e - 0.84) < 0.008;
    return ring ? (lit ? hex("#6adcd6") : S[1]) : shade(S, 0.5 + (fbm(x / 26, y / 6, 4, 13) - 0.5) * 0.6 - (Math.abs(fbm(x / 34, y / 9, 3, 60) - 0.5) < 0.012 ? 0.35 : 0) + (e > 0.975 ? 0.25 : 0), x, y, 0.5);
  });
  light(q, lit, 1.15);
  p.blit(q, 0, 0);
  // the shadow or the light under the ball
  for (let y = TY - 16; y < TY + 26; y++) for (let x = BX - 90; x < BX + 90; x++) {
    const d = Math.hypot((x - BX) / 84, (y - TY - 2) / 20);
    if (d < 1 && q.alpha(x, y)) p.set(x, y, lit ? mix(p.get(x, y), hex("#a8fff2"), (Math.floor((1 - d) * 5 + bayer4(x, y)) / 5) * 0.75) : mix(p.get(x, y), [10, 5, 12], 0.5 * (1 - d)));
  }
  things(p, lit);
}

function things(p: Px, lit: boolean) {
  const f = new Ink(W, H), tealed = (a: string[], b: string[]) => ramp(...(lit ? b : a));
  f.light = lit ? { x: 0.8, y: 0.1, z: 0.5 } : { x: -0.4, y: -0.6, z: 0.5 };
  const wax: Stuff = { tones: tealed(["#6a4430", "#a87a52", "#dcb888", "#fbe8bc"], ["#2e3450", "#54708c", "#8cc0c4", "#d8fff4"]), mid: 0.55, gain: 0.6, line: hex("#12080c") };
  const brass: Stuff = { tones: tealed(["#1c0f0a", "#4c2c14", "#8a5c26", "#cf9c48", "#fbe39c"], ["#10101e", "#2c3448", "#4f7484", "#86ccc8", "#e4fff8"]), mid: 0.42, gain: 0.7, shine: 0.5, line: hex("#0c0608") };
  // three candles in a puddle of wax
  f.move(-14, TY - 312);
  f.oval(150, 317, 24, 6, wax, { round: 4 });
  for (const [x, h, w] of [[139, 20, 9], [161, 14, 10], [150, 31, 11]] as const) {
    f.piece([[x - w / 2, 318 - h, 1], [x + w / 2, 317 - h, 1], [x + w / 2 + 1, 316, 1], [x - w / 2 - 1, 317, 1]], wax, { round: 4 });
    f.band([[x - w / 2 + 2, 319 - h, 3], [x - w / 2 + 1, 326 - h, 2.6], [x - w / 2 + 1, 330 - h, 1]], wax, { round: 2 });
    f.dot(x - 0.5, 316 - h, hex("#1a0c0c"), 1, 2);
  }
  // hourglass
  const X = 494, Y = 322;
  for (const y of [Y - 44, Y - 3]) f.piece([[X - 12, y, 1], [X + 12, y, 1], [X + 13, y + 5, 1], [X - 13, y + 5, 1]], brass, { round: 3 });
  const glassy: Stuff = { tones: tealed(["#2a1a20", "#54404a", "#8d7474", "#d9c3b0"], ["#16243a", "#2f5a70", "#62a8ac", "#d2fff4"]), mid: 0.4, gain: 0.7, shine: 0.7, line: hex("#0c0608") };
  f.piece([[X - 8, Y - 39, 1], [X + 8, Y - 39, 1], [X + 7, Y - 28], [X + 1.5, Y - 21], [X + 7, Y - 14], [X + 8, Y - 3, 1], [X - 8, Y - 3, 1], [X - 7, Y - 14], [X - 1.5, Y - 21], [X - 7, Y - 28]], glassy, { round: 5 });
  const sand = hex(lit ? "#9ae8d8" : "#e0a850");
  for (let j = 0; j < 7; j++) f.dot(X - 6 + j * 0.9, Y - 30 + j, sand, Math.max(1, 12 - Math.round(j * 1.8)), 1);
  for (let j = 0; j < 7; j++) f.dot(X - 1 - j, Y - 10 + j, sand, 2 + j * 2, 1);
  f.dot(X, Y - 23, sand, 1, 14);
  for (const s of [-11, 10]) f.band([[X + s, Y - 40, 3], [X + s, Y - 1, 3]], brass, { round: 2 });
  p.blit(f.p, 0, 0);
}

function ball(lit: boolean): Px {
  const R = BALL.r, s = R * 2 + 5, p = new Px(s, s), m = s / 2, t = lit ? ramp("#0f4a5c", "#1a7a8c", "#36b2bc", "#74e4e0", "#c4fff4", "#ffffff") : ramp("#0a1420", "#11263a", "#1c4256", "#2e6674", "#57989c", "#a6d4cc");
  p.each((x, y) => {
    const u = (x + 0.5 - m) / R, v = (y + 0.5 - m) / R, d = Math.hypot(u, v);
    if (d > 1) return;
    const n = fbm(x / 11 + v * 1.4, y / 9 - u, 4, 6), rimmed = d > 0.93 ? 0.3 : 0;
    // a lens: bright at the bottom right, where the light gathers
    const k = lit ? 0.98 - d * d * 0.72 + (n - 0.5) * 0.7 + rimmed * 0.6 : 0.2 + 0.42 * smooth(0.1, 1, u * 0.5 + v * 0.75) * d + (n - 0.5) * 0.5 + rimmed;
    p.set(x, y, shade(t, clamp(k), x, y, 0.6));
  });
  const w = lit ? hex("#ffffff") : hex("#d8f0e8"), at = (a: number, b: number, l: number, h: number) => p.rect(Math.round(m + a * R), Math.round(m + b * R), l, h, w);
  at(-0.56, -0.62, 7, 2); at(-0.64, -0.55, 6, 2); at(-0.69, -0.47, 3, 3); at(-0.72, -0.3, 1, 2); at(0.55, 0.6, 3, 1); at(0.62, 0.5, 2, 2);
  return p;
}
/** What turns inside the ball: light in eight moments. */
const swirl = () => Array.from({ length: 8 }, (_, i) => {
  const R = BALL.r, s = R * 2 + 5, p = new Px(s, s), m = s / 2;
  return p.each((x, y, q) => {
    const u = (x + 0.5 - m) / R, v = (y + 0.5 - m) / R, d = Math.hypot(u, v);
    if (d > 0.9) return;
    const a = Math.atan2(v, u) + d * 2.4, w = Math.sin(a * 3 - (i / 8) * Math.PI * 2) * 0.5 + 0.5, k = w ** 2.2 * smooth(0.9, 0.5, d) * smooth(0, 0.3, d) + 0.5 * (1 - d) ** 2;
    const l = Math.floor(k * 4 + bayer4(x, y)) / 4;
    if (l <= 0) return;
    p.d[q] = 90 * l; p.d[q + 1] = 170 * l; p.d[q + 2] = 165 * l; p.d[q + 3] = 255;
  });
});
function stand(lit: boolean) {
  const f = new Ink(60, 22, 30, 4), brass: Stuff = { tones: lit ? ramp("#0c1420", "#24444e", "#4f9094", "#a4eee0", "#f0fffa") : ramp("#160b0a", "#3e2414", "#7a5024", "#b98a40", "#f2d890"), mid: 0.4, gain: 0.8, shine: 0.6, line: hex("#0a0508") };
  f.light = lit ? { x: 0, y: -0.9, z: 0.4 } : { x: -0.6, y: -0.6, z: 0.5 };
  f.piece([[-19, 1], [0, 5], [19, 1], [21, 8], [24, 14, 1], [0, 17], [-24, 14, 1], [-21, 8]], brass, { round: 4 }).seam([[-20, 8], [0, 12], [20, 8]], brass.tones[0], brass.tones[3]);
  for (const x of [-18, 18]) f.piece([[x - 4, 6, 1], [x - 3, -3], [x, -4], [x + 3, -3], [x + 4, 6, 1]], brass, { round: 2 });
  return f.p;
}

export async function compose() {
  const a = new SceneArt("dark-fantasy/seer", W, H, 270), m = BALL.r + 2.5;
  a.add("room-dim", room(false)).add("room-lit", room(true));
  a.add("orb-dim", ball(false), { x: BX - m, y: BY - m, trim: false }).add("orb-lit", ball(true), { x: BX - m, y: BY - m, trim: false });
  a.add("stand-dim", stand(false), { x: BX - 30, y: TY - 8 }).add("stand-lit", stand(true), { x: BX - 30, y: TY - 8 });
  a.frames("swirl", swirl()).frames("puff", puffs([220, 206, 210]));
  a.add("halo", glow(88, [70, 190, 190], 1, 8, 1.7), { trim: false }).add("fire", glow(46, [255, 150, 60], 0.9, 6, 1.9), { trim: false }).add("spark", spark(), { trim: false });
  a.frames("flame", [0, 1, 2, 3].map((i) => { const p = new Px(7, 12), s = [0, 1, 0, -1][i]; p.path([[3, 11], [3 + s * 0.5, 5], [3 + s, 1 + (i & 1)]], hex("#ffb648"), 3); p.rect(3, 6, 1, 5, hex("#fff6c8")); return p.set(3 + s, i & 1, hex("#ff7a2c")); }));
  return a;
}
