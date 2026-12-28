import { type RGB, hex, ramp } from "../lib/color";
import { Ink, type Knot, type Stuff } from "../lib/ink";
import { rng } from "../lib/noise";

/** A swordswoman in black armour, on guard with both hands on the pommel. (0, 0) is the ground between her feet. */
const STEEL: Stuff = { tones: ramp("#07060e", "#0f0e1c", "#1a1a2e", "#2a2c48", "#434a6c", "#6d7a9c", "#a7b7cc", "#e6effa"), mid: 0.27, gain: 0.55, shine: 0.6, back: 0.24, line: hex("#050409") };
const MAIL: Stuff = { tones: ramp("#08070f", "#12121f", "#1f2034", "#33364f"), mid: 0.42, gain: 0.8, line: hex("#050409") };
const CLOAK: Stuff = { tones: ramp("#07050c", "#0e0a18", "#181126", "#271a3a", "#3c2853"), mid: 0.3, gain: 0.75, back: 0.3, line: hex("#050409") };
const HAIR: Stuff = { tones: ramp("#07060c", "#100d1a", "#1d1830", "#352c52", "#5f5285"), mid: 0.32, gain: 0.6, shine: 0.3, line: hex("#050409") };
const SKIN: Stuff = { tones: ramp("#3a2140", "#6e4358", "#a26d72", "#d3a096", "#f0cdb9", "#ffeadb"), mid: 0.68, gain: 0.55, line: hex("#0c0710") };
const GOLD: Stuff = { tones: ramp("#1c1210", "#4a3018", "#86602a", "#c49a48", "#f6e0a0"), mid: 0.42, gain: 0.7, shine: 0.6, line: hex("#0b0705") };
const BLADE: Stuff = { tones: ramp("#20263c", "#3c4663", "#65759a", "#9db0cc", "#d5e2f0", "#ffffff"), mid: 0.5, gain: 0.5, line: hex("#07060e") };
const DARK: RGB = hex("#050409"), EDGE: RGB = hex("#6d7a9c"), SOFT: RGB = hex("#3a4060");
const flip = (k: readonly Knot[], s: number) => k.map(([x, y, c]) => [x * s, y, c] as Knot);

