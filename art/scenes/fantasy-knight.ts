import { SceneArt, addDigits } from "../lib/atlas";
import { halo } from "../lib/bake";
import { puffs, spark } from "../lib/bits";
import { type RGB, bayer4, clamp, hex, lerp, mix, mul, ramp, smooth } from "../lib/color";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { Outline } from "../lib/outline-font";
import { Px, glow } from "../lib/px";
import { type Light, type Part, Relief, type V3 } from "../lib/relief";
import type { Quality } from "../lib/rt";
import { cloudBank, moon, skyGradient } from "../lib/sky";

/** A knight rests by a campfire under an ancient tree. The moon is the clock. */
export const W = 800;
export const H = 520;
export const MOON = { x: 384, y: 192, r: 74 };
export const FIRE = { x: 318, y: 446 };
export const SWORD = { x: 385, y: 432 };
const ZK = 2.4;

/** Far edge of the hill. */
const edge = (x: number) => 384 + 10 * Math.sin(x / 96 + 0.6) - 22 * smooth(420, 800, x) - 12 * smooth(260, 0, x) + (fbm(x / 26, 3, 3, 5) - 0.5) * 9;
const groundZ = (y: number) => (y - 380) * ZK;

const STEEL = hex("#79839a");
const DARKSTEEL = hex("#444d63");
const GOLD = hex("#cf9f4e");
const CLOTH = ramp("#5e1420", "#7c1c28", "#9a2a30");

function tree(R: Relief) {
  const bark = (x: number, y: number, u: number, v: number): RGB => {
    const groove = fbm(v * 3.4 + 9, u / 34, 4, 61);
    const c = groove < 0.42 ? hex("#2c211d") : groove < 0.52 ? hex("#4a372c") : groove < 0.63 ? hex("#644a38") : hex("#7a5c45");
    const moss = fbm(x / 15, y / 21, 3, 71) > 0.57 && v < 0.35;
    return moss ? mul(hex("#3f5d38"), 0.8 + hash2(x, y, 4) * 0.4) : mul(c, 0.9 + hash2(x, y, 3) * 0.2);
  };
  const bump = (_x: number, _y: number, u: number, v: number) => fbm(v * 3.4 + 9, u / 34, 4, 61) * 7 + fbm(v * 9, u / 12, 2, 65) * 2;
  const id = R.newId();
  const part = { c: bark, bump, id, test: true, spec: 0.06, gloss: 5 };
  const z = groundZ(414);
  // roots first, then the braided trunk
  const root = (pts: V3[], dz: number[]) => R.tube(pts, { ...part, z: z + 4, dz });
  root([[562, 392, 26], [524, 420, 15], [470, 437, 8], [432, 441, 3]], [6, 14, 40, 52]);
  root([[590, 396, 26], [566, 430, 16], [520, 456, 9], [486, 470, 3]], [8, 34, 84, 108]);
  root([[620, 398, 26], [640, 434, 17], [628, 470, 9], [604, 494, 3]], [8, 44, 118, 168]);
  root([[640, 394, 26], [690, 424, 16], [744, 440, 9], [800, 446, 4]], [6, 24, 60, 76]);
  root([[650, 388, 22], [706, 402, 11], [770, 408, 5]], [0, 8, 12]);
  R.tube([[574, 410, 40], [566, 350, 33], [570, 280, 28], [560, 200, 25], [540, 120, 20], [470, -10, 12]], { ...part, z });
  R.tube([[618, 412, 42], [616, 350, 36], [604, 280, 31], [612, 200, 28], [628, 120, 24], [660, -20, 18]], { ...part, z: z - 3 });
  R.tube([[652, 410, 30], [642, 350, 25], [636, 290, 24], [650, 210, 22], [690, 130, 16], [760, 60, 10]], { ...part, z: z - 10 });
  R.tube([[598, 402, 30], [590, 340, 25], [588, 280, 18], [580, 216, 7]], { ...part, z: z + 4, dz: [0, 0, 2, 8] });
  // boughs
  for (const [pts, dz] of [
    [[[556, 190, 15], [512, 140, 11], [462, 112, 8], [412, 100, 5], [372, 84, 3]], 6],
    [[[546, 150, 12], [500, 90, 8], [440, 52, 5], [384, 34, 3]], 0],
    [[[632, 210, 14], [690, 176, 11], [748, 164, 8], [806, 150, 6]], 8],
    [[[640, 130, 14], [700, 80, 10], [770, 50, 7]], -4],
    [[[512, 140, 6], [494, 160, 4], [476, 170, 2]], 10],
    [[[690, 176, 6], [716, 204, 4], [742, 214, 2]], 12],
  ] as [V3[], number][]) R.tube(pts, { ...part, z: z + dz });
  // hollow in the trunk
  R.ellipsoid(612, 318, 9, 15, { c: hex("#120d10"), z: z + 40, rz: 1, rot: 0.1 });
}

