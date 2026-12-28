import { type RGB, hex, ramp } from "../lib/color";
import { Ink, type Knot, type Stuff } from "../lib/ink";
import { rng } from "../lib/noise";
import { Px } from "../lib/px";

/** A horned knight seen from behind, with a great sword across his back and a lantern. (0, 0) is the ground. */
const STEEL: Stuff = { tones: ramp("#07080f", "#0f121d", "#1a2030", "#2a3448", "#445169", "#6d7f96", "#a5b7c4", "#e2eef0"), mid: 0.25, gain: 0.6, shine: 0.55, back: 0.12, line: hex("#04050a") };
const CAPE: Stuff = { tones: ramp("#0c0509", "#1d0a12", "#38101a", "#5c1822", "#84262c", "#b0443e"), mid: 0.34, gain: 0.8, grit: 0.05, line: hex("#060306") };
const FUR: Stuff = { tones: ramp("#0f0f14", "#212229", "#393a42", "#5a5a60", "#87868a"), mid: 0.4, gain: 0.7, line: hex("#060608") };
const BLADE: Stuff = { tones: ramp("#1a2130", "#334055", "#5b6d82", "#90a5b2", "#cfdedf", "#ffffff"), mid: 0.5, gain: 0.6, line: hex("#05060a") };
const GOLD: Stuff = { tones: ramp("#1a100a", "#46300f", "#7e5c22", "#bd933c", "#f2da88"), mid: 0.42, gain: 0.7, shine: 0.6, line: hex("#080504") };
const HORN: Stuff = { tones: ramp("#17130f", "#352c22", "#5e5140", "#928266", "#cfc09a"), mid: 0.44, gain: 0.8, line: hex("#070605") };
export const LANTERN = { x: 47, y: -47 };

