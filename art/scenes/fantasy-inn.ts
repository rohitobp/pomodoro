import { black, elf } from "../figures/inn";
import { SceneArt } from "../lib/atlas";
import { puffs, spark } from "../lib/bits";
import { addCutFigures } from "../lib/brand";
import { type RGB, bayer4, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { bloom, crack, creeper, etch, fern, finer, fir, lichen, moss, pebble, toadstool, tuft, wisps } from "../lib/detail";
import { Ink, type Stuff, curve } from "../lib/ink";
import { cells, fbm, hash2, rng, vnoise } from "../lib/noise";
import { type Pt, Px, glow } from "../lib/px";
import { cloudBank, skyGradient } from "../lib/sky";
import { blade, field, leaves, ridge, treeline, trunk } from "../lib/wild";

/** An elf and a black knight share something hot outside an inn. The clouds open while you work. */
const W = 640, H = 400, TOP = 252, FLOOR = 366, EX = 228, BX = 436;

/** The low sun from the left, over what the grey day shows. */
const sunny = (c: RGB, x: number, y: number): RGB => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, k = clamp(smooth(620, 60, x) * smooth(420, 160, y) * 1.1 + 0.25);
  return mix([c[0] * 0.94 + 4, c[1] * 0.84, c[2] * 0.82 + 6], [c[0] * 0.8 + 210 * l + 12, c[1] * 0.8 + 130 * l + 2, c[2] * 0.62 + 34 * l], clamp(k * (0.35 + l * 1.1)));
};

