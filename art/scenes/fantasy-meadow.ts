import { SceneArt, addDigits } from "../lib/atlas";
import { spark } from "../lib/bits";
import { type RGB, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { Outline } from "../lib/outline-font";
import { text } from "../lib/font";
import { type Pt, Px, glow } from "../lib/px";
import { type Light, type Part, Relief, type V3 } from "../lib/relief";
import type { Quality } from "../lib/rt";
import { cloudBank, moon, skyGradient } from "../lib/sky";

/** A meadow full of flowers at dusk. A knight lies in the grass and the fireflies write the time. */
export const W = 800;
export const H = 520;
const ZK = 2.3;
const edge = (x: number) => 338 + 9 * Math.sin(x / 110 + 1) - 16 * smooth(520, 800, x) - 10 * smooth(240, 0, x) + (fbm(x / 28, 3, 3, 5) - 0.5) * 7;
const groundZ = (y: number) => (y - 340) * ZK;
const STEEL = hex("#8a94aa");
const DARK = hex("#4c556c");
const GOLD = hex("#dca850");
const RED = ramp("#6e1622", "#94222e", "#b83438");
export const SWORD = { x: 300, y: 432 };

/** The knight on their back in the flowers, one knee up, an arm under the head and the helmet beside them. */
function knight(R: Relief, ox: number, oy: number, up: number) {
  const z = groundZ(oy) + 10;
  const m = { spec: 1.2, gloss: 18 };
  const worn = (c: RGB) => (x: number, y: number) => mul(c, 0.86 + fbm(x / 5, y / 4, 3, 44) * 0.3);
  const plates = (c: RGB, n: number, trim?: RGB) => (x: number, y: number, u: number) => { const k = ((u % n) + n) % n; return k < 1.2 ? mul(c, 0.3) : trim && k < 3 ? trim : worn(k < 3 ? mul(c, 1.3) : c)(x, y); };
  const T = (p: [number, number, number][], q: Omit<Part, "z"> & { z: number; flat?: number }, lift = 0) => R.tube(p.map(([x, y, r]): V3 => [ox + x, oy + y - lift, r]), { ...q, z: z + q.z });
  const E = (x: number, y: number, a: number, b: number, q: Part & { z: number; rot?: number; rz?: number }, lift = 0) => R.ellipsoid(ox + x, oy + y - lift, a, b, { ...q, z: z + q.z });
  // cloak spread on the grass
  const fold = (x: number, y: number) => Math.sin((x * 0.6 + y) / 4 + fbm(x / 24, y / 20, 2, 9) * 6) * 3;
  R.poly([[-70, -4], [-40, -20], [20, -24], [66, -12], [84, 8], [60, 18], [10, 16], [-50, 17], [-84, 10]].map(([x, y]) => [ox + x, oy + y] as [number, number]), { c: (x, y) => RED[clamp(Math.floor(1.5 + fold(x, y) * 0.4), 0, 2)], bump: fold, z: z - 12, n: [0, -0.8, 0.6] });
  // far leg flat, near knee up
  T([[-12, -8, 11], [-44, -7, 9.4], [-76, -5, 7.4]], { c: plates(DARK, 14), z: 0, ...m });
  T([[-76, -7, 7], [-86, -12, 6], [-90, -19, 4]], { c: plates(STEEL, 5), z: 1, ...m });
  T([[-8, -6, 12], [-26, -28, 10.6], [-40, -46, 9]], { c: plates(STEEL, 16), z: 12, ...m });
  T([[-42, -45, 8.4], [-54, -22, 7.8], [-62, 0, 6.4]], { c: plates(STEEL, 90), z: 13, ...m });
  T([[-48, -42, 1], [-60, -20, 1], [-67, -2, 1]], { c: mul(STEEL, 1.5), z: 23, ...m });
  E(-41, -47, 10, 9.6, { c: worn(STEEL), z: 16, ...m });
  T([[-50, -44, 1], [-42, -40, 1], [-33, -44, 1]], { c: GOLD, z: 27, ...m });
  T([[-60, 2, 6.4], [-72, 5, 5.6], [-84, 6, 3.4]], { c: plates(STEEL, 5.5), z: 14, ...m });
  // skirt, chest, folded arm
  E(2, -8, 17, 12, { c: (x, y) => ((x + (y >> 1)) % 3 === 0 ? hex("#262a36") : hex("#5a6074")), z: 4, spec: 0.5, gloss: 8 });
  for (const d of [-8, 4]) E(d, -8, 9, 11, { c: plates(STEEL, 6, GOLD), z: 10, rot: 1.4, rz: 6, ...m });
  T([[12, -11, 14], [34, -14, 17.5], [52, -14, 15]], { c: plates(STEEL, 90), z: 6, flat: 0.9, ...m }, up);
  T([[20, -26, 1.2], [36, -31.5, 1.2], [52, -28, 1.2]], { c: mul(STEEL, 1.5), z: 20, ...m }, up);
  T([[18, -4, 1.7], [20, -14, 1.7], [18, -24, 1.7]], { c: GOLD, z: 22, ...m }, up);
  T([[54, -10, 9], [40, -2, 8], [28, -4, 7.4]], { c: plates(STEEL, 12), z: 18, ...m }, up * 0.6);
  T([[28, -6, 7], [22, -16, 6], [28, -23, 5]], { c: plates(STEEL, 16, GOLD), z: 24, ...m }, up);
  for (let k = 0; k < 4; k++) T([[29 + k * 2.2, -25, 2], [34 + k * 2, -28, 1.8], [37 + k * 1.6, -26, 1.4]], { c: plates(DARK, 4), z: 27 + k, ...m }, up);
  for (let k = 2; k >= 0; k--) E(56 - k * 4, -14 + k * 1.4, 9, 12 - k, { c: plates(k ? STEEL : mul(STEEL, 1.1), 90), z: 18 - k * 2, rot: 0.3, ...m }, up);
  T([[50, -25, 1], [60, -23, 1], [65, -14, 1], [62, -4, 1]], { c: GOLD, z: 28, ...m }, up);
  // arm under the head
  T([[58, -18, 7], [78, -30, 6.4], [92, -20, 6]], { c: plates(DARK, 9), z: 0, ...m });
  // head: long hair in the grass, face to the sky
  const hair = (x: number, y: number) => mul(hex("#c89048"), 0.72 + hash2(x >> 1, y >> 2, 3) * 0.5);
  for (let k = 0; k < 9; k++) T([[76, -20 + k, 4], [90 + k, -16 + k * 2.2, 4], [102 + (k % 4) * 4, -8 + k * 2, 1.4]], { c: hair, z: 6 + k, spec: 0.3, gloss: 8 });
  T([[64, -14, 6], [72, -16, 6]], { c: hex("#d8a084"), z: 8 });
  E(80, -21, 11, 10, { c: hex("#ecbc9c"), z: 12, rz: 8 });
  E(77, -31.4, 2.6, 2.4, { c: hex("#ecbc9c"), z: 14, rz: 2 });
  T([[84, -31, 3.4], [92, -27, 5], [93, -17, 5], [88, -10, 4]], { c: hair, z: 16, spec: 0.3, gloss: 8 });
  T([[80.5, -28, 0.7], [82, -25.4, 0.7]], { c: hex("#4a2c24"), z: 24 });
  T([[74.5, -27, 0.6], [74.5, -25, 0.6]], { c: hex("#a8544c"), z: 24 });
  // a stalk of grass between the teeth
  T([[74, -29, 0.5], [70, -42, 0.5], [64, -50, 0.5]], { c: hex("#b8d870"), z: 26 });
  T([[64, -50, 1.4], [61, -54, 1.2]], { c: hex("#f0d878"), z: 26 });
  // helmet with its plume
  for (let k = 0; k < 9; k++) T([[134, -26, 1.6], [146 + k, -32 + k * 1.4, 2], [156 + k * 0.6, -18 + k * 2, 1.4]], { c: mul(RED[(k * 2) % 3], 0.9 + (k % 3) * 0.12), z: 8 + k * 0.4 });
  E(126, -10, 14, 15, { c: worn(STEEL), z: 12, rot: -0.2, ...m });
  T([[116, -4, 9], [110, -3, 6.5], [106, -2, 4]], { c: worn(STEEL), z: 16, ...m });
  T([[107, -8, 1], [116, -11, 1.3], [128, -12, 1.2]], { c: hex("#06070c"), z: 28 });
  T([[107, -10.4, 0.7], [116, -14, 0.9], [130, -15, 0.9]], { c: GOLD, z: 27, ...m });
}

function sword(R: Relief) {
  const { x, y } = SWORD;
  const z = groundZ(y) + 4;
  const s = { spec: 1, gloss: 20 };
  R.poly([[x - 5, y - 86], [x + 1, y - 86], [x + 1, y + 2], [x - 2, y + 2]], { c: (_a, b) => mul(hex("#8c98b0"), 0.9 + (b % 7 ? 0 : 0.12)), z: z + 2, n: [-0.75, -0.25, 0.6], spec: 0.4, gloss: 8 });
  R.poly([[x + 1, y - 86], [x + 6, y - 86], [x + 3, y + 2], [x + 1, y + 2]], { c: hex("#5a6580"), z: z + 2, n: [0.7, -0.2, 0.68], spec: 0.4, gloss: 8 });
  R.tube([[x - 20, y - 84, 1.6], [x, y - 88, 3], [x + 21, y - 84, 1.6]], { c: GOLD, z: z + 6, ...s });
  R.tube([[x, y - 89, 2.4], [x, y - 110, 2.2]], { c: (_a, _b, u) => (Math.floor(u) % 3 ? hex("#5e3830") : hex("#341e1a")), z: z + 5 });
  R.ellipsoid(x, y - 114, 4.4, 4.4, { c: GOLD, z: z + 6, ...s });
  // a red scarf tied to the hilt
  const cloth = (a: number, b: number) => RED[(a + b) % 5 < 2 ? 1 : 2];
  R.tube([[x + 2, y - 90, 2], [x + 16, y - 82, 3], [x + 26, y - 72, 3.6], [x + 38, y - 70, 1.6]], { c: cloth, z: z + 9 });
  R.tube([[x + 2, y - 90, 2], [x + 12, y - 74, 3], [x + 18, y - 60, 2.6], [x + 28, y - 52, 1.2]], { c: cloth, z: z + 8 });
}

function flowers(R: Relief, seed: number, n: number, colors: RGB[], keep: (x: number, y: number) => boolean, clump = 0.4) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = 342 + Math.pow(r(), 0.72) * 178;
    const x = r.range(0, W);
    if (y < edge(x) + 2 || !keep(x, y) || fbm(x / 58, y / 24, 2, seed) < clump) continue;
    const near = (y - 336) / 180;
    const c = r.pick(colors);
    const z = groundZ(y) + 4;
    const tall = 3 + near * 17;
    const id = R.newId();
    for (let k = 0; k < tall; k++) R.dot(x + Math.sin(k / 6 + i) * near, y - k, 0, -0.5, 0.8, z, { c: hex("#4f8240") }, id);
    const s = near < 0.14 ? 0.8 : near < 0.3 ? 1.6 : near < 0.52 ? 2.6 : 3.8;
    const bell = i % 3 === 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy * (bell ? 0.8 : 1.25));
      if (d > s * (0.84 + (bell ? 0 : 0.24) * Math.cos(a * 5 + i))) continue;
      R.dot(x + dx, y - tall + dy, (dx / 5), (dy / 5) - 0.4, 0.8, z + 1, { c: d < s * 0.34 ? hex("#ffe08a") : mul(c, 1.08 - dy * 0.06), emit: 0.07 }, id);
    }
  }
}