/** Break large leafy masses into ragged clusters, denser towards their lower edge. */
function clusters(masses: readonly (readonly [number, number, number])[], seed: number, size: [number, number]): N.Clump[] {
  const r = rng(seed);
  return masses.flatMap(([cx, cy, R]) =>
    Array.from({ length: Math.round((R * R) / 95) }, (): N.Clump => {
      const a = r() * Math.PI * 2;
      const d = Math.pow(r(), 0.55);
      const c = r.range(...size) * (1.15 - d * 0.5);
      return [cx + Math.cos(a) * d * R * 1.12, cy + Math.sin(a) * d * R * 0.72, c, (1 - d) * R * 0.5 + Math.sin(a) * 9];
    }),
  );
}

function canopy(R: Relief, front: boolean) {
  const z = groundZ(414);
  if (!front) {
    N.leaves(R, clusters([[470, 12, 70], [580, 6, 90], [700, 20, 92], [780, 90, 70], [660, 92, 50], [560, 74, 44], [410, 24, 44]], 301, [14, 24]), { colors: ramp("#0c1c26", "#10252b", "#152e30"), seed: 401, z: z - 70, size: 2.4, density: 0.8 });
    return;
  }
  N.leaves(R, clusters([[402, 34, 40], [470, 46, 46], [548, 34, 56], [640, 30, 60], [728, 46, 58], [792, 92, 56], [776, 176, 36], [712, 122, 40], [600, 104, 40], [528, 104, 34], [664, 88, 40], [772, 128, 44]], 302, [9, 17]), { colors: ramp("#17302f", "#1c3a34", "#234639", "#2c533d"), seed: 402, z: z + 14, size: 2, density: 0.95, gap: 0.36, spread: 0.6 });
  N.leaves(R, clusters([[470, 168, 15], [746, 220, 17], [352, 30, 20], [440, 108, 14], [806, 236, 22]], 303, [5, 10]), { colors: ramp("#17302f", "#1c3a34", "#2c533d"), seed: 403, z: z + 24, size: 1.7, density: 0.9, spread: 0.8 });
}