/** The line of the mountains. */
const peak = (x: number) => 168 - 58 * Math.exp(-(((x - 60) / 74) ** 2)) - 34 * Math.exp(-(((x - 190) / 50) ** 2)) + (fbm(x / 20, 1, 4, 5) - 0.5) * 34;
/** Faces of rock, ledges and firs on the mountains, and a tower without its roof. */
function crags(p: Px) {
  const r = rng(601), on = (x: number, y: number) => y >= peak(x) + 1, f = (x: number, y: number) => fbm((x + y * 0.8) / 9, (y - x * 0.4) / 4.6, 3, 611), L = hex("#bcc2a6"), D = hex("#3d4b4d");
  etch(p, 0, 84, 300, 130, (c, x, y) => {
    if (!on(x, y)) return null;
    const e = (f(x, y) - f(x - 1.4, y - 1.6)) * 5.4, q = Math.round(e * 3 + (hash2(x, y, 77) - 0.5) * 0.5) / 3, top = y < peak(x) + 2.4;
    if (Math.abs(f(x, y) - 0.5) < 0.014) return mix(c, D, 0.44);
    return top ? mix(c, L, 0.4) : q > 0.2 ? mix(c, L, Math.min(0.36, q * 0.32)) : q < -0.2 ? mix(c, D, Math.min(0.44, -q * 0.38)) : null;
  });
  for (let i = 0; i < 64; i++) {
    let x = r.range(0, 296), y = peak(x) + r.range(6, 62);
    if (y > 200) continue;
    for (let j = 0, n = r.int(5, 17); j < n; j++) { if (on(Math.round(x), Math.round(y) - 1)) p.set(x, y, mix(p.get(Math.round(x), Math.round(y)), D, 0.6)).set(x, y - 1, mix(p.get(Math.round(x), Math.round(y) - 1), L, 0.46)); x += 1; if (r.chance(0.36)) y += r.chance(0.7) ? 1 : -1; }
  }
  const S = ramp("#3f4c4b", "#5d6a62", "#878f7a", "#b0b496"), wall = (x: number, y: number, w: number, h: number) => p.rect(x, y, w, h, (a, b) => S[a === x ? 3 : (a + b * 3) % 7 === 0 ? 1 : a < x + w * 0.6 ? 2 : 1]);
  const base = Math.round(peak(152)) + 5;
  wall(142, base - 7, 20, 8); wall(150, base - 19, 6, 19); wall(163, base - 11, 4, 12);
  for (const [x, y] of [[143, 8], [146, 8], [159, 8], [150, 20], [152, 21], [163, 12]] as const) p.rect(x, base - y, 1, 1, S[2]);
  for (const [x, y] of [[152, 15], [152, 9], [165, 7]] as const) p.rect(x, base - y, 1, 2, hex("#26312f"));
  for (let i = 0; i < 190; i++) { const x = r.range(0, 296), y = r.range(150, 212); if (y > peak(x) + 10 && fbm(x / 20, y / 12, 3, 58) > 0.66 - 0.24 * smooth(150, 208, y)) fir(p, Math.round(x), Math.round(y), r.range(4, 8), ramp("#2f3f3a", "#41534a", "#5b6c58", "#7b8868"), i); }
}
/** Each tree at the edge of the wood across the field, and what grows at their feet. */
function edge(p: Px) {
  const r = rng(602), far = ramp("#27352f", "#36473e", "#4b5d4c", "#66775c"), near = ramp("#121b15", "#1d2a20", "#2d3f2c", "#465a3a", "#61744a");
  for (let i = 0; i < 76; i++) fir(p, r.int(0, 300), 208 + r.int(0, 10), r.range(9, 18), far, i);
  // some day comes through from the other side
  etch(p, 0, 228, 300, 40, (c, x, y) => { const n = fbm(x / 13, y / 9, 3, 613) + 0.18 * smooth(262, 236, y) - 0.52; return n > 0 && n * 9 > bayer4(x, y) ? mix(c, hex("#4d6046"), Math.min(0.6, n * 3.4)) : null; });
  for (let i = 0; i < 44; i++) { const x = r.int(0, 300), y = 226 + r.int(0, 14), w = r.pick([1, 1, 2, 3]); p.rect(x, y - 2, w, 264 - y, hex("#191a14")).rect(x, y - 2, 1, 264 - y, hex("#35352a")); if (r.chance(0.6)) p.line(x, y + 6, x + r.sign() * r.int(3, 6), y + 1, hex("#23241c")); fir(p, x + (w >> 1), y, r.range(16, 30), near.slice(0, 4), i); }
  for (let i = 0; i < 48; i++) leaves(p, [[r.range(0, 296), r.range(240, 262), r.range(4, 12)]], near, { seed: 620 + i, s: 2.4, gap: 0.2, dens: 0.6 });
  for (let i = 0; i < 40; i++) fern(p, r, r.range(0, 296), r.range(256, 268), r.range(7, 12), near.slice(1), 6);
}
/** More trunks, leaves and light between the trees behind the table. */
function thicket(p: Px) {
  const r = rng(603), bark = ramp("#111711", "#1f281e", "#333e2c", "#4e5a3e"), leaf = ramp("#101811", "#1b281b", "#2e4226", "#4c6636", "#758a4c");
  const q = new Px(W, H);
  for (const [x, w, lean] of [[308, 4, 5], [346, 5, -4], [364, 3, 6], [404, 5, 4], [446, 6, -3], [476, 4, 5], [518, 5, -4]] as const) {
    trunk(q, [[x, 268, w * 1.5], [x + lean * 0.4, 180, w], [x + lean, 60, w * 0.8]], bark, { seed: 640 + x, mid: 0.46 });
    for (let j = 0; j < 4; j++) { const y = r.range(104, 226), s = r.sign(), l = r.range(9, 22), at = x + lean * (1 - (y - 60) / 208); trunk(q, [[at, y, w * 0.5], [at + s * l * 0.6, y - l * 0.36, 1.6], [at + s * l, y - l * r.range(0.5, 1), 1]], bark, { seed: j + x, mid: 0.5 }); }
  }
  p.blit(q, 0, 0, { a: 0.8 });
  // what light gets in falls in stripes
  etch(p, 286, 60, 260, 206, (c, x, y) => { const v = x + (y - 100) * 0.46, n = clamp((fbm(v / 24, 1, 3, 605) - 0.53) * 7) * smooth(290, 320, x) * smooth(262, 120, y), k = Math.floor(n * 3 + bayer4(x, y)) / 3; return k > 0 ? mix(c, hex("#8f9a68"), k * 0.15) : null; });
  for (const [x, y, s] of [[318, 184, 11], [352, 146, 12], [372, 168, 9], [338, 122, 12], [366, 214, 11], [326, 232, 12], [392, 238, 10], [298, 232, 9], [470, 128, 12], [500, 150, 11], [356, 246, 11]] as const) leaves(p, [[x, y, s]], leaf, { seed: 650 + x, s: 2.4, gap: 0.3, dens: 0.55 });
  for (let i = 0; i < 26; i++) { const x = r.int(292, 520), y = r.int(100, 140); for (let j = 0, n = r.int(6, 26); j < n; j++) p.set(x + (j > 9 ? 1 : 0), y + j, j % 5 === 2 ? leaf[3] : leaf[1]); }
  for (let i = 0; i < 22; i++) fern(p, r, r.range(288, 540), r.range(254, 266), r.range(11, 17), leaf.slice(1), 7);
}
/** Weeds, small flowers, stones and fallen leaves on the grass. */
function meadow(p: Px) {
  const r = rng(604), T = ramp("#1b2617", "#2b3a20", "#42522b", "#64713c", "#8b9150"), ears = ramp("#7d7142", "#c9bb84"), all: Pt[] = [];
  for (let i = 0; i < 330; i++) all.push([r() * W, 270 + r() ** 1.2 * 126]);
  for (const [x, y] of all.sort((a, b) => a[1] - b[1])) {
    const u = (y - 270) / 126, what = r(), stone = p.get(Math.round(x), Math.round(y));
    if (stone[2] > 52 && what < 0.9) continue; // not on the paving
    if (what < 0.5) tuft(p, r, x, y, 5 + 11 * u, T, { n: 3 + Math.round(3 * u), ears: r.chance(0.4) ? ears : undefined, lean: 0.12, t: r.range(0.45, 0.8) });
    else if (what < 0.9) { const c = r.pick([ramp("#a9a88e", "#eeecd8"), ramp("#a8882e", "#e6c354"), ramp("#6a5a94", "#b0a2d6"), ramp("#a9a88e", "#eeecd8")]); for (let j = 0, n = r.int(2, 5); j < n; j++) bloom(p, r, x + r.range(-10, 10) * (0.5 + u), y + r.range(-4, 4), 0.8 + 1.7 * u, c, hex("#d9a83a"), u > 0.3 ? { h: 3 + 5 * u, c: T[2] } : undefined); }
    else pebble(p, x, y, 3 + 6 * u, 2 + 3 * u, ramp("#23262a", "#3e4340", "#626459", "#8d8d76"), Math.round(x));
  }
  for (let i = 0; i < 90; i++) { const x = r.range(100, 470), y = r.range(280, 394), c = r.pick([hex("#8a5a24"), hex("#a8782c"), hex("#6d4a22"), hex("#7a7a2c")]); p.set(x, y, c).set(x + 1, y, mix(c, hex("#1a140a"), 0.3)); if (y > 330) p.set(x + 1, y - 1, mix(c, hex("#e6c878"), 0.3)); }
}
/** Moss, ivy, mushrooms and scars on the oak, which is alone in its picture. */
function bark(T: Px) {
  const r = rng(605), on = (x: number, y: number) => T.alpha(x, y) > 0, green = ramp("#1c2614", "#33431f", "#546429", "#8a9442"), ivy = ramp("#0f1a10", "#1f3218", "#3a5526", "#668038"), shelf = ramp("#4a3424", "#8a6a48", "#cdb084");
  for (let i = 0; i < 46; i++) crack(T, r, r.range(243, 275), r.range(4, 280), r.int(8, 24), r.range(1.3, 1.9), hex("#0a0b08"), hex("#8e8b66"), { where: on, k: 0.7 });
  moss(T, 60, 0, 380, 306, green, { seed: 606, least: 0.44, deep: 5, where: on });
  T.map((c, x, y) => { const n = fbm(x / 8, y / 26, 3, 607) + 0.16 * smooth(262, 246, x) + 0.2 * smooth(220, 290, y); return n > 0.6 && (n - 0.6) * 12 > bayer4(x, y) ? mix(c, shade(green, 0.45 + (hash2(x, y, 3) - 0.5) * 0.6, x, y, 0.3), 0.55) : c; });
  // a hollow where a branch was
  T.ellipse(259, 170, 5.4, 7.4, hex("#3c3b2a")).ellipse(259.5, 170.5, 3.8, 6, hex("#0a0a08")).ellipse(260.5, 171.5, 2.4, 4, hex("#050504"));
  for (const [a, b] of [[-5, -4], [-6, 0], [-5, 4]] as const) T.set(259 + a, 170 + b, hex("#a19c74"));
  for (const [y, w] of [[182, 7], [189, 5], [222, 8], [230, 6], [237, 9]] as const) { let x = 262; while (on(x + 1, y + 1)) x++; for (let j = 0; j < 4; j++) for (let i = -2; i < w - 3 - j * 1.6; i++) T.set(x + i, y + j, shelf[j === 0 ? 2 : j === 1 ? 1 : 0]); }
  creeper(T, [[288, 296], [276, 270], [270, 244], [273, 216], [266, 192], [270, 158], [264, 140]], ivy, { seed: 608, s: 3, wide: 5, dens: 2.2, where: on });
  creeper(T, [[238, 296], [250, 272], [246, 240]], ivy, { seed: 609, s: 3, wide: 5, dens: 2.2, where: on });
}
/** The arm of iron that holds the sign of the inn. It is fixed to the oak. */
function bracket(p: Px) {
  const I = ramp("#090a0b", "#1e2224", "#454c4c", "#8a9288"), q = new Px(W, H), { x, y } = SIGN;
  const bend = (k: Pt[], w0: number, w1: number) => q.taper(curve(k), w0, w1, (a, b) => I[(a + b) % 9 === 0 ? 3 : 2]);
  bend([[272, y - 33], [285, y - 36], [298, y - 31], [305, y - 22], [302, y - 15], [296, y - 16], [296, y - 21], [300, y - 22]], 3, 1.2);
  bend([[308, y - 13], [312, y - 21], [321, y - 24], [330, y - 21], [331, y - 15], [326, y - 14], [325, y - 18]], 2.4, 1.2);
  bend([[338, y - 12], [349, y - 13], [355, y - 17], [353, y - 22], [349, y - 20], [351, y - 17]], 2.6, 1.2);
  q.rect(272, y - 13, 70, 3, (a, b) => I[b === y - 13 ? 3 : b === y - 12 ? 2 : 1]);
  // iron leaves where the scrolls meet
  for (const [a, b, s] of [[307, y - 14, 1], [306, y - 24, -1], [333, y - 14, 1]] as const) q.ellipse(a, b, 2.6, 1.6, (u) => I[u < a ? 3 : 2]).set(a + 3 * s, b - 1, I[3]);
  q.rect(269, y - 38, 5, 32, (a) => I[a === 269 ? 3 : a < 273 ? 2 : 1]);
  for (const b of [y - 36, y - 24, y - 9]) q.rect(270, b, 2, 2, I[0]).set(270, b, I[3]);
  for (const a of [x - 22, x + 22]) q.rect(a - 1, y - 10, 3, 2, I[2]).set(a, y - 9, I[0]);
  p.blit(q.outline(hex("#050605")), 0, 0);
}