export function warrior(glow = false) {
  const f = new Ink(190, 226, 95, 214), r = rng(4);
  f.light = glow ? { x: 0.1, y: 0.62, z: 0.6 } : { x: -0.5, y: -0.72, z: 0.45 };
  const both = (fn: (s: 1 | -1) => void) => { fn(1); fn(-1); };

  // cloak open like a tent, with a torn hem
  const hem: Knot[] = [];
  for (let x = 74; x >= -74; x -= 7) hem.push([x + r.range(-2, 2), 1 + r.range(-9, 4) - (Math.abs(x) > 60 ? 4 : 0), 1]);
  f.piece([[-22, -168], [0, -174], [22, -168], [40, -150], [48, -110], [58, -60], ...hem, [-58, -60], [-48, -110], [-40, -150]], CLOAK, { round: 18 });
  for (const [a, b, c] of [[34, 40, 60], [38, 48, 70], [28, 33, 46], [-34, -41, -61], [-39, -49, -69], [-28, -32, -45]]) f.seam([[a, -148], [b, -84], [c, -6]], CLOAK.tones[0], CLOAK.tones[4], a > 0 ? 1 : -1, 0);
  // hollow of the cloak behind the legs
  f.piece([[-26, -118], [26, -118], [34, -50], [38, 0, 1], [-38, 0, 1], [-34, -50]], { ...CLOAK, mid: 0.06 }, { round: 10 });

  // legs
  both((s) => {
    f.band([[s * 11, -96, 20], [s * 14, -70, 18], [s * 15, -50, 14]], STEEL, { round: 8 });
    f.seam(flip([[3, -84], [14, -80], [23, -85]], s), DARK, SOFT);
    f.seam(flip([[5, -70], [14, -66], [22, -71]], s), DARK, SOFT);
    f.piece(flip([[15 - 8, -8], [15 + 8, -8], [27, 0], [27, 5, 1], [9, 5, 1], [8, -2]], s), STEEL, { round: 5 });
    f.band([[s * 15.5, -46, 14], [s * 17, -30, 15], [s * 17, -6, 11]], STEEL, { round: 7 });
    f.seam([[s * 15, -40], [s * 16, -24], [s * 16, -8]], EDGE, undefined);
    for (const y of [-3, 1]) f.seam(flip([[10, y], [18, y - 2], [26, y + 1]], s), DARK, SOFT);
    f.piece(flip([[6, -54], [14, -62], [23, -55], [22, -46], [15, -41], [8, -46]], s), STEEL, { round: 6 });
    f.piece(flip([[21, -57], [28, -56], [26, -50], [28, -45], [22, -46]], s), STEEL, { round: 3 });
    f.dot(s * 14.5 - 1, -52, GOLD.tones[3], 2, 2);
  });
  // skirt of mail and hip plates
  f.piece([[-19, -112], [19, -112], [25, -94], [22, -78, 1], [0, -72, 1], [-22, -78, 1], [-25, -94]], MAIL, { round: 10 }).mail(DARK, SOFT);
  both((s) => { f.piece(flip([[3, -111], [20, -113], [29, -94], [25, -78, 1], [7, -82, 1]], s), STEEL, { round: 7 }); f.seam(flip([[5, -101], [27, -101]], s), DARK, EDGE); f.seam(flip([[6, -91], [28, -91]], s), DARK, SOFT); });

  // body
  f.piece([[-26, -166], [0, -170], [26, -166], [27, -148], [19, -130], [17, -113], [0, -109], [-17, -113], [-19, -130], [-27, -148]], STEEL, { round: 14 });
  f.seam([[0, -166], [0, -140], [0, -128]], DARK, EDGE, -1, 0);
  f.seam([[-26, -146], [-12, -137], [0, -134], [12, -137], [26, -146]], DARK, EDGE);
  f.seam([[-19, -128], [0, -122], [19, -128]], DARK, SOFT);
  f.on([[-16, -160], [-8, -154], [0, -151], [8, -154], [16, -160]], GOLD.tones[2]);
  f.band([[-18, -114, 5], [0, -110, 5], [18, -114, 5]], { ...GOLD, tones: ramp("#140b0c", "#2a1816", "#4a2c22", "#6f4632") }, { round: 3 });
  f.oval(0, -110.5, 3.5, 3.5, GOLD, { round: 3 });

  // arms towards the middle
  both((s) => {
    f.band([[s * 33, -152, 15], [s * 38, -136, 14], [s * 37, -122, 12]], STEEL, { round: 7 });
    f.seam(flip([[31, -138], [38, -135], [45, -138]], s), DARK, SOFT);
    f.band([[s * 37, -121, 13], [s * 22, -115, 12], [s * 8, -112, 9]], STEEL, { round: 6 });
    f.seam([[s * 32, -117], [s * 20, -112], [s * 10, -110]], EDGE, undefined);
    f.piece(flip([[30, -130], [40, -130], [48, -122], [42, -113], [32, -114]], s), STEEL, { round: 5 });
    f.dot(s * 38 - 1, -122, GOLD.tones[3], 2, 2);
    // shoulder: three plates with points
    f.piece(flip([[24, -150], [44, -146], [50, -138, 1], [40, -134], [28, -138]], s), STEEL, { round: 4 });
    f.piece(flip([[22, -160], [44, -156], [54, -146, 1], [42, -142], [26, -146]], s), STEEL, { round: 5 });
    f.piece(flip([[15, -168], [28, -174], [44, -168], [58, -157, 1], [46, -151], [24, -153]], s), STEEL, { round: 7 });
    f.seam(flip([[18, -160], [30, -158], [52, -157]], s), DARK, EDGE, 0, -1);
    f.piece(flip([[30, -171], [36, -186, 1], [40, -169]], s), STEEL, { round: 3 });
    f.piece(flip([[42, -167], [52, -178, 1], [49, -163]], s), STEEL, { round: 3 });
  });

  // sword, point down
  f.piece([[-4.5, -88, 1], [4.5, -88, 1], [3.5, -10, 1], [0, 4, 1], [-3.5, -10, 1]], BLADE, { round: 3 });
  f.on([[0, -88], [0, -4]], BLADE.tones[1]).on([[-1, -88], [-1, -6]], BLADE.tones[5]);
  f.piece([[-26, -95], [-18, -93], [0, -96], [18, -93], [26, -95], [24, -87], [14, -86], [0, -84], [-14, -86], [-24, -87]], GOLD, { round: 4 });
  f.oval(0, -90, 3, 3, { ...GOLD, tones: ramp("#1a0b34", "#4a2a8a", "#8a62e0", "#d9c2ff") }, { round: 3 });
  f.band([[0, -96, 5], [0, -108, 5]], { ...MAIL, tones: ramp("#120a10", "#2c1a20", "#4c2e30") });
  // gauntlets, one over the other
  f.piece([[-13, -118], [-2, -122], [9, -118], [10, -108], [3, -103], [-9, -104], [-14, -110]], STEEL, { round: 5 });
  for (const x of [-7, -3, 1, 5]) f.seam([[x, -112], [x + 0.6, -103]], DARK, EDGE, -1, 0);
  f.piece([[-7, -123], [4, -125], [13, -120], [13, -113], [4, -111], [-7, -113]], STEEL, { round: 5 });
  for (const x of [-3, 1, 5]) f.seam([[x, -117], [x + 0.4, -111]], DARK, EDGE, -1, 0);

  // hair behind, neck, face
  f.piece([[0, -204], [-12, -201], [-18, -190], [-19, -176], [-24, -160], [-22, -146, 1], [-12, -158], [12, -158], [21, -144, 1], [24, -160], [19, -176], [18, -190], [12, -201]], HAIR, { round: 8 });
  f.piece([[-6, -180], [6, -180], [8, -166], [-8, -166]], { ...SKIN, mid: 0.22 }, { round: 5 });
  f.piece([[-14, -171], [0, -166], [14, -171], [16, -163], [0, -157], [-16, -163]], STEEL, { round: 4 }).seam([[-15, -165], [0, -160], [15, -165]], DARK, EDGE);
  f.piece([[0, -200], [-8, -197], [-9.5, -188], [-7.4, -180], [-2.6, -174], [0, -173], [2.6, -174], [7.4, -180], [9.5, -188], [8, -197]], SKIN, { round: 6 });
  const [s0, s1, s2, s3] = SKIN.tones, ink = hex("#170c18"), iris = glow ? hex("#7fd0ff") : hex("#9a86e6");
  // features, pixel by pixel around the centre of the face
  const px = (x: number, y: number, c: RGB, w = 1, h = 1) => f.dot(x, y, c, w, h);
  px(-7, -191, ink, 5, 1); px(2, -191, ink, 5, 1); px(-8, -190, ink); px(7, -190, ink);
  px(-7, -190, s2, 5, 1); px(2, -190, s2, 5, 1);
  px(-7, -189, s1, 5, 1); px(2, -189, s1, 5, 1);
  px(-7, -188, ink, 5, 1); px(2, -188, ink, 5, 1);
  px(-6, -187, hex("#e8dcd8"), 4, 1); px(3, -187, hex("#e8dcd8"), 3, 1); px(-5, -187, iris, 2, 1); px(3, -187, iris, 2, 1);
  px(-6, -186, s2, 4, 1); px(2, -186, s2, 4, 1);
  px(1, -188, s2, 1, 5); px(1, -183, s1, 1, 2); px(-1, -181, s1, 3, 1); px(-1, -182, s3, 1, 1);
  px(-2, -178, hex("#6a1e38"), 4, 1); px(-1, -177, hex("#b8485c"), 3, 1); px(-1, -175, s2, 2, 1);
  px(6, -184, s1, 2, 6); px(5, -179, s1, 1, 3); px(-8, -183, s2, 1, 5);
  void s0;
  // fringe and locks in front
  f.piece([[1, -205], [-9, -203], [-17, -194], [-19, -182], [-20, -168], [-24, -152], [-19, -137, 1], [-14, -150], [-12, -166], [-10, -178], [-9.5, -187], [-7, -194], [0, -199]], HAIR, { round: 6 });
  f.piece([[-1, -205], [9, -203], [17, -194], [19, -182], [20, -168], [25, -152], [21, -134, 1], [15, -149], [12, -166], [10.5, -178], [10, -187], [7, -194], [0, -199]], HAIR, { round: 6 });
  for (const s of [1, -1]) for (const [a, b, c, d] of [[4, 13, 15, 18], [7, 16, 18, 21], [2, 10.5, 12.5, 15]]) f.stroke([[s * a, -202], [s * b, -188], [s * c, -168], [s * d, -148]], (x, y) => (f.p.alpha(x, y) ? HAIR.tones[(x + y * 3) % 17 < 9 ? 3 : 2] : null));
  f.piece([[-3, -202], [3, -202], [1.5, -193], [-1, -188, 1], [-2.5, -194]], HAIR, { round: 3 });
  // the wood behind her is brighter than she is
  const c = glow ? hex("#6a9ae8") : hex("#8f6cc9");
  f.edge(null, { dx: -1, dy: 0, c, k: 0.75 }).edge(null, { dx: 1, dy: 0, c, k: 0.5 }).edge(null, { dx: 0, dy: -1, c, k: 0.6 });
  return f;
}
export const lit = () => warrior(true);
