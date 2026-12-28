import { type RGB, hex, ramp } from "../lib/color";
import { Ink, type Knot, type Stuff } from "../lib/ink";
import { rng } from "../lib/noise";

/** An elf and a black knight on both sides of a table. (0, 0) is the top of the table, in the middle of each one's seat. */
const SKIN: Stuff = { tones: ramp("#4a2a26", "#875040", "#c08660", "#e6b88a", "#f8dcb0", "#fff2d4"), mid: 0.6, gain: 0.55, line: hex("#1a0e0c") };
const HAIR: Stuff = { tones: ramp("#3a2c1a", "#6a5630", "#a08a50", "#cfbb78", "#efe2a8", "#fffbe0"), mid: 0.5, gain: 0.6, line: hex("#1c150e") };
const GREEN: Stuff = { tones: ramp("#0f1710", "#1c2a1a", "#2f4428", "#49643a", "#6f8a52", "#9fb478"), mid: 0.42, gain: 0.7, line: hex("#080c08") };
const WINE: Stuff = { tones: ramp("#17070b", "#320f16", "#561a22", "#7e2a2e", "#a84a42", "#ca7a62"), mid: 0.42, gain: 0.7, line: hex("#0a0406") };
const LEATHER: Stuff = { tones: ramp("#120b0a", "#25160f", "#3f2617", "#5f3d22", "#8a5f36", "#b8895a"), mid: 0.42, gain: 0.7, line: hex("#070406") };
const BLACK: Stuff = { tones: ramp("#050607", "#0b0d0e", "#151919", "#232a28", "#3a4540", "#5f6e64", "#95a594", "#d2dcc6"), mid: 0.25, gain: 0.56, shine: 0.55, back: 0.18, line: hex("#030404") };
const CLOTH: Stuff = { tones: ramp("#060707", "#0d0f0f", "#171b1a", "#252c29", "#39433d"), mid: 0.32, gain: 0.72, line: hex("#030404") };
const GOLD: Stuff = { tones: ramp("#1c1208", "#4a3212", "#83601f", "#c0953a", "#f2d982"), mid: 0.42, gain: 0.7, shine: 0.6, line: hex("#0b0705") };
const CLAY: Stuff = { tones: ramp("#1f130e", "#432a1c", "#6f4a30", "#a07048", "#cf9f6c"), mid: 0.45, gain: 0.7, line: hex("#0c0705") };
const LIGHT = { x: -0.35, y: -0.8, z: 0.48 };

