import * as A from "../lib/actors";
import { SceneArt, addDigits } from "../lib/atlas";
import { puffs, spark } from "../lib/bits";
import { clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { text } from "../lib/font";
import { Mason } from "../lib/gothic";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { type Pt, Px, glow } from "../lib/px";
import { type Light, Relief } from "../lib/relief";
import type { Quality } from "../lib/rt";
import { cloudBank, moon, skyGradient } from "../lib/sky";
import { spline } from "../../src/engine/effects";
import { aurora, runeDigits, runeSigns, snowFir, snowfall } from "../lib/winter";

/** A ruined chapel on a hill in the snow. The time glows in runes on a standing stone. */
export const W = 800;
export const H = 520;
const CX = 393;
const BASE = 247;
const STONE = { x: 446, top: 250, foot: 390, w: 146 };

const WARM = hex("#ffb24e");
/** Way up to the door: x, y and size of the walker there. The runtime uses the same points. */
export const PATH = [[206, 404, 1], [262, 392, 0.96], [318, 374, 0.88], [334, 350, 0.8], [300, 330, 0.72], [256, 314, 0.66], [262, 296, 0.6], [310, 282, 0.55], [356, 270, 0.5], [388, 256, 0.45], [393, 246, 0.42]] as const;
const TRACK = spline(PATH, 3);
const onPath = (x: number, y: number) => {
  let best = 9;
  for (const [a, b, s] of TRACK) { const d = Math.hypot((x - a) / (11 * s), (y - b) / (4.2 * s)); if (d < best) best = d; }
  return best + (fbm(x / 4, y / 2, 2, 41) - 0.5) * 0.9;
};

const crest = (x: number) => 247 + 92 * smooth(330, 70, x) ** 1.5 + 88 * smooth(470, 760, x) ** 1.4 + (fbm(x / 34, 2, 3, 6) - 0.5) * 8 * smooth(0, 60, Math.abs(x - 400) - 60);
const snowTone = ramp("#b4c8e6", "#c6d6ee", "#d8e4f4", "#e8f0fa");

/** Snow looks up and a little towards us, whatever the bumps say. */
function lay(R: Relief, inside: (x: number, y: number) => boolean, from: number) {
  for (let y = from; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!R.a[i] || !inside(x, y)) continue;
      const j = i * 3;
      const l = Math.hypot(R.nrm[j] * 0.7, -0.8 + R.nrm[j + 1] * 0.4, 0.62);
      R.nrm[j] = (R.nrm[j] * 0.7) / l;
      R.nrm[j + 1] = (-0.8 + R.nrm[j + 1] * 0.4) / l;
      R.nrm[j + 2] = 0.62 / l;
    }
}