function meadow(up: number): Relief {
  const R = new Relief(W, H);
  const green = ramp("#3a6a40", "#457a44", "#568a48", "#6c9c50", "#86ac5a");
  R.field(0, 300, W, H - 300, (x, y) => (y < edge(x) ? undefined : groundZ(y) + fbm(x / 46, y / 16, 3, 15) * 10), { c: (x, y) => mul(green[Math.floor(fbm(x / 30, y / 12, 3, 19) * 3)], 0.9) });
  for (let y = 300; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    if (!R.a[y * W + x]) continue;
    const l = Math.hypot(R.nrm[i] * 0.6, -0.8, 0.62);
    R.nrm[i] = (R.nrm[i] * 0.6) / l; R.nrm[i + 1] = -0.8 / l; R.nrm[i + 2] = 0.62 / l;
  }
  const bed = (x: number, y: number) => ((x - 456) / 146) ** 2 + ((y - 428) / 22) ** 2 < 1 || (x > 344 && x < 604 && y > 398 && y < 440) || (Math.abs(x - SWORD.x) < 26 && y > 398 && y < 430);
  const grass = (a: number, b: number, s: number, h0: number, h1: number) => N.blades(R, { x0: 0, x1: W, top: (x) => Math.max(edge(x), a), bottom: b, z: groundZ, colors: green, seed: s, density: 1.25, h0, h1, skip: bed });
  const clear = (x: number, y: number) => !bed(x, y);
  // short grass under the knight as well, then the taller one around
  N.blades(R, { x0: 0, x1: W, top: (x) => Math.max(edge(x), 300), bottom: 448, z: groundZ, colors: green, seed: 31, density: 1.25, h0: 3, h1: 8 });
  for (const [x, y, a, b, s] of [[96, 396, 26, 15, 1], [130, 404, 15, 9, 2], [650, 382, 20, 11, 4], [676, 388, 12, 7, 5]] as const) N.rock(R, x, y, a, b, groundZ(y), ramp("#6a7080", "#7a8090", "#8a8e9c"), 300 + s, hex("#5a8a48"));
  sword(R);
  knight(R, 440, 432, up);
  grass(400, 450, 32, 6, 13);
  flowers(R, 51, 1300, ramp("#ff7a4a", "#ff9a52", "#f45a48"), clear);
  flowers(R, 57, 1000, ramp("#8a9cff", "#a8b4ff", "#7a7af0"), clear);
  flowers(R, 63, 520, ramp("#fff4e8", "#ffe4f0"), clear);
  flowers(R, 69, 620, ramp("#e87ad0", "#c86ae0", "#ff9ad8"), clear);
  grass(452, 520, 33, 9, 19);
  flowers(R, 71, 260, ramp("#ff7a4a", "#ffb052", "#fff4e8", "#a8b4ff", "#e87ad0"), (x, y) => y > 462 && clear(x, y), 0.36);
  return R;
}

