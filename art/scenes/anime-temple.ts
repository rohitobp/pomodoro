import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { addFigures } from "../lib/brand";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { stonework, sunlight } from "../lib/daylight";
import { bigText, text, textWidth } from "../lib/font";
import { potted, vine } from "../lib/house";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import * as P from "../lib/props";
import { type Pt, Px, glow } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import { billow, cloudBank, skyGradient } from "../lib/sky";
import { lantern } from "../lib/street";
import { type TempleTones, blossom, hall, miko, pagoda, slabs, stoneLantern } from "../lib/temple";

/** Stairs up to a gate above the clouds at sunrise. The time stands in the gate and the sun climbs behind it. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 322;
const EYE = 3.4;
const F = 460;
const ZT = 14;
const DAY: TempleTones = { roof: hex("#5a7a9a"), rim: hex("#ffe0d0"), wood: hex("#e8604a"), wall: hex("#e0d0d0"), lit: hex("#fff0c0"), dark: hex("#7a4050") };
const VERM = hex("#f2553c");

/** Curved top beam of the gate with its dark roof. */
function kasagi(w: number, h: number): Px {
  const p = new Px(w, h);
  for (let x = 0; x < w; x++) {
    const u = Math.abs((x + 0.5 - w / 2) / (w / 2));
    const y = Math.round(9 * (1 - u ** 2.6));
    const trim = Math.round(Math.max(0, u - 0.93) * 60);
    for (let j = 0; j < 22 - trim; j++) p.set(x, y + j, j < 1 ? hex("#c8a0b0") : j < 7 ? mul(hex("#5a3a54"), j === 6 ? 0.7 : 1) : j < 8 ? hex("#ffd0a8") : mul(VERM, (j < 11 ? 1.1 : 0.95) * (0.95 + hash2(x >> 3, j >> 2, 4) * 0.08) * (j > 19 ? 0.75 : 1)));
  }
  return p;
}

function rope(w: number): Px {
  const p = new Px(w, 52);
  const y = (x: number) => 6 + 16 * (1 - ((x - w / 2) / (w / 2)) ** 2);
  for (let x = 0; x < w; x++) { const r = 2 + 3 * Math.sin((x / w) * Math.PI); for (let j = -r; j <= r; j++) p.set(x, y(x) + j, mul(hex("#ecd49a"), ((x + Math.round(j) * 2) % 7 < 2 ? 0.7 : 1.05) - (j / r) * 0.15)); }
  for (const u of [0.18, 0.39, 0.61, 0.82]) { const x = w * u; const b = y(x) + 4; for (const [k, dx] of [[0, 0], [1, 3], [2, 0]] as const) p.poly([[x + dx - 4, b + k * 7], [x + dx + 3, b + k * 7 + 1], [x + dx + 3, b + k * 7 + 8], [x + dx - 4, b + k * 7 + 7]] as Pt[], k % 2 ? hex("#e4d8ec") : hex("#fffaf6")); }
  for (const u of [0.285, 0.5, 0.715]) { const x = w * u; const b = y(x) + 3; p.poly([[x - 2, b], [x + 2, b], [x + 4, b + 15], [x - 4, b + 15]], (a) => mul(hex("#ecd49a"), a % 2 ? 0.8 : 1)); }
  return p;
}

/** Stone fox that guards the gate, with a red bib. */
function fox(flip: boolean): Px {
  const p = new Px(34, 52), s = ramp("#8a7c92", "#a89aac", "#c8bcc8", "#ece2e6"), n = (k: number) => (x: number, y: number) => mul(s[k], 0.92 + hash2(x, y, 5) * 0.14);
  p.rect(3, 40, 28, 12, n(1)).rect(1, 38, 32, 3, n(3)).rect(6, 44, 22, 5, n(0));
  p.taper([[25, 36], [32, 26], [29, 12]], 7, 3, n(2)).ellipse(18, 30, 8, 9, n(2)).ellipse(14, 24, 5.6, 8, n(3)).rect(9, 26, 3, 12, n(3)).rect(14, 28, 3, 10, n(2));
  p.poly([[1, 15], [8, 9], [17, 10], [17, 18], [8, 19]], n(3)).poly([[9, 11], [9, 1], [13, 9]], n(2)).poly([[13, 10], [16, 1], [18, 11]], n(3)).line(7, 14, 10, 13, hex("#4a3a50")).rect(1, 15, 2, 1, hex("#4a3a50"));
  p.poly([[8, 19], [18, 18], [17, 28], [9, 27]], (x) => mul(hex("#e8403c"), x < 12 ? 1.1 : 0.85)).rect(8, 18, 10, 2, hex("#ffd070"));
  return flip ? new Px(34, 52).blit(p, 0, 0, { flipX: true }) : p;
}