function chapel(R: Relief) {
  const m = new Mason(R, ramp("#3a4458", "#465168", "#546078", "#64718a"), 9);
  const lit = { lit: WARM, group: "win", strength: 0.95 } as const;
  // nave: half of the roof has fallen in
  const x0 = 414;
  const x1 = 486;
  m.block(x0, x1, 198, BASE + 2, 8);
  for (const x of [428, 449, 470]) { m.arch(x, 206, 238, 12, 9, { orders: 1, glass: lit }); m.block(x + 8, x + 13, 210, BASE + 2, 14, { bevel: 1 }); }
  const roof = R.newId();
  for (let y = 166; y < 199; y++)
    for (let x = 408; x < 488; x++) {
      const v = (y - 166) / 33;
      const right = 446 + (fbm(y / 5, 3, 3, 4) - 0.5) * 22 + v * 10;
      if (x < right) R.dot(x, y, 0.1, -0.7, 0.7, 12 + v * 8, { c: (a, b) => mul(hex("#3c4256"), (b + (Math.floor(a / 4) % 2) * 2) % 5 === 0 ? 0.6 : 0.9 + hash2(a, b, 3) * 0.25) }, roof);
    }
  for (let k = 0; k < 5; k++) R.tube([[452 + k * 8, 198, 1.2], [446 + k * 8, 170 + k * 3, 1]], { c: hex("#3a2e30"), z: 16 });
  R.tube([[440, 167, 1.3], [484, 172, 1]], { c: hex("#3a2e30"), z: 17 });
  // broken end wall
  for (let x = 474; x < 488; x++) for (let y = 196; y < 200 + fbm(x / 3, 7, 3, 2) * 26 * smooth(472, 487, x); y++) m.punch(x, y);

  // west front: gable, window and the door
  m.block(CX - 27, CX + 27, 190, BASE + 2, 24);
  m.gable(CX, 191, 60, 50, 24);
  m.arch(CX, 158, 194, 17, 25, { orders: 1, lights: 2, glass: lit });
  m.ledge(CX - 28, CX + 28, 200, 25, 4);
  m.arch(CX, 208, BASE + 1, 25, 26, { orders: 2, step: 2, fill: (x, y, _d, z) => R.dot(x, y, 0, 0, 1, z, { c: (a, b) => mul(hex("#4a3024"), a === CX || a === CX - 1 ? 0.35 : (a - CX) % 4 === 0 ? 0.6 : b % 12 < 2 ? 1.5 : 1) }, 0) });
  for (const s of [-1, 1]) { m.block(CX + s * 28 - 4, CX + s * 28 + 4, 196, BASE + 3, 28); m.pinnacle(CX + s * 28, 197, 7, 26, 28); }

  // bell tower
  const tx = 351;
  m.block(tx - 15, tx + 15, 134, BASE + 3, 30);
  m.ledge(tx - 17, tx + 17, 168, 31, 4).ledge(tx - 17, tx + 17, 132, 31, 4);
  m.arch(tx, 140, 168, 16, 31, { orders: 1, glass: "hole" });
  m.arch(tx, 180, 206, 9, 31, { orders: 1, glass: lit });
  m.arch(tx, 216, 236, 7, 31, { orders: 0, glass: {} });
  for (const s of [-1, 1]) m.block(tx + s * 14 - 3, tx + s * 14 + 3, 172, BASE + 4, 34, { bevel: 1 });
  m.spire(tx, 132, 32, 44, 31, { crockets: 6, finial: 6 });
}

function graves(R: Relief) {
  const c = (x: number, y: number) => mul(hex("#56627a"), 0.8 + fbm(x / 4, y / 5, 3, 3) * 0.5);
  const slab = (x: number, y: number, w: number, h: number, lean: number, z: number) => {
    const id = R.newId();
    for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) { const t = j / h; if (t < 0.3 && Math.hypot(i / w, (0.3 - t) / 0.3) > 1) continue; R.dot(x + i + lean * (1 - t) * h, y - h + j, i === w ? 0.8 : i === -w ? -0.8 : 0, -0.05, 0.9, z, { c }, id); }
  };
  const cross = (x: number, y: number, h: number, z: number) => { R.tube([[x, y, h * 0.09], [x + 1, y - h, h * 0.08]], { c, z }); R.tube([[x - h * 0.27, y - h * 0.68, h * 0.075], [x + h * 0.3, y - h * 0.7, h * 0.075]], { c, z }); };
  slab(300, 262, 4, 11, 0.12, 60);
  slab(318, 258, 3, 9, -0.1, 58);
  cross(286, 268, 17, 62);
  slab(500, 262, 4, 11, -0.14, 60);
  cross(520, 268, 19, 64);
  slab(536, 276, 5, 12, 0.1, 70);
  return { slab, cross };
}