/** The seated knight. (ox, oy) is where the hips touch the ground; `breath` lifts the chest. */
function knight(R: Relief, ox: number, oy: number, breath: number) {
  const S = 1.34;
  const z = groundZ(oy) + 6;
  const X = (x: number) => ox + x * S;
  const Y = (y: number, up = 0) => oy + y * S - up;
  const T = (pts: [number, number, number][], part: Omit<Part, "z"> & { dz?: never; z: number; flat?: number }, up = 0) => R.tube(pts.map(([x, y, r]): V3 => [X(x), Y(y, up), r * S]), { ...part, z: z + part.z * S });
  const E = (x: number, y: number, rx: number, ry: number, part: Part & { z: number; rot?: number; rz?: number }, up = 0) => R.ellipsoid(X(x), Y(y, up), rx * S, ry * S, { ...part, rz: part.rz && part.rz * S, z: z + part.z * S });
  const P = (pts: [number, number][], part: Part & { z: number; n?: V3 }, up = 0) => R.poly(pts.map(([x, y]): [number, number] => [X(x), Y(y, up)]), { ...part, z: z + part.z * S });
  const worn = (c: RGB, x: number, y: number) => mul(c, 0.86 + fbm(x / 5, y / 4, 3, 44) * 0.3);
  const plates = (base: RGB, every: number, trim?: RGB) => (x: number, y: number, u: number) => {
    const k = ((u % every) + every) % every;
    return k < 1.1 ? mul(base, 0.28) : trim && k < 2.6 ? trim : worn(k < 2.6 ? mul(base, 1.35) : base, x, y);
  };
  const plain = (base: RGB) => (x: number, y: number) => worn(base, x, y);
  const m = { spec: 1.25, gloss: 18 };
  const up = breath;

  // cloak behind the body, spilling over the root and the grass
  const fold = (x: number, y: number) => Math.sin((x + y * 0.35) / 4.4 + fbm(x / 24, y / 24, 2, 9) * 6) * 3;
  const cloth = (x: number, y: number) => mul(CLOTH[clamp(Math.floor(1.4 + fold(x, y) * 0.42), 0, 2)], 0.9 + hash2(x, y, 3) * 0.16);
  P([[2, -60], [26, -58], [36, -30], [42, -4], [30, 7], [8, 9], [-20, 7], [-12, -4], [-4, -30]], { c: cloth, bump: fold, z: -8, n: [-0.25, -0.2, 0.9] }, up);
  P([[14, -2], [40, -6], [60, 6], [50, 13], [20, 12]], { c: cloth, bump: fold, z: 2, n: [0.1, -0.7, 0.6] });

  // far leg stretched towards the fire
  T([[-4, -8, 9], [-24, -14, 8.5], [-40, -15, 7]], { c: plates(DARKSTEEL, 11), z: -4, ...m });
  T([[-42, -14, 6.5], [-58, -8, 6], [-72, -3, 5]], { c: plates(DARKSTEEL, 22), z: -3, ...m });
  E(-41, -16, 7.5, 7, { c: plain(STEEL), z: 0, ...m });
  T([[-72, -4, 5.4], [-78, -9, 4.8], [-83, -17, 3]], { c: plates(STEEL, 5), z: -2, ...m });

  // mail at the waist, then the chest
  E(2, -11, 16, 11, { c: (x, y) => ((x + (y >> 1)) % 3 === 0 ? hex("#1d202c") : hex("#4a5062")), z: 0, spec: 0.5, gloss: 8 });
  T([[3, -14, 12.5], [9, -30, 14.5], [13, -45, 14]], { c: plates(STEEL, 90), z: 2, flat: 0.9, ...m }, up * 0.6);
  T([[-9, -23, 1.7], [4, -18.5, 1.7], [22, -25, 1.7]], { c: GOLD, z: 17, spec: 1.2, gloss: 16 }, up * 0.4);
  T([[2, -46, 0.9], [-1, -34, 0.9], [-1, -21, 0.9]], { c: mul(STEEL, 1.5), z: 17, ...m }, up * 0.6);
  // skirt of plates
  for (const [dx, dy, r] of [[-9, -11, 0.4], [2, -8, 0.1], [14, -10, -0.3]] as const) E(dx, dy, 8, 10, { c: plates(STEEL, 6, GOLD), z: 8, rot: r, rz: 6, ...m });

  // near leg, knee drawn up
  T([[0, -11, 11], [-15, -26, 10], [-29, -40, 8.5]], { c: plates(STEEL, 14), z: 12, ...m });
  T([[-31, -40, 7.5], [-35, -22, 7.2], [-37, -6, 5.6]], { c: plates(STEEL, 90), z: 13, ...m });
  T([[-36, -36, 0.8], [-42, -21, 0.8], [-41, -7, 0.8]], { c: mul(STEEL, 1.5), z: 22, ...m });
  T([[-40, -11, 0.9], [-36, -9, 0.9], [-31, -10, 0.9]], { c: GOLD, z: 22, ...m });
  E(-31, -41, 9.4, 8.8, { c: plain(STEEL), z: 16, ...m });
  T([[-38, -37, 0.8], [-32, -34.4, 0.9], [-25, -37, 0.8]], { c: GOLD, z: 26, ...m });
  E(-32.5, -43, 2, 2, { c: GOLD, z: 27, rz: 1, ...m });
  T([[-34, -3, 5.8], [-44, -2, 5.2], [-55, 0, 3]], { c: plates(STEEL, 5.5), z: 14, ...m });

  // far arm resting on the raised knee
  T([[1, -48, 7], [-9, -41, 6.4], [-15, -37, 6]], { c: plates(DARKSTEEL, 8), z: 4, ...m }, up * 0.7);
  T([[-13, -38, 6], [-22, -45, 5.4], [-30, -49, 5]], { c: plates(STEEL, 17, GOLD), z: 20, ...m }, up * 0.3);
  for (let k = 0; k < 4; k++) T([[-31, -51 + k * 2, 2.1], [-37, -49.5 + k * 2.4, 1.8], [-39.5, -45.5 + k * 2.4, 1.4]], { c: plates(DARKSTEEL, 4), z: 25 + k, ...m });

  // near arm folded over the lap, then the layered shoulder
  T([[23, -46, 8], [27, -32, 7.6], [23, -20, 7]], { c: plates(STEEL, 12), z: 12, ...m }, up * 0.7);
  T([[23, -19, 7], [10, -12.5, 6.6], [-2, -14, 5.4]], { c: plates(STEEL, 21, GOLD), z: 20, ...m });
  E(25.5, -20, 7.6, 7.2, { c: plain(STEEL), z: 18, ...m });
  E(26, -20, 2.4, 2.4, { c: GOLD, z: 26, rz: 1, ...m });
  for (let k = 0; k < 4; k++) T([[-3, -17 + k * 1.9, 2], [-9, -16.5 + k * 2.1, 1.8], [-12, -13.5 + k * 1.8, 1.4]], { c: plates(DARKSTEEL, 4), z: 26 + k, ...m });
  for (let k = 2; k >= 0; k--) E(21.5 + k * 2, -53 + k * 5.5, 12 - k * 1.2, 7.8, { c: plates(k ? STEEL : mul(STEEL, 1.1), 90), z: 18 - k * 2.4, rot: 0.38, ...m }, up * 0.8);
  T([[11, -53.5, 1], [20, -60, 1], [31, -57, 1], [35, -49, 1]], { c: GOLD, z: 30, ...m }, up * 0.8);
  E(-2, -50, 9.4, 7.4, { c: plain(STEEL), z: 10, rot: -0.35, ...m }, up * 0.8);

  // collar
  for (let k = 0; k < 3; k++) E(9 - k * 0.5, -55 - k * 2.6, 10 - k * 1.1, 4.6, { c: plain(k === 1 ? DARKSTEEL : STEEL), z: 12 + k, rz: 6, ...m }, up * 0.8);
  // plume: dark red feathers falling behind the helmet
  for (let k = 0; k < 12; k++) {
    const a = k / 11;
    T([[9, -83, 1.6], [18 + a * 5, -90 + a * 8, 2.1], [26 + a * 4, -80 + a * 14, 1.8], [25 + a * 3, -66 + a * 16, 0.6]], { c: mul(CLOTH[(k * 2) % 3], 0.85 + (k % 4) * 0.12), z: 8 + k * 0.5, spec: 0.2, gloss: 6 }, up);
  }
  // helmet, bowed towards the fire: a dome with a pointed visor
  const hz = 14;
  E(9, -73, 11.5, 12.6, { c: plain(STEEL), z: hz, rot: -0.3, ...m }, up);
  T([[-3, -83, 0.9], [6, -86.5, 1.4], [16, -82, 1.1], [20.5, -74, 0.8]], { c: mul(STEEL, 1.4), z: hz + 7, ...m }, up);
  T([[10, -69, 10], [3, -68, 9.4], [-3, -66.6, 7.2], [-7, -65.6, 4.4]], { c: plain(STEEL), z: hz + 6, ...m }, up);
  T([[-9.5, -69.6, 0.9], [-1, -73.2, 1.15], [11, -75, 1.05]], { c: hex("#04050a"), z: hz + 16.5 }, up);
  T([[-9.5, -71.6, 0.6], [0, -75.8, 0.8], [13, -77.8, 0.8]], { c: GOLD, z: hz + 16, ...m }, up);
  for (const [a, b] of [[-5.5, -65.4], [-2.5, -65.8], [0.5, -66], [3.5, -66]] as const) T([[a, b, 0.45], [a + 0.3, b + 3, 0.45]], { c: hex("#10131c"), z: hz + 17 }, up);
  E(14.5, -72.5, 2.3, 2.3, { c: GOLD, z: hz + 13, rz: 1, ...m }, up);
}