/** Small stone child with a knitted cap. */
function jizo(h: number, cap: RGB): Px {
  const w = Math.round(h * 0.6), p = new Px(w, h), c = w / 2, st = (x: number, y: number) => mul(hex("#c8bcc4"), (x < c ? 1.1 : 0.84) * (0.92 + hash2(x, y, 3) * 0.16));
  p.poly([[c - w * 0.32, h * 0.44], [c + w * 0.32, h * 0.44], [c + w * 0.44, h], [c - w * 0.44, h]], st).ellipse(c, h * 0.3, w * 0.33, h * 0.21, st);
  p.ellipse(c, h * 0.19, w * 0.37, h * 0.16, (x, y) => (y < h * 0.25 ? mul(cap, x % 2 ? 1.05 : 0.86) : null)).poly([[c - w * 0.3, h * 0.48], [c + w * 0.3, h * 0.48], [c + w * 0.2, h * 0.72], [c - w * 0.2, h * 0.72]], hex("#e8403c"));
  return p.rect(c - 3, h * 0.32, 2, 1, hex("#5a4a58")).rect(c + 1, h * 0.32, 2, 1, hex("#5a4a58"));
}

/** Tall cloth banner on a bamboo pole. */
function banner(h: number, s: string, c: RGB, flip: boolean): Px {
  const w = 26, p = new Px(w, h), x0 = flip ? 3 : 6;
  p.rect(flip ? 21 : 3, 0, 2, h, (_, y) => mul(hex("#d8b878"), y % 16 === 0 ? 0.6 : 1)).rect(flip ? 4 : 3, 3, 19, 1, hex("#8a6a40"));
  const len = Math.min(h - 18, 78);
  p.rect(x0, 4, 16, len, (x, y) => mul(c, 0.9 + 0.16 * Math.sin(y / 9 + x / 6)));
  text(p, "s12", s, x0 + 2, 9, hex("#fff6e8"), { vertical: true, gap: 1 });
  for (let y = 6; y < len; y += 9) p.rect(flip ? 19 : 5, y, 2, 2, hex("#fff6e8"));
  return p;
}