/** She faces right, elbows on the table and a warm cup in both hands. */
export function elf(sun = false) {
  const f = new Ink(150, 240, 62, 122), r = rng(6);
  f.light = LIGHT;
  // skirt and legs under the table
  f.piece([[-30, 40], [-8, 34], [20, 36], [46, 42], [54, 56], [52, 84], [56, 110, 1], [22, 112, 1], [18, 78], [-8, 74], [-34, 66]], WINE, { round: 14 });
  for (const l of [[[4, 40], [26, 46], [34, 70], [34, 110]], [[-10, 42], [14, 52], [25, 74], [26, 110]], [[24, 40], [42, 50], [44, 76], [46, 110]]] as const) f.seam(l as unknown as Knot[], WINE.tones[0], WINE.tones[4], 1, 0);
  f.piece([[24, 108], [38, 108], [44, 114], [60, 116, 1], [60, 120, 1], [24, 120, 1]], LEATHER, { round: 4 });
  // back and bodice
  f.piece([[-8, -46], [8, -44], [16, -28], [15, -8], [14, 14], [20, 38, 1], [-24, 42, 1], [-18, 14], [-20, -14], [-16, -36]], GREEN, { round: 12 });
  f.piece([[-19, -2], [-4, 4], [15, -4], [14, 14], [19, 34, 1], [-22, 38, 1], [-17, 16]], LEATHER, { round: 9 });
  for (const y of [8, 15, 22, 29]) f.seam([[4, y], [15, y - 3]], LEATHER.tones[0], LEATHER.tones[5]);
  f.on([[-19, 0], [-4, 6], [15, -2]], GOLD.tones[3]);
  f.band([[-22, 34, 6], [0, 38, 6], [19, 33, 6]], LEATHER, { round: 3 }).oval(12, 35, 3, 3, GOLD, { round: 3 });
  // far arm
  f.band([[8, -34, 11], [24, -14, 10], [34, -6, 9]], { ...GREEN, mid: 0.2 }, { round: 5 });
  f.band([[34, -6, 9], [40, -22, 8], [44, -36, 6]], { ...LEATHER, mid: 0.24 }, { round: 4 });
  // neck and head
  f.piece([[-7, -62], [4, -60], [7, -48], [12, -42], [-8, -40], [-12, -46]], SKIN, { round: 6, mid: 0.36 });
  f.piece([[-10, -90], [2, -92], [10, -88], [12.5, -82, 1], [13, -78], [17, -72, 1], [13.5, -70], [14.5, -67, 1], [13, -65], [14, -62.5, 1], [11, -57, 1], [4, -56], [-4, -60], [-10, -70]], SKIN, { round: 7 });
  const px = (x: number, y: number, c: RGB, w = 1, h = 1) => f.dot(x, y, c, w, h), [s0, s1, s2, , s4] = SKIN.tones;
  px(5, -82, hex("#7d6a3c"), 6, 1); px(4, -81, hex("#a08a50"), 2, 1);
  px(6, -79, hex("#241612"), 6, 1); px(8, -78, hex("#f4efd8"), 2, 2); px(9, -78, hex("#2f6b4c"), 2, 2); px(6, -78, s1, 2, 1); px(7, -76, s2, 4, 1);
  px(13, -71, s1, 2, 1); px(11, -66, hex("#8a3034"), 3, 1); px(10, -65, hex("#c05a50"), 3, 1); px(9, -62, s2, 3, 1); px(3, -74, hex("#eda07c"), 4, 2); px(2, -73, s4); void s0;
  f.on([[-4, -60], [2, -58], [9, -58]], s1);
  // hair down her back to the bench
  f.piece([[8, -96], [-4, -101], [-17, -96], [-26, -82], [-30, -58], [-36, -30], [-42, 0], [-46, 34], [-42, 62], [-34, 74, 1], [-30, 58], [-22, 66, 1], [-20, 40], [-12, 48, 1], [-14, 14], [-13, -12], [-12, -38], [-8, -58], [-6, -72], [2, -84], [12, -88, 1]], HAIR, { round: 12 });
  for (let i = 0; i < 30; i++) { const u = r(), a = -26 + u * 26, k = r(); f.on([[a * 0.4 - 2, -98 + u * 2], [a * 0.95 - 3, -72], [-34 + u * 22, -30], [-42 + u * 27, 14], [-42 + u * 28 + r.range(-2, 2), 40 + k * 26]], HAIR.tones[k < 0.5 ? 1 : k < 0.86 ? 2 : 4]); }
  // fringe, lock in front of the shoulder
  f.piece([[-4, -100], [6, -97], [13, -88], [13, -82, 1], [7, -87], [1, -84], [-3, -76], [-5, -84]], HAIR, { round: 4 });
  f.on([[-2, -97], [6, -92], [11, -85]], HAIR.tones[5]).on([[-3, -93], [1, -89], [-1, -80]], HAIR.tones[1]);
  f.band([[-6, -78, 5], [-5, -58, 6], [-2, -38, 6], [2, -16, 5], [0, 2, 1]], HAIR, { round: 3 });
  f.on([[-6, -76], [-4, -50], [-1, -28], [1, -8]], HAIR.tones[5]);
  // long ear through the hair
  f.piece([[1, -76], [-4, -82], [-16, -90], [-30, -97, 1], [-22, -84], [-12, -74], [-3, -69]], SKIN, { round: 4 });
  f.on([[-1, -76], [-11, -83], [-24, -92]], s1);
  px(-3, -70, GOLD.tones[4], 1, 3);
  // flowers in the hair
  for (const [x, y] of [[-6, -90], [-12, -87], [-9, -94]]) { px(x - 1, y, hex("#e79aa6"), 3, 1); px(x, y - 1, hex("#f7c9cc"), 1, 3); px(x, y, hex("#c04a5c")); }
  // near arm: sleeve, elbow on the wood, bracer
  f.piece([[-12, -42], [0, -46], [10, -38], [18, -22], [28, -8], [26, 0], [12, 1], [0, -8], [-10, -22]], GREEN, { round: 8 });
  f.seam([[-4, -34], [6, -20], [16, -6]], GREEN.tones[0], GREEN.tones[4], 0, -1).seam([[4, -36], [14, -22], [22, -8]], GREEN.tones[1]);
  f.band([[-9, -36, 3], [0, -31, 3], [9, -34, 3]], { ...GOLD, mid: 0.36 }, { round: 2 });
  f.band([[21, -5, 11], [32, -18, 10], [41, -33, 7]], LEATHER, { round: 5 });
  for (const [x, y] of [[26, -10], [31, -16], [36, -23]]) f.seam([[x - 5, y - 4], [x + 4, y + 4]], LEATHER.tones[0], LEATHER.tones[5], 1, 0);
  // cup between the hands
  f.piece([[42, -52, 1], [60, -52, 1], [57, -38], [51, -34], [45, -38]], CLAY, { round: 5 });
  f.stroke([[43, -52], [59, -52]], CLAY.tones[4]); f.on([[44, -46], [58, -46]], GOLD.tones[2]);
  f.piece([[38, -34], [40, -44], [45, -48], [50, -46], [50, -40], [47, -34], [42, -30]], SKIN, { round: 4 });
  for (const y of [-45, -42, -39]) { f.band([[44, y, 3.2], [50, y - 0.5, 3], [54, y + 0.5, 2.4]], SKIN, { round: 2 }); }
  f.edge(null, { dx: -1, dy: 0, c: hex(sun ? "#ffe9a0" : "#f7efc4"), k: sun ? 0.9 : 0.35 });
  return f;
}

