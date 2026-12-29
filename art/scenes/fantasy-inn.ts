import { black, elf } from "../figures/inn";
import { SceneArt } from "../lib/atlas";
import { puffs, spark } from "../lib/bits";
import { addCutFigures } from "../lib/brand";
import { type RGB, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { Ink, type Stuff } from "../lib/ink";
import { cells, fbm, hash2, rng, vnoise } from "../lib/noise";
import { Px, glow } from "../lib/px";
import { cloudBank, skyGradient } from "../lib/sky";
import { blade, field, leaves, ridge, treeline, trunk } from "../lib/wild";

/** An elf and a black knight share something hot outside an inn. The clouds open while you work. */
const W = 640, H = 400, TOP = 252, FLOOR = 366, EX = 228, BX = 436;

/** The low sun from the left, over what the grey day shows. */
const sunny = (c: RGB, x: number, y: number): RGB => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, k = clamp(smooth(620, 60, x) * smooth(420, 160, y) * 1.1 + 0.25);
  return mix([c[0] * 0.94 + 4, c[1] * 0.84, c[2] * 0.82 + 6], [c[0] * 0.8 + 210 * l + 12, c[1] * 0.8 + 130 * l + 2, c[2] * 0.62 + 34 * l], clamp(k * (0.35 + l * 1.1)));
};