function sword(R: Relief) {
  const { x, y } = SWORD;
  const z = groundZ(y) + 4;
  const steel = { spec: 1, gloss: 20 };
  R.poly([[x - 4, y - 62], [x + 1, y - 62], [x + 1, y + 2], [x - 2, y + 2]], { c: (_a, b) => mul(hex("#77849c"), 0.9 + (b % 7 ? 0 : 0.12)), z: z + 2, n: [-0.75, -0.25, 0.6], spec: 0.35, gloss: 8 });
  R.poly([[x + 1, y - 62], [x + 5, y - 62], [x + 3, y + 2], [x + 1, y + 2]], { c: hex("#4d5870"), z: z + 2, n: [0.7, -0.2, 0.68], spec: 0.35, gloss: 8 });
  // runes in the fuller glow on their own light
  for (let k = 0; k < 7; k++) {
    const yy = y - 56 + k * 7;
    for (const [a, b] of [[0, 0], [1, 1], [0, 2], [1, 3], [k % 2, 1]] as const) R.dot(x + a, yy + b, 0, 0, 1, z + 4, { c: hex("#a8e6ff"), emit: 0.9, group: "rune" }, -1);
  }
  R.tube([[x - 15, y - 61, 1.6], [x, y - 64, 2.6], [x + 16, y - 61, 1.6]], { c: GOLD, z: z + 6, ...steel });
  R.tube([[x, y - 65, 2], [x, y - 81, 2]], { c: (_a, _b, u) => (Math.floor(u) % 3 ? hex("#4d2e26") : hex("#2a1816")), z: z + 5 });
  R.ellipsoid(x, y - 84, 3.6, 3.6, { c: GOLD, z: z + 6, ...steel });
  // earth pushed up around the blade
  for (let k = 0; k < 6; k++) N.rock(R, x - 7 + k * 3, y + 2 + (k % 2), 3, 2.4, z + 3, ramp("#4a4038", "#5a4c40"), 90 + k);
}

