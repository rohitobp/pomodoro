import { ROCK, knight, sword } from "../figures/knight";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures, haze, sunk } from "../lib/brand";
import { type RGB, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { bloom, courses, crack, creeper, etch, finer, fir, hut, lichen, moss, pebble, roundTree, tuft, wisps } from "../lib/detail";
import { Ink } from "../lib/ink";
import { fbm, hash2, rng, vnoise } from "../lib/noise";
import { type Pt, Px } from "../lib/px";
import { cloudBank, skyGradient } from "../lib/sky";
import { type Field, blade, field, poppy, relit, ridge, treeline } from "../lib/wild";

/** A knight in black sits in a field of poppies under a ruined castle. The day goes out behind the hills. */
const W = 640, H = 400, HORIZON = 226;
/** The scene goes on a little below what a wide screen shows, for phones with the panel of the timer. */
const LOW = 460;
const GRASS = ramp("#12180f", "#1f2a17", "#33401f", "#4d5829", "#707237", "#97904a", "#c4b56a");

/** Where the big mountain begins for each column. */
const peak = (x: number) => 226 - 84 * smooth(330, 560, x) - 34 * smooth(560, 640, x) - 8 * smooth(470, 520, x) + (fbm(x / 34, 1, 4, 3) - 0.5) * 26;
const hill = (x: number) => 206 + 12 * Math.sin(x / 88 + 1) + (fbm(x / 60, 1, 3, 8) - 0.5) * 16;
const near = (x: number) => HORIZON + 8 * Math.sin(x / 130 + 2.2) + (fbm(x / 50, 2, 3, 5) - 0.5) * 7;

const dusk = (k: number, warm: number) => (c: RGB, x: number, y: number): RGB => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, west = smooth(560, 0, x) * smooth(400, 200, y);
  const d: RGB = [c[0] * 0.5 + 8, c[1] * 0.33 + 4, c[2] * 0.52 + 22];
  return mix(d, [255 * l * 1.25 + 30, 132 * l + 14, 64 * l + 22], clamp(warm * west * l * 1.8) * k);
};

function ruins(p: Px, c: readonly RGB[]) {
  const wall = (x: number, w: number, h: number, broken = 0) => {
    const base = Math.round(peak(x + w / 2)) + 5;
    for (let i = 0; i < w; i++) {
      const top = h - broken * h * fbm(i / 3, x, 2, 4) + (!broken && i % 4 < 2 ? 2 : 0);
      for (let j = 0; j < top; j++) p.set(x + i, base - j, i > w * 0.62 ? c[0] : (i + j * 3) % 11 ? c[1] : c[2]);
    }
  };
  wall(494, 26, 9, 0.5); wall(479, 9, 24); wall(507, 7, 17, 0.4); wall(521, 11, 35); wall(532, 22, 12, 0.6); wall(550, 8, 22, 0.3);
  for (const [x, y] of [[483, 15], [526, 24], [526, 13]] as const) p.rect(x, Math.round(peak(x)) - y + 4, 1, 3, c[0]);
}

