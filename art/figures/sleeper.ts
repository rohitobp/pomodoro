import { type RGB, hex, ramp } from "../lib/color";
import { Ink, type Knot, type Stuff } from "../lib/ink";
import { rng } from "../lib/noise";

/** A young knight asleep on his back, drawn as if he stood in front of us and then laid down. (0, 0) is his chest. */
const STEEL: Stuff = { tones: ramp("#15181f", "#262c36", "#3d4753", "#5b6975", "#84949b", "#b3c1bf", "#dfe7da", "#ffffee"), mid: 0.44, gain: 0.62, shine: 0.45, back: 0.16, line: hex("#0c0e12") };
const MAIL: Stuff = { tones: ramp("#14171d", "#272d35", "#424c55", "#66747a"), mid: 0.48, gain: 0.8, line: hex("#0c0e12") };
const CLOAK: Stuff = { tones: ramp("#1a070c", "#360f16", "#5c1a20", "#86292a", "#ad4438", "#cf6d54"), mid: 0.4, gain: 0.8, line: hex("#0d0508") };
const LEATHER: Stuff = { tones: ramp("#1a0f0b", "#352016", "#5a3822", "#855633", "#b27f50"), mid: 0.46, gain: 0.7, line: hex("#0a0504") };
const SKIN: Stuff = { tones: ramp("#4a2620", "#86503c", "#bd805c", "#e2ab80", "#f5cfa2", "#ffe9c6"), mid: 0.62, gain: 0.55, line: hex("#1c0e0c") };
const HAIR: Stuff = { tones: ramp("#170c09", "#2f1a11", "#50301c", "#7a4c2a", "#a87344", "#d09c62"), mid: 0.42, gain: 0.7, line: hex("#0f0705") };
const GOLD: Stuff = { tones: ramp("#2a1a0a", "#6a4818", "#a87c2c", "#dcb452", "#fbe79c"), mid: 0.46, gain: 0.7, shine: 0.5, line: hex("#100906") };
const BLADE: Stuff = { tones: ramp("#2a333c", "#4b5a65", "#7b8d95", "#adbdbc", "#dfe8dc", "#ffffff"), mid: 0.56, gain: 0.5, line: hex("#0c0e12") };
const D: RGB = hex("#0c0e12"), E: RGB = hex("#c4d0ca"), M: RGB = hex("#84949b");
const flip = (k: readonly Knot[], s: number) => k.map(([x, y, c]) => [x * s, y, c] as Knot);