function place(sun: boolean): Px {
  const p = new Px(W, H), r = rng(7);
  const G = (c: string[]) => ramp(...c);
  // valley and mountains
  ridge(p, (x) => 168 - 58 * Math.exp(-(((x - 60) / 74) ** 2)) - 34 * Math.exp(-(((x - 190) / 50) ** 2)) + (fbm(x / 20, 1, 4, 5) - 0.5) * 34, 260, (x, y, d) => shade(G(["#4a585a", "#5a6a68", "#74837a", "#97a390"]), clamp(0.2 + (fbm((x + y) / 18, (y - x * 0.5) / 9, 4, 8) - 0.35) * 1.6 + d * 0.004), x, y, 0.5));
  ridge(p, treeline(6, 204, 14, 5), 280, (x, y, d) => shade(G(["#34443e", "#42544a", "#566a58"]), clamp(0.8 - d / 16 + (vnoise(x / 2, y / 2, 3) - 0.5) * 0.5), x, y, 0.5));
  ridge(p, treeline(9, 226, 20, 7), 300, (x, y, d) => shade(G(["#1c2a22", "#26382b", "#354a35"]), clamp(0.8 - d / 18 + (vnoise(x / 2, y / 2, 6) - 0.5) * 0.6 + 0.9 * smooth(16, 60, d)), x, y, 0.5));
  // deep wood behind them
  const deep = G(["#0c130f", "#141f17", "#1f2e20", "#2e432b", "#456038", "#67804a"]);
  for (let x = 276; x < 600; x++) for (let y = 0; y < 268; y++) { const n = fbm(x / 26, y / 22, 4, 44) + 0.24 * smooth(20, 190, y) - 0.5 * smooth(306, 276, x); if (n > 0.47) p.set(x, y, shade(deep, clamp((n - 0.47) * 0.5 + (vnoise(x / 3, y / 3, 12) - 0.5) * 0.24 + 0.05), x, y, 0.4)); }
  leaves(p, [[300, 150, 60], [360, 120, 70], [430, 110, 70], [500, 120, 60], [330, 210, 50], [400, 200, 60], [470, 210, 60], [270, 215, 34], [540, 190, 50]], deep.slice(0, 4), { seed: 3, s: 5, gap: 0.3, dens: 0.42 });
  for (const [x, w] of [[330, 11], [382, 8], [500, 14], [288, 7]] as const) trunk(p, [[x, 290, w * 1.4], [x + 4, 200, w], [x - 4, 90, w * 0.8]], G(["#0d120e", "#19211a", "#283227", "#3c4837"]), { seed: x });
  field(p, { top: (x) => 262 + (fbm(x / 40, 1, 2, 3) - 0.5) * 8, bottom: H, tones: G(["#10170f", "#1b2617", "#2b3a20", "#42522b", "#64713c", "#8b9150"]), seed: 5, far: 3, near: 13, lit: (x, y) => clamp(0.62 * smooth(560, 120, x) + 0.1 - 0.2 * smooth(330, 400, y)) });
  // flat stones by the door
  for (let y = 318; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (y - 318) / 82, s = 16 + 26 * u, [a, b, id] = cells(x / s, (y - 318) / (s * 0.34), 5);
    const here = fbm(x / 60, y / 18, 3, 71) + 0.5 * smooth(170, 420, x) + 0.3 * u;
    if (here < 0.72 || b - a < 0.11) continue;
    p.set(x, y, shade(G(["#262a24", "#3a3f34", "#525747", "#6e715c", "#8f8f74"]), clamp(0.34 + (id - 0.5) * 0.4 + (fbm(x / 6, y / 3, 3, 5) - 0.5) * 0.6 + 0.2 * smooth(500, 160, x) + (b - a < 0.2 ? 0.14 : 0)), x, y, 0.5));
  }
  // the great oak
  const bark = G(["#0f110d", "#1c1e17", "#2d3024", "#454736", "#66664c", "#8e8b66"]);
  trunk(p, [[232, 60, 9], [180, 40, 7], [120, 46, 4], [84, 36, 2]], bark, { seed: 31 });
  trunk(p, [[270, 96, 16], [310, 60, 11], [372, 40, 7], [420, 44, 4]], bark, { seed: 32 });
  trunk(p, [[262, 140, 12], [214, 104, 8], [170, 96, 5], [140, 104, 2]], bark, { seed: 33 });
  trunk(p, [[262, 292, 58], [264, 250, 40], [262, 180, 34], [256, 100, 32], [246, -10, 34]], bark, { seed: 30, rough: 0.3 });
  for (const [a, b] of [[214, 294], [306, 298], [240, 302]]) trunk(p, [[262, 262, 20], [(262 + a) / 2, 284, 13], [a, b, 4]], bark, { seed: a });
  const crown = G(["#0e160f", "#192517", "#283a20", "#3e552c", "#5f7a3c", "#8ea054"]);
  leaves(p, [[96, 40, 30], [140, 30, 36], [150, 96, 22], [190, 26, 40], [180, 88, 26], [214, 70, 28], [250, 24, 44], [300, 34, 44], [330, 74, 30], [360, 24, 44], [400, 50, 34], [440, 20, 44], [470, 60, 26]], crown, { seed: 12, s: 4, gap: 0.24 });

  inn(p);
  if (sun) p.map(sunny);

  // table, benches and the two of them
  const f = new Ink(W, H), WOOD: Stuff = { tones: sun ? ramp("#1c120b", "#3a2715", "#5f4424", "#8c6736", "#bf924f", "#efc678") : ramp("#15120d", "#2b261b", "#48402d", "#6b6044", "#958863", "#bfb189"), mid: 0.5, gain: 0.7, grit: 0.3, line: hex("#0a0806") };
  f.light = { x: -0.5, y: -0.75, z: 0.45 };
  const grain = (x0: number, x1: number, y: number, n: number) => { for (let i = 0; i < n; i++) { const a = r.range(x0, x1 - 20), b = y + r.range(-3, 3); f.on([[a, b], [a + r.range(10, 40), b + r.range(-1, 1)]], WOOD.tones[r.chance(0.6) ? 1 : 4]); } };
  const seat = (x0: number, x1: number, y: number) => {
    for (const x of [x0 + 9, x1 - 9]) f.piece([[x - 5, y + 4, 1], [x + 5, y + 4, 1], [x + 6, FLOOR + 6, 1], [x - 6, FLOOR + 6, 1]], WOOD, { round: 3, mid: 0.32 });
    f.piece([[x0, y, 1], [x1, y - 1, 1], [x1 + 2, y + 8, 1], [x0 - 1, y + 9, 1]], WOOD, { round: 3 }); grain(x0, x1, y + 5, 7);
  };
  // shade under the table
  for (let y = 340; y < 396; y++) for (let x = 150; x < 560; x++) { const d = Math.hypot((x - 350) / 190, (y - FLOOR - 4) / 20); if (d < 1) p.set(x, y, mix(p.get(x, y), [8, 9, 9], 0.6 * (1 - d * d))); }
  seat(EX - 62, EX + 30, 316);
  seat(BX - 6, BX + 84, 310);
  const e = elf(sun), b = black(sun);
  const warm = (c: RGB, x: number): RGB => (sun ? mix(c, sunny(c, x, 220), 0.6) : c);
  const back = new Px(W, H).blit(b.p, BX - 88, TOP - 140).blit(e.p, EX - 62, TOP - 122);
  back.map((c, x) => warm(c, x));
  // legs behind the table, the rest in front of it
  const TABLE0 = EX + 18, TABLE1 = BX + 10;
  p.blit(f.p, 0, 0);
  p.blit(back, 0, 0);
  f.p.d.fill(0);
  for (const x of [TABLE0 + 18, TABLE1 - 34]) f.piece([[x - 8, TOP + 8, 1], [x + 8, TOP + 8, 1], [x + 7, FLOOR + 10, 1], [x - 8, FLOOR + 10, 1]], WOOD, { round: 4, mid: 0.36 }).on([[x - 3, TOP + 10], [x - 2, FLOOR]], WOOD.tones[1]).on([[x + 2, TOP + 20], [x + 3, FLOOR]], WOOD.tones[1]);
  f.piece([[TABLE0 + 12, FLOOR - 20, 1], [TABLE1 - 28, FLOOR - 20, 1], [TABLE1 - 28, FLOOR - 12, 1], [TABLE0 + 12, FLOOR - 12, 1]], WOOD, { round: 3, mid: 0.36 });
  f.piece([[TABLE0 - 2, TOP + 1, 1], [TABLE1, TOP, 1], [TABLE1 + 3, TOP + 6, 1], [TABLE1 + 1, TOP + 13, 1], [TABLE0, TOP + 14, 1], [TABLE0 - 4, TOP + 7, 1]], WOOD, { round: 3 });
  grain(TABLE0, TABLE1, TOP + 8, 26);
  f.on([[TABLE0, TOP + 2], [TABLE1, TOP + 1]], WOOD.tones[5]);
  p.blit(f.p, 0, 0);
  // elbows and hands over the edge of the wood
  back.each((x, y, i) => { if (back.d[i + 3] && y >= TOP && y < TOP + 3 && ((x > EX + 8 && x < EX + 32) || (x > BX - 84 && x < BX + 20))) p.set(x, y, back.get(x, y)); });
  meal(p, sun);
  const g = G(["#10170f", "#1f2b19", "#344524", "#53622f"]).map((c, i) => (sun ? sunny(c, 200, 330 - i) : c));
  for (let i = 0; i < 240; i++) blade(p, r.pick([EX - 54, EX + 22, TABLE0 + 18, TABLE1 - 34, BX + 4, BX + 76]) + r.range(-15, 15), FLOOR + r.range(4, 13), r.range(4, 12), r.range(-3, 4), g, r.range(0.2, 0.9));
  return p;
}