function hill(): Relief {
  const R = new Relief(W, H);
  const z = (y: number) => (y - 246) * 2.2;
  // bare oak behind the chapel, black against the moon
  const wood = { c: (x: number, y: number) => mul(hex("#262a3a"), 0.8 + hash2(x, y) * 0.4), z: -10 };
  const twig = (x: number, y: number, a: number, l: number, w: number, d: number, r: ReturnType<typeof rng>) => {
    const bx = x + Math.cos(a) * l;
    const by = y + Math.sin(a) * l;
    R.tube([[x, y, w], [bx, by, w * 0.68]], wood);
    if (d > 0) for (let k = 0; k < (d > 3 ? 2 : 3); k++) twig(bx, by, a + r.range(-0.75, 0.75), l * r.range(0.62, 0.86), w * 0.66, d - 1, r);
  };
  twig(520, 256, -1.72, 30, 5, 5, rng(15));
  chapel(R);
  R.field(0, 240, W, H - 240, (x, y) => (y < crest(x) ? undefined : z(y) + fbm(x / 44, y / 15, 3, 15) * 13 - (onPath(x, y) < 1 ? 3 + fbm(x / 3, y / 2, 2, 4) * 4 : 0)), {
    c: (x, y) => {
      const d = onPath(x, y);
      const c = snowTone[clamp(Math.floor(fbm(x / 26, y / 9, 3, 19) * 4), 0, 3)];
      return d < 1 ? mul(c, 0.62 + 0.2 * d) : d < 1.3 ? mul(c, 1.06) : c;
    },
    spec: 0.12, gloss: 20,
  });
  lay(R, (x, y) => y > crest(x) + 1, 240);
  graves(R);
  for (const [x, y, h, s] of [[150, 334, 74, 1], [112, 344, 92, 2], [192, 322, 56, 3], [596, 318, 58, 4], [640, 330, 84, 5], [690, 344, 96, 6], [232, 306, 38, 7], [566, 300, 38, 8]] as const) snowFir(R, x, y, h, 40 + s, z(y) + 12);
  snowfall(R, { seed: 5, depth: 2.6, cover: 0.76, top: 70, bottom: 246, skip: (x, y) => x > 344 && x < 358 && y > 138 && y < 168 });
  return R;
}

const bank = (x: number) => 372 - 34 * smooth(230, 60, x) - 40 * smooth(560, 760, x) + 6 * Math.sin(x / 47) + (fbm(x / 28, 5, 3, 8) - 0.5) * 10;
const stoneHalf = (y: number) => { const t = (y - STONE.top) / (STONE.foot - STONE.top); return (STONE.w / 2) * (0.8 + 0.2 * smooth(0, 0.5, t)) * Math.pow(clamp(t * 6), 0.34) + (fbm(y / 11, 3, 3, 12) - 0.5) * 9; };
const stoneShift = (y: number) => (fbm(y / 26, 9, 2, 14) - 0.5) * 8;

function foreground(): Relief {
  const R = new Relief(W, H);
  const z = (y: number) => (y - 340) * 2.4;
  const snow = R.newId();
  // the snow is piled up against the stone
  const ground = (x: number, y: number) => z(y) + fbm(x / 40, y / 14, 3, 25) * 16 + 15 * Math.exp(-(((x - STONE.x) / 78) ** 2) - ((y - 394) / 10) ** 2);
  const cover = { c: (x: number, y: number) => snowTone[clamp(Math.floor(fbm(x / 30, y / 10, 3, 29) * 4), 0, 3)], spec: 0.14, gloss: 22, id: snow };
  R.field(0, 320, W, H - 320, (x, y) => (y < bank(x) ? undefined : ground(x, y)), cover);
  lay(R, (x, y) => y > bank(x) + 1, 320);
  for (const [x, y, h, s] of [[70, 372, 214, 1], [742, 366, 232, 2], [20, 380, 170, 3], [796, 384, 190, 4]] as const) snowFir(R, x, y, h, 60 + s, z(y) + 8);
  // gravestones and an iron fence half buried
  const iron = { c: hex("#222a3a"), spec: 0.5, gloss: 10 };
  for (let x = 566; x < 700; x += 11) R.tube([[x, 380 - (x - 566) * 0.09, 1.1], [x + 1, 344 - (x - 566) * 0.09 + (hash2(x, 3) > 0.7 ? 8 : 0), 1]], { ...iron, z: z(372) });
  R.tube([[560, 354, 1.2], [704, 341, 1.2]], { ...iron, z: z(372) + 2 });

  // the standing stone
  const tones = ramp("#38445a", "#435068", "#506078", "#62728a");
  const zs = z(384) - 18;
  R.field(STONE.x - 90, STONE.top - 2, 180, STONE.foot - STONE.top + 12, (x, y) => {
    const hw = stoneHalf(y);
    const u = (x + 0.5 - STONE.x - stoneShift(y)) / hw;
    if (Math.abs(u) > 1 || y < STONE.top + Math.abs(u) ** 3 * 14 + (x > STONE.x + 20 ? (x - STONE.x - 20) * 0.16 : 0)) return undefined;
    const chip = Math.max(0, fbm(x / 9, y / 9, 3, 33) - 0.56) * 26;
    return 30 * Math.pow(1 - Math.abs(u) ** 5, 0.5) + fbm(x / 26, y / 20, 3, 36) * 9 - chip * smooth(0.45, 0.95, Math.abs(u)) + fbm(x / 5, y / 5, 2, 35) * 1.2;
  }, {
    c: (x, y) => {
      const lichen = fbm(x / 7, y / 6, 3, 38) > 0.7;
      return mul(lichen ? hex("#6c7f84") : tones[clamp(Math.floor(fbm(x / 13, y / 15, 4, 31) * 4.6 - 0.3), 0, 3)], 0.88 + hash2(x, y, 4) * 0.22);
    },
    z: zs, spec: 0.16, gloss: 8,
  });
  for (const [x, y, a, b, s] of [[372, 388, 15, 9, 1], [524, 390, 18, 11, 2], [392, 396, 9, 5, 3], [350, 398, 7, 4, 4]] as const) N.rock(R, x, y, a, b, z(y) + 4, ramp("#38445a", "#4a5870", "#5c6c84"), 300 + s);
  snowfall(R, { seed: 25, depth: 4, top: 100, bottom: 398, skip: (x, y, i) => R.id[i] === snow || (x > 384 && x < 508 && y > 262 && y < 382) });
  const foot = (x: number) => 387 - 4 * Math.sin((x - 356) / 19) + (fbm(x / 9, 2, 2, 7) - 0.5) * 7;
  R.field(350, 370, 196, 60, (x, y) => (y < foot(x) ? undefined : ground(x, y)), cover);
  lay(R, (x, y) => x >= 350 && x < 546 && y > foot(x) + 1 && y < 430, 370);
  return R;
}