const LIGHTS: Light[] = [
  { color: hex("#ffb46a"), power: 1.7, dir: [0.62, -0.46, -0.3], wrap: 0.16, spec: 0.7 },
  { color: hex("#ff9a78"), power: 0.55, dir: [0.7, -0.45, 0.5], wrap: 0.3, spec: 0.7, shadow: 0.6 },
  { color: hex("#8a8cf0"), power: 0.4, dir: [-0.5, -0.7, 0.5], wrap: 0.3, spec: 0.5, shadow: 0.4 },
];
const LIT = { sky: hex("#a08ad8"), ground: hex("#4a3a5e"), ambient: 0.74, exposure: 1.16, ao: 1.0, outline: 0.42 };

function castle(): Px {
  const p = new Px(230, 180);
  const t = ramp("#4a3a72", "#5a4680", "#74588c", "#b8788c", "#ffb884");
  const wall = (x: number, y: number, w: number, h: number) => { for (let i = 0; i < w; i++) for (let k = y + (Math.floor(i / 3) % 2 ? 0 : -3); k < y + h; k++) p.set(x + i, k, i > w - 3 ? t[4] : i > w * 0.68 ? t[3] : hash2(Math.floor((x + i + (k >> 2) * 3) / 6), k >> 2, 3) > 0.8 ? t[2] : i < 2 ? t[0] : t[1]); };
  const spire = (x: number, y: number, w: number, h: number) => { p.poly([[x - 3, y], [x + w / 2, y - h], [x + w + 3, y]], (a, k) => mul(a > x + w * 0.62 ? hex("#d87a7a") : hex("#4a3468"), k % 4 ? 1 : 0.84)); p.rect(x + w / 2 - 0.5, y - h - 7, 1, 8, t[3]).poly([[x + w / 2 + 1, y - h - 7], [x + w / 2 + 9, y - h - 5], [x + w / 2 + 1, y - h - 2]], hex("#e8504a")); };
  wall(20, 116, 190, 64); wall(34, 74, 22, 106); spire(34, 71, 22, 34); wall(70, 96, 46, 84); wall(98, 44, 28, 136); spire(98, 41, 28, 40); wall(130, 84, 40, 96); wall(166, 62, 20, 118); spire(166, 59, 20, 30); wall(200, 104, 16, 76); spire(200, 101, 16, 22);
  for (const [x, y] of [[44, 88], [44, 106], [110, 58], [110, 78], [110, 100], [175, 76], [84, 112], [146, 102], [156, 102], [206, 118]] as const) p.rect(x, y, 3, 6, hex("#ffd87a")).rect(x + 1, y - 1, 1, 1, hex("#ffd87a"));
  p.rect(104, 140, 16, 40, hex("#2e2450")).ellipse(112, 140, 8, 9, hex("#2e2450"));
  return p;
}