/** Fields, hedges and a village on the hills across the valley. */
function valley(p: Px) {
  const r = rng(701), G = ramp("#4a5a4c", "#5f6d55", "#7d8660", "#a09a66"), under = (x: number, y: number) => y > hill(x) + 1;
  for (const [d, k, s] of [[5, 0.3, 0], [10, 0.34, 2], [16, 0.3, 4], [23, 0.24, 1]] as const)
    for (let x = 0; x < W; x++) { const y = Math.round(hill(x) + d + Math.sin(x / 31 + s) * 2.4 + Math.sin(x / 11 + s) * 0.8); if (hash2(x, d, 7) > 0.24) p.set(x, y, mix(p.get(x, y), G[0], k)).set(x, y - 1, mix(p.get(x, y - 1), G[2], k * 0.5)); }
  // strips of ploughed land
  for (let i = 0; i < 26; i++) { const x = r.range(0, W), d = r.range(6, 22), w = r.range(12, 34), up = r.chance(0.5); etch(p, x, hill(x) + d, w, 4, (c, a, b) => (under(a, b) && (b + ((a - x) >> 3)) % 2 ? mix(c, up ? hex("#c9b878") : G[1], 0.3) : null)); }
  for (let i = 0; i < 74; i++) { const x = Math.round(r.range(0, W)), d = r.chance(0.3) ? 1 : r.pick([6, 11, 17, 24]); roundTree(p, x, Math.round(hill(x) + d), r.range(1.4, 2.6), G, i); }
  const wood = ramp("#4b4a42", "#8a8069", "#bcac84", "#6c5646", "#94735a");
  for (const [x, d, w, h, spire] of [[204, 9, 5, 3, 0], [211, 7, 4, 3, 0], [217, 10, 6, 4, 0], [225, 8, 5, 6, 7], [231, 11, 6, 3, 0], [239, 9, 5, 4, 0], [246, 12, 5, 3, 0], [150, 8, 5, 3, 0], [157, 10, 6, 3, 0], [58, 9, 6, 3, 0], [49, 11, 5, 3, 0]] as const) hut(p, x, Math.round(hill(x) + d), w, h, wood, { spire });
  // the road that goes from the village to the wood
  for (let i = 0; i < 40; i++) { const x = Math.round(232 + i * 0.9 + Math.sin(i / 5) * 5), y = Math.round(hill(x) + 12 + i * 0.5); p.set(x, y, mix(p.get(x, y), hex("#d8c690"), 0.55)); }
}

/** Ledges, a road with bends and firs on the mountain. */
function crags(p: Px) {
  const r = rng(702), on = (x: number, y: number) => y >= peak(x) + 1, f = (x: number, y: number) => fbm((x + y * 0.8) / 8, (y - x * 0.35) / 4.2, 3, 131);
  const L = hex("#a9ad97"), D = hex("#26333e");
  etch(p, 300, 90, W - 300, 140, (c, x, y) => {
    if (!on(x, y)) return null;
    // small faces of rock: what looks up and to the left is lit
    const e = (f(x, y) - f(x - 1.4, y - 1.6)) * 5.2, n = Math.abs(f(x, y) - 0.5), k = smooth(330, 420, x);
    if (n < 0.012) return mix(c, D, 0.42 * k);
    const q = Math.round(e * 3 + (hash2(x, y, 77) - 0.5) * 0.5) / 3;
    return q > 0.2 ? mix(c, L, Math.min(0.34, q * 0.3) * k) : q < -0.2 ? mix(c, D, Math.min(0.42, -q * 0.36) * k) : null;
  });
  for (let i = 0; i < 70; i++) {
    let x = r.range(360, W), y = peak(x) + r.range(6, 74);
    if (y > 224) continue;
    const n = r.int(5, 18);
    for (let j = 0; j < n; j++) { if (on(Math.round(x), Math.round(y) - 1)) p.set(x, y, mix(p.get(Math.round(x), Math.round(y)), D, 0.62)).set(x, y - 1, mix(p.get(Math.round(x), Math.round(y) - 1), L, 0.46)); x += 1; if (r.chance(0.36)) y += r.chance(0.7) ? 1 : -1; }
  }
  const road: Pt[] = [[446, 224], [462, 219], [478, 213], [467, 206], [491, 198], [481, 189], [499, 183], [494, 176], [508, 169], [521, 161], [537, 154], [531, 148]];
  p.path(road.map(([x, y]) => [x, y + 1] as Pt), (x, y) => mix(p.get(x, y), D, 0.5));
  p.path(road, (x, y) => mix(p.get(x, y), hex("#c2b898"), hash2(x, y, 3) > 0.2 ? 0.62 : 0.3));
  const trees: [number, number][] = [];
  for (let i = 0; i < 620; i++) { const x = r.range(352, W), y = r.range(130, 226), low = smooth(130, 224, y); if (y > peak(x) + 6 && fbm(x / 22, y / 12, 3, 58) > 0.72 - 0.26 * low && road.every(([a, b]) => Math.hypot(a - x, b - y) > 6)) trees.push([x, y]); }
  for (const [x, y] of trees.sort((a, b) => a[1] - b[1])) fir(p, Math.round(x), Math.round(y), r.range(4, 7.5), ramp("#1f2c2c", "#2f3f38", "#465441", "#667050"), Math.round(x));
}

