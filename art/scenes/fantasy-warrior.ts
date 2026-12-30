import { warrior } from "../figures/warrior";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures, haze, sunk } from "../lib/brand";
import { type RGB, bayer4, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { crack, creeper, etch, fern, lichen, moss, pebble, toadstool, tuft, web } from "../lib/detail";
import { Ink, type Stuff } from "../lib/ink";
import { type Rng, fbm, hash2, rng, vnoise } from "../lib/noise";
import { Px } from "../lib/px";
import { blade, field, leaves, mistBank, trunk } from "../lib/wild";

/** A swordswoman keeps watch in an old wood. The blue flowers around her begin to glow while you work. */
const W = 640, H = 400, FX = 320, FY = 336;
/** The floor of the wood goes on below what a wide screen shows, for phones with the panel of the timer. */
const LOW = 430;
/** Middle and size of each patch of flowers. The live scene uses the same list for the light. */
export const BEDS = [[96, 316, 46], [178, 338, 40], [52, 238, 30], [226, 366, 34], [470, 308, 44], [548, 334, 50], [580, 236, 32], [420, 366, 36], [30, 366, 44], [622, 372, 40]] as const;

/** The ones at the feet of the picture, which only tall screens show. */
const LOWER = [[300, 414, 26], [366, 424, 30], [236, 428, 24], [438, 420, 24], [120, 420, 34], [540, 424, 36]] as const;

const near = (x: number, y: number) => { let l = 0; for (const [a, b, s] of BEDS) l += Math.exp(-(((x - a) / (s * 1.7)) ** 2) - ((y - b) / (s * 1.35)) ** 2); return clamp(l); };

function blossom(p: Px, r: Rng, x: number, y: number, t: readonly RGB[], k: number) {
  x = Math.round(x); y = Math.round(y);
  const i = clamp(Math.floor(k * t.length), 1, t.length - 1);
  if (r.chance(0.35)) { p.set(x, y, t[i]).set(x + 1, y, t[i - 1]).set(x, y - 1, t[Math.min(t.length - 1, i + 1)]); return; }
  for (const [a, b, d] of [[0, -1, 1], [-1, 0, 0], [1, 0, 0], [0, 1, -1]] as const) p.set(x + a, y + b, t[clamp(i + d, 0, t.length - 1)]);
  p.set(x, y, t[Math.max(0, i - 2)]);
}
function bed(p: Px, x: number, y: number, s: number, seed: number, glow: boolean) {
  const r = rng(seed), leaf = glow ? ramp("#0a0d20", "#12213c", "#1d3c5e", "#2c6486") : ramp("#0a0814", "#141127", "#211d3c", "#332f55");
  const pet = glow ? ramp("#1c3f9e", "#2f6fe0", "#56aaff", "#9fe0ff", "#eaffff") : ramp("#1d2158", "#30398a", "#4a5cba", "#7089d8", "#a5b9ec");
  leaves(p, [[x, y, s], [x - s * 0.6, y + s * 0.3, s * 0.7], [x + s * 0.6, y + s * 0.25, s * 0.72]], leaf, { seed, s: 3.4, gap: 0.1, dens: 0.8 });
  // heads of flowers, each a ball of blossoms
  for (let i = 0; i < s * 0.62; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * s * 1.02, cx = x + Math.cos(a) * d * 1.15, cy = y + Math.sin(a) * d * 0.62, R = r.range(3.6, 6.4);
    for (let j = 0; j < R * 5; j++) { const u = r() * 6.283, v = Math.sqrt(r()) * R; const dx = Math.cos(u) * v, dy = Math.sin(u) * v * 0.85; blossom(p, r, cx + dx, cy + dy, pet, clamp(0.55 - (dx * 0.35 + dy * 0.6) / R * 0.5 + r.range(-0.14, 0.14))); }
  }
}

/** The stone with the time: the middle of its face and the row of its flat top. */
const STONE = { x: 416, top: 240 };
const RUNES = ["#..#|#.#.|##..|#.##|##..|#...|#...", "#...|##..|#.#.|#..#|#.#.|##..|#...", "###.|#..#|#..#|###.|#.#.|#..#|#..#", "..#.|.#.#|#..#|.##.|#..#|#.#.|.#..", "#..#|##.#|####|#.##|#..#|#..#|#..#", ".#..|###.|.#..|.#..|.#..|.#..|.#..", ".##.|#..#|#..#|#..#|.##.|#..#|#..#", "#..#|#..#|.##.|.##.|#..#|#..#|#..#"] as const;
const rune = (i: number, f: (x: number, y: number) => void) => RUNES[i].split("|").forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") f(x, y); }));
/** An old standing stone, half in the flowers. */
function runestone(p: Px, glow: boolean) {
  const f = new Ink(W, H, STONE.x, STONE.top), r = rng(911), dark = hex(glow ? "#0a0a1c" : "#0a0712"), light = hex(glow ? "#9ccfe6" : "#a99cba");
  const S: Stuff = { tones: glow ? ramp("#12122a", "#20254b", "#33426f", "#4f6d99", "#7aa2c4", "#aed8e8") : ramp("#140f20", "#251d37", "#3c3252", "#594d70", "#7e7092", "#ab9eba"), mid: 0.43, gain: 0.8, grit: 0.14, facet: 23, line: hex("#080510") };
  f.light = { x: -0.45, y: -0.78, z: 0.42 };
  f.piece([[-27, 1, 1], [-12, 0], [12, 0], [26, 1, 1], [30, 16], [31, 62], [36, 112, 1], [-34, 112, 1], [-31, 58], [-31, 14]], S, { round: 10 });
  const q = f.p, on = (x: number, y: number) => q.alpha(x, y) > 0;
  etch(q, STONE.x - 28, STONE.top - 1, 57, 4, (c, x, y) => (y < STONE.top + 2 ? mix(c, light, 0.5) : mix(c, dark, 0.2)));
  for (const [x, y, n, a] of [[-14, 3, 9, 1.8], [19, 2, 13, 1.2], [27, 44, 26, 2.2], [-28, 47, 30, 0.6], [6, 50, 34, 1.4], [-10, 62, 26, 1.9]] as const) crack(q, r, STONE.x + x, STONE.top + y, n, a, dark, light, { where: on, fork: 0.07 });
  lichen(q, 380, 236, 76, 116, hex(glow ? "#5f9c9a" : "#6d7a78"), { seed: 912, cover: 0.42, k: 0.36, size: 7, where: on });
  moss(q, 380, 236, 76, 116, glow ? ramp("#0e2030", "#1a3c46", "#2f6660", "#5a9c86") : ramp("#141424", "#21283a", "#364450", "#566a62"), { seed: 913, least: 0.4, deep: 6, where: on });
  sunk(q, STONE.x - 27, STONE.top + 11, 54, 20, { corner: 4, dark, light, deep: 0.5 });
  // the runes under the time, still asleep
  for (let i = 0; i < 8; i++) rune(i, (x, y) => { const X = STONE.x - 23 + i * 6 + x, Y = STONE.top + 35 + y; if (!on(X, Y)) return; q.set(X + 1, Y + 1, mix(q.get(X + 1, Y + 1), light, 0.34)); });
  for (let i = 0; i < 8; i++) rune(i, (x, y) => q.set(STONE.x - 23 + i * 6 + x, STONE.top + 35 + y, dark));
  creeper(q, [[STONE.x + 33, STONE.top + 104], [STONE.x + 27, STONE.top + 84], [STONE.x + 30, STONE.top + 62], [STONE.x + 24, STONE.top + 50]], glow ? ramp("#0c1a30", "#17384c", "#2a6470", "#58a8a4") : ramp("#0e0c1c", "#1a1c30", "#2c3448", "#4c5a68"), { seed: 914, s: 3, wide: 4, dens: 3.4, where: on });
  p.blit(q, 0, 0);
}
/** A rune that has woken up. */
function lit(i: number) {
  const p = new Px(6, 9);
  rune(i, (x, y) => p.set(x + 1, y + 1, y < 3 ? hex("#f2ffff") : hex("#8fe4ff")));
  return p.outline(hex("#2a55c8"));
}
/** For people who hide the time: the three faces of the moon. */
function moons() {
  const p = new Px(46, 13), c = (_: number, y: number) => COLD(0, y);
  p.ellipse(23, 6.5, 4.6, 4.6, c);
  for (const s of [-1, 1]) p.each((x, y) => { const dx = x + 0.5 - 23 - s * 13, dy = y + 0.5 - 6.5; if (Math.hypot(dx, dy) < 4.8 && Math.hypot(dx + s * 2.6, dy) > 4.4) p.set(x, y, COLD(0, y)); });
  for (const x of [2, 43]) p.set(x, 6, hex("#dff6ff"));
  return p.outline(hex("#26308a"));
}
const COLD = (_: number, y: number) => (y < 5 ? hex("#ffffff") : y < 9 ? hex("#d2f3ff") : hex("#9fdcff"));

/** Thin trees behind the others, and light that falls between them. */
function thicket(p: Px, glow: boolean) {
  const q = new Px(W, H), r = rng(901), t = glow ? ramp("#38327e", "#443e90", "#504a9e") : ramp("#4a2a66", "#573376", "#653e84");
  for (let i = 0; i < 26; i++) {
    const x = r.range(0, W), w = r.range(2.5, 6), lean = r.range(-12, 12);
    trunk(q, [[x, 330, w * 1.4], [x + lean * 0.5, 180, w], [x + lean, -6, w * 0.7]], t, { seed: 902 + i, mid: 0.5 });
    for (let j = 0; j < 4; j++) { const y = r.range(10, 230), s = r.sign(), l = r.range(12, 34), at = x + lean * (1 - y / 330); trunk(q, [[at, y, w * 0.4], [at + s * l * 0.6, y - l * 0.4, 1.6], [at + s * l, y - l * r.range(0.6, 1.1), 1]], t, { seed: j + i, mid: 0.5 }); }
  }
  p.blit(q, 0, 0, { a: 0.42 });
}
function shafts(p: Px, glow: boolean) {
  const c = hex(glow ? "#8f8ae6" : "#c08ad6");
  p.map((a, x, y) => { const v = x + y * 0.42, n = clamp((fbm(v / 34, 1, 3, 921) - 0.52) * 6) * smooth(330, 60, y) * smooth(300, 90, Math.abs(x - 340)), q = Math.floor(n * 3 + bayer4(x, y)) / 3; return q > 0 ? mix(a, c, q * 0.2) : a; });
}
/** Bushes, ferns, mushrooms and stones on the floor of the wood. */
function floor(p: Px, glow: boolean) {
  const r = rng(931), leaf = glow ? ramp("#0b0f24", "#142640", "#214664", "#3b7690") : ramp("#0b0716", "#17112a", "#261e40", "#3d325c"), cap = glow ? ramp("#1f5a94", "#3f9fe0", "#9fe8ff", "#f0ffff") : ramp("#2f2a5c", "#4a4684", "#7672b0", "#a8a4d4"), stem = glow ? ramp("#3a6a94", "#a4d8ee") : ramp("#3a3458", "#7a7296");
  for (let i = 0; i < 34; i++) { const x = r.range(0, W); if (Math.abs(x - FX) < 60) continue; const y = 304 + r.range(-3, 7); leaves(p, [[x, y, r.range(6, 15)]], leaf, { seed: 940 + i, s: 2.6, gap: 0.2, dens: 0.7 }); }
  for (let i = 0; i < 30; i++) { const y = 312 + r() ** 1.2 * 70, x = r.range(0, W); if (Math.abs(x - FX) < 96 + (y - 312) * 0.6) continue; const s = 9 + (y - 300) * 0.16; fern(p, r, x, y, s * r.range(0.8, 1.25), leaf, 7); }
  for (let i = 0; i < 26; i++) { const x = r.range(196, 446), y = 322 + r.range(0, 60); pebble(p, x, y, r.range(4, 11), r.range(3, 6), glow ? ramp("#14142c", "#26305a", "#466a94", "#86b8d4") : ramp("#171226", "#2b2340", "#4a3f60", "#756a88"), i); }
  for (const [x, y, s] of [[74, 316, 4], [80, 319, 2.6], [68, 320, 2.2], [160, 322, 3.4], [166, 325, 2.2], [562, 320, 3.6], [570, 324, 2.4], [555, 325, 2], [484, 322, 3], [478, 325, 2], [206, 330, 2.4], [212, 333, 1.8]] as const) toadstool(p, x, y, s, cap, stem);
  for (let i = 0; i < 60; i++) { const x = r.range(0, W), y = 314 + r.range(0, 76); tuft(p, r, x, y, r.range(6, 14), leaf, { n: 4, t: 0.7 }); }
}
/** Moss, ivy, fungi, a web and an owl on the great trees, which are alone in their picture. */
function bark(p: Px, glow: boolean) {
  const r = rng(951), on = (x: number, y: number) => p.alpha(x, y) > 0, green = glow ? ramp("#0c1a30", "#153448", "#275c66", "#4f9a96") : ramp("#110e22", "#1c1f36", "#2c394a", "#4a6064"), shelf = glow ? ramp("#2c4a80", "#5f9ace", "#b8ecff") : ramp("#3a2f52", "#6a5a80", "#a192b2");
  moss(p, 0, 0, W, H, green, { seed: 952, least: 0.46, deep: 6, where: on });
  // a side of the bark is green too, as it is in old woods
  p.map((c, x, y) => { const n = fbm(x / 9, y / 30, 3, 953), inner = Math.abs(x - FX) < 214; return inner && n > 0.56 && (n - 0.56) * 14 > bayer4(x, y) ? mix(c, shade(green, 0.5 + (hash2(x, y, 3) - 0.5) * 0.6, x, y, 0.3), 0.5) : c; });
  for (let i = 0; i < 40; i++) { const x = r.pick([r.range(94, 146), r.range(502, 554)]); crack(p, r, x, r.range(4, 290), r.int(8, 26), r.range(1.3, 1.9), hex("#07040e"), glow ? hex("#6f98c4") : hex("#6f5c8a"), { where: on, k: 0.6 }); }
  for (const [from, y, s, w] of [[116, 150, 1, 8], [116, 157, 1, 6], [116, 165, 1, 9], [530, 176, -1, 8], [530, 184, -1, 6], [116, 240, 1, 8], [116, 247, 1, 6], [530, 256, -1, 8]] as const) {
    let x: number = from;
    while (on(x + s, y + 1)) x += s;
    for (let j = 0; j < 4; j++) for (let i = -2; i < w - 3 - j * 1.6; i++) p.set(x + s * i, y + j, shelf[j === 0 ? 2 : j === 1 ? 1 : 0]);
  }
  creeper(p, [[104, 330], [110, 290], [102, 250], [112, 210], [104, 170], [110, 130], [106, 96]], green, { seed: 954, s: 3, wide: 6, dens: 2.4, where: on });
  creeper(p, [[540, 330], [534, 296], [542, 262], [532, 226], [540, 196]], green, { seed: 955, s: 3, wide: 5, dens: 2.4, where: on });
  // strands that hang from the branches
  for (let x = 0; x < W; x++) for (let y = 20; y < 140; y++) if (on(x, y) && !on(x, y + 1) && hash2(x, y, 956) > 0.7) { const n = 2 + Math.floor(hash2(x, y, 957) ** 2 * 15); for (let j = 1; j <= n; j++) p.set(x + (j > 7 && hash2(x, y, 958) > 0.5 ? 1 : 0), y + j, green[j < n * 0.4 ? 1 : j < n * 0.8 ? 2 : 1]); break; }
  // the owl that lives in the hollow of the left tree
  const o = glow ? ramp("#141632", "#28305c", "#46588a", "#7c98c0") : ramp("#160f22", "#2c2138", "#4a3a56", "#786684");
  p.ellipse(120.5, 212, 5, 8, (x, y) => (y > 217 ? null : shade(o, 0.42 - (x - 120) * 0.05 + (hash2(x, y, 5) - 0.5) * 0.5, x, y, 0.3))).ellipse(118.5, 206, 2.6, 2.8, o[3]).ellipse(122.5, 206, 2.6, 2.8, o[2]).set(116, 201, o[2]).set(117, 202, o[2]).set(124, 201, o[1]).set(123, 202, o[1]).set(120, 208, hex("#c89a4c")).set(120, 209, hex("#8a6430"));
}

function wood(glow: boolean): Px {
  const p = new Px(W, H), r = rng(3);
  const sky = glow ? ramp("#0d0a20", "#181336", "#271f55", "#3a2f7c", "#524aa4", "#7672c8") : ramp("#0f081c", "#1d102f", "#331a4c", "#50296f", "#743f95", "#a166bd");
  p.rect(0, 0, W, H, (x, y) => {
    const d = Math.hypot((x - FX) / 210, (y - 176) / 190), n = fbm(x / 54, y / 40, 5, 11);
    return shade(sky, clamp(1.02 - d * 0.86 + (n - 0.5) * 1.15 - 0.24 * smooth(250, 360, y)), x, y, 0.7);
  });
  thicket(p, glow);
  // trunks lost in the mist, then nearer ones
  const veil: [number, number, RGB[]][] = [[0.2, 9, glow ? ramp("#2a2560", "#352f74", "#413c88") : ramp("#37204f", "#442861", "#533372")], [0.6, 15, glow ? ramp("#17163c", "#201e4e", "#2c2a64") : ramp("#201331", "#2b1a40", "#382352")]];
  for (const [k, w, t] of veil)
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.2 + r() * 0.6) * (W / 9), wd = w * r.range(0.6, 1.3), lean = r.range(-16, 16);
      if (Math.abs(x - FX) < 74 + k * 40) continue;
      trunk(p, [[x, 340, wd * 1.5], [x + lean * 0.4, 230, wd], [x + lean, 100, wd * 0.8], [x + lean * 1.6, -10, wd * 0.6]], t, { seed: i + 20 * w, mid: 0.5 });
      for (let j = 0; j < 3; j++) { const y = r.range(30, 190), s = r.sign(); trunk(p, [[x + lean * 0.7, y, wd * 0.36], [x + s * 26, y - 22, wd * 0.22], [x + s * 50, y - r.range(26, 56), 1.5]], t, { seed: j + i * 5, mid: 0.5 }); }
      leaves(p, [[x + lean, r.range(10, 70), 34], [x + 26, r.range(0, 90), 26]], t, { seed: i * 7 + w, s: 3, gap: 0.3, dens: 0.6 });
    }
  shafts(p, glow);
  p.map((c, x, y) => { const m = smooth(230, 330, y) * 0.55 * (0.6 + 0.8 * vnoise(x / 40, y / 12, 6)); const q = Math.floor(m * 5 + ((x + y) & 1) * 0.5) / 5; return mix(c, glow ? hex("#3a3a86") : hex("#4a2c62"), q); });
  field(p, { top: (x) => 306 + (fbm(x / 40, 1, 3, 9) - 0.5) * 12, bottom: H, tones: glow ? ramp("#0a0b1c", "#10162e", "#182846", "#264a6c", "#3f7a9a") : ramp("#0b0815", "#130e22", "#1e1833", "#2e2749", "#453c66"), seed: 8, far: 4, near: 15, lit: (x, y) => 0.3 + 0.2 * Math.exp(-(((x - FX) / 120) ** 2)) + (glow ? 0.55 * near(x, y) : 0) });
  floor(p, glow);

  // two great trees frame the picture
  const T = new Px(W, H), skin = glow ? ramp("#0a0818", "#14122b", "#211f44", "#333a68", "#4d6296", "#79a4cf") : ramp("#0c0814", "#171022", "#261b36", "#3b2d50", "#574670", "#7d6a98");
  const tree = (s: 1 | -1, x: number, seed: number) => {
    const X = (d: number) => x + d * s, o = { seed, lx: -0.9 * -s, ly: -0.45 };
    trunk(T, [[X(-6), 60, 13], [X(34), 34, 9], [X(66), 40, 5], [X(94), 28, 2]], skin, { ...o, seed: seed + 1 });
    trunk(T, [[X(2), 130, 14], [X(38), 104, 9], [X(62), 98, 6], [X(84), 80, 3], [X(98), 82, 1.5]], skin, { ...o, seed: seed + 2 });
    trunk(T, [[X(-14), -8, 40], [X(-8), 80, 44], [X(-4), 170, 48], [X(-2), 250, 54], [X(-4), 312, 74]], skin, o);
    for (const [a, b, c] of [[34, 338, 20], [58, 334, 14], [12, 348, 22], [-34, 346, 22]]) trunk(T, [[X(a * 0.35), 286, 24], [X(a * 0.8), 318, c * 0.8], [X(a * 1.25), b, 5]], skin, { ...o, seed: seed + a });
    // hollow
    T.ellipse(X(2), 206, 7, 13, skin[0]); T.ellipse(X(3), 208, 5, 10, [5, 3, 10]);
  };
  tree(1, 118, 40); tree(-1, 528, 60);
  bark(T, glow);
  p.blit(T, 0, 0);
  web(p, 158, 119, [[143, 104], [152, 101], [166, 104], [176, 108], [172, 124], [160, 134], [147, 130], [143, 104]], hex(glow ? "#b8dcff" : "#a88cc4"), 0.34);
  runestone(p, glow);
  if (glow) p.map((c, x, y) => { const l = near(x, y) * (y > 180 ? 1 : 0.6); const q = Math.floor(l * 6 + hash2(x >> 1, y >> 1, 4) * 0.7) / 6; const v = (c[0] + c[1] + c[2]) / 300; return [c[0] + 8 * q * v, c[1] + 40 * q * v, c[2] + 66 * q * v]; });

  // the stone she stands on
  const f = new Ink(W, H, FX, FY), ROCK: Stuff = { tones: glow ? ramp("#14142c", "#24284c", "#3a4a78", "#5f82b0", "#92c0dc", "#d2f2f4") : ramp("#191428", "#2f2644", "#4d4164", "#776a8c", "#a99cb6", "#dcd2de"), mid: 0.44, gain: 0.8, grit: 0.12, facet: 17, line: hex("#0a0714") };
  f.light = { x: -0.35, y: -0.85, z: 0.35 };
  f.piece([[-104, 26, 1], [-88, 8], [-58, 0], [-10, -5], [40, -3], [80, 4], [100, 18], [112, 36, 1], [70, 56], [-60, 58]], ROCK, { round: 14 });
  p.blit(f.p, 0, 0);
  BEDS.forEach(([x, y, s], i) => bed(p, x, y, s, 30 + i, glow));
  const w = warrior(glow);
  // her shadow on the stone
  for (let y = FY - 6; y < FY + 16; y++) for (let x = FX - 86; x < FX + 96; x++) { const d = Math.hypot((x - FX - 6) / 84, (y - FY - 3) / 11); if (d < 1) p.set(x, y, mix(p.get(x, y), [10, 7, 20], 0.6 * (1 - d ** 3))); }
  p.blit(w.p, FX - 95, FY - 214);
  const g = glow ? ramp("#0a0b1c", "#14203c", "#224468", "#3f7a9a") : ramp("#0b0815", "#171128", "#282040", "#40375f");
  for (let i = 0; i < 260; i++) { const x = FX + r.range(-120, 120), y = FY + r.range(26, 46) - Math.abs(x - FX) * 0.06; blade(p, x, y, r.range(6, 17), r.range(-4, 5), g, r.range(0.2, 0.9)); }

  // more of the same floor under the picture
  const q = new Px(W, LOW).blit(p, 0, 0), s = rng(960), leaf = glow ? ramp("#0b0f24", "#142640", "#214664", "#3b7690") : ramp("#0b0716", "#17112a", "#261e40", "#3d325c");
  field(q, { top: () => H, bottom: LOW, tones: glow ? ramp("#0a0b1c", "#10162e", "#182846", "#264a6c", "#3f7a9a") : ramp("#0b0815", "#130e22", "#1e1833", "#2e2749", "#453c66"), seed: 961, far: 15, near: 15, lit: (x, y) => 0.36 + (glow ? 0.4 * near(x, y - 30) : 0) });
  for (let i = 0; i < 9; i++) pebble(q, s.range(20, 620), H + s.range(-2, 22), s.range(6, 13), s.range(4, 7), glow ? ramp("#14142c", "#26305a", "#466a94", "#86b8d4") : ramp("#171226", "#2b2340", "#4a3f60", "#756a88"), i + 40);
  for (let i = 0; i < 12; i++) fern(q, s, s.range(0, W), H + s.range(4, 30), s.range(18, 27), leaf, 7);
  LOWER.forEach(([x, y, k], i) => bed(q, x, y, k, 50 + i, glow));
  for (let i = 0; i < 420; i++) blade(q, s() * W, H + s.range(6, 40), s.range(8, 20), s.range(-5, 6), g, s.range(0.2, 0.9));
  return q;
}