function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.72, 0.6, 0.78];
  w.ground = [0.52, 0.42, 0.5];
  const stone = ramp("#d8ccd0", "#cabfc8", "#e2d6d6", "#d0c4cc");
  const n = 10;
  const z0 = 4.4;
  const run = 0.82;
  const rise = 0.3;
  for (let i = 0; i < n; i++) {
    const z = z0 + i * run;
    const y = rise * (i + 1);
    w.floor(-3.7, y, z, 7.4, run + 0.02, { img: slabs(300, 34, stone, 20 + i, 60, 40) }, { id: 900 + i });
    w.front(-3.7, y, z, 7.4, rise, { img: slabs(300, 12, ramp("#dcc6de", "#e6d2e2", "#d4bcd8"), 40 + i, 60, 40) }, { id: 900 + i });
    w.front(-3.7, y, z - 0.006, 7.4, 0.035, { color: hex("#f4e8e4") }, { id: 900 + i });
  }
  const top = rise * n;
  const zt = z0 + n * run;
  w.floor(-14, top, zt - 0.8, 28, 3.6, { img: slabs(700, 90, stone, 71, 34, 26) });
  // side walls and green slopes
  const slope = (top - 0) / (zt - z0);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -4.5 : 3.7;
    w.quad([x, top + 0.42, zt], [0.8, 0, 0], [0, -slope * (zt - z0 + 1), -(zt - z0 + 1)], { img: slabs(30, 330, stone, 80 + s, 60, 30) });
    w.side(s < 0 ? -3.7 : 3.7, top + 0.42, z0 - 1, zt, 5, s < 0 ? 1 : -1, { img: stonework(200, 120, ramp("#c0b0bc", "#ccbcc6"), 84, 16) });
    w.front(x, top + 0.42, zt - 0.01, 0.8, 0.5, { color: hex("#d8ccd0") });
    const g = new Px(420, 330).rect(0, 0, 420, 330, (a, b) => mul(ramp("#6aa85a", "#7ab85e", "#8cc868", "#5c9a56")[Math.floor(fbm(a / 7, b / 7, 3, 9) * 4)], 0.86 + hash2(a, b, 4) * 0.26));
    for (let k = 0; k < 900; k++) g.rect(hash2(k, 1) * 418, hash2(k, 2) * 328, 2, 1, hash2(k, 3) > 0.5 ? hex("#ffc4dc") : hex("#ffe4ee"));
    w.quad([s < 0 ? -16.5 : 4.5, top + 0.2, zt + 0.8], [12, 0, 0], [0, -slope * 10, -10], { img: g }, { noOutline: true });
  }
  // the gate
  for (const s of [-1, 1]) {
    w.pole(s * 3.35, ZT, 0.4, top, top + 6.3, { color: VERM });
    w.pole(s * 3.35, ZT, 0.45, top, top + 0.85, { color: hex("#4a3048") }).pole(s * 3.35, ZT, 0.46, top + 0.82, top + 0.92, { color: hex("#f0c070") });
  }
  const ks = F / ZT;
  const yOf = (y: number) => HZ - (y - EYE) * ks;
  w.box(-4.35, top + 5.35, ZT - 0.2, 8.7, 0.5, 0.4, { front: { color: VERM }, side: { color: mul(VERM, 0.8) }, bottom: { color: mul(VERM, 0.7) }, top: { color: VERM } });
  const kw = 330;
  w.paste(kasagi(kw, 32), CX - kw / 2, Math.round(yOf(top + 7.05)), ZT - 0.42);
  w.box(-4.8, top + 6.6, ZT - 0.38, 9.6, 0.3, 0.76, { bottom: { color: mul(VERM, 0.6) }, side: { color: VERM } });
  // board of the gate; the site writes the time on it
  const plate = new Px(88, 46).rect(0, 0, 88, 46, (_, y) => mul(hex("#f0c070"), y < 2 ? 1.2 : y > 43 ? 0.7 : 1)).rect(3, 3, 82, 40, hex("#8a5a34")).rect(4, 4, 80, 38, (x, y) => mul(hex("#3a2a48"), 0.9 + fbm(x / 16, y / 2, 2, 7) * 0.24));
  for (const [x, y] of [[1, 1], [82, 1], [1, 40], [82, 40]] as const) plate.rect(x, y, 5, 5, hex("#ffe0a0")).rect(x + 1, y + 1, 3, 3, hex("#c88a3c"));
  w.paste(plate, CX - 44, 122, ZT - 0.5);
  for (const x of [262, 538]) { w.paste(new Px(1, 8).rect(0, 0, 1, 8, hex("#5a3a40")), x, 178, ZT - 0.46); w.paste(lantern(17, 25, hex("#ff7a4a")), x - 8, 185, ZT - 0.46, { gain: 0.8, group: "lamp" }); }
  // foxes on the landing, children of stone and paper lamps up the stairs, pots and a bucket
  for (const s of [-1, 1]) w.paste(fox(s > 0), CX + s * 85 - 17, 287, zt + 0.1);
  const stand = (q: Px | { img: Px; emit: Px }, x: number, i: number, lamp = false) => { const z = z0 + (i + 0.55) * run; const [a, b] = w.project(x, rise * (i + 1), z); const m = q instanceof Px ? q : q.img; w.paste(q, Math.round(a - m.w / 2), Math.round(b - m.h), z, lamp ? { gain: 0.7, group: "lamp" } : {}, { noOutline: !lamp }); };
  for (const [i, h, c] of [[5, 27, "#e8403c"], [7, 24, "#ffffff"], [3, 32, "#5a9ad8"]] as const) stand(jizo(h, hex(c)), 3.2, i);
  const andon = (h: number) => { const aw = Math.round(h * 0.62), img = new Px(aw, h).rect(0, 0, aw, h, hex("#4a3048")).rect(2, 2, aw - 4, h - 6, (_, y) => mix(hex("#fff0c0"), hex("#ffb868"), y / h)).rect(aw >> 1, 2, 1, h - 6, hex("#8a5a4a")).rect(2, h >> 1, aw - 4, 1, hex("#8a5a4a")), emit = new Px(aw, h).rect(2, 2, aw - 4, h - 6, [255, 255, 255]); return { img, emit }; };
  for (const [i, h] of [[2, 32], [4, 27], [6, 23], [8, 20]] as const) for (const s of [-1, 1]) stand(andon(h), s * 3.42, i, true);
  stand(potted(4, hex("#5a7aa8"), 28, 36, hex("#8a9aff")), -3.15, 7); stand(potted(9, hex("#a85a4a"), 32, 42, hex("#ff8ab8")), -3.1, 3); stand(potted(14, hex("#5a7aa8"), 24, 30, hex("#ffffff")), 2.75, 8);
  const pail = new Px(28, 26).rect(4, 9, 18, 16, (x) => mul(hex("#c8945a"), (x - 4) % 5 === 0 ? 0.7 : x > 16 ? 0.82 : 1.05)).rect(4, 13, 18, 1, hex("#e8b85a")).rect(4, 21, 18, 1, hex("#e8b85a")).ellipse(13, 9, 9, 2, hex("#7ac0e0")).path([[4, 9], [13, 0], [22, 9]], hex("#8a5a3a"), 1).line(14, 8, 27, 3, hex("#e8c88a"), 2);
  stand(pail, -2.55, 8);
  // banners of the festival along the stairs, ivy over the walls
  for (const [z, h, a, b] of [[9.6, 112, "開運招福", "桜まつり"], [7.4, 140, "桜まつり", "開運招福"]] as const) for (const s of [-1, 1]) {
    const [bx, by] = w.project(s * 3.46, (z - z0) * slope + 0.3, z);
    w.paste(banner(h, s < 0 ? a : b, z > 8 ? hex("#e8508a") : hex("#8a5ad0"), s > 0), Math.round(bx) - 13, Math.round(by) - h, z);
  }
  for (const [sx, vw, vh, sd] of [[34, 70, 64, 3], [96, 60, 46, 7], [176, 44, 30, 9], [606, 34, 28, 12], [640, 60, 48, 15], [702, 72, 66, 18]] as const) { const far = Math.max(Math.abs(sx - CX), Math.abs(sx + vw - CX)); w.paste(vine(vw, vh, sd, { strands: Math.round(vw / 6), min: 0.25, bloom: hex("#ffd0e4") }), sx, 317, 1702 / far - 0.06, {}, { noOutline: true }); }
  w.paste(P.fortunes(46, 40, 5), 184, 281, 13);
  w.paste(rope(196), CX - 98, Math.round(yOf(top + 5.3)), ZT - 0.45, {}, { noOutline: true });
  // stone lanterns on both sides
  for (const [x, z, h] of [[4.1, 11.6, 1.75], [4.1, 7.7, 1.75]] as const) for (const s of [-1, 1]) {
    const base = (z - z0) * slope + 0.75;
    const k = F / z;
    const p = stoneLantern(Math.round(h * k * 1.12), hex("#c8bcc8"), hex("#ffe08a"));
    const [a, b] = w.project(s * x, base, z);
    w.paste(p, Math.round(a - p.img.w / 2), Math.round(b - p.img.h), z, { gain: 0.8, group: "lamp" });
    w.bulb(s * x, base + 1.2, z - 0.3, 0.12, hex("#ffc060"), 0.6, "lamp");
  }
  // rack for wooden wishes at the top right
  w.box(5.3, top + 1.9, 13, 2.3, 0.16, 0.3, { front: { color: hex("#8a5a4a") }, top: { color: hex("#6a7a9a") } });
  for (const x of [5.4, 7.4]) w.pole(x, 13.1, 0.06, top, top + 1.8, { color: hex("#8a5a4a") });
  w.front(5.4, top + 1.35, 13.08, 2, 0.06, { color: hex("#a87058") }).front(5.4, top + 0.85, 13.08, 2, 0.06, { color: hex("#a87058") });
  sunlight(w, [0.13, 0.78, 1], hex("#ffd0a0"), 2.6, { group: "sun", soft: 0.05 });
  return w;
}