/** Stones, a torn flag and ivy on the ruins. */
function relics(p: Px) {
  const stone = new Set(ramp("#25323c", "#3a4a53", "#586a6c").map(String)), is = (x: number, y: number) => stone.has(String(p.get(x, y))), src = p.clone(), mine = (x: number, y: number) => stone.has(String(src.get(x, y)));
  if (!is(526, 130)) throw new Error("the tower has moved");
  courses(p, 476, 88, 90, 90, { bw: 4, bh: 3, seed: 91, dark: hex("#1c2731"), light: hex("#7f8d88"), k: 0.5, worn: 0.25, where: mine });
  // the evening comes from the left and draws the edges
  etch(p, 476, 88, 90, 90, (c, x, y) => (mine(x, y) && !mine(x - 1, y) ? mix(c, hex("#a8ab96"), 0.6) : mine(x, y) && !mine(x, y - 1) ? mix(c, hex("#8f9a90"), 0.45) : null));
  for (const [x, y] of [[483, 12], [526, 30], [526, 19], [526, 8], [554, 15], [497, 5], [511, 10]] as const) { const Y = Math.round(peak(x)) - y + 4; p.rect(x, Y, 1, 3, hex("#141c25")).set(x + 1, Y + 2, mix(p.get(x + 1, Y + 2), hex("#a8ab96"), 0.5)); }
  creeper(p, [[522, 150], [523, 140], [525, 132], [523, 124]], ramp("#24332a", "#36482f", "#55643a"), { seed: 92, s: 1, wide: 2, where: mine });
  creeper(p, [[500, 160], [503, 154], [507, 150]], ramp("#24332a", "#36482f", "#55643a"), { seed: 93, s: 1, wide: 3, where: mine });
  // blocks that fell down the slope
  const r = rng(703);
  for (let i = 0; i < 22; i++) { const x = r.int(474, 566), y = Math.round(peak(x) + r.range(5, 14)); p.rect(x, y, 2, 1, hex("#6f7d7a")).set(x + 1, y + 1, hex("#26333d")).set(x, y + 1, hex("#3f4d55")); }
  const top = Math.round(peak(526.5)) + 5 - 36;
  p.rect(524, top - 9, 1, 9, hex("#26262c"));
  for (const [y, w] of [[0, 7], [1, 8], [2, 6], [3, 7], [4, 4]] as const) for (let i = 0; i < w; i++) p.set(525 + i, top - 9 + y + (i > 3 ? 1 : 0), i % 4 === 3 ? hex("#4a1a20") : hex("#7a2a2a"));
}

/** Weeds, stones and small flowers among the grass. */
function meadow(p: Px) {
  const r = rng(704), ears = ramp("#8a7a46", "#d9c98c");
  const all: [number, number][] = [];
  for (let i = 0; i < 520; i++) all.push([r() * W, HORIZON + 8 + r() ** 1.3 * 168]);
  for (const [x, y] of all.sort((a, b) => a[1] - b[1])) {
    if (y < near(x) + 4) continue;
    const u = (y - HORIZON) / 175, what = r();
    if (what < 0.62) tuft(p, r, x, y, 4 + 15 * u, GRASS, { n: 3 + Math.round(4 * u), ears: r.chance(0.55) ? ears : undefined, lean: 0.25, t: r.range(0.45, 0.8) });
    else if (what < 0.95) { const c = r.pick([ramp("#b9b8a0", "#f1efdc"), ramp("#a8882e", "#ecc95a"), ramp("#5a6a94", "#9db2d6")]); for (let j = 0; j < r.int(1, 4); j++) bloom(p, r, x + r.range(-9, 9) * (0.4 + u), y + r.range(-3, 3), 0.5 + 2 * u, c, hex("#d9a83a"), u > 0.3 ? { h: 3 + 7 * u, c: GRASS[2] } : undefined); }
    else pebble(p, x, y, 3 + 9 * u, 2 + 4.5 * u, ramp("#23282a", "#3d4443", "#606560", "#8c8d7c"), Math.round(x));
  }
}