function meal(p: Px, sun: boolean) {
  const f = new Ink(W, H), y = TOP + 1;
  f.light = { x: -0.5, y: -0.7, z: 0.5 };
  const bread: Stuff = { tones: ramp("#2a160b", "#5c3418", "#96602c", "#cd9448", "#f2cb80"), mid: 0.5, gain: 0.7, grit: 0.1, line: hex("#120905") };
  const tin: Stuff = { tones: ramp("#16181a", "#33383a", "#5d6562", "#949b8e", "#dbdcc4"), mid: 0.45, gain: 0.7, shine: 0.5, line: hex("#0a0a0a") };
  f.piece([[298, y - 3, 1], [340, y - 3, 1], [334, y, 1], [304, y, 1]], tin, { round: 2 });
  f.oval(310, y - 7, 9, 5.5, bread, { round: 5 }).oval(328, y - 7, 9, 5.5, bread, { round: 5 }).oval(319, y - 12, 9, 6, bread, { round: 5 });
  for (const x of [315, 319, 323]) f.on([[x - 1, y - 16], [x + 2, y - 11]], bread.tones[1]);
  // lantern on the table
  const X = 392;
  f.piece([[X - 8, y - 4, 1], [X + 8, y - 4, 1], [X + 9, y, 1], [X - 9, y, 1]], tin, { round: 2 });
  f.piece([[X - 7, y - 24, 1], [X + 7, y - 24, 1], [X + 7, y - 4, 1], [X - 7, y - 4, 1]], { tones: ramp("#7a3a12", "#d07a22", "#ffc04a", "#fff0b0"), mid: 0.62, gain: 0.3 }, { round: 9 });
  for (const x of [-7, 0, 6]) f.piece([[X + x - 0.5, y - 24, 1], [X + x + 1.5, y - 24, 1], [X + x + 1.5, y - 4, 1], [X + x - 0.5, y - 4, 1]], tin, { round: 1, open: true });
  f.piece([[X - 9, y - 24, 1], [X - 4, y - 31], [X + 4, y - 31], [X + 9, y - 24, 1]], tin, { round: 3 });
  f.stroke([[X - 4, y - 31], [X - 3, y - 37], [X + 3, y - 37], [X + 4, y - 31]], tin.tones[2]);
  if (sun) f.p.map((c, x) => mix(c, sunny(c, x, 230), 0.4));
  p.blit(f.p, 0, 0);
}