/** A green island in the sea of clouds. */
function isle(w: number, h: number, seed: number): Px {
  const p = N.treeline(w, h, { seed, tones: ramp("#a890b8", "#8a90a8", "#6a9a88", "#80b48a"), kind: "mix", min: 16, max: 38, step: 5, ground: (x) => h - 4 - (h - 46) * Math.max(0, 1 - ((x - w / 2) / (w / 2)) ** 2) ** 0.8 });
  for (let x = 0; x < w; x++) for (let y = Math.round(h - 4 - (h - 46) * Math.max(0, 1 - ((x - w / 2) / (w / 2)) ** 2) ** 0.8); y < h; y++) p.set(x, y, mix(hex("#6a9a88"), hex("#c8a8c8"), smooth(h * 0.4, h, y)));
  const r = rng(seed);
  for (let k = 0; k < 7; k++) { const x = r.range(w * 0.15, w * 0.85); const y = h * 0.42 + r.range(0, h * 0.3); for (let j = 0; j < 60; j++) p.ellipse(x + r.range(-10, 10), y + r.range(-7, 7), 2, 1.6, r.pick(ramp("#ffc0dc", "#ffa8cc", "#ffe0ec"))); }
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("anime/temple", W, H);
  addBaked(art, await bake(world(), ["main"], q, { exposure: 0.92, outline: 0.36, glow: 0.3 }));
  art.add("dawn", skyGradient(W, 420, ramp("#4a4aa8", "#7a62c4", "#b07cd0", "#e898c8", "#ffb4b0", "#ffd2a4", "#ffeac0"), { curve: 1.05 }), { trim: false });
  art.add("day", skyGradient(W, 420, ramp("#4a94ec", "#78b4f4", "#a8d0fa", "#d4e4fc", "#ffe8e0", "#fff0d0"), { curve: 1.05 }), { trim: false });
  art.add("wisps", cloudBank(1000, 120, ramp("#c89adc", "#f0a8cc", "#ffc8c0", "#ffe8d0"), { seed: 37, cover: 0.4, sx: 190, sy: 16, lx: 0, ly: 4 }), { trim: false });
  const sun = new Px(88, 88).ellipse(44, 44, 42, 42, (x, y) => mix(hex("#fffbe0"), hex("#ffe6a0"), clamp(Math.hypot(x - 44, y - 40) / 44)));
  art.add("sun", sun, { trim: false }).add("sunGlow", glow(190, hex("#ffb070"), 0.75), { trim: false });
  art.add("peak", N.mountains(W, 130, { seed: 8, tones: ramp("#8a7cc0", "#a08cc8", "#c0a4d4", "#f0d0dc"), mist: hex("#f4c0cc"), mistAt: 0.3, peak: 0.95, scale: 170, light: 1, profile: (x) => 0.28 + 0.72 * Math.exp(-(((x - 250) / 130) ** 2)) + 0.2 * Math.exp(-(((x - 640) / 90) ** 2)) }), { x: 0, y: 196, trim: false });
  const sea = (seed: number, tones: string[], h: number) => billow(W + 160, h, { seed, peaks: [[0.08, 0.1, 0.7], [0.24, 0.1, 0.5], [0.4, 0.09, 0.62], [0.58, 0.1, 0.5], [0.74, 0.1, 0.72], [0.92, 0.09, 0.6]], tones: ramp(...tones), lx: 0.1, ly: -0.9, size: 0.8 });
  art.add("seaFar", sea(51, ["#c89ad0", "#e8b0d0", "#ffd0d0", "#fff0e0"], 110), { trim: false }).add("seaNear", sea(77, ["#b890d0", "#dca8d8", "#ffc8d4", "#fff4ec"], 150), { trim: false });
  art.add("isleL", isle(230, 130, 5), { trim: false }).add("isleR", isle(270, 120, 9), { trim: false });
  const haze = (p: Px, k: number) => p.clone().map((c) => mix(c, hex("#ffc8cc"), k));
  art.add("pagoda", haze(pagoda(96, 176, DAY).img, 0.16), { trim: false }).add("hall", haze(hall(170, 96, DAY).img, 0.14), { trim: false });

  const lights = [{ color: hex("#ffe0c0"), power: 0.85, dir: [0.5, -0.75, 0.25] as const, wrap: 0.45, shadow: 0.35 }];
  const pink = { tones: ramp("#ffb4d4", "#ffc8e0", "#ff9cc4", "#ffdcea", "#f48cb8"), bark: hex("#6a4658"), lights, sky: hex("#ffd8f0"), ground: hex("#b87ac0"), ambient: 0.62 };
  art.add("treeL", blossom(300, 360, 7, [[[64, 360], [92, 200], 15, 10], [[92, 202], [180, 110], 9, 4], [[92, 202], [30, 90], 9, 4], [[86, 240], [196, 176], 6, 2], [[110, 160], [120, 50], 6, 2]], [[186, 104, 38], [140, 66, 42, 4], [76, 50, 46, 2], [16, 92, 42], [214, 146, 32, 3], [160, 134, 34, 8], [104, 112, 40, 10], [44, 146, 40, 8], [188, 190, 26, 9], [10, 200, 34, 6], [244, 120, 16, 5]], pink), { trim: false });
  art.add("treeR", blossom(280, 330, 19, [[[230, 330], [196, 190], 14, 9], [[196, 192], [100, 96], 8, 3], [[196, 192], [260, 90], 8, 3], [[204, 230], [96, 170], 6, 2]], [[92, 92, 36], [140, 58, 40, 4], [204, 44, 44, 2], [262, 84, 40], [64, 134, 26, 3], [124, 122, 34, 8], [182, 104, 40, 10], [244, 140, 38, 8], [92, 178, 24, 9], [268, 196, 30, 6]], pink), { trim: false });
  // figures of gold leaf for the board, and what it says before you start
  const gold = (_: number, y: number) => (y < 6 ? hex("#fff6cc") : y < 13 ? hex("#ffdc88") : hex("#f0b050"));
  addFigures(art, gold);
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(80, 14), n = textWidth("s10", jp, 2), x = (p.w - n - 6 - textWidth("s10", en, 1)) >> 1; text(p, "s10", jp, x, 1, c, { gap: 2 }); return text(p, "s10", en, x + n + 6, 1, c, { gap: 1 }); };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ff9a7a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#9ae8c8")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#a8c8ff")), { trim: false });
  art.add("name", bigText("s12", "暁雲", gold, { gap: 3 }), { trim: false });
  // cranes on their way south, and one more island with a gate of its own
  const crane = (a: number) => { const p = new Px(40, 26), c = hex("#fff6f4"), k = hex("#4a3a58"); for (const [sd, m] of [[-1, 0.86], [1, 1]] as const) p.poly([[18, 13], [23, 13], [21 + sd * 9, 13 - a * 8], [21 + sd * 17, 13 - a * 5]] as Pt[], mul(c, m)).line(21 + sd * 10, 13 - a * 7, 21 + sd * 17, 13 - a * 5, k); return p.ellipse(20, 14, 6, 2.6, c).line(25, 13, 33, 11, c, 2).rect(33, 10, 2, 2, hex("#e8403c")).rect(35, 11, 3, 1, k).line(14, 14, 5, 16, k); };
  art.frames("crane", [crane(1.3), crane(0.5), crane(-0.6), crane(0.5)]);
  const far = isle(120, 74, 13), red = hex("#e8705a");
  far.rect(50, 14, 22, 2, red).rect(48, 12, 26, 2, hex("#7a5a70")).rect(52, 18, 18, 1, red).rect(53, 14, 2, 14, red).rect(67, 14, 2, 14, red);
  art.add("isleS", haze(far, 0.3), { trim: false });
  art.frames("miko", [0, 1, 2, 3, 4, 5].map((f) => miko(f, hex("#f4dce8"), hex("#fff0c8"), 1.05)));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#e8944a"), hex("#fff0c8"), f).map((c, x, y) => (y % 7 < 2 && x > 12 && x < 30 && y > 6 ? mul(c, 0.82) : c))));
  const ema = new Px(13, 12).poly([[0, 4], [6.5, 0], [13, 4], [13, 12], [0, 12]], (_, y) => mul(hex("#ecc48a"), y < 4 ? 1.1 : 1)).rect(6, 0, 1, 2, hex("#e8403c")).rect(3, 6, 7, 1, hex("#6a4a4a")).rect(3, 8, 5, 1, hex("#6a4a4a"));
  art.add("ema", ema, { trim: false }).add("lampGlow", glow(24, hex("#ffc060"), 0.7), { trim: false });
  const rays = new Px(520, 330);
  rays.each((x, y) => { const a = Math.atan2(y + 60, x - 260); const v = Math.max(0, Math.sin(a * 23 + 1) * 0.6 + Math.sin(a * 37) * 0.4) * (1 - Math.hypot((x - 260) / 260, y / 330)) * smooth(0, 60, y); if (v * 1.1 > bayer4(x, y)) rays.set(x, y, [38, 26, 16]); });
  art.add("rays", rays, { trim: false });

  return art;
}