function place(sun: boolean): Px {
  const p = new Px(W, H), r = rng(7);
  const G = (c: string[]) => ramp(...c);
  // valley and mountains
  ridge(p, peak, 260, (x, y, d) => shade(G(["#4a585a", "#5a6a68", "#74837a", "#97a390"]), clamp(0.2 + (fbm((x + y) / 18, (y - x * 0.5) / 9, 4, 8) - 0.35) * 1.6 + d * 0.004), x, y, 0.5));
  crags(p);
  ridge(p, treeline(6, 204, 14, 5), 280, (x, y, d) => shade(G(["#34443e", "#42544a", "#566a58"]), clamp(0.8 - d / 16 + (vnoise(x / 2, y / 2, 3) - 0.5) * 0.5), x, y, 0.5));
  ridge(p, treeline(9, 226, 20, 7), 300, (x, y, d) => shade(G(["#1c2a22", "#26382b", "#354a35"]), clamp(0.8 - d / 18 + (vnoise(x / 2, y / 2, 6) - 0.5) * 0.6 + 0.9 * smooth(16, 60, d)), x, y, 0.5));
  edge(p);
  // deep wood behind them
  const deep = G(["#0c130f", "#141f17", "#1f2e20", "#2e432b", "#456038", "#67804a"]);
  for (let x = 276; x < 600; x++) for (let y = 0; y < 268; y++) { const n = fbm(x / 26, y / 22, 4, 44) + 0.24 * smooth(20, 190, y) - 0.5 * smooth(306, 276, x); if (n > 0.47) p.set(x, y, shade(deep, clamp((n - 0.47) * 0.5 + (vnoise(x / 3, y / 3, 12) - 0.5) * 0.24 + 0.05), x, y, 0.4)); }
  leaves(p, [[300, 150, 60], [360, 120, 70], [430, 110, 70], [500, 120, 60], [330, 210, 50], [400, 200, 60], [470, 210, 60], [270, 215, 34], [540, 190, 50]], deep.slice(0, 4), { seed: 3, s: 5, gap: 0.3, dens: 0.42 });
  for (const [x, w] of [[330, 11], [382, 8], [500, 14], [288, 7]] as const) trunk(p, [[x, 290, w * 1.4], [x + 4, 200, w], [x - 4, 90, w * 0.8]], G(["#0d120e", "#19211a", "#283227", "#3c4837"]), { seed: x });
  thicket(p);
  field(p, { top: (x) => 262 + (fbm(x / 40, 1, 2, 3) - 0.5) * 8, bottom: H, tones: G(["#10170f", "#1b2617", "#2b3a20", "#42522b", "#64713c", "#8b9150"]), seed: 5, far: 3, near: 13, lit: (x, y) => clamp(0.62 * smooth(560, 120, x) + 0.1 - 0.2 * smooth(330, 400, y)) });
  meadow(p);
  // flat stones by the door
  const laid = new Uint8Array(W * H);
  for (let y = 318; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (y - 318) / 82, s = 16 + 26 * u, [a, b, id] = cells(x / s, (y - 318) / (s * 0.34), 5);
    const here = fbm(x / 60, y / 18, 3, 71) + 0.5 * smooth(170, 420, x) + 0.3 * u;
    if (here < 0.72 || b - a < 0.11) continue;
    laid[y * W + x] = 1;
    p.set(x, y, shade(G(["#262a24", "#3a3f34", "#525747", "#6e715c", "#8f8f74"]), clamp(0.34 + (id - 0.5) * 0.4 + (fbm(x / 6, y / 3, 3, 5) - 0.5) * 0.6 + 0.2 * smooth(500, 160, x) + (b - a < 0.2 ? 0.14 : 0)), x, y, 0.5));
  }
  const paved = (x: number, y: number) => laid[y * W + x] === 1, d = rng(610);
  for (let i = 0; i < 60; i++) crack(p, d, d.range(180, 560), d.range(322, 396), d.int(5, 16), d.range(-0.5, 3.6), hex("#171a16"), hex("#a3a386"), { where: paved, k: 0.6 });
  lichen(p, 0, 318, W, 82, hex("#6f7a48"), { seed: 611, cover: 0.42, k: 0.4, size: 9, where: paved });
  for (let i = 0; i < 150; i++) { const x = d.range(170, 600), y = d.range(322, 398); if (!paved(Math.round(x), Math.round(y)) && fbm(x / 60, y / 18, 3, 71) + 0.5 * smooth(170, 420, x) > 0.6) tuft(p, d, x, y, d.range(3, 7), G(["#1b2617", "#2b3a20", "#42522b", "#64713c", "#8b9150"]), { n: 3, t: 0.7 }); }
  // the great oak
  const T = new Px(W, H);
  const skin = G(["#0f110d", "#1c1e17", "#2d3024", "#454736", "#66664c", "#8e8b66"]);
  trunk(T, [[232, 60, 9], [180, 40, 7], [120, 46, 4], [84, 36, 2]], skin, { seed: 31 });
  trunk(T, [[270, 96, 16], [310, 60, 11], [372, 40, 7], [420, 44, 4]], skin, { seed: 32 });
  trunk(T, [[262, 140, 12], [214, 104, 8], [170, 96, 5], [140, 104, 2]], skin, { seed: 33 });
  trunk(T, [[262, 292, 58], [264, 250, 40], [262, 180, 34], [256, 100, 32], [246, -10, 34]], skin, { seed: 30, rough: 0.3 });
  for (const [a, b] of [[214, 294], [306, 298], [240, 302]]) trunk(T, [[262, 262, 20], [(262 + a) / 2, 284, 13], [a, b, 4]], skin, { seed: a });
  bark(T);
  p.blit(T, 0, 0);
  for (const [x, y, s] of [[292, 304, 3], [298, 306, 2.2], [287, 307, 1.8], [310, 303, 2.4]] as const) toadstool(p, x, y, s, ramp("#5a2018", "#9a3a26", "#d0643a", "#f0a87a"), ramp("#8a7c60", "#d8ccaa"));
  const crown = G(["#0e160f", "#192517", "#283a20", "#3e552c", "#5f7a3c", "#8ea054"]);
  leaves(p, [[96, 40, 30], [140, 30, 36], [150, 96, 22], [190, 26, 40], [180, 88, 26], [214, 70, 28], [250, 24, 44], [300, 34, 44], [330, 74, 30], [360, 24, 44], [400, 50, 34], [440, 20, 44], [470, 60, 26]], crown, { seed: 12, s: 4, gap: 0.24 });

  inn(p);
  front(p);
  bracket(p);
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

/** What the years and the people of the inn have left on that corner. */
function front(p: Px) {
  const X = 520, r = rng(630), plaster = (x: number, y: number) => { const [a, b, c] = p.get(x, y); return x > X + 17 && y < 304 && a - c < 40 && a > 40 && a < 172 && b > 38; };
  const WD = ramp("#0f0d0a", "#1f1a13", "#332a1e", "#4d402c", "#6f5d40", "#94805a");
  // the plaster has fallen in places and shows the bricks
  for (const [cx, cy, rx, ry] of [[547, 246, 11, 9], [545, 289, 9, 8], [622, 252, 12, 14], [628, 90, 14, 10], [545, 136, 6, 9]] as const)
    p.ellipse(cx, cy, rx + 2, ry + 2, (x, y) => {
      if (!plaster(x, y)) return null;
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (vnoise(x / 3, y / 3, 631) - 0.5) * 0.7;
      if (d > 1.12) return null;
      if (d > 0.94) return y < cy ? hex("#1b1812") : hex("#c2b78f");
      const row = Math.floor(y / 4), a = x + (row % 2) * 4;
      return y % 4 === 3 || a % 8 === 0 ? hex("#2a2018") : shade(ramp("#3a2218", "#5a3424", "#7a4a32", "#946045"), 0.45 + (hash2(Math.floor(a / 8), row, 4) - 0.5) * 0.7 + (y % 4 === 0 ? 0.16 : 0), x, y, 0.3);
    });
  for (let i = 0; i < 26; i++) crack(p, r, r.range(X + 18, W), r.pick([r.range(4, 104), r.range(118, 206), r.range(218, 300)]), r.int(8, 26), r.range(0.4, 2.7), hex("#26241b"), hex("#a59c7b"), { where: plaster, k: 0.62, fork: 0.08 });
  // the rain runs down from the beams
  etch(p, X + 17, 116, W - X - 17, 188, (c, x, y) => { if (!plaster(x, y)) return null; const from = y > 216 ? 217 : 116, n = vnoise(x / 2.1, 1, 632) - 0.46 - (y - from) / 74; return n > 0 && n * 5 > bayer4(x, y) ? mix(c, hex("#2c2b20"), 0.34) : null; });
  // pegs in the beams
  for (const [x, y] of [[533, 108], [533, 113], [533, 211], [533, 302], [533, 307], [556, 212], [607, 303], [614, 109], [625, 211], [590, 109], [570, 303]] as const) p.rect(x, y, 2, 2, WD[0]).set(x, y, WD[5]);
  for (const [x, y, n] of [[540, 107, 22], [578, 112, 30], [538, 301, 26], [586, 306, 40], [560, 211, 34], [606, 210, 24]] as const) for (let i = 0; i < n; i++) if (hash2(x + i, y, 5) > 0.3) p.set(x + i, y, mix(p.get(x + i, y), WD[i % 7 === 0 ? 5 : 0], 0.6));
  // bottles and a jug behind the glass
  const inside = (x: number, y: number, w: number, h: number) => etch(p, x, y, w, h, (c) => mix(c, hex("#3a1608"), 0.46));
  inside(571, 180, 5, 16); inside(572, 173, 3, 7); inside(580, 185, 9, 11); inside(589, 187, 2, 6); inside(598, 178, 4, 18); inside(599, 172, 2, 6); inside(606, 186, 6, 10);
  // a box of flowers under the window
  p.rect(556, 200, 74, 8, (x, y) => (y === 200 ? WD[5] : y === 207 ? WD[0] : x % 24 === 6 ? WD[1] : WD[y < 203 ? 4 : 3]));
  leaves(p, [[562, 199, 7], [572, 198, 8], [583, 199, 7], [594, 198, 8], [605, 199, 7], [616, 198, 8], [625, 199, 6]], ramp("#101a10", "#1f3018", "#3a5226", "#627c36"), { seed: 633, s: 2.4, gap: 0.12, dens: 0.8 });
  for (let i = 0; i < 34; i++) { const x = r.int(557, 628), y = r.int(192, 202); p.set(x, y, hex("#e86a52")).set(x + 1, y, hex("#b8332c")).set(x, y + 1, hex("#8a2024")); }
  // garlic and herbs drying under the beam
  p.rect(546, 116, 1, 5, hex("#6d5a38"));
  for (let i = 0; i < 6; i++) p.ellipse(545.5 + (i % 2) * 3, 122 + i * 3, 2, 2, (x, y) => (y < 122 + i * 3 ? hex("#e6ddc4") : hex("#a3967a")));
  p.rect(555, 116, 1, 3, hex("#6d5a38"));
  for (let i = 0; i < 26; i++) { const a = r.range(-0.5, 0.5); p.line(555, 119, 555 + a * 9, 119 + r.range(8, 17), r.pick([hex("#47552a"), hex("#69743a"), hex("#8a6f9a")])); }
  // the foot of the wall
  moss(p, X + 16, 306, W - X - 16, 56, ramp("#1f2a16", "#36461f", "#5b6b2c"), { seed: 634, least: 0.5, deep: 3 });
  creeper(p, [[X + 4, 366], [X + 8, 330], [X + 3, 292], [X + 9, 250], [X + 5, 214], [X + 8, 170]], ramp("#0f190f", "#1f3018", "#3a5226", "#6a833a"), { seed: 635, s: 3, wide: 6, dens: 2.6, where: (x) => x > X - 3 });
  for (let i = 0; i < 40; i++) tuft(p, r, r.range(X + 6, W), r.range(358, 366), r.range(5, 13), ramp("#18220f", "#2c3b1a", "#4a5b28", "#7a8640"), { n: 4, t: 0.7 });
  // a barrel by the door, for wide screens
  const f = new Ink(W, H), OAK: Stuff = { tones: ramp("#17110b", "#33261a", "#5a432b", "#80623e", "#aa895a"), mid: 0.45, gain: 0.8, line: hex("#080604") }, IRON: Stuff = { tones: ramp("#0d0f10", "#24282a", "#474d4c", "#7d857d"), mid: 0.45, gain: 0.7, line: hex("#060707") };
  f.light = { x: -0.6, y: -0.6, z: 0.5 };
  f.piece([[600, 322], [617, 320], [634, 322], [638, 345], [633, 368], [617, 370], [601, 368], [596, 345]], OAK, { round: 14 });
  for (const x of [604, 611, 618, 625, 631]) f.on([[x, 322], [x + (x - 617) * 0.16, 345], [x, 369]], OAK.tones[0]);
  for (const y of [328, 361]) f.band([[598, y, 3.6], [617, y + 2, 3.6], [636, y, 3.6]], IRON, { round: 2 });
  p.blit(f.p, 0, 0);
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

/** The sign of the inn: its middle and the top of the board. */
const SIGN = { x: 312, y: 140 };
/** Where the vine of the sign has its leaves. One turns gold for each tenth of the session. */
const vine = (i: number) => [SIGN.x - 21 + Math.round(i * 4.3), SIGN.y + 24 + (i % 2 ? 1 : -1)] as const;
const sprig = (p: Px, x: number, y: number, down: boolean, c: RGB, d: RGB) => { const s = down ? 1 : -1; p.set(x, y, d).set(x + 1, y, c).set(x + 1, y + s, c).set(x + 2, y + s, down ? d : c).set(x + 2, y + s * 2, d); };
/** Oak and dark green paint, a gilded line and a vine, on two chains. The time is cut in the middle. */
function board(sun: boolean) {
  const p = new Px(W, H), X = SIGN.x - 33, Y = SIGN.y, w = 66, h = 33, oak = ramp("#1a120b", "#3c2917", "#6a4a28", "#96703e", "#c39a5c", "#e6c68a");
  const depth = (x: number, y: number) => { const i = Math.min(x - X, X + w - 1 - x), j = Math.min(y - Y, Y + h - 1 - y), c = Math.hypot(i + 0.5, j + 0.5) - 4.4; return Math.min(i, j, c); };
  // a rounded crest with a tankard
  p.ellipse(SIGN.x, Y + 2, 13, 11, (x, y) => { if (y > Y + 1) return null; const d = 1 - Math.hypot((x + 0.5 - SIGN.x) / 13, (y + 0.5 - Y - 2) / 11); return d < 0.13 ? oak[x < SIGN.x + 3 ? 4 : 2] : shade(oak, 0.42 - (x - SIGN.x) * 0.014 + (fbm(x / 9, y / 1.6, 3, 5) - 0.5) * 0.6, x, y, 0.3); });
  p.rect(SIGN.x - 3, Y - 6, 6, 6, (x) => (x < SIGN.x - 1 ? hex("#ffe3a0") : x < SIGN.x + 1 ? hex("#e0a948") : hex("#9c6f2c"))).rect(SIGN.x + 3, Y - 5, 2, 1, hex("#e0a948")).rect(SIGN.x + 4, Y - 4, 1, 2, hex("#c08a38")).rect(SIGN.x + 3, Y - 2, 1, 1, hex("#9c6f2c")).rect(SIGN.x - 4, Y - 8, 8, 2, hex("#fff6dc")).set(SIGN.x - 2, Y - 9, hex("#fff6dc")).set(SIGN.x + 1, Y - 9, hex("#e8dcb8"));
  p.rect(X, Y, w, h, (x, y) => {
    const d = depth(x, y);
    if (d < -0.4) return null;
    const lit = x - X < y - Y + 14 ? 1 : 0, up = y - Y < 3, left = x - X < 3, grain = (fbm(x / 24, y / 1.7, 3, 8) - 0.5) * 0.9;
    if (d < 0.6) return oak[up || left ? 5 : 1];
    if (d < 2.6) return shade(oak, 0.56 + (up || left ? 0.16 : -0.14) + grain * 0.6 + lit * 0.04, x, y, 0.3);
    if (d < 3.6) return oak[0];
    if (d < 4.6) return hex(y < Y + 14 ? "#e2b45e" : "#a87c34");
    return shade(ramp("#0e1712", "#16241b", "#203226", "#2c4232"), 0.42 + grain * 0.7 - (y < Y + 6 ? 0.2 : 0), x, y, 0.35);
  });
  for (const a of [X + 6, X + w - 8]) p.rect(a, Y + 1, 2, 2, hex("#c9ced0")).set(a + 1, Y + 2, hex("#3a3f42"));
  // the vine, not yet golden
  for (let i = 0; i < 44; i++) p.set(SIGN.x - 22 + i, Y + 24 + Math.round(Math.sin(i / 2.8) * 0.6), hex("#7d6636"));
  for (let i = 0; i < 10; i++) { const [a, b] = vine(i); sprig(p, a, b, i % 2 === 1, hex("#6f6338"), hex("#4b472b")); }
  p.outline(hex("#070a07"));
  for (const a of [SIGN.x - 22, SIGN.x + 22]) for (let y = Y - 9; y < Y + 1; y++) { const k = (y - Y + 9) % 5; if (k === 0 || k === 4) p.set(a, y, hex("#8a9288")); else if (k === 2) p.set(a - 1, y, hex("#8a9288")).set(a + 1, y, hex("#454c4c")); else p.set(a - 1, y, hex("#6a716c")).set(a + 1, y, hex("#33393a")); }
  if (sun) p.map((c, x, y) => mix(c, sunny(c, x - 60, y), 0.5));
  return p;
}
const leafOn = (down: boolean) => { const p = new Px(5, 7); sprig(p, 1, 3, down, hex("#ffe08a"), hex("#e0a240")); return p; };
const GILT = (_: number, y: number) => (y < 5 ? hex("#fff3cc") : y < 9 ? hex("#f6d08a") : hex("#dba857"));
/** For people who hide the time: two ears of barley, tied in the middle. */
function barley() {
  const p = new Px(47, 13), ear = ["......##.##.##.##..", ".......##.##.##.##.", "###################", ".......##.##.##.##.", "......##.##.##.##.."];
  ear.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") p.put(26 + x, 4 + y, GILT).put(20 - x, 4 + y, GILT); }));
  return p.ellipse(23.5, 6.5, 3, 3, GILT).set(23, 6, hex("#7a5a24")).outline(hex("#0a120d"), true);
}

export async function compose() {
  const a = new SceneArt("dark-fantasy/tavern", W, H, 270);
  const veils = (p: Px, c: RGB) => wisps(p, c, { seed: 612, top: 70, bottom: 170, k: 0.4, sx: 100, sy: 3, cover: 0.42 });
  a.add("sky-grey", veils(skyGradient(W, 230, finer(ramp("#5a6462", "#6f7973", "#8a9184", "#a6a894", "#bcb89e"))), hex("#cdc9b0"))).add("sky-open", veils(skyGradient(W, 230, finer(ramp("#4e5f70", "#7c8580", "#b9a57c", "#eebf74", "#ffe0a0"))), hex("#fff0c4")));
  const o = { seed: 23, cover: 0.6, sx: 120, sy: 30, top: 0.02, bottom: 0.4, least: 26 };
  a.add("clouds-grey", cloudBank(640, 200, ramp("#454f4e", "#58625e", "#747c72", "#959887", "#b6b39c"), o), { trim: false }).add("clouds-open", cloudBank(640, 200, ramp("#3e4350", "#5f5a5c", "#957a66", "#dda468", "#ffe2a0"), o), { trim: false });
  a.add("place-grey", place(false)).add("place-open", place(true));
  a.add("branch-grey", branch(false)).add("branch-open", branch(true));
  a.frames("dragon", dragon()).frames("puff", puffs([226, 226, 210]));
  a.add("lamp", glow(56, [255, 160, 70], 0.8, 7, 1.8), { trim: false }).add("spark", spark(), { trim: false });
  // the sign of the inn, with the time left
  a.add("board-grey", board(false)).add("board-open", board(true)).add("leaf0", leafOn(false), { trim: false }).add("leaf1", leafOn(true), { trim: false });
  addCutFigures(a, GILT, { outline: hex("#0a120d") });
  a.add("mark", barley(), { trim: false });
  return a;
}