/** A horse grazing on the ridge, seen from the side. */
function horse(f: number): Px {
  const p = new Px(64, 50);
  const c = (x: number) => mul(hex("#6a4038"), x > 40 ? 1.3 : 0.9);
  const low = f < 2;
  p.taper([[14, 20], [34, 20], [44, 19]] as Pt[], 17, 15, c);
  for (const [x, d] of [[11, 0], [17, 1], [40, -1], [46, 1]] as const) p.taper([[x + 2, 24], [x + d, 36], [x + d + (d ? 0 : 1), 47]] as Pt[], 6, 3, (a) => mul(c(a), d === 1 ? 1 : 0.72)).rect(x + d - 1, 46, 4, 3, hex("#2a1a24"));
  if (low) { p.taper([[46, 18], [54, 28], [57, 38 + f]] as Pt[], 10, 6, c).taper([[56, 36 + f], [60, 44 + f]] as Pt[], 7, 4, c).taper([[45, 11], [55, 24], [56, 33]] as Pt[], 4, 2, hex("#2a1a28")); }
  else { p.taper([[46, 18], [53, 8], [55, 5]] as Pt[], 10, 7, c).taper([[54, 5], [62, 11]] as Pt[], 7, 4.6, c).taper([[44, 12], [50, 3], [54, 1]] as Pt[], 4, 2, hex("#2a1a28")).rect(55, 0, 2, 3, c); }
  p.taper([[8, 16], [4, 24], [3 + (f % 2) * 2, 36]] as Pt[], 4, 2, hex("#2a1a28"));
  p.poly([[22, 10], [36, 10], [36, 20], [32, 25], [24, 24]], hex("#a83038")).rect(24, 8, 10, 3, hex("#5a3424"));
  return p.rim(1, 0, (q) => mix(q, hex("#ffc08a"), 0.55)).rim(0, -1, (q) => mix(q, hex("#ffc08a"), 0.35));
}

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("dark-fantasy/meadow", W, H);
  art.add("dusk", skyGradient(W, 360, ramp("#2a2464", "#443080", "#6c4094", "#a4549c", "#dc7092", "#ff9a7c", "#ffc484", "#ffe2a0"), { curve: 1.05 }), { trim: false });
  art.add("night", skyGradient(W, 360, ramp("#0a0c2c", "#11143e", "#1c1c54", "#30286c", "#50387e", "#7c4c88", "#b0688a", "#e09488"), { curve: 1.05 }), { trim: false });
  const st = new Px(W, 280);
  const r = rng(61);
  for (let i = 0; i < 520; i++) { const x = r.int(0, W - 1); const y = Math.floor(r() ** 1.4 * 278); st.set(x, y, mul(r.pick(ramp("#ffffff", "#ffe2c4", "#c9ccff")), r.range(0.3, 1))); if (r.chance(0.06)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) st.set(x + a, y + b, [96, 88, 130]); }
  art.add("stars", st).add("moon", moon(17, ramp("#d8c0c0", "#f8e4cc", "#fffbe6"), { seed: 6, phase: 0.4 }), { trim: false }).add("moonGlow", glow(60, hex("#ffd9b0"), 0.5), { trim: false });
  art.add("clouds", cloudBank(1000, 130, ramp("#6a3a8c", "#a84a94", "#e8708c", "#ff9c7c", "#ffd094"), { seed: 45, cover: 0.42, sx: 190, sy: 20, lx: 1, ly: 3 }), { trim: false });
  art.add("sunGlow", glow(210, hex("#ff9a5a"), 0.75), { trim: false });
  art.add("far", N.mountains(W, 160, { seed: 41, scale: 150, peak: 0.94, tones: ramp("#5a4488", "#6c4e90", "#8a5e98", "#c87c94", "#ffb48c"), mist: hex("#f09a8c"), mistAt: 0.34, light: 0.9, profile: (i) => 0.55 + 0.45 * smooth(420, 60, i) + 0.2 * smooth(560, 800, i) }), { x: 0, y: 176, trim: false });
  art.add("castle", castle(), { x: 520, y: 140 });
  art.add("hill", N.mountains(W, 110, { seed: 77, scale: 200, peak: 0.6, rough: 0.2, tones: ramp("#4a3a6a", "#56446e", "#6a5272", "#8a6478"), mist: hex("#c87c84"), mistAt: 0.7, light: 0.7, profile: (i) => 0.42 + 0.56 * Math.exp(-(((i - 634) / 150) ** 2)) + 0.2 * smooth(260, 0, i) }), { x: 0, y: 254, trim: false });
  art.add("woods", N.treeline(W, 74, { seed: 55, tones: ramp("#3a3058", "#30304e", "#283444"), kind: "mix", min: 16, max: 44, step: 8, ground: (i) => 66 + 5 * Math.sin(i / 60) }), { x: 0, y: 282 });
  art.add("mist", cloudBank(900, 46, ramp("#a85a8a", "#d87a8c", "#ffa88c"), { seed: 91, cover: 0.52, sx: 170, sy: 12, ly: 3, lx: 0, top: 0.4, bottom: 0.5 }), { trim: false });

  const at = { x: 440, y: 376, w: 120, h: 60 };
  const [a, b] = [0, 1].map((u) => meadow(u).light(LIGHTS, LIT).base);
  art.add("fore", a).add("chest0", a.crop(at.x, at.y, at.w, at.h), { ...{ x: at.x, y: at.y }, trim: false }).add("chest1", b.crop(at.x, at.y, at.w, at.h), { x: at.x, y: at.y, trim: false });
  art.frames("horse", [0, 1, 2, 3].map(horse));
  const strip = (n: string, h: number, seed: number, y: number, tones: RGB[]) => art.add(n, N.grassStrip(W, h, tones, { seed, tall: 0.95, flowers: ramp("#ff7a4a", "#ffb052", "#ffe8f0", "#a8a4ff", "#e87ad0") }), { x: 0, y });
  strip("grassA", 46, 5, H - 74, ramp("#2c4a3c", "#385c42", "#466c46"));
  strip("grassB", 56, 8, H - 54, ramp("#1c2c34", "#243a3a", "#2e483e"));
  const fly = (f: number) => { const p = new Px(9, 8); const c = hex("#fff0c0"); if (f) p.poly([[4, 4], [0, 0], [0, 5]], c).poly([[4, 4], [8, 0], [8, 5]], c); else p.poly([[4, 4], [2, 0], [3, 6]], c).poly([[4, 4], [6, 0], [5, 6]], c); return p.rect(4, 2, 1, 5, hex("#5a3a4a")); };
  art.frames("fly", [fly(0), fly(1)]);

  // fireflies in the shape of numerals: points spread evenly over the strokes
  const font = new Outline(new URL("../fonts/UnifrakturCook-Bold.ttf", import.meta.url));
  const flat = font.digits(64, [255, 255, 255], { pad: 6, width: 42 });
  const rows = flat.map((p, n) => {
    const w = p.w;
    const pts: Pt[] = [];
    const s = rng(300 + n);
    for (let k = 0; k < 9000; k++) { const x = s.int(0, w - 1); const y = s.int(0, p.h - 1); if (p.alpha(x, y) && pts.every(([u, v]) => (u - x) ** 2 + (v - y) ** 2 >= 11)) pts.push([x, y]); }
    const solid = new Px(w, p.h);
    const halo = new Px(w, p.h);
    const heat = new Float32Array(w * p.h);
    p.each((x, y) => { if (p.alpha(x, y)) solid.set(x, y, mix(hex("#ffb23c"), hex("#ffd66a"), hash2(x >> 1, y >> 1, 4))); });
    pts.forEach(([x, y], i) => { const c = i % 3 ? hex("#fff6c8") : hex("#ffffff"); solid.set(x, y, c); if (i % 2) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (p.alpha(x + u, y + v)) solid.set(x + u, y + v, hex("#ffe896")); });
    p.each((x, y) => { if (!p.alpha(x, y)) return; for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) { const X = x + u; const Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < p.h) heat[Y * w + X] += 1 / (3 + u * u + v * v); } });
    halo.each((x, y) => { const v = Math.min(0.5, heat[y * w + x] * 0.055); if (v > 0.05) halo.set(x, y, mul(hex("#ff9a34"), Math.floor(v * 12) / 12)); });
    return { solid: solid.outline(hex("#5a2450")), halo };
  });
  addDigits(art, rows.map((x) => x.solid));
  addDigits(art, rows.map((x) => x.halo), "g");
  const mark = (s: string) => { const p = new Px(110, 15); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]] as const) text(p, "s12", s, 55 + u, 2 + v, hex("#4a2050"), { align: "center", gap: 6 }); return text(p, "s12", s, 55, 2, hex("#ffe0a0"), { align: "center", gap: 6 }); };
  art.add("phaseFocus", mark("FOCUS"), { trim: false }).add("phaseShort", mark("BREAK"), { trim: false }).add("phaseLong", mark("REST"), { trim: false });
  art.add("spark", spark(), { trim: false });
  return art;
}