function shield(R: Relief) {
  const cx = 588;
  const cy = 446;
  const z = groundZ(462) + 30;
  const pts = Array.from({ length: 26 }, (_, i): [number, number] => {
    const t = i / 25;
    const a = t * Math.PI * 2 - Math.PI / 2;
    const w = 17;
    const yy = Math.sin(a) * 22;
    const taper = yy > 0 ? Math.sqrt(1 - (yy / 24) ** 2) * (1 - yy / 90) : 1;
    return [cx + Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.7) * w * taper + yy * 0.14, cy + yy];
  });
  R.poly(pts, { c: GOLD, z, n: [-0.3, -0.35, 0.85], spec: 0.9, gloss: 14 });
  const inner = pts.map(([x, y]): [number, number] => [cx + (x - cx) * 0.86, cy + (y - cy) * 0.88]);
  R.poly(inner, { c: (x, y) => ((x - cx) ** 2 + (y - cy + 3) ** 2 < 81 && (x - cx - 4) ** 2 + (y - cy + 5) ** 2 > 58 ? hex("#e7c67c") : mul(hex("#1c3158"), 0.75 + fbm(x / 6, y / 6, 2, 4) * 0.5)), z: z + 1, n: [-0.3, -0.35, 0.85], bump: (x) => ((x - cx) / 17) ** 2 * -3 });
}

function camp(R: Relief) {
  const { x, y } = FIRE;
  const z = groundZ(y);
  const stone = ramp("#565b6c", "#666b7c", "#747a8a");
  const ring = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2, i })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
  const charred = { c: (_x: number, _y: number, u: number) => (Math.floor(u) % 5 ? hex("#38261f") : hex("#241816")), bump: (_x: number, _y: number, u: number, v: number) => fbm(v * 4, u / 5, 2, 8) * 2 };
  for (const { a, i } of ring) if (Math.sin(a) < 0) N.rock(R, x + Math.cos(a) * 24, y + Math.sin(a) * 8, 6, 5, z + Math.sin(a) * 18, stone, 200 + i);
  R.ellipsoid(x, y, 19, 6, { c: (a, b) => (hash2(a, b, 7) > 0.6 ? hex("#ff8a3c") : hash2(a, b, 8) > 0.5 ? hex("#c23a18") : hex("#2a1614")), z: z - 2, rz: 2, emit: 0.6, group: "fire" });
  for (const [x0, y0, x1, y1] of [[-17, 3, 13, -7], [17, 4, -12, -7], [-3, 6, 3, -12], [-20, 6, 18, 5]] as const) R.tube([[x + x0, y + y0, 3], [x + x1, y + y1, 2.4]], { ...charred, z: z + 6 + y0 });
  for (const { a, i } of ring) if (Math.sin(a) >= 0) N.rock(R, x + Math.cos(a) * 24, y + 1 + Math.sin(a) * 8, 6.5, 5.5, z + 6 + Math.sin(a) * 18, stone, 200 + i);
}

function flowers(R: Relief, seed: number, n: number, colors: RGB[], keep: (x: number, y: number) => boolean) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = 388 + Math.pow(r(), 0.8) * 122;
    const x = r.range(0, W);
    if (y < edge(x) + 4 || !keep(x, y) || fbm(x / 60, y / 26, 2, seed) < 0.46) continue;
    const near = (y - 380) / 130;
    const s = near > 0.62 ? 2 : near > 0.25 ? 1 : 0;
    const c = r.pick(colors);
    const z = groundZ(y) + 3;
    const tall = 4 + near * 9;
    const id = R.newId();
    for (let k = 0; k < tall; k++) R.dot(x, y - k, 0, -0.5, 0.8, z, { c: hex("#3f6a3c") }, id);
    const petal = (dx: number, dy: number, q: RGB, nx = dx * 0.4, ny = dy * 0.4) => R.dot(x + dx, y - tall + dy, nx, ny - 0.4, 0.8, z + 1, { c: q, emit: 0.05 }, id);
    if (s === 0) petal(0, 0, c);
    else if (s === 1) { petal(-1, 0, c); petal(1, 0, mul(c, 0.8)); petal(0, -1, c); petal(0, 1, mul(c, 0.7)); petal(0, 0, hex("#ffe9a8")); }
    else for (const [dx, dy, k] of [[-2, 0, 1], [-1, -1, 1.1], [0, -2, 1.15], [1, -1, 1], [2, 0, 0.8], [1, 1, 0.75], [0, 2, 0.7], [-1, 1, 0.85], [-1, 0, 1], [1, 0, 0.9], [0, -1, 1], [0, 1, 0.85], [0, 0, 0]] as const) petal(dx, dy, k ? mul(c, k) : hex("#ffe08a"));
  }
}