/** Moss, cracks and the place for the time on the stone he sits on. It is at (376, 306) of the scene. */
function worn(p: Px) {
  const rock = new Set(ROCK.tones.map((c) => String(c.map(Math.round)))), src = p.clone(), is = (x: number, y: number) => src.alpha(x, y) > 0 && x > 86 && y > 134 && rock.has(String(src.get(x, y)));
  const r = rng(705);
  lichen(p, 86, 130, 110, 90, hex("#8f9a76"), { seed: 41, cover: 0.42, k: 0.28, size: 7, where: is });
  lichen(p, 86, 130, 110, 90, hex("#b0a06c"), { seed: 43, cover: 0.33, k: 0.3, size: 4, where: is });
  for (const [x, y, n, a] of [[163, 146, 30, 1.3], [178, 168, 24, 2.2], [98, 158, 22, 1.2], [150, 190, 26, -0.4], [112, 186, 22, 0.3], [171, 186, 18, 1.8]] as const) crack(p, r, x, y, n, a, hex("#0e1013"), hex("#8b8d7e"), { where: is, fork: 0.09 });
  moss(p, 86, 130, 110, 90, ramp("#2b3a20", "#45562a", "#6b7a3a", "#97a055"), { seed: 44, least: 0.42, deep: 6, where: is });
  sunk(p, 97, 155, 58, 23);
}

/** A flat stone beside the big one, for the hourglass. Its top is at y 318 of the scene. */
function ledge(warm: boolean) {
  const f = new Ink(38, 30, 19, 6);
  f.piece([[-15, 1, 1], [-9, -2], [8, -2], [16, 1, 1], [17, 9], [14, 18], [-13, 19], [-17, 9]], ROCK, { round: 5, mid: 0.36 });
  const p = f.p, r = rng(707), on = (x: number, y: number) => p.alpha(x, y) > 0;
  etch(p, 0, 0, 38, 9, (c, x, y) => (y < 8 + (hash2(x, 1, 5) > 0.6 ? 1 : 0) ? mix(c, hex("#8b8d7d"), 0.5) : null));
  crack(p, r, 11, 9, 12, 1.3, hex("#0e1013"), hex("#8b8d7e"), { where: on });
  crack(p, r, 28, 10, 9, 1.9, hex("#0e1013"), hex("#8b8d7e"), { where: on });
  moss(p, 0, 0, 38, 30, ramp("#2b3a20", "#45562a", "#6b7a3a", "#97a055"), { seed: 46, least: 0.46, deep: 4, where: on });
  if (warm) { const d = dusk(1, 0.35); p.map((c, x, y) => mix(d(c, x + 398, y + 312), [c[0] * 0.6, c[1] * 0.5, c[2] * 0.7], 0.5)); f.edge(null, { dx: -1, dy: 0, c: hex("#ff9a4a"), k: 0.7 }).edge(null, { dx: 0, dy: -1, c: hex("#ffb066"), k: 0.45 }); }
  return p;
}

const GILT = (_: number, y: number) => (y < 5 ? hex("#ffefc4") : y < 9 ? hex("#f2cc84") : hex("#d9a556"));
/** What the stone says to people who hide the time: a sword lying down. */
function blazon() {
  const p = new Px(46, 13);
  p.rect(2, 5, 3, 3, GILT).rect(3, 4, 1, 5, GILT).rect(5, 6, 7, 1, GILT).rect(12, 2, 2, 9, GILT).rect(11, 2, 1, 1, GILT).rect(11, 10, 1, 1, GILT);
  p.rect(14, 5, 26, 3, GILT).rect(40, 5, 2, 2, GILT).rect(42, 6, 2, 1, GILT).rect(16, 6, 20, 1, hex("#9c7434"));
  return p.outline(hex("#121013"), true);
}