export function pilgrim() {
  const f = new Ink(140, 170, 62, 162), r = rng(5), D: RGB = STEEL.tones[0], E = STEEL.tones[5];
  f.light = { x: 0.15, y: -0.86, z: 0.4 };
  for (const s of [-1, 1]) {
    f.band([[s * 9, -40, 15], [s * 11, -22, 15], [s * 12, -5, 10]], STEEL, { round: 7 });
    f.piece([[s * 6, -8], [s * 17, -8], [s * 20, 2, 1], [s * 5, 2, 1]], STEEL, { round: 4 }).seam([[s * 5, -3], [s * 19, -3]], D, E);
  }
  // the arm with the lantern
  f.band([[24, -88, 15], [34, -72, 13], [38, -62, 11]], STEEL, { round: 6 }).band([[38, -64, 12], [44, -62, 10], [47, -61, 8]], STEEL, { round: 5 });
  // cape with a torn hem
  const hem: Knot[] = [];
  for (let x = 33; x >= -36; x -= 4.6) hem.push([x, -8 + r.range(-12, 6) - Math.abs(x) * 0.1, 1]);
  f.piece([[-20, -104], [0, -108], [20, -104], [27, -80], [28, -48], ...hem, [-32, -48], [-28, -80]], CAPE, { round: 13 });
  for (const [a, b, c, d] of [[-14, -18, -23, -28], [-6, -8, -11, -15], [3, 3, 2, 1], [11, 14, 16, 17], [17, 21, 24, 27]]) {
    f.seam([[a, -98], [b, -72], [c, -44], [d, -12]], CAPE.tones[0], CAPE.tones[4], 1, 0);
    f.on([[a + 2.5, -88], [b + 3, -66], [c + 3.5, -40]], CAPE.tones[3], 2, 1);
  }
  // other arm hangs
  f.band([[-26, -88, 14], [-33, -70, 13], [-34, -52, 11]], STEEL, { round: 6 }).band([[-34, -54, 11], [-33, -40, 9]], STEEL, { round: 5 }).oval(-34, -67, 6, 6, STEEL, { round: 5 });
  // shoulders with points
  for (const s of [-1, 1]) {
    const k = (l: readonly Knot[]) => l.map(([x, y, c]) => [x * s, y, c] as Knot);
    f.piece(k([[17, -90], [34, -88], [42, -80, 1], [32, -76], [20, -78]]), STEEL, { round: 4 });
    f.piece(k([[16, -100], [32, -98], [44, -88, 1], [32, -84], [18, -87]]), STEEL, { round: 5 });
    f.piece(k([[12, -108], [24, -111], [36, -105], [46, -95, 1], [34, -92], [16, -96]]), STEEL, { round: 6 });
    f.seam(k([[14, -101], [28, -101], [42, -96]]), D, E, 0, -1);
    f.piece(k([[25, -109], [32, -121, 1], [33, -106]]), STEEL, { round: 2 });
  }
  // fur round the neck
  f.piece([[-22, -108], [-10, -114], [10, -114], [22, -108], [18, -97], [0, -92], [-18, -97]], FUR, { round: 6 });
  for (let i = 0; i < 70; i++) { const x = r.range(-22, 22), y = -112 + r() * 17 + Math.abs(x) * 0.12; f.stroke([[x, y], [x + r.range(-1.5, 1.5) + x * 0.06, y + r.range(3, 6)]], FUR.tones[r.int(1, 4)]); }
  // helmet from behind, and horns
  for (const s of [-1, 1]) {
    f.band([[s * 9, -132, 8], [s * 19, -135, 7], [s * 26, -143, 5.4], [s * 27, -153, 3.4], [s * 23, -161, 1]], HORN, { round: 4 });
    for (const [x, y] of [[14, -134], [19, -136], [23, -140], [26, -146]]) f.dot(x * s, y - 2, HORN.tones[1], 1, 3);
  }
  f.piece([[-11, -118], [11, -118], [14, -106], [-14, -106]], { ...STEEL, mid: 0.14 }, { round: 5 }).mail(D, STEEL.tones[4]);
  f.piece([[0, -144], [-9, -141], [-13, -131], [-12.5, -120], [-13, -114, 1], [0, -111], [13, -114, 1], [12.5, -120], [13, -131], [9, -141]], STEEL, { round: 10 });
  f.seam([[-13, -121], [0, -118], [13, -121]], D, E).seam([[0, -143], [0, -131], [0, -119]], D, E, -1, 0).seam([[-12, -132], [0, -129], [12, -132]], D, STEEL.tones[4]);
  for (const x of [-9, -4, 4, 9]) f.dot(x, -116, GOLD.tones[3]);
  // the great sword, slung across
  const d = [0.47, -0.883], n = [0.883, 0.47], at = (u: number, v: number) => [-27 + d[0] * u + n[0] * v, -20 + d[1] * u + n[1] * v] as const;
  f.piece([[...at(-6, 0), 1], [...at(4, -5), 1], [...at(82, -5.5), 1], [...at(82, 5.5), 1], [...at(4, 5), 1]], BLADE, { round: 4 });
  f.on([at(0, 0), at(80, 0)], BLADE.tones[1], 1).on([at(4, -1.4), at(80, -1.4)], BLADE.tones[5]);
  f.band([[...at(82, -17), 4], [...at(84, -7), 5], [...at(84, 7), 5], [...at(82, 17), 4]], GOLD, { round: 3 });
  f.band([[...at(87, 0), 6], [...at(112, 0), 6]], { tones: ramp("#120a09", "#2b1913", "#4a2d1e", "#70482f"), mid: 0.5, gain: 0.7 }, { round: 3 });
  for (let u = 89; u < 111; u += 4) f.on([at(u, -4), at(u + 2, 4)], hex("#120a09"));
  f.oval(...at(115, 0), 5, 5, GOLD, { round: 4 });
  // baldric
  f.band([[-24, -98, 5], [0, -82, 5], [25, -62, 5]], { tones: ramp("#120a09", "#2b1913", "#4a2d1e", "#70482f"), mid: 0.44, gain: 0.7 }, { round: 2 });
  f.piece([[-4, -88, 1], [3, -84, 1], [1, -76, 1], [-6, -80, 1]], GOLD, { round: 2 });
  // lantern
  const { x, y } = LANTERN;
  f.oval(x, -61, 4.6, 4.6, STEEL, { round: 4 });
  f.stroke([[x, -58], [x, y - 8]], STEEL.tones[4]);
  f.piece([[x - 5, y - 5, 1], [x + 5, y - 5, 1], [x + 5, y + 7, 1], [x - 5, y + 7, 1]], { tones: ramp("#a04a14", "#ee9a30", "#ffd772", "#fff8d8"), mid: 0.66, gain: 0.3, line: hex("#080504") }, { round: 6 });
  for (const a of [-5, 0, 4]) f.stroke([[x + a, y - 5], [x + a, y + 6]], hex("#1a1210"));
  f.piece([[x - 7, y - 5, 1], [x, y - 11, 1], [x + 7, y - 5, 1]], STEEL, { round: 2 }).piece([[x - 7, y + 7, 1], [x + 7, y + 7, 1], [x + 6, y + 10, 1], [x - 6, y + 10, 1]], STEEL, { round: 2 });
  // moon on his left, the lantern on his right
  f.edge(null, { dx: -1, dy: 0, c: hex("#8fb0d8"), k: 0.8 }).edge(null, { dx: 0, dy: -1, c: hex("#8fb0d8"), k: 0.55 });
  f.edge(null, { dx: 1, dy: 0, c: hex("#ffb05c"), k: 0.8, where: (a, b) => Math.max(0, 1 - Math.hypot(a - 62 - x, b - 162 - y) / 62) });
  return f;
}

