import { type RGB, hex, ramp } from "../lib/color";
import { Ink, type Stuff } from "../lib/ink";

/** A knight in black, sitting on a rock with the head down and the sword at his back. (0, 0) is the hip. */
const STEEL: Stuff = { tones: ramp("#07080d", "#10131b", "#1b202c", "#2c3443", "#46525f", "#6f7f88", "#a9b8b6", "#e6ecdc"), mid: 0.27, gain: 0.58, shine: 0.62, back: 0.26, grit: 0.03, line: hex("#050609") };
const MAIL: Stuff = { tones: ramp("#08090e", "#12151d", "#1f2530", "#323b47"), mid: 0.4, gain: 0.8, line: hex("#050609") };
const CLOTH: Stuff = { tones: ramp("#0b0709", "#1c0c11", "#331218", "#541b20", "#7a2a29", "#a2443a"), mid: 0.34, gain: 0.72, grit: 0.06, line: hex("#050609") };
const LEATHER: Stuff = { tones: ramp("#120b0a", "#25160f", "#3f2617", "#5f3d22", "#8a5f36"), mid: 0.45, gain: 0.7, line: hex("#070406") };
const GOLD: Stuff = { tones: ramp("#1c1208", "#4a3212", "#83601f", "#c0953a", "#f2d982"), mid: 0.42, gain: 0.7, shine: 0.6, line: hex("#0b0705") };
const BLADE: Stuff = { tones: ramp("#1c232c", "#37434f", "#5d6d78", "#8fa2a8", "#c9d6d2", "#f4f7ea"), mid: 0.5, gain: 0.5, line: hex("#07080c") };
export const ROCK: Stuff = { tones: ramp("#14161a", "#22262a", "#363b3c", "#52574f", "#75786a", "#a1a28d"), mid: 0.42, gain: 0.7, grit: 0.12, facet: 15, line: hex("#0b0c0f") };
const DARK: RGB = hex("#050609"), EDGE: RGB = hex("#6f7f88"), SOFT: RGB = hex("#3b4653");