function land(): Px {
  const p = new Px(W, H), r = rng(12);
  // far hills in bands of light
  ridge(p, hill, 300, (x, y, d) => shade(ramp("#6f7c74", "#879079", "#a59d6c", "#b8a964", "#8d8a58"), clamp(d / 34 + (fbm(x / 60, y / 5, 3, 21) - 0.5) * 0.9), x, y, 0.8));
  valley(p);
  const M = ramp("#34444f", "#44565e", "#586a6c", "#728078", "#929b88");
  ridge(p, peak, 300, (x, y, d) => {
    const g = fbm((x + y * 0.8) / 26, (y - x * 0.35) / 11, 4, 31), slope = smooth(300, 640, x);
    return shade(M, clamp(0.1 + (g - 0.32) * 1.35 + d * 0.0035 - 0.16 * slope + 0.4 * smooth(150, 236, y)), x, y, 0.55);
  });
  crags(p);
  ruins(p, ramp("#25323c", "#3a4a53", "#586a6c"));
  relics(p);
  // woods at the foot
  ridge(p, treeline(4, 226, 11, 6), 300, (x, y, d) => shade(ramp("#26322b", "#33412f", "#4c5838"), clamp(0.75 - d / 10 + (vnoise(x / 2, y / 2, 5) - 0.5) * 0.6), x, y, 0.5));
  const w = rng(706);
  for (let i = 0; i < 150; i++) { const x = w.int(0, W); fir(p, x, 229 + w.int(0, 4), w.range(7, 15), ramp("#1c2721", "#2a3829", "#41502f", "#65703f"), i); }
  const lit: Field["lit"] = (x, y) => clamp(0.62 - 0.3 * smooth(230, 400, y) + 0.4 * (fbm(x / 90, y / 24, 2, 77) - 0.4) + 0.2 * smooth(260, 60, x) * smooth(330, 240, y));
  field(p, { top: near, bottom: H, tones: GRASS, seed: 6, far: 2, near: 15, lit, wind: 0.32, dens: 0.8 });
  meadow(p);
  // drifts of poppies, thicker in some places
  const spots: [number, number][] = [];
  for (let i = 0; i < 3400; i++) { const y = HORIZON + 6 + r() ** 1.5 * 175, x = r() * W; if (fbm(x / 70, y / 26, 3, 55) > 0.5 + r() * 0.12) spots.push([x, y]); }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) { const u = (y - HORIZON) / 175; if (y > near(x) + 3) poppy(p, r, x, y, 0.8 + 3.6 * u ** 1.4 * r.range(0.75, 1.2)); if (r.chance(0.3)) blade(p, x + 3, y + 4, 4 + 12 * u, r.range(-3, 5), GRASS, r.range(0.3, 0.8)); }
  return p;
}