/** He faces left, far too big for the bench, bent over the table. */
export function black(sun = false) {
  const f = new Ink(200, 262, 88, 140), r = rng(8);
  f.light = { x: -0.62, y: -0.62, z: 0.46 };
  const S = BLACK.tones, D = S[0], E = S[5], M = S[4];
  // cloak down his back to the floor
  const hem: Knot[] = [];
  for (let x = 102; x > 26; x -= 8) hem.push([x, 112 + r.range(-8, 5), 1]);
  f.piece([[0, -78], [26, -86], [54, -72], [74, -42], [84, 0], [92, 54], ...hem, [22, 60], [20, 0], [8, -40]], CLOTH, { round: 18 });
  for (const [a, b, c, d] of [[44, 60, 66, 70], [56, 72, 80, 90], [32, 44, 46, 46], [24, 32, 34, 32], [50, 66, 74, 80]]) f.seam([[a, -66], [b, -14], [c, 40], [d, 106]], D, CLOTH.tones[4], -1, 0);
  // far leg, then hip and near leg
  f.band([[10, 42, 26], [-20, 40, 22], [-34, 44, 18]], BLACK, { mid: 0.12 }).band([[-34, 46, 18], [-32, 80, 16], [-32, 110, 12]], BLACK, { mid: 0.12 });
  f.piece([[-42, 106], [-26, 106], [-24, 116, 1], [-58, 117, 1], [-54, 110]], BLACK, { mid: 0.12, round: 4 });
  f.band([[24, 44, 34], [0, 42, 30], [-16, 46, 23]], BLACK, { round: 12 });
  f.seam([[8, 30], [6, 44], [10, 58]], D, E, -1, 0).seam([[-2, 30], [-5, 44], [-2, 56]], D, M, -1, 0);
  f.band([[-14, 52, 22], [-10, 80, 21], [-8, 108, 14]], BLACK, { round: 9 });
  f.seam([[-21, 58], [-17, 84], [-13, 106]], E, undefined);
  f.piece([[-18, 102], [0, 102], [6, 112], [4, 119, 1], [-40, 120, 1], [-36, 113], [-24, 108]], BLACK, { round: 5 });
  for (const x of [-10, -17, -24]) f.seam([[x + 2, 106], [x, 119]], D, E, 1, 0);
  f.piece([[-30, 38], [-18, 32], [-6, 38], [-4, 50], [-14, 60], [-28, 56]], BLACK, { round: 8 });
  f.piece([[-26, 36], [-34, 26, 1], [-18, 33]], BLACK, { round: 3 }).seam([[-29, 48], [-17, 51], [-5, 46]], D, E);
  // skirt of plates
  f.piece([[-6, 18], [26, 12], [46, 22], [50, 46], [24, 58], [-2, 50]], BLACK, { round: 10 }).seam([[-4, 32], [22, 32], [48, 28]], D, E).seam([[-3, 44], [24, 46], [50, 38]], D, M);
  // body bent forward
  f.piece([[-26, -60], [0, -80], [28, -80], [48, -58], [52, -24], [46, 10], [34, 28], [2, 26], [-12, 8], [-24, -20], [-32, -42]], BLACK, { round: 18 });
  f.seam([[-26, -20], [0, -8], [40, -18]], D, E).seam([[-16, 2], [8, 11], [44, 4]], D, M).seam([[-8, 14], [12, 20], [38, 16]], D, M);
  // far arm along the table to the mug
  f.band([[-22, -46, 18], [-40, -22, 16], [-54, -10, 13], [-76, -8, 10]], BLACK, { mid: 0.12 });

  // near arm: over the table, fist round the mug
  f.band([[14, -46, 25], [12, -24, 23], [4, -8, 20]], BLACK, { round: 9 });
  f.seam([[0, -30], [12, -25], [25, -29]], D, E);
  f.band([[4, -10, 20], [-24, -9, 19], [-52, -7, 13]], BLACK, { round: 8 });
  f.seam([[-2, -19], [-26, -18], [-50, -13]], E, undefined).seam([[-14, -18], [-12, -8], [-15, 1]], D, M, 1, 0).seam([[-30, -18], [-28, -8], [-31, 0]], D, M, 1, 0);
  f.piece([[-6, -20], [8, -22], [18, -12], [14, 1], [-2, 2], [-10, -8]], BLACK, { round: 7 });
  f.piece([[10, -20], [26, -24, 1], [16, -8]], BLACK, { round: 3 });
  // mug
  f.piece([[-82, -25, 1], [-62, -25, 1], [-63, -1, 1], [-81, -1, 1]], CLAY, { round: 6 }).seam([[-82, -20], [-62, -20]], D, CLAY.tones[3]).seam([[-81, -6], [-63, -6]], D, CLAY.tones[3]);
  f.stroke([[-81, -26], [-63, -26]], CLAY.tones[4]);
  f.piece([[-48, -16], [-46, 1], [-56, 2], [-59, -14]], BLACK, { round: 4 }).seam([[-50, -16], [-49, 1]], D, E, 1, 0);
  for (const y of [-18, -13, -8, -3]) f.band([[-56, y + 1, 6], [-66, y - 0.5, 5.6], [-74, y + 1, 4]], BLACK, { round: 3 });

  // shoulder with thorns
  f.piece([[-6, -46], [14, -50], [34, -40], [30, -28], [12, -34], [-6, -32]], BLACK, { round: 5 });
  f.piece([[-10, -58], [14, -62], [38, -50], [36, -38], [14, -46], [-8, -44]], BLACK, { round: 6 });
  f.piece([[-14, -68], [2, -86], [26, -86], [42, -68], [42, -50], [16, -58], [-10, -54]], BLACK, { round: 11 });
  f.seam([[-12, -60], [14, -65], [41, -56]], D, E, 0, -1);
  for (const [x, y, a, b] of [[6, -84, 4, -106], [20, -86, 26, -110], [33, -78, 46, -98]]) f.piece([[x - 5, y + 3], [a, b, 1], [x + 5, y + 4]], BLACK, { round: 3 });
  // collar of the cloak
  f.piece([[-26, -62], [-8, -80], [16, -92], [40, -84], [58, -62], [40, -72], [16, -78], [-4, -68], [-22, -54]], CLOTH, { round: 6 }).seam([[-20, -60], [0, -76], [22, -84], [46, -74]], D, CLOTH.tones[4]);

  f.move(13, 9);
  // helmet: thorns swept back, long beak, one narrow eye
  for (const [x, y, a, b, c, d] of [[-18, -102, 6, -118, 28, -116], [-22, -108, -2, -128, 20, -134], [-28, -112, -14, -134, 4, -148], [-34, -114, -28, -134, -16, -150], [-40, -112, -42, -128, -36, -142], [-18, -96, 8, -106, 30, -101]]) f.band([[x, y, 9], [a, b, 5], [c, d, 1]], BLACK, { round: 4 });
  f.piece([[-10, -88], [-4, -102], [-16, -114], [-34, -118], [-48, -110], [-56, -98], [-54, -82], [-40, -72], [-20, -70]], BLACK, { round: 13 });
  f.seam([[-22, -116], [-28, -104], [-22, -90], [-26, -74]], D, M, 1, 0);
  f.piece([[-34, -108], [-50, -108], [-60, -95], [-69, -78], [-73, -62, 1], [-62, -61], [-50, -65], [-38, -72], [-30, -88]], BLACK, { round: 8 });
  f.seam([[-48, -104], [-58, -90], [-66, -75], [-71, -64]], E, undefined).seam([[-36, -80], [-50, -73], [-66, -65]], D, E);
  f.piece([[-38, -94], [-50, -92], [-60, -84, 1], [-50, -84], [-40, -87]], { ...BLACK, mid: 0 }, { round: 3 });
  f.dot(-52, -89, hex("#c9a13c"), 4, 1).dot(-51, -90, hex("#ffe78a"), 2, 1);
  for (const [x, y] of [[-56, -72], [-52, -74], [-48, -76], [-60, -69]]) f.dot(x, y, D, 1, 3);
  f.move(6, 4);
  f.piece([[-30, -72], [-14, -76], [-4, -70], [-10, -60], [-28, -58]], BLACK, { round: 5 }).seam([[-29, -64], [-8, -66]], D, E);
  f.move();
  f.edge(null, { dx: -1, dy: 0, c: hex(sun ? "#ffc56a" : "#93a48e"), k: sun ? 0.85 : 0.6 }).edge(null, { dx: 0, dy: -1, c: hex(sun ? "#ffd28a" : "#93a48e"), k: sun ? 0.7 : 0.45 });
  return f;
}