/** The corner of the inn: beams, plaster, a warm window and a sign. */
function inn(p: Px) {
  const X = 520, PL = ramp("#2c2b22", "#434134", "#605c49", "#827b61", "#a59c7b"), WD = ramp("#0f0d0a", "#1f1a13", "#332a1e", "#4d402c", "#6f5d40");
  p.rect(X, 0, W - X, FLOOR - 6, (x, y) => shade(PL, 0.36 + (fbm(x / 16, y / 16, 4, 4) - 0.5) * 0.9 - 0.2 * smooth(40, 0, y) + 0.1 * smooth(120, 0, x - X), x, y, 0.5));
  p.rect(X, 306, W - X, FLOOR - 300, (x, y) => { const row = Math.floor((y - 306) / 11), a = x + (row % 2) * 9, id = hash2(Math.floor(a / 19), row, 3); return a % 19 === 0 || (y - 306) % 11 === 0 ? [18, 18, 15] : shade(ramp("#25261f", "#3c3d32", "#575747", "#78765f"), 0.4 + (id - 0.5) * 0.5 + (vnoise(x / 3, y / 3, 6) - 0.5) * 0.5 + ((y - 306) % 11 === 1 ? 0.2 : 0), x, y, 0.4); });
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    const a = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(a), s = Math.sin(a), l = Math.hypot(x1 - x0, y1 - y0);
    for (let j = -w / 2 - 1; j <= w / 2 + 1; j += 0.5) for (let i = 0; i <= l; i += 0.5) { const x = Math.round(x0 + c * i - s * j), y = Math.round(y0 + s * i + c * j), e = Math.abs(j) > w / 2; p.set(x, y, e ? [9, 8, 6] : shade(WD, 0.5 - (j / w) * (c > 0.7 ? 0.6 : -0.6) + (fbm(j / 1.6, i / 26, 3, x0 + y0) - 0.5) * 0.9, x, y, 0.4)); }
  };
  beam(X + 34, 212, X + 90, 306, 9); beam(X + 100, 110, X + 66, 40, 9);
  beam(X, 110, W, 110, 12); beam(X, 304, W, 304, 12); beam(X, 212, W, 212, 9);
  // window
  const wx = X + 44, wy = 128, ww = 58, wh = 68;
  p.rect(wx - 6, wy - 6, ww + 12, wh + 12, WD[1]).frame(wx - 6, wy - 6, ww + 12, wh + 12, WD[3], 2);
  p.rect(wx, wy, ww, wh, (x, y) => { const a = (x - wx + (y - wy)) % 12, b = (x - wx - (y - wy) + 240) % 12; if (a === 0 || b === 0) return hex("#33180a"); const d = Math.hypot((x - wx - 34) / 40, (y - wy - 40) / 44); return shade(ramp("#8a3c12", "#c86a1e", "#f29c36", "#ffcf6a", "#fff2b4"), clamp(1.02 - d * 0.8 + (hash2(Math.floor((x + y) / 12), Math.floor((x - y) / 12), 4) - 0.5) * 0.24), x, y, 0.6); });
  p.rect(wx - 9, wy + wh + 5, ww + 18, 5, WD[3]).rect(wx - 9, wy + wh + 10, ww + 18, 1, WD[0]);
  beam(X + 7, -10, X + 7, FLOOR, 18);
  // ivy up the post
  leaves(p, [[X + 6, 20, 16], [X + 18, 50, 14], [X + 4, 78, 12], [X + 14, 104, 14], [X + 40, 108, 12], [X + 70, 104, 11], [X + 4, 134, 9], [X + 8, 160, 8]], ramp("#0e160f", "#1b2917", "#2f4222", "#4e6530", "#7a8c46"), { seed: 40, s: 4, gap: 0.2 });
}