const KX = 372, KY = 268;
function person(p: Px, warm: boolean) {
  const k = knight(), s = sword(), r = rng(5);
  worn(k.p);
  if (warm) {
    const f = dusk(1, 0.35);
    for (const i of [k, s]) { i.p.map((c, x, y) => mix(f(c, x + 250, y + 140), [c[0] * 0.6, c[1] * 0.5, c[2] * 0.7], 0.5)); i.edge(null, { dx: -1, dy: 0, c: hex("#ff9a4a"), k: 0.9 }).edge(null, { dx: 0, dy: -1, c: hex("#ffb066"), k: 0.6 }); }
  }
  // the ground is darker under him
  for (let y = 338; y < 356; y++) for (let x = 270; x < 480; x++) { const d = Math.hypot((x - 372) / 100, (y - 346) / 9); if (d < 1) p.set(x, y, mix(p.get(x, y), [8, 10, 12], 0.55 * (1 - d * d))); }
  p.blit(s.p, 424 - 14, 340 - 180);
  p.blit(k.p, KX - 122, KY - 128);
  p.blit(ledge(warm), 398, 312);
  // grass and flowers over his feet
  const g = warm ? GRASS.map((c, i) => dusk(1, 1)(c, 200, 330 - i)) : GRASS;
  const back = new Px(W, H);
  for (let i = 0; i < 520; i++) { const x = r.range(270, 478), y = 342 + r() * 16; blade(back, x, y, r.range(6, 15), r.range(-4, 6), g, r.range(0.2, 0.85)); }
  for (let i = 0; i < 46; i++) poppy(back, r, r.range(268, 476), r.range(334, 356), r.range(2.2, 4.6), warm ? RED_DUSK : undefined, { h: 9, c: g[2] });
  p.blit(back, 0, 0);
}
const RED_DUSK: readonly RGB[] = ramp("#2a0818", "#4c0c1e", "#7c1722", "#ac2e24", "#e06a3c");

/** Grass and big poppies close to the eye, on their own to move in the wind. */
function front(i: number, warm: boolean) {
  const p = new Px(W, 74 + LOW - H), r = rng(80 + i), tones = warm ? ramp("#0a070e", "#160d14", "#26141a", "#3d2018", "#5f3318") : ramp("#0c110c", "#161f12", "#26321a", "#3b4822", "#5d642f");
  for (let n = 0; n < 1150; n++) { const x = r() * W, k = 0.45 + 0.9 * fbm(x / 46, i, 2, 9 + i); blade(p, x, 73, r.range(12, 46) * k, r.range(-6, 13), tones, r.range(0.15, 0.8)); }
  for (let n = 0; n < 34; n++) { const x = r() * W, y = r.range(12, 48); if (fbm(x / 60, 3, 2, 40 + i) > 0.47) poppy(p, r, x, y, r.range(4.5, 8), warm ? RED_DUSK : undefined, { h: 74 - y, c: tones[2] }); }
  // ears of wild oats and small flowers between them
  const q = rng(720 + i), ear = warm ? ramp("#5a2c1e", "#a85a34") : ramp("#6f6238", "#b9a566"), small = warm ? ramp("#6a3a40", "#c07a58") : ramp("#a9a98f", "#e4e2cc");
  for (let n = 0; n < 46; n++) tuft(p, q, q() * W, 73, q.range(24, 58), tones, { n: q.int(2, 4), ears: ear, lean: 0.18, t: 0.6 });
  for (let n = 0; n < 620; n++) blade(p, q() * W, 73 + q.range(4, 16), q.range(12, 34), q.range(-6, 13), tones, q.range(0.15, 0.7));
  for (let n = 0; n < 60; n++) { const x = q() * W, y = q.range(20, 60); bloom(p, q, x, y, q.range(1.6, 2.6), small, warm ? hex("#c8742c") : hex("#d9a83a"), { h: 73 - y, c: tones[2] }); }
  for (let y = 88; y < p.h + 10; y++) for (let n = 0; n < 44; n++) { const x = q() * W; blade(p, x, y, q.range(14, 34), q.range(-6, 13), tones, clamp(0.36 + (fbm(x / 50, y / 20, 2, 14) - 0.5) * 0.6 + q.range(-0.2, 0.2))); }
  return p;
}

/** A crow or a gull from far away, in five moments of a beat. */
export function birds(c: RGB, d: RGB): Px[] {
  return [-3, -1, 0, 2, 1].map((up) => { const p = new Px(13, 9); p.path([[1, 4 + up], [4, 3 + Math.round(up / 3)], [6, 4], [8, 3 + Math.round(up / 3)], [11, 4 + up]], c); p.set(6, 4, d); return p.set(6, 5, d); });
}

