import { type RGB, clamp, hex, ramp } from "../lib/color";
import { Ink, type Knot, type Stuff } from "../lib/ink";
import { rng } from "../lib/noise";

/**
 * An old wizard behind a table, bent over a ball of glass. (0, 0) is the table in front of his chest and
 * the ball floats at BALL. `lit`: the ball lights him from below; otherwise a candle does, from the left.
 */
export const BALL = { x: 26, y: -30, r: 31 };
export function seer(lit: boolean) {
  const f = new Ink(280, 230, 140, 214), r = rng(9);
  const ROBE: Stuff = { tones: lit ? ramp("#12081a", "#26102a", "#421c3a", "#5e3350", "#5c6484", "#5aa4b4", "#a4ecec") : ramp("#12070f", "#270d1a", "#451526", "#6a2433", "#924043", "#b9695a", "#dd9c78"), mid: 0.36, gain: 0.62, line: hex("#0a040c") };
  const SKIN: Stuff = { tones: lit ? ramp("#1c1026", "#3a2440", "#6a4a60", "#7c8a94", "#94ccc8", "#d8fff4") : ramp("#24101a", "#4c2428", "#80483c", "#b27a58", "#d9a97c", "#f4d6a8"), mid: 0.46, gain: 0.66, line: hex("#0f0610") };
  const BEARD: Stuff = { tones: lit ? ramp("#2a2440", "#4a4668", "#6e7e98", "#90b8c4", "#c0ece8", "#f4fffa") : ramp("#3a2c38", "#665460", "#94858a", "#beb2ac", "#e0d8c8", "#faf4e0"), mid: 0.5, gain: 0.55, line: hex("#1a1020") };
  const DARK = ROBE.tones[0], HI = ROBE.tones[lit ? 5 : 4];
  f.light = lit ? { x: 0.22, y: 0.7, z: 0.5 } : { x: -0.72, y: -0.35, z: 0.45 };
  // light that falls off away from the ball
  const near = (x: number, y: number) => { const d = Math.hypot(x - 140 - BALL.x, y - 214 - BALL.y); return lit ? clamp(1 - d / 165) * 0.62 - 0.24 : clamp((130 - x) / 200) * 0.2 - 0.04; };
  const o = (round: number, mid?: number) => ({ round, mid, add: near });

  // shoulders and chest
  f.piece([[-34, -124], [-62, -108], [-92, -76], [-112, -32], [-118, 4, 1], [118, 4, 1], [112, -32], [92, -76], [62, -108], [34, -124]], ROBE, o(26));
  for (const [a, b, c, d] of [[-52, -72, -84, -92], [-38, -48, -54, -60], [52, 72, 84, 92], [38, 48, 54, 60], [-24, -30, -32, -34], [24, 30, 32, 34]]) f.seam([[a, -122], [b, -84], [c, -44], [d, 2]], DARK, ROBE.tones[3], a < 0 ? 1 : -1, 0);
  // hem of gold on the chest
  f.on([[-15, -116], [-19, -70], [-20, 2]], hex(lit ? "#4a6a78" : "#a8752c"), 2).on([[15, -116], [19, -70], [20, 2]], hex(lit ? "#6ab8bc" : "#6e4a1c"), 2);

  f.move(0, 20);
  // hood: outside, then the hollow
  f.piece([[4, -214], [-12, -206], [-28, -190], [-37, -168], [-40, -146], [-50, -124], [-40, -108], [-20, -104], [0, -100], [20, -104], [40, -108], [50, -124], [40, -146], [37, -168], [28, -190], [14, -206]], ROBE, o(15));
  f.seam([[2, -212], [-16, -194], [-28, -168], [-30, -146], [-38, -120]], DARK, HI, -1, 0);
  f.seam([[6, -211], [20, -192], [31, -166], [33, -144], [41, -120]], DARK, ROBE.tones[4], 1, 0);
  f.seam([[3, -206], [0, -198], [3, -190]], DARK, ROBE.tones[4], 1, 0);
  f.piece([[1, -194], [-14, -186], [-24, -168], [-26, -144], [-22, -120], [0, -112], [22, -120], [26, -144], [24, -168], [15, -186]], { ...ROBE, tones: ramp("#070309", "#0d0611", "#160a1a") }, { round: 8 });
  f.stroke([[1, -195], [-14, -187], [-25, -168], [-27, -144], [-23, -120]], hex(lit ? "#4a6a78" : "#c08a38"));
  f.stroke([[1, -195], [15, -187], [25, -168], [27, -144], [23, -120]], hex(lit ? "#7ad0d0" : "#80581f"));

  // face
  f.piece([[0, -183], [-11, -179], [-17, -168], [-17, -154], [-12, -142], [0, -134], [12, -142], [17, -154], [17, -168], [11, -179]], SKIN, { round: 9, mid: 0.4 });
  const [s0, s1, s2, s3, s4, s5] = SKIN.tones, px = (x: number, y: number, c: RGB, w = 1, h = 1) => f.dot(x, y, c, w, h);
  f.on([[-10, -176], [0, -178], [10, -176]], s1).on([[-11, -173], [0, -175], [11, -173]], s1).on([[-7, -170], [0, -171], [7, -170]], s2);
  // sockets
  for (const s of [-1, 1]) { f.piece([[3 * s, -164], [8 * s, -166], [14 * s, -163], [13 * s, -157], [7 * s, -156], [3 * s, -159]], { ...SKIN, mid: 0.1 }, { round: 3, open: true }); }
  const eye = hex(lit ? "#d6fff8" : "#e8dcc0"), iris = hex(lit ? "#30d8e0" : "#3a4a5a");
  px(-10, -161, eye, 5, 1); px(5, -161, eye, 5, 1); px(-8, -161, iris, 2, 1); px(6, -161, iris, 2, 1); px(-8, -160, iris, 2, 1); px(6, -160, iris, 2, 1);
  px(-11, -162, s0, 7, 1); px(4, -162, s0, 7, 1);
  f.on([[-12, -156], [-8, -154], [-4, -155]], s1).on([[12, -156], [8, -154], [4, -155]], s1);
  // hooked nose
  f.piece([[-2, -165], [2, -165], [4, -154], [5.5, -148], [2, -144.5], [-3, -144.5], [-5.5, -148], [-3.5, -154]], SKIN, { round: 4, mid: 0.56 });
  px(-1, -160, s5, 1, 8); px(-2, -147, s5, 2, 1); px(-4, -146, s0, 2, 1); px(3, -146, s0, 2, 1); void s3; void s4;
  f.on([[-6, -150], [-11, -146], [-13, -140]], s1).on([[6, -150], [11, -146], [13, -140]], s1);
  // brows, moustache, beard in locks
  for (const s of [-1, 1]) {
    f.band([[2 * s, -165, 3], [8 * s, -169, 4.4], [15 * s, -167, 3.6], [20 * s, -161, 1]], BEARD, { round: 2 });
    f.stroke([[7 * s, -170], [14 * s, -169], [19 * s, -164]], BEARD.tones[5]);
  }
  f.piece([[-15, -150], [-8, -144], [0, -142], [8, -144], [15, -150], [19, -132], [23, -110], [21, -84], [14, -60], [8, -42], [1, -28, 1], [-6, -40], [-13, -58], [-21, -84], [-23, -110], [-19, -132]], BEARD, { round: 11, add: near });
  const lock = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, w: number) => f.band([[x0, y0, w], [x1, y1, w * 1.05], [x2, y2, 1]], BEARD, { round: 2.6, add: near, mid: 0.4 + r() * 0.25 });
  for (let i = 0; i < 26; i++) { const x = r.range(-17, 17), y = r.range(-136, -78), e = x * r.range(0.2, 0.8); lock(x, y, x * 1.12 + r.range(-3, 3), y + 24, e + r.range(-3, 3), Math.min(-26, y + r.range(42, 62)), r.range(3, 5)); }
  for (const s of [-1, 1]) { lock(1.5 * s, -143, 9 * s, -139, 17 * s, -116, 6); lock(2 * s, -141, 6 * s, -132, 10 * s, -104, 5); lock(15 * s, -152, 19 * s, -132, 21 * s, -100, 5); }
  px(-3, -138, hex("#3a1420"), 6, 2);
  for (let i = 0; i < 20; i++) { const x = r.range(-16, 16), y = r.range(-128, -70); f.on([[x, y], [x * 0.98 + r.range(-2, 2), y + 14], [x * 0.85, y + 28]], BEARD.tones[r.chance(0.5) ? 5 : 1]); }
  // clasp
  for (const s of [-1, 1]) f.oval(24 * s, -103, 4.5, 4.5, { tones: ramp("#241408", "#6a441a", "#b88632", "#f2d684"), mid: 0.5, gain: 0.8, shine: 0.5, line: hex("#0a040c") }, { round: 4 });
  // the arms are apart, because the table goes between them and the rest
  const g = new Ink(280, 230, 140, 214);
  g.light = f.light;
  // sleeves come forward over the table
  for (const s of [-1, 1]) {
    const k = (l: readonly Knot[]) => l.map(([x, y, c]) => [x * s, y, c] as Knot);
    g.piece(k([[70, -90], [98, -72], [120, -36], [128, -4], [120, 10], [98, 14], [74, 8, 1], [66, -6], [72, -38], [60, -66]]), ROBE, o(18));
    g.seam(k([[84, -84], [96, -50], [92, -12]]), DARK, HI, -s, 0);
    g.seam(k([[100, -68], [112, -34], [110, 4]]), DARK, ROBE.tones[3], -s, 0);
    g.seam(k([[74, -66], [82, -40], [78, -10]]), DARK, ROBE.tones[3], -s, 0);
    // cuff, dark inside
    g.piece(k([[70, -8], [90, -12], [108, -4], [112, 8], [94, 15], [72, 11]]), { ...ROBE, mid: 0.06 }, { round: 5 });
    g.stroke(k([[70, -8], [90, -12], [108, -4], [112, 8]]), hex(lit ? "#6ab8bc" : "#a8752c"));
    // hand with long fingers on the stone
    g.piece(k([[84, -3], [76, -8], [64, -8], [56, -2], [58, 6], [72, 9], [86, 8]]), SKIN, { round: 6 });
    for (const [x0, y0, x1, y1, x2, y2] of [[62, -6, 52, -7, 44, 1], [60, -2, 49, -1, 42, 7], [62, 3, 52, 6, 46, 13], [68, 6, 60, 11, 55, 16]]) {
      g.band([[x0 * s, y0, 5.4], [x1 * s, y1, 5], [x2 * s, y2, 3]], SKIN, { round: 3 });
      g.dot(x2 * s - 1, y2 - 1, SKIN.tones[5], 2, 1); g.dot(x1 * s, y1 - 1, SKIN.tones[5]);
    }
    g.band([[72 * s, -7, 5.4], [64 * s, -13, 5], [56 * s, -12, 3.4]], SKIN, { round: 3 });
    for (const [x, y] of [[78, -3], [72, -2], [74, 3]]) g.stroke([[x * s, y], [(x - 8) * s, y - 1]], SKIN.tones[2]);
    g.dot(52 * s - 1, -2, hex("#e6b84c"), 3, 3); g.dot(52 * s, -1, hex(lit ? "#88ffff" : "#b02a30"));
  }

  return { body: f, arms: g };
}
const whole = (lit: boolean) => { const { body, arms } = seer(lit); return body.p.blit(arms.p, 0, 0); };
export const seerLit = () => whole(true);
export const seerDim = () => whole(false);