function foreground(breath: number): Relief {
  const R = new Relief(W, H);
  const moss = ramp("#22402f", "#2a4e36", "#33603c", "#3f7244", "#528450");
  canopy(R, false);
  // the hill
  R.field(0, 340, W, H - 340, (x, y) => (y < edge(x) ? undefined : groundZ(y) + fbm(x / 46, y / 16, 3, 15) * 10), {
    c: (x, y) => {
      return mul(moss[Math.floor(fbm(x / 30, y / 12, 3, 19) * 2.99)], 0.9);
    },
  });
  // ground faces up and towards us, whatever the bumps say
  for (let y = 340; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    if (!R.a[y * W + x] || y < edge(x)) continue;
    const l = Math.hypot(R.nrm[i] * 0.6, -0.8, 0.62);
    R.nrm[i] = (R.nrm[i] * 0.6) / l; R.nrm[i + 1] = -0.8 / l; R.nrm[i + 2] = 0.62 / l;
  }
  const stone = ramp("#3f4850", "#4d575e", "#5d686c");
  const nearFire = (x: number, y: number, k = 1) => ((x - FIRE.x) / (38 * k)) ** 2 + ((y - FIRE.y) / (15 * k)) ** 2 < 1;
  const knightAt = (x: number, y: number) => x > 362 && x < 580 && y > 396 && y < 455;
  const grass = (bottomFrom: number, bottomTo: number, seed: number) => N.blades(R, { x0: 0, x1: W, top: (x) => Math.max(edge(x), bottomFrom), bottom: bottomTo, z: groundZ, colors: moss, seed, density: 1.25, h0: 4, h1: 9, skip: (x, y) => nearFire(x, y, 1.05) });
  grass(340, 418, 31);
  tree(R);
  canopy(R, true);
  grass(418, 448, 32);
  for (const [x, y, a, b, s] of [[84, 420, 26, 15, 1], [118, 430, 15, 10, 2], [212, 404, 12, 7, 3], [700, 462, 30, 18, 4], [668, 474, 15, 10, 5], [60, 498, 36, 20, 6], [236, 494, 16, 9, 7], [470, 502, 22, 12, 8], [360, 474, 9, 5, 9]] as const) N.rock(R, x, y, a, b, groundZ(y), stone, 300 + s, hex("#466b40"));
  camp(R);
  shield(R);
  sword(R);
  knight(R, 482, 436, breath);
  grass(449, 520, 33);
  const clear = (x: number, y: number) => !nearFire(x, y, 1.5) && !knightAt(x, y);
  flowers(R, 51, 420, ramp("#ff9a3c", "#ffb14a", "#f47a2a"), clear);
  flowers(R, 57, 260, ramp("#7fb4ff", "#9cc8ff", "#6a94f0"), clear);
  flowers(R, 63, 90, ramp("#f4f1ff", "#e6dcff"), clear);
  return R;
}

const LIGHTS: Light[] = [
  // the moon stands behind the hill, so it mostly draws bright edges
  { color: hex("#bcd0ff"), power: 1.9, dir: [-0.36, -0.8, -0.26], wrap: 0.1, spec: 0.4 },
  { color: hex("#8fb0ea"), power: 0.5, dir: [-0.5, -0.7, 0.5], wrap: 0.25, spec: 0.8, shadow: 0.6 },
  { group: "fire", color: hex("#ff8a34"), power: 9, at: [FIRE.x + 4, FIRE.y - 24, groundZ(FIRE.y) + 16], reach: 62, wrap: 0.14, spec: 0.7, shadow: 0.85 },
  { group: "rune", color: hex("#6fd0ff"), power: 0.9, at: [SWORD.x, SWORD.y - 34, groundZ(SWORD.y) + 16], reach: 26, wrap: 0.3 },
];
const LIT = { sky: hex("#4a68a4"), ground: hex("#232a40"), ambient: 0.4, exposure: 1.2, ao: 1.1, outline: 0.5 };