const MOONLIGHT: Light[] = [
  { color: hex("#c4dcff"), power: 0.98, dir: [0.08, -0.82, -0.3], wrap: 0.06, spec: 0.6, shadow: 0.6 },
  { color: hex("#7fa6e4"), power: 0.36, dir: [-0.66, -0.42, 0.6], wrap: 0.14, shadow: 0.7 },
];
const LIT = { sky: hex("#4f78b8"), ground: hex("#2a3a5c"), ambient: 0.32, exposure: 1.08, ao: 1.1, outline: 0.42, size: 7 };

function pilgrim(size: number, f: number): Px {
  // painted at double size and reduced, so that the small ones keep their shape
  const w = Math.round(24 * size);
  const h = Math.round(32 * size);
  const p = new Px(w, h);
  const k = Math.sin((f / 4) * Math.PI * 2);
  const S = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * size, y * size]);
  const cloak = hex("#7a2234");
  const shadeOf = (x: number) => mul(cloak, x < 7 * size ? 0.5 : x < 11 * size ? 0.82 : 1.12);
  p.poly(S([[7, 10], [13, 9], [16, 16], [17 + k, 30], [3 + k, 30], [5, 17]]), shadeOf);
  p.poly(S([[10, 14], [18, 13], [18, 16], [11, 18]]), mul(cloak, 1.2));
  p.ellipse(11 * size, 7 * size, 4.8 * size, 5.4 * size, shadeOf).poly(S([[5, 7], [8, 1], [12, 3]]), mul(cloak, 0.7));
  p.rect(12.5 * size, 6 * size, Math.max(1, 2.4 * size), Math.max(1, 3.4 * size), hex("#140a14"));
  p.rect(18 * size, 5 * size, 1, 25 * size, hex("#4a3426")).rect(18 * size, 5 * size, Math.max(2, 4 * size), 1, hex("#4a3426"));
  p.rect(20 * size, 6 * size, Math.max(2, 3 * size), Math.max(2, 4 * size), hex("#ffd27a")).put(21 * size, 7.4 * size, hex("#fff6d8"));
  return p.rim(0, -1, (c) => mix(c, hex("#cfe0ff"), 0.4));
}