export function knight() {
  const f = new Ink(230, 220, 122, 128);
  f.light = { x: -0.5, y: -0.78, z: 0.42 };
  // the cloak behind him, down over the rock
  f.piece([[-8, -66], [14, -66], [28, -48], [36, -20], [44, 14], [58, 48], [84, 74, 1], [60, 80], [30, 78], [10, 70], [4, 20], [-6, -20]], CLOTH, { round: 16 });
  for (const l of [[[18, -58], [28, -20], [40, 30], [66, 76]], [[10, -56], [22, -10], [32, 40], [48, 79]], [[24, -44], [36, 0], [50, 44], [76, 74]]] as const) f.seam(l as never, CLOTH.tones[0], CLOTH.tones[3], -1, 0);
  // rock
  f.piece([[-26, 16, 1], [-8, 8], [22, 8], [46, 16, 1], [58, 36], [64, 62, 1], [50, 78], [-10, 80], [-30, 66], [-34, 36]], ROCK, { round: 13 });

  // far leg
  f.band([[-6, 4, 26], [-34, -4, 24], [-60, -4, 18]], STEEL, { mid: 0.12 });
  f.band([[-66, 0, 19], [-70, 26, 19], [-68, 52, 13]], STEEL, { mid: 0.14 });
  f.piece([[-76, 48], [-62, 48], [-60, 62], [-74, 68], [-98, 70, 1], [-96, 64], [-84, 58]], STEEL, { mid: 0.12, round: 5 });
  f.oval(-66, -4, 12, 12, STEEL, { mid: 0.14 });
  // far arm, over the far knee
  f.band([[-34, -44, 16], [-52, -26, 14], [-68, -12, 12]], STEEL, { mid: 0.12 });

  // body: mail skirt, belly, breast
  f.piece([[-24, -14], [10, -16], [20, 2], [18, 18], [-8, 24], [-30, 14]], MAIL, { round: 12 }).mail(DARK, SOFT);
  f.piece([[-46, -52], [-36, -64], [-12, -68], [10, -60], [18, -40], [16, -18], [8, -6], [-16, -4], [-30, -14], [-40, -32]], STEEL, { round: 18 });
  f.seam([[-38, -30], [-14, -22], [17, -30]], DARK, SOFT);
  f.seam([[-32, -18], [-8, -11], [14, -17]], DARK, SOFT);
  f.seam([[-12, -64], [-22, -44], [-20, -22]], DARK, SOFT, -1, 0);
  // belt
  f.band([[-26, -10, 5], [-6, -3, 5], [14, -10, 5]], LEATHER, { round: 3 });
  f.piece([[-12, -7, 1], [-4, -5, 1], [-4, 2, 1], [-12, 0, 1]], GOLD, { round: 2 });
  // skirt of plates over the hip
  f.piece([[-26, -4], [-4, 0], [-10, 16], [-34, 12]], STEEL, { round: 6 }).seam([[-31, 5], [-7, 8]], DARK, EDGE);
  f.piece([[-8, -2], [16, -8], [24, 12], [4, 22], [-12, 16]], STEEL, { round: 7, mid: 0.18 }).seam([[-10, 8], [20, 3]], DARK, EDGE).seam([[-10, 14], [23, 9]], DARK, SOFT);

  // near leg
  f.band([[0, 12, 31], [-26, 6, 29], [-52, 2, 21]], STEEL, { round: 12 });
  f.seam([[-14, -6], [-10, 10], [-14, 25]], DARK, EDGE, -1, 0);
  f.seam([[-26, -8], [-23, 6], [-27, 21]], DARK, SOFT, -1, 0);
  f.band([[-50, 10, 22], [-52, 36, 23], [-46, 64, 15]], STEEL, { round: 10 });
  f.seam([[-60, 16], [-59, 40], [-51, 62]], EDGE, undefined);
  f.seam([[-44, 14], [-43, 40], [-42, 62]], DARK, SOFT, 1, 0);
  f.piece([[-55, 58], [-39, 58], [-34, 70], [-38, 78, 1], [-80, 80, 1], [-78, 74], [-64, 66]], STEEL, { round: 6 });
  for (const x of [-48, -55, -62, -69]) f.seam([[x + 3, 62 + (-48 - x) * 0.35], [x, 71], [x + 1, 79]], DARK, EDGE, 1, 0);
  f.band([[-57, 57, 5], [-46, 61, 5], [-37, 57, 5]], STEEL, { round: 2 });
  // knee
  f.piece([[-68, -2], [-60, -13], [-46, -13], [-38, -2], [-38, 9], [-50, 18], [-63, 14]], STEEL, { round: 9 });
  f.seam([[-66, 6], [-52, 10], [-39, 3]], DARK, EDGE);
  f.piece([[-46, -8], [-36, -10], [-32, 2], [-38, 10], [-46, 6]], STEEL, { round: 4 });
  f.dot(-41, -1, GOLD.tones[3], 2, 2);

  // near arm: upper arm, elbow, forearm to the clasped hands
  f.band([[-2, -44, 21], [0, -28, 20], [-4, -14, 17]], STEEL, { round: 9 });
  f.seam([[-13, -26], [-2, -22], [10, -27]], DARK, SOFT);
  f.band([[-6, -14, 17], [-30, -15, 17], [-54, -18, 11]], STEEL, { round: 8 });
  f.seam([[-14, -24], [-36, -23], [-52, -23]], EDGE, undefined);
  f.seam([[-20, -7], [-38, -10], [-52, -14]], DARK, SOFT);
  f.oval(-3, -13, 10, 10, STEEL, { round: 8 });
  f.piece([[2, -20], [12, -23], [10, -12], [12, -2], [2, -6]], STEEL, { round: 4 });
  f.dot(-4, -14, GOLD.tones[3], 2, 2);
  // gauntlets
  f.piece([[-46, -26], [-44, -9], [-55, -9], [-58, -25]], STEEL, { round: 5 }).seam([[-47, -26], [-47, -9]], DARK, EDGE, 1, 0);
  f.piece([[-56, -25], [-70, -25], [-79, -17], [-80, -7], [-70, -4], [-56, -9]], STEEL, { round: 6 });
  for (const y of [-19, -14, -9]) f.seam([[-80, y + 1], [-72, y - 1], [-64, y]], DARK, EDGE);
  f.seam([[-66, -24], [-64, -16], [-67, -6]], DARK, SOFT, 1, 0);
  f.band([[-60, -24, 6], [-70, -20, 6], [-76, -13, 5]], STEEL, { round: 3 });

  // shoulder, three plates
  f.piece([[-18, -40], [2, -43], [14, -36], [12, -26], [-2, -29], [-17, -28]], STEEL, { round: 5 });
  f.piece([[-22, -50], [2, -52], [18, -42], [16, -32], [0, -37], [-20, -36]], STEEL, { round: 6 });
  f.piece([[-26, -58], [-10, -70], [8, -68], [21, -54], [20, -42], [2, -47], [-22, -45]], STEEL, { round: 10 });
  f.seam([[-24, -50], [-8, -58], [10, -56], [20, -48]], DARK, EDGE, 0, -1);
  for (const [x, y] of [[-16, -51], [-4, -54], [8, -52]] as const) f.dot(x, y, GOLD.tones[3], 1, 1);
  // cloak fastened over the shoulder
  f.piece([[-34, -66], [-14, -76], [8, -72], [22, -58], [26, -44], [14, -58], [-6, -64], [-26, -58], [-40, -54]], CLOTH, { round: 6 });
  f.seam([[-32, -62], [-10, -70], [12, -64]], CLOTH.tones[0], CLOTH.tones[4]);

  f.move(9, 7);
  // helmet, bowed: skull, comb, visor with its slit and holes
  f.piece([[-34, -58], [-26, -72], [-30, -84], [-44, -60], [-46, -50]], MAIL, { round: 6 }).mail(DARK, SOFT);
  f.piece([[-28, -76], [-30, -92], [-42, -103], [-58, -102], [-68, -92], [-70, -82], [-58, -72], [-40, -64], [-30, -64]], STEEL, { round: 14 });
  f.seam([[-34, -97], [-46, -88], [-58, -78]], DARK, SOFT, 0, 1);
  f.piece([[-46, -92], [-60, -97], [-70, -90], [-76, -74], [-74, -56, 1], [-62, -54], [-46, -62], [-40, -76]], STEEL, { round: 9 });
  f.on([[-74, -78], [-62, -78], [-48, -83]], DARK, 2);
  f.on([[-74, -80], [-62, -80], [-48, -85]], EDGE);
  f.seam([[-71, -88], [-69, -72], [-72, -57]], EDGE, undefined);
  for (const [x, y] of [[-66, -70], [-62, -71], [-58, -72], [-65, -65], [-61, -66], [-57, -67], [-64, -60], [-60, -61]] as const) f.dot(x, y, DARK, 1, 2);
  f.oval(-43, -79, 3.6, 3.6, GOLD, { round: 3 });
  // gorget
  f.move();
  f.piece([[-46, -62], [-30, -68], [-20, -64], [-24, -54], [-46, -50]], STEEL, { round: 5 }).seam([[-46, -56], [-22, -60]], DARK, EDGE);
  f.edge(null, { dx: 0, dy: -1, c: hex("#9fb0ae"), k: 0.55 });
  return f;
}