function front(glow: boolean) {
  const p = new Px(W, 60 + LOW - H), r = rng(90), t = glow ? ramp("#050510", "#0a0f20", "#122038", "#1d3a58") : ramp("#06040d", "#0c0916", "#151023", "#211a34");
  for (let n = 0; n < 900; n++) { const x = r() * W; blade(p, x, 59, r.range(8, 40) * (0.4 + Math.abs(x - FX) / 260), r.range(-9, 9), t, r.range(0.2, 0.9)); }
  for (let y = 70; y < p.h + 8; y++) for (let n = 0; n < 30; n++) blade(p, r() * W, y, r.range(9, 26), r.range(-9, 9), t, r.range(0.2, 0.9));
  return p;
}
/** Dark branches with leaves that hang into the picture. */
function above() {
  const p = new Px(W, 130), t = ramp("#07050e", "#0f0a1a", "#1a1229", "#2a1f3f");
  trunk(p, [[0, 14, 12], [80, 24, 8], [150, 18, 5], [214, 34, 2]], t, { seed: 5 });
  trunk(p, [[640, 4, 13], [560, 26, 8], [486, 24, 5], [430, 40, 2]], t, { seed: 6 });
  leaves(p, [[20, 20, 34], [66, 40, 28], [112, 26, 26], [150, 44, 20], [186, 34, 17], [214, 44, 10], [620, 16, 36], [574, 40, 30], [526, 30, 26], [488, 44, 20], [452, 36, 15], [430, 48, 9]], t, { seed: 8, s: 4, gap: 0.28 });
  return p;
}

export async function compose() {
  const a = new SceneArt("dark-fantasy/violet-wood", W, LOW, 270);
  a.add("wood-dim", wood(false)).add("wood-glow", wood(true));
  a.add("near-dim", front(false), { y: H - 60 }).add("near-glow", front(true), { y: H - 60 }).add("above", above());
  a.add("mist", mistBank(512, 70, [150, 130, 220], 4), { trim: false }).add("spark", spark(), { trim: false });
  // the time left, in cold light on the stone beside her
  addCutFigures(a, COLD, { outline: hex("#26308a") });
  a.add("timeGlow", haze([70, 130, 255], 0.5, 22, 4, 7), { trim: false }).add("mark", moons(), { trim: false });
  a.frames("rune", RUNES.map((_, i) => lit(i)));
  a.add("eyes", new Px(8, 2).rect(1, 0, 2, 2, hex("#ffd45a")).rect(5, 0, 2, 2, hex("#ffd45a")).set(2, 1, hex("#1a0c10")).set(5, 1, hex("#1a0c10")), { trim: false });
  return a;
}