/** High clouds, thin as breath, and dark bars near the hills. */
const veils = (p: Px, light: RGB, dark: RGB) => wisps(wisps(wisps(p, light, { seed: 61, top: 4, bottom: 130, k: 0.34, sx: 120, sy: 5, cover: 0.45, lean: 0.05 }), dark, { seed: 62, top: 120, bottom: 214, k: 0.42, sx: 110, sy: 2.6, cover: 0.42 }), light, { seed: 63, top: 118, bottom: 212, k: 0.5, sx: 84, sy: 2.1, cover: 0.4 });

/** More of the same grass under the picture. */
function deeper(p: Px, tones: readonly RGB[], reds?: readonly RGB[]) {
  const q = new Px(W, LOW).blit(p, 0, 0), r = rng(730);
  q.rect(0, H, W, LOW - H, (x, y) => shade(tones, 0.2 + (vnoise(x / 9, y / 3, 6) - 0.5) * 0.16, x, y, 0.8));
  for (let y = H + 1; y < LOW + 16; y++) for (let i = 0; i < 96; i++) { const x = r() * W; blade(q, x, y, 15 * r.range(0.55, 1.25), 4.8 * r.range(-0.4, 1.5), tones, clamp(0.3 + (fbm(x / 86, y / 25, 3, 10) - 0.5) * 0.9 + (r() - 0.5) * 0.24)); }
  const s = rng(731);
  for (let i = 0; i < 420; i++) { const x = s() * W, y = H + 8 + s() * (LOW - H); if (fbm(x / 70, y / 26, 3, 55) > 0.5 + s() * 0.12) poppy(q, s, x, y, s.range(3.4, 6.4), reds, { h: 12, c: tones[2] }); }
  return q;
}

export async function compose() {
  const a = new SceneArt("dark-fantasy/knights-rest", W, LOW, 270);
  a.add("sky-day", veils(skyGradient(W, 240, finer(ramp("#66757a", "#7f8d8c", "#9aa59c", "#b8bda9", "#d3d1b4", "#dcd3ac")), { curve: 0.9 }), hex("#eeeacb"), hex("#8b948f")));
  a.add("sky-dusk", veils(skyGradient(W, 240, finer(ramp("#1d1830", "#33203e", "#5b2a43", "#943d3c", "#d2643a", "#f49a4c", "#ffcf7a")), { curve: 1.15 }), hex("#ffd98c"), hex("#6d2f47")));
  const clouds = { seed: 27, cover: 0.5, sx: 256, sy: 40, top: 0.02, bottom: 0.4, least: 60, lx: -2, ly: -3, grain: 0.05 };
  a.add("clouds-day", cloudBank(768, 210, ramp("#5d6b72", "#72807f", "#8f9a93", "#b2b7a6", "#d6d6c0", "#efecd2"), clouds), { trim: false });
  a.add("clouds-dusk", cloudBank(768, 210, ramp("#1a1428", "#2b1a34", "#4b2440", "#83353f", "#cc5f3c", "#ffab5c"), { ...clouds, ly: 3 }), { trim: false });
  const day = land(), night = relit(day, dusk(1, 1));
  person(day, false); person(night, true);
  a.add("land-day", deeper(day, GRASS)).add("land-dusk", deeper(night, GRASS.map((c, i) => dusk(1, 1)(c, 200, 330 - i)), RED_DUSK));
  for (let i = 0; i < 2; i++) { a.add(`near${i}-day`, front(i, false), { x: 0, y: 330 }); a.add(`near${i}-dusk`, front(i, true), { x: 0, y: 330 }); }
  a.frames("bird", birds([34, 40, 48], [24, 28, 36])).add("spark", spark(), { trim: false });
  // the time left, cut into the stone he sits on
  addCutFigures(a, GILT, { outline: hex("#121013"), edge: hex("#6d6a5c") });
  a.add("timeGlow", haze(hex("#ff9a3c"), 0.5, 24, 6, 6), { trim: false }).add("mark", blazon(), { trim: false });
  return a;
}