/** Driven into the ground behind the rock. (0, 0) is where the blade goes in. */
export function sword() {
  const f = new Ink(80, 190, 14, 180);
  f.light = { x: -0.6, y: -0.6, z: 0.5 };
  const d = [0.268, -0.963], n = [0.963, 0.268], at = (u: number, v: number) => [d[0] * u + n[0] * v, d[1] * u + n[1] * v] as const;
  f.piece([[...at(0, -4.5), 1], [...at(106, -5.5), 1], [...at(106, 5.5), 1], [...at(0, 4.5), 1]], BLADE, { round: 4 });
  f.on([at(0, 0), at(106, 0)], BLADE.tones[1]);
  f.on([at(0, -1), at(106, -1)], BLADE.tones[4]);
  f.band([[...at(108, -22), 5], [...at(106, -10), 5], [...at(105, 0), 7], [...at(106, 10), 5], [...at(108, 22), 5]], GOLD, { round: 3 });
  f.oval(...at(108, -23), 3.5, 3.5, GOLD, { round: 3 }).oval(...at(108, 23), 3.5, 3.5, GOLD, { round: 3 });
  f.band([[...at(109, 0), 7], [...at(126, 0), 8], [...at(142, 0), 6]], LEATHER, { round: 4 });
  for (let u = 112; u < 142; u += 4) f.on([at(u, -4), at(u + 3, 4)], LEATHER.tones[0]);
  f.oval(...at(147, 0), 6, 6, GOLD, { round: 5 }).dot(at(147, 0)[0] - 1, at(147, 0)[1] - 1, hex("#a51f24"), 2, 2);
  return f;
}