function starfield(): { calm: Px; lively: Px } {
  const calm = new Px(W, 420);
  const lively = new Px(W, 420);
  const r = rng(808);
  const gold = ramp("#ffcf6a", "#ffb94a", "#ffe3a0", "#ff9e3a", "#fff3d0");
  const cool = ramp("#bcd2ff", "#dfe9ff", "#8fb0ff");
  for (let i = 0; i < 34000; i++) {
    const x = r.int(0, W - 1);
    const y = r.int(0, 419);
    // a river of golden stars crossing the sky behind the moon
    const d = (y - (330 - x * 0.42)) / 126;
    const band = Math.exp(-d * d) * smooth(0.34, 0.72, fbm(x / 60, y / 40, 4, 12));
    const warm = r() < band * 0.8;
    if (!warm && r() > 0.022) continue;
    const c = mul(warm ? r.pick(gold) : r.pick(cool), Math.pow(r(), 2.1) * 0.88 + 0.14);
    const t = r.chance(0.3) ? lively : calm;
    t.set(x, y, c);
    if (r.chance(warm ? 0.05 : 0.03)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) t.set(x + a, y + b, mul(c, 0.5));
  }
  return { calm, lively };
}

function sky(): Px {
  const p = skyGradient(W, 420, ramp("#050914", "#080f22", "#0c1834", "#112449", "#17325c", "#21436c", "#30577c"), { curve: 1.15 });
  // faint golden dust behind the river of stars
  return p.map((c, x, y) => {
    const d = (y - (330 - x * 0.42)) / 118;
    const k = Math.exp(-d * d) * smooth(0.36, 0.72, fbm(x / 60, y / 40, 4, 12));
    const s = Math.floor(k * 6 + bayer4(x, y)) / 6;
    return mix(c, hex("#a06a34"), s * 0.4);
  });
}