/** A leafy branch very close, across the corner. */
function branch(sun: boolean) {
  const p = new Px(230, 110), t = sun ? ramp("#0d0f08", "#1d2410", "#3a451a", "#6f7628", "#b9a840") : ramp("#080c09", "#101811", "#1b281a", "#2c3d25");
  trunk(p, [[0, 10, 10], [70, 26, 7], [130, 30, 4], [190, 48, 2]], t, { seed: 5 });
  return leaves(p, [[14, 20, 26], [50, 34, 24], [84, 30, 22], [110, 46, 20], [140, 38, 18], [166, 54, 14], [190, 54, 10]], t, { seed: 9, s: 6, gap: 0.3 });
}

/** A dragon far away, in five moments of a beat. It flies to the right. */
export const dragon = () => [0, 1, 2, 3, 4].map((i) => {
  const f = new Ink(64, 46, 32, 24), up = [-17, -9, 1, 11, 2][i], S: Stuff = { tones: ramp("#20262a", "#2e363a", "#434d4e"), mid: 0.45, line: hex("#1a1f22") };
  f.piece([[-2, -1], [-7, up * 0.7], [-13, up, 1], [-15, up * 0.55 + 3], [-19, up * 0.7 + 5, 1], [-13, 2], [-8, 3]], S, { mid: 0.2, round: 2 });
  f.band([[-26, 3, 1], [-16, 0, 2], [-6, 1, 5], [5, 0, 5], [12, -4, 3], [18, -7, 2.4]], S, { round: 2 });
  f.piece([[16, -9], [21, -9], [26, -6, 1], [20, -4], [16, -5]], S, { round: 2 }).piece([[17, -8], [13, -12, 1], [19, -9]], S, { round: 1 });
  f.piece([[4, -1], [6, up * 0.8], [2, up * 1.15, 1], [-3, up * 0.7 + 2], [-8, up * 0.9 + 4, 1], [-7, 3], [-2, 3]], S, { round: 2 });
  f.piece([[-26, 3], [-31, 0, 1], [-29, 6, 1]], S, { round: 1 });
  return f.p;
});

export async function compose() {
  const a = new SceneArt("dark-fantasy/tavern", W, H, 270);
  a.add("sky-grey", skyGradient(W, 230, ramp("#5a6462", "#6f7973", "#8a9184", "#a6a894", "#bcb89e"))).add("sky-open", skyGradient(W, 230, ramp("#4e5f70", "#7c8580", "#b9a57c", "#eebf74", "#ffe0a0")));
  const o = { seed: 23, cover: 0.6, sx: 120, sy: 30, top: 0.02, bottom: 0.4, least: 26 };
  a.add("clouds-grey", cloudBank(640, 200, ramp("#454f4e", "#58625e", "#747c72", "#959887", "#b6b39c"), o), { trim: false }).add("clouds-open", cloudBank(640, 200, ramp("#3e4350", "#5f5a5c", "#957a66", "#dda468", "#ffe2a0"), o), { trim: false });
  a.add("place-grey", place(false)).add("place-open", place(true));
  a.add("branch-grey", branch(false)).add("branch-open", branch(true));
  a.frames("dragon", dragon()).frames("puff", puffs([226, 226, 210]));
  a.add("lamp", glow(56, [255, 160, 70], 0.8, 7, 1.8), { trim: false }).add("spark", spark(), { trim: false });
  // a board on two ropes, with the time left
  const sign = new Px(60, 190), wood = ramp("#191510", "#3a2d1e", "#5e482d", "#87693f", "#b08f58");
  for (const x of [9, 50]) sign.rect(x, 0, 2, 168, (px, y) => (((y >> 1) + px) % 3 ? hex("#7a6644") : hex("#3c301f")));
  sign.round(0, 164, 60, 24, 2, (x, y) => shade(wood, 0.5 + (fbm(x / 26, y / 1.8, 3, 8) - 0.5) * 0.9 + (y < 166 ? 0.3 : y > 184 ? -0.3 : 0), x, y, 0.4)).rect(1, 175, 58, 1, wood[0]);
  for (const x of [10, 51]) sign.rect(x - 1, 166, 3, 3, hex("#1a1512")).set(x, 167, hex("#d8b070"));
  a.add("board", sign.outline(hex("#0c0a08")), { trim: false });
  addCutFigures(a, (_, y) => (y < 7 ? hex("#fff0c0") : hex("#f0c878")), { outline: hex("#1c140c") });
  return a;
}