/** People in hoods with a lamp on a staff, seen from behind, from the biggest to a few pixels. The lamp is at (0.86 w, 0.12 h). */
export const hoods = (): Px[] => [40, 28, 19, 13, 9, 6].map((h) => {
  const w = Math.ceil(h * 0.72), wood = hex("#3a2a20"), e = hex("#7f92b8");
  if (h < 16) {
    const p = new Px(w, h), c = hex("#17111c"), m = w * 0.42;
    p.poly([[m, h * 0.06], [m + w * 0.2, h * 0.26], [w * 0.8, h * 0.42], [w * 0.8, h], [w * 0.04, h], [w * 0.04, h * 0.42], [m - w * 0.2, h * 0.26]], c).rim(-1, 0, () => e);
    p.rect(w * 0.86, h * 0.16, 1, h * 0.84, wood);
    return p;
  }
  const k = h / 40, f = new Ink(w, h, 12 * k, h, k), S: Stuff = { tones: ramp("#0b0810", "#1a1320", "#2f2230", "#4d3640", "#76524e"), mid: 0.4, gain: 0.85, line: hex("#060409") };
  f.light = { x: -0.7, y: -0.6, z: 0.4 };
  f.stroke([[12.5, -34], [12, 0]], wood);
  f.piece([[-9, -24], [0, -28], [9, -24], [12, -14], [11, -6], [12, 0, 1], [-11, 0, 1], [-10, -8], [-12, -15]], S, { round: 6 });
  for (const x of [-5, 0, 5]) f.seam([[x * 0.7, -20], [x, -10], [x * 1.2, 0]], S.tones[0], S.tones[3], 1, 0);
  f.piece([[6, -21], [13, -20], [13, -16], [6, -15]], S, { round: 2 });
  // the hood falls in a point between the shoulders
  f.piece([[1, -39, 1], [-5, -34], [-7, -28], [-10, -23, 1], [-4, -21], [0, -13, 1], [4, -21], [10, -23, 1], [7, -28], [6, -34]], S, { round: 5 });
  f.seam([[1, -37], [0, -28], [0, -16]], S.tones[0], S.tones[3], -1, 0);
  f.edge(null, { dx: -1, dy: 0, c: e, k: 0.6 });
  return f.p;
});