function castle(): Px {
  const p = new Px(210, 150);
  const r = rng(17);
  const tones = ramp("#172a49", "#1d3354", "#25405f", "#35557a", "#6d92b4");
  const stone = (x: number, y: number) => {
    const course = Math.floor(y / 4);
    const b = hash2(Math.floor((x + (course % 2) * 3) / 6), course, 3);
    return b > 0.86 ? tones[2] : b < 0.1 ? tones[0] : tones[1];
  };
  const wall = (x: number, y: number, w: number, h: number, ruin = 0) => {
    for (let i = 0; i < w; i++) {
      const broke = ruin ? Math.floor(fbm((x + i) / 5, 2, 3, 8) * ruin) : 0;
      const cren = !ruin && Math.floor(i / 3) % 2 === 0 ? -3 : 0;
      for (let k = y + broke + cren; k < y + h; k++) p.set(x + i, k, i > w - 3 ? tones[4] : i > w * 0.62 ? mix(stone(x + i, k), tones[3], 0.45) : i < 2 ? tones[0] : stone(x + i, k));
    }
  };
  const spire = (x: number, y: number, w: number, h: number) => p.poly([[x - 2, y], [x + w / 2, y - h], [x + w + 2, y]], (a, k) => (a >= x + w / 2 ? (k % 3 ? tones[3] : tones[2]) : k % 3 ? tones[1] : tones[0]));
  wall(14, 96, 180, 54, 0);
  wall(26, 58, 20, 92, 26);
  wall(58, 40, 26, 110); spire(58, 37, 26, 32);
  wall(92, 72, 40, 78);
  wall(136, 24, 18, 126); spire(136, 21, 18, 30);
  wall(162, 66, 24, 84, 30);
  // arches and a few lit windows
  for (const [x, y] of [[104, 92], [116, 92], [30, 100], [172, 104]] as const) p.rect(x, y, 5, 12, hex("#0f1c34")).ellipse(x + 2.5, y, 2.6, 3, hex("#0f1c34"));
  for (const [x, y] of [[69, 54], [70, 72], [144, 40], [144, 62], [107, 80]] as const) p.rect(x, y, 2, 4, r.chance(0.7) ? hex("#ffbe62") : hex("#f08a3c"));
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("dark-fantasy/knights-rest", W, H);
  const s = starfield();
  art.add("sky", sky(), { trim: false }).add("stars", s.calm).add("twinkle", s.lively);

  const { x, y, r } = MOON;
  const disc = moon(r, ramp("#8c93a8", "#b1b2b8", "#cfcabf", "#e6dec6", "#f6efd6"), { seed: 8 });
  art.add("moon", disc, { x: x - (disc.w >> 1), y: y - (disc.h >> 1), trim: false });
  const g = new Px(420, 420);
  g.each((i, j, k) => {
    const d = Math.hypot(i - 210, j - 210);
    if (d < r - 2) return;
    const v = Math.pow(clamp(1 - (d - r) / 112), 3.2);
    const st = Math.floor(v * 9 + bayer4(i, j)) / 9;
    if (st > 0) g.d.set([104 * st, 108 * st, 122 * st, 255], k);
  });
  art.add("moonGlow", g, { x: x - 210, y: y - 210 });

  const digits = new Outline(new URL("../fonts/UnifrakturCook-Bold.ttf", import.meta.url)).digits(37, (_, yy) => (yy < 15 ? hex("#26305a") : hex("#1b2347")), { pad: 1, width: 22 });
  // a light edge below and to the right makes the numerals look carved
  addDigits(art, digits.map((d) => { const c = new Px(d.w, d.h); c.blit(d, 1, 1, { map: () => hex("#fffbe8") }).blit(d, 0, 0); return c; }));

  const mist = hex("#3b6183");
  art.add("far", N.mountains(W, 190, { seed: 41, scale: 150, peak: 0.98, tones: ramp("#152a4a", "#1c3557", "#254467", "#325779", "#4a718f"), mist, mistAt: 0.4, light: 0.6, profile: (i) => 0.74 + 0.34 * smooth(230, 60, i) + 0.2 * smooth(420, 560, i) }), { x: 0, y: 228 });
  art.add("castle", castle(), { x: 128, y: 222 });
  art.add("near", N.mountains(W, 150, { seed: 77, scale: 90, peak: 0.8, tones: ramp("#0d1c36", "#122541", "#19304d", "#223d5a"), mist: hex("#2c4d6d"), mistAt: 0.5, light: 0.6, profile: (i) => 0.5 + 0.5 * smooth(360, 120, i) * smooth(-40, 90, i) + 0.4 * smooth(520, 800, i) }), { x: 0, y: 290 });
  art.add("mistFar", cloudBank(900, 46, ramp("#2f5272", "#3f668a", "#5a83a3"), { seed: 91, cover: 0.6, sx: 150, sy: 14, ly: -2, lx: 0, top: 0.4, bottom: 0.5 }), { trim: false });
  art.add("mistNear", cloudBank(900, 40, ramp("#23405f", "#305474", "#456f8f"), { seed: 95, cover: 0.58, sx: 180, sy: 13, ly: -2, lx: 0, top: 0.4, bottom: 0.5 }), { trim: false });
  art.add("clouds", cloudBank(1000, 70, ramp("#101f3e", "#1a2f54", "#2b4870", "#4a6f94"), { seed: 97, cover: 0.52, sx: 200, sy: 15, ly: -2, lx: 0, top: 0.4, bottom: 0.4 }), { trim: false });
  art.add("woods", N.treeline(W, 86, { seed: 55, tones: ramp("#14294a", "#0e1f3a", "#0a172c"), kind: "mix", min: 24, max: 62, step: 9, ground: (i) => 74 + 8 * Math.sin(i / 60) }), { x: 0, y: 324 });

  // two poses of the breathing knight; the chest area is swapped, everything else is shared
  const at = { x: 396, y: 306, w: 150, h: 150 };
  const poses = [0, 1].map((breath) => foreground(breath).light(LIGHTS, LIT));
  poses.forEach((p, i) => {
    art.add(`chest${i}`, p.base.crop(at.x, at.y, at.w, at.h), { x: at.x, y: at.y, trim: false });
    art.add(`chest${i}+fire`, p.groups.fire.crop(at.x, at.y, at.w, at.h), { x: at.x, y: at.y, trim: false });
  });
  const lit = poses[0];
  for (let y = at.y; y < at.y + at.h; y++) for (let x = at.x; x < at.x + at.w; x++) lit.groups.fire.erase(x, y);
  art.add("fore", lit.base);
  for (const [k, p] of Object.entries(lit.groups)) art.add(`fore+${k}`, p);
  for (const [k, e] of Object.entries(lit.glow)) if (k !== "static" && e.some((v) => v > 0)) art.add(`glow+${k}`, halo(e, W, H, k === "rune" ? 2.4 : 0.7));

  art.frames("fire", N.flames(46, 62, 12, ramp("#8a1c14", "#c93a16", "#f0641c", "#ff9a2c", "#ffc850", "#ffeda6", "#fffbe6")));
  art.add("fireGlow", glow(110, hex("#ff8a3a"), 0.42), { trim: false });
  art.frames("puff", puffs(hex("#7f8cab")));
  art.add("spark", spark(), { trim: false });
  art.add("grass", N.grassStrip(W, 46, ramp("#0b1a24", "#10262c", "#163434"), { seed: 5, tall: 0.95, flowers: ramp("#c8742c", "#4a74b8") }), { x: 0, y: H - 44 });
  // small wisps count the sessions finished today
  const wisp = glow(15, hex("#7fd4ff"), 0.9);
  art.add("wisp", wisp, { trim: false });
  return art;
}
export { lerp };