function raven(turn: number): Px {
  const p = new Px(22, 18);
  const c = hex("#141624");
  p.ellipse(11, 10, 6.4, 4.6, c).poly([[4, 9], [0, 15], [7, 13]], c).ellipse(16, 5.6, 3.6, 3.4, c);
  if (turn) p.poly([[13, 4.4], [8.6, 6.4], [13.4, 7]], hex("#2a2c3c")).set(14, 5, hex("#c9e4ff"));
  else p.poly([[18.6, 4.6], [22, 6.6], [18.6, 7]], hex("#2a2c3c")).set(17, 5, hex("#c9e4ff"));
  p.rect(10, 14, 1, 3, c).rect(13, 14, 1, 3, c);
  return p.rim(0, -1, (q) => mix(q, hex("#a9c4ee"), 0.55));
}

/** Bare branches with snow on them that frame the picture. */
function bough(): Px {
  const R = new Relief(250, 150);
  const r = rng(23);
  const id = R.newId();
  const grow = (x: number, y: number, a: number, l: number, w: number, d: number) => {
    const n = 3;
    let px = x;
    let py = y;
    for (let k = 0; k < n; k++) {
      const b = a + r.range(-0.22, 0.22);
      const nx = px + (Math.cos(b) * l) / n;
      const ny = py + (Math.sin(b) * l) / n;
      const w1 = w * (1 - (k + 1) / n * 0.34);
      R.tube([[px, py, w * (1 - (k / n) * 0.34)], [nx, ny, w1]], { c: hex("#2c2736"), z: 2 + d, id });
      if (d > 0 && k < n - 1) grow(nx, ny, b + r.sign() * r.range(0.45, 0.95), l * r.range(0.42, 0.6), w1 * 0.62, d - 1);
      px = nx;
      py = ny;
    }
    if (d > 0) grow(px, py, a + r.range(-0.4, 0.4), l * 0.66, w * 0.6, d - 1);
  };
  grow(262, 6, Math.PI - 0.24, 88, 6, 4);
  grow(262, 62, Math.PI - 0.1, 58, 4.4, 3);
  snowfall(R, { seed: 9, depth: 2.4 });
  return R.light(MOONLIGHT, LIT).base;
}

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("dark-fantasy/chapel", W, H);
  art.add("sky", skyGradient(W, 330, ramp("#060b1a", "#0a1329", "#0f1e3d", "#162d52", "#214468", "#35607f", "#5a8597", "#8fb0b6"), { curve: 1.05 }), { trim: false });
  const st = new Px(W, 280);
  const r = rng(91);
  for (let i = 0; i < 520; i++) { const x = r.int(0, W - 1); const y = Math.floor(r() ** 1.3 * 278); st.set(x, y, mul(r.pick(ramp("#ffffff", "#cfe0ff", "#a9c8ff")), r.range(0.25, 0.95))); if (r.chance(0.05)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) st.set(x + a, y + b, mul([200, 220, 255], 0.45)); }
  art.add("stars", st);
  art.add("auroraA", aurora(900, 210, 5, hex("#4fffa8"), hex("#6a5cff")), { trim: false }).add("auroraB", aurora(1000, 180, 11, hex("#38e8d0"), hex("#b45cff")), { trim: false });
  const disc = moon(80, ramp("#7893b8", "#98b0cd", "#b7cadf", "#d3e0ed", "#ebf2f8"), { seed: 8 });
  art.add("moon", disc, { x: 404 - 80, y: 162 - 80, trim: false }).add("moonGlow", glow(170, hex("#9fc4f0"), 0.5), { trim: false });
  art.add("wisps", cloudBank(960, 70, ramp("#28466a", "#3c6084", "#5f86a2", "#8fb0c2"), { seed: 17, cover: 0.42, sx: 170, sy: 15, lx: 0, ly: 4 }), { trim: false });
  art.add("peaks", N.mountains(W, 150, { seed: 21, tones: ramp("#223f60", "#2f5072", "#466a8a", "#6c8fab", "#a9c3d6"), mist: hex("#5b8297"), mistAt: 0.34, peak: 0.92, scale: 130, light: 1, profile: (x) => 0.42 + 0.58 * smooth(60, 330, Math.abs(x - 404)) }), { x: 0, y: 184, trim: false });
  art.add("woodsFar", N.treeline(W, 90, { seed: 6, tones: ramp("#4a6c86", "#36566f", "#28455c"), kind: "fir", min: 26, max: 62, step: 5, ground: () => 88 }), { x: 0, y: 246 });
  art.add("mist", cloudBank(960, 76, ramp("#5f8298", "#7d9dae", "#9dbac4", "#c2d6da"), { seed: 23, cover: 0.56, sx: 190, sy: 20, lx: 0, ly: 4, top: 0.4, bottom: 0.35 }), { trim: false });

  const far = hill().light([
    ...MOONLIGHT,
    { group: "win", color: WARM, power: 2.4, at: [448, 224, 44], reach: 24, wrap: 0.2, shadow: 0.5 },
    { group: "win", color: WARM, power: 1.8, at: [CX, 180, 62], reach: 16, wrap: 0.2 },
    { group: "door", color: hex("#ffc060"), power: 7, at: [CX, 240, 66], reach: 26, wrap: 0.25, shadow: 0.4 },
  ], LIT);
  art.add("hill", far.base).add("hill+win", far.groups.win).add("hill+door", far.groups.door);
  const near = foreground().light([
    ...MOONLIGHT,
    { group: "rune", color: hex("#58d8ff"), power: 2.1, at: [STONE.x, 316, 150], reach: 40, wrap: 0.3, spec: 1, shadow: 0.4 },
    { group: "rune", color: hex("#58d8ff"), power: 0.9, at: [STONE.x, 380, 190], reach: 40, wrap: 0.3 },
  ], LIT);
  art.add("fore", near.base).add("fore+rune", near.groups.rune);

  const nave = new Px(25, 40);
  nave.each((x, y) => { const d = Mason.arch(12.5, 17, 17, x + 0.5, y + 0.5)[0]; if (d > 0) nave.set(x, y, mix(hex("#ffa63c"), hex("#fff6d0"), clamp(1.2 - Math.hypot((x - 12) / 9, (y - 22) / 20)))); });
  art.add("nave", nave, { x: CX - 13, y: 208 });
  const ice = ramp("#3fc4ff", "#7fe0ff", "#c4f4ff", "#ffffff");
  const digits = runeDigits(45, 21, 5, ice);
  addDigits(art, digits.cut);
  addDigits(art, digits.halo, "g");
  runeSigns(13, 8, ice).forEach((s, i) => {
    art.add(`sign${i}`, s.cut, { trim: false }).add(`signOff${i}`, s.cut.clone().map((c) => mul(mix(c, hex("#3a4a60"), 0.8), 0.72)), { trim: false }).add(`signGlow${i}`, s.halo, { trim: false });
  });
  [1, 0.82, 0.66, 0.5].forEach((s, i) => art.frames(`pilgrim${i}_`, [0, 1, 2, 3].map((f) => pilgrim(s, f))));
  art.add("lamp", glow(24, hex("#ffb85c"), 0.8), { trim: false });
  art.frames("cat", Array.from({ length: 8 }, (_, f) => A.sittingCat(hex("#10121e"), hex("#a9c8f4"), f)));
  art.frames("raven", [raven(0), raven(1)]);
  const bell = (a: number) => { const p = new Px(14, 16); const c = Math.cos(a); const s = Math.sin(a); const at = (x: number, y: number): Pt => [7 + x * c - y * s, 1 + x * s + y * c]; return p.poly([at(-1.5, 1), at(1.5, 1), at(3, 7), at(5, 11), at(-5, 11), at(-3, 7)], (x) => (x < 6 ? hex("#5a4230") : x < 9 ? hex("#b8864c") : hex("#7a5a38"))).ellipse(...at(-a * 5, 13), 1.2, 1.2, hex("#2c2226")); };
  art.frames("bell", [-0.4, -0.2, 0, 0.2, 0.4].map(bell));
  art.add("bough", bough(), { x: 570, y: 20, trim: false });
  art.add("spark", spark(), { trim: false });
  art.frames("puff", puffs(hex("#b9cfe0")));
  const put = (n: string, s: string) => { const p = new Px(60, 12); text(p, "s10", s, 31, 2, hex("#0c1420"), { align: "center", gap: 3 }); text(p, "s10", s, 30, 1, hex("#a8ecff"), { align: "center", gap: 3 }); art.add(n, p, { trim: false }); };
  put("phaseFocus", "FOCUS");
  put("phaseShort", "BREAK");
  put("phaseLong", "REST");
  return art;
}