export function sleeper(turn = -1.02) {
  const f = new Ink(330, 270, 128, 116), r = rng(3);
  f.turn = turn;
  f.light = { x: -0.55, y: -0.7, z: 0.5 };

  // the sword at his side
  f.move(4, 0);
  f.piece([[66, 30, 1], [77, 29, 1], [88, 158, 1], [84.5, 168, 1], [80, 159, 1]], BLADE, { round: 4 }).on([[72, 32], [84, 162]], BLADE.tones[1]).on([[71, 32], [83, 160]], BLADE.tones[5]);
  f.band([[50, 31, 5], [60, 28, 6], [71, 27, 7], [82, 25, 6], [92, 25, 5]], GOLD, { round: 3 });
  f.oval(49, 31, 3.6, 3.6, GOLD, { round: 3 }).oval(93, 25, 3.6, 3.6, GOLD, { round: 3 });
  f.band([[70.5, 24, 6.4], [69, 10, 7], [68, -4, 6]], LEATHER, { round: 3 });
  for (let y = 20; y > -4; y -= 4) f.on([[65, y], [74, y - 2]], LEATHER.tones[0]);
  f.oval(67.5, -9, 6, 6, GOLD, { round: 5 });
  f.move();

  // cloak under him, wide open on the grass
  f.piece([[-20, -44], [10, -48], [44, -44], [60, -24], [58, 10], [66, 48], [60, 82, 1], [44, 76], [28, 90, 1], [0, 80], [-26, 94, 1], [-38, 78], [-58, 84, 1], [-60, 44], [-64, 6], [-48, -30]], CLOAK, { round: 12 });
  for (const l of [[[-44, -20], [-52, 20], [-48, 76]], [[-36, 0], [-42, 40], [-32, 84]], [[46, -20], [48, 24], [54, 70]], [[36, 10], [40, 50], [36, 80]], [[-10, 40], [-14, 66], [-10, 82]], [[14, 44], [16, 66], [14, 82]]] as const) f.seam(l as unknown as Knot[], CLOAK.tones[0], CLOAK.tones[4], 0, -1);

  // legs: one straight, one a little bent
  const leg = (s: number, hip: Knot, knee: Knot, foot: Knot, way: number) => {
    const m = (a: Knot, b: Knot, t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    f.band([[hip[0], hip[1], 25], [...m(hip, knee, 0.5), 25], [knee[0], knee[1], 18]], STEEL, { round: 10 });
    for (const t of [0.34, 0.6]) { const [x, y] = m(hip, knee, t); f.seam([[x - 13, y - 2], [x, y + 3], [x + 13, y - 2]], D, E); }
    f.piece([[foot[0] - 8, foot[1] - 4], [foot[0] + 8, foot[1] - 4], [foot[0] + 9 + way * 5, foot[1] + 12], [foot[0] + 4 + way * 12, foot[1] + 25, 1], [foot[0] - 7 + way * 9, foot[1] + 20]], STEEL, { round: 6 });
    for (const t of [4, 10, 16]) f.seam([[foot[0] - 9 + way * t * 0.4, foot[1] + t], [foot[0] + 11 + way * t * 0.4, foot[1] + t]], D, E);
    f.band([[knee[0], knee[1] + 2, 18], [...m(knee, foot, 0.4), 20], [foot[0], foot[1], 13]], STEEL, { round: 8 });
    f.seam([m(knee, foot, 0.12), m(knee, foot, 0.5), m(knee, foot, 0.94)], E, undefined);
    f.seam([[foot[0] - 9, foot[1] - 4], [foot[0], foot[1] - 1], [foot[0] + 9, foot[1] - 4]], D, E);
    f.piece([[knee[0] - 11, knee[1] - 5], [knee[0], knee[1] - 12], [knee[0] + 11, knee[1] - 5], [knee[0] + 11, knee[1] + 6], [knee[0], knee[1] + 12], [knee[0] - 11, knee[1] + 6]], STEEL, { round: 8 });
    f.piece([[knee[0] + s * 9, knee[1] - 7], [knee[0] + s * 18, knee[1] - 5], [knee[0] + s * 15, knee[1]], [knee[0] + s * 18, knee[1] + 6], [knee[0] + s * 9, knee[1] + 7]], STEEL, { round: 3 });
    f.seam([[knee[0] - 10, knee[1] + 4], [knee[0], knee[1] + 7], [knee[0] + 10, knee[1] + 4]], D, E);
  };
  leg(1, [14, 50], [30, 100], [20, 150], 0.7);
  leg(-1, [-14, 50], [-18, 104], [-20, 158], -0.6);

  // mail and hip plates
  f.piece([[-25, 24], [25, 24], [31, 48], [27, 64, 1], [12, 60], [0, 68, 1], [-12, 60], [-27, 64, 1], [-31, 48]], MAIL, { round: 10 }).mail(D, hex("#9aa9aa"));
  f.piece([[-26, 18], [26, 18], [30, 38], [16, 46], [0, 48], [-16, 46], [-30, 38]], STEEL, { round: 8 });
  f.seam([[-27, 26], [0, 32], [27, 26]], D, E).seam([[-29, 35], [0, 41], [29, 35]], D, E);
  // breast
  f.piece([[-29, -34], [-12, -42], [12, -42], [29, -34], [32, -12], [27, 10], [20, 22], [0, 26], [-20, 22], [-27, 10], [-32, -12]], STEEL, { round: 15, mid: 0.52 });
  // the half painted dark, with a pale cross, a little worn
  const steel = f.mask;
  f.piece([[1, -41, 1], [12, -42], [29, -34], [32, -12], [27, 10], [20, 22], [1, 26, 1]], { tones: ramp("#0f1426", "#1b2340", "#2b3760", "#445588", "#7287b4", "#b9c6dc"), mid: 0.38, gain: 0.6, shine: 0.4, line: hex("#0c0e12") }, { round: 12, open: true, only: steel });
  f.mask = steel;
  for (let i = 0; i < 9; i++) { const x = r.range(3, 27), y = r.range(-34, 16); f.on([[x, y], [x + r.range(-3, 3), y + r.range(1, 4)]], M); }
  const CROSS: Stuff = { tones: ramp("#6a5a48", "#a8957a", "#dccdaa", "#f8efd2"), mid: 0.68, gain: 0.6, line: hex("#1a1712") };
  f.piece([[-2.8, -30, 1], [3, -30, 1], [2.4, -16, 1], [15, -17, 1], [15, -10.5, 1], [2.4, -11, 1], [3, 9, 1], [-3, 9, 1], [-2.4, -11, 1], [-15, -10.5, 1], [-15, -17, 1], [-2.4, -16, 1]], CROSS, { round: 2 });
  f.seam([[-27, 8], [0, 16], [27, 8]], D, E);
  f.band([[-24, 16, 6], [0, 22, 6], [24, 16, 6]], LEATHER, { round: 3 });
  f.piece([[-5, 17, 1], [5, 17, 1], [5, 26, 1], [-5, 26, 1]], GOLD, { round: 2 });

  // the arm on the grass, with the hand open beside his head
  const arm = (a: [number, number], b: [number, number], c: [number, number]) => {
    f.band([[...a, 18], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 18], [...b, 15]], STEEL, { round: 7 });
    f.band([[...b, 15], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, 15], [...c, 11]], STEEL, { round: 7 });
    f.seam([[b[0] * 0.8 + c[0] * 0.2, b[1] * 0.8 + c[1] * 0.2], c], E, undefined);
    f.oval(b[0], b[1], 9.5, 9.5, STEEL, { round: 7 }).dot(b[0], b[1], GOLD.tones[3], 2, 2);
  };
  arm([32, -26], [56, -14], [52, -48]);
  f.piece([[45, -46], [59, -46], [60, -57], [44, -57]], LEATHER, { round: 4 });
  f.piece([[45, -56], [58, -56], [60, -66], [55, -72], [46, -71], [43, -64]], SKIN, { round: 5 });
  for (const [x, y, a, b] of [[46, -70, 43, -76], [50, -71, 48.5, -79], [54, -71, 53.5, -78], [58, -68, 58, -73]]) f.band([[x, y, 4.4], [(x + a) / 2 - 0.4, (y + b) / 2, 4], [a, b, 2.6]], SKIN, { round: 2 });
  f.band([[45, -60, 5], [39, -66, 4.4], [37, -71, 2.6]], SKIN, { round: 2 });
  f.on([[47, -62], [52, -65], [58, -63]], SKIN.tones[2]);
  // the other hand on his belly
  arm([-32, -26], [-46, 8], [-18, 10]);
  f.piece([[-22, 2], [-10, 2], [-9, 15], [-22, 17]], LEATHER, { round: 4 });
  f.piece([[-11, 3], [0, 0], [6, 4], [6, 12], [-2, 16], [-11, 14]], SKIN, { round: 5 });
  for (const [y, l] of [[2, 14], [6, 17], [10, 16], [14, 12]]) f.band([[2, y, 4.6], [9, y - 0.4, 4.2], [l, y + 1.6, 2.8]], SKIN, { round: 2 });
  f.band([[-7, 2, 4.6], [-2, -5, 4.2], [4, -7, 2.8]], SKIN, { round: 2 });
  // shoulders
  for (const s of [1, -1]) {
    f.piece(flip([[25, -24], [44, -22], [44, -12], [28, -12]], s), STEEL, { round: 4 });
    f.piece(flip([[22, -32], [46, -30], [48, -20], [26, -20]], s), STEEL, { round: 5 });
    f.piece(flip([[14, -40], [26, -46], [42, -42], [49, -30], [44, -25], [22, -28]], s), STEEL, { round: 8 });
    f.seam(flip([[18, -33], [32, -34], [48, -30]], s), D, E, 0, -1);
  }
  // neck
  f.piece([[-15, -42], [15, -42], [17, -34], [0, -28], [-17, -34]], STEEL, { round: 5 }).seam([[-15, -37], [0, -32], [15, -37]], D, E);
  f.piece([[-8, -54], [8, -54], [11, -42], [0, -37], [-11, -42]], SKIN, { round: 6, mid: 0.4 });

  // head, turned a little to one side
  f.move(1, 2);
  f.piece([[-2, -94], [-18, -91], [-26, -79], [-25, -64], [-16, -54], [15, -54], [23, -63], [25, -78], [17, -91]], HAIR, { round: 8 });
  f.piece([[-17, -70], [-21, -72], [-22, -66], [-19, -60], [-15, -61]], SKIN, { round: 3 });
  f.piece([[0, -86], [-12, -82], [-16, -72], [-15, -62], [-9, -52], [-1, -47.5], [6, -49], [13, -57], [16, -68], [15, -78], [9, -84]], SKIN, { round: 9 });
  const [, s1, s2, , s4, s5] = SKIN.tones, ink = hex("#2a130e");
  f.on([[-12, -72.5], [-8, -74.5], [-2.5, -73.5]], hex("#3a2014"), 2, 1.4).on([[4.5, -73.5], [9, -74.5], [13, -72]], hex("#3a2014"), 2, 1.4);
  f.on([[-11, -68], [-7, -66], [-3, -67.5]], ink, 1.8, 1.2).on([[5, -67.5], [9, -66], [13, -68]], ink, 1.8, 1.2);
  f.on([[-10, -70], [-6, -70]], s5).on([[6, -70], [11, -70]], s4);
  f.on([[-9, -64], [-5, -64]], s2).on([[7, -64], [10, -64]], s2);
  f.on([[2.6, -71], [4, -64], [4.6, -60]], s2, 1.6).on([[1, -70], [1.4, -61]], s5).on([[-1.4, -58.5], [1.6, -57.6], [4.4, -58.6]], s1, 1.4);
  f.on([[-4, -54.4], [1, -55], [6, -54.6]], hex("#7a2e2a"), 1.6).on([[-2, -53], [1, -52.6], [4, -53]], hex("#c96a58"), 1.6).on([[-1, -50.4], [3, -50.4]], s2);
  f.on([[-11, -60], [-8, -59]], hex("#ec9f7c"), 2.4).on([[9, -60], [12, -61]], hex("#d88a68"), 2.4);
  f.on([[8, -62.5], [12, -59.5]], hex("#a03830"));
  // curls
  for (const [x, y, a, b, c, d, w] of [[-3, -90, -13, -87, -17, -75, 8], [-8, -91, -21, -84, -22, -68, 7], [3, -91, 13, -89, 18, -76, 8], [8, -90, 20, -83, 21, -64, 7], [0, -90, -8, -85, -10, -77, 7], [2, -90, 7, -85, 4, -78, 6], [5, -90, 13, -84, 12, -76, 6], [-1, -91, -4, -84, -1, -79, 6], [-20, -76, -26, -68, -20, -57, 5], [20, -74, 25, -66, 19, -56, 5], [-14, -89, -22, -90, -26, -82, 4], [12, -90, 20, -91, 24, -84, 4]])
    f.band([[x, y, w], [a, b, w], [c, d, 1.4]], HAIR, { round: 3, mid: 0.36 + r() * 0.2 });
  for (let i = 0; i < 12; i++) { const a = r.range(-2.9, -0.25); f.stroke([[Math.cos(a) * 15, -73 + Math.sin(a) * 14], [Math.cos(a + 0.24) * 18, -72 + Math.sin(a + 0.24) * 16], [Math.cos(a + 0.5) * 20, -70 + Math.sin(a + 0.5) * 15]], (x, y) => (f.p.alpha(x, y) ? HAIR.tones[4] : null)); }
  f.move();
  return f;
}
