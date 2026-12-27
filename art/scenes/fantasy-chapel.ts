import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked, addDigits } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs, spark } from "../lib/bits";
import { bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { stonework } from "../lib/daylight";
import { text } from "../lib/font";
import { Mason } from "../lib/gothic";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { Px, glow } from "../lib/px";
import { Relief } from "../lib/relief";
import { type Quality, type Vec, World } from "../lib/rt";
import { cloudBank, moon, skyGradient } from "../lib/sky";
import { aurora, runeDigits } from "../lib/winter";

/** Inside a ruined chapel in the snow. The roof is gone and the time glows in the great window. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 338;
const EYE = 1.7;
const F = 460;
const ZW = 17;
const K = F / ZW;
const WARM = hex("#ffb45a");
const STONE = ramp("#7c889e", "#8a96ac", "#98a4b8", "#a8b4c6");
const SNOW = ramp("#c2d2ea", "#d2e0f2", "#e2ecf8", "#f2f8ff");
/** The great window: middle, width, top, sill. */
const WIN = { x: 400, w: 218, top: 66, sill: 300 };
/** Rows of columns, metres from us. */
const ROWS = [5.2, 8.2, 11.2, 14.2] as const;
const AX = 3.7;

/** A wall carved flat, with everything that is open cut out. */
function carve(w: number, h: number, draw: (m: Mason, R: Relief) => void, seed: number): Px {
  const R = new Relief(w, h);
  draw(new Mason(R, STONE, seed), R);
  return R.light([{ color: hex("#ffffff"), power: 0.62, dir: [-0.3, -0.7, 0.6], wrap: 0.1, shadow: 0.6 }], { sky: hex("#ffffff"), ground: hex("#a8b0c8"), ambient: 0.5, exposure: 1.1, ao: 1.2, outline: 0.4, size: 6 }).base;
}

/** Snow lies on every upper edge of a picture. */
function snowed(p: Px, depth: number, seed: number, from = 0): Px {
  const src = p.clone();
  for (let x = 0; x < p.w; x++) for (let y = from; y < p.h; y++) if (src.alpha(x, y) && !src.alpha(x, y - 1) && fbm(x / 6, y / 9, 2, seed) > 0.3) { const d = depth * (0.5 + fbm(x / 5, seed, 2, 3)); for (let k = -1; k < d; k++) p.set(x, y + k, SNOW[clamp(3 - Math.floor((k + 1) / 2), 1, 3)]); }
  return p;
}

/** End wall with the great window; its top has fallen. */
function endWall(): Px {
  const w = 460;
  const h = 370;
  const y0 = Math.round(HZ + EYE * K) - h;
  const cx = w / 2;
  const top = WIN.top - y0;
  const sill = WIN.sill - y0;
  const p = carve(w, h, (m, R) => {
    m.block(0, w, 0, h, 4, { bevel: 0 });
    m.arch(cx, top - 14, sill, WIN.w + 28, 8, { orders: 3, step: 4, glass: "hole" });
    m.ledge(cx - WIN.w / 2 - 18, cx + WIN.w / 2 + 18, sill, 12, 7);
    for (const s of [-1, 1]) { m.shaft(cx + s * 136, 90, h, 12, 9); m.statue(cx + s * 172, 216, 54, 12); m.ledge(cx + s * 172 - 14, cx + s * 172 + 14, 217, 14, 6); m.arch(cx + s * 172, 142, 214, 34, 5, { orders: 2, fill: (x, y, _d, z) => R.dot(x, y, 0, 0, 1, z, { c: hex("#39425a") }, 0) }); m.statue(cx + s * 172, 215, 50, 10); }
    for (let x = cx - 100; x < cx + 100; x += 25) m.arch(x + 12, sill + 18, h - 4, 20, 5, { orders: 1, fill: (a, b, _d, z) => R.dot(a, b, 0, 0, 1, z, { c: hex("#4a546c") }, 0) });
  }, 5);
  // stone ribs of the window: four lights, two circles and a rose, partly broken
  const spring = top + WIN.w * 0.866;
  const rib = hex("#8a96ae");
  for (let y = top; y < sill; y++) for (let x = 0; x < w; x++) {
    const d = Mason.arch(cx, spring, WIN.w, x + 0.5, y + 0.5)[0];
    if (d < 0) continue;
    const u = x + 0.5 - cx;
    const low = y > spring + 14;
    let e = 9;
    if (low) e = Math.min(Math.abs(u), Math.abs(Math.abs(u) - WIN.w / 4));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) { const a = Mason.arch(cx + (k * WIN.w) / 4, spring + 14, WIN.w / 4, x + 0.5, y + 0.5)[0]; if (!low && a > -3 && y > spring - 36) e = Math.min(e, Math.abs(a)); }
    if (d < 3) e = 0;
    const gone = fbm(x / 26, y / 26, 3, 14) > 0.62 && Math.abs(u) > 34 && d > 5;
    if (e < 2.2 && !gone) p.set(x, y, mul(rib, e < 1 ? 1.15 : 0.7));
  }
  // the wall is broken above
  for (let x = 0; x < w; x++) { const t = Math.abs(x - cx) / cx; const top0 = 20 + 90 * smooth(0.5, 1, t) + (fbm(x / 13, 4, 4, 8) - 0.5) * 52; for (let y = 0; y < top0; y++) if (Mason.arch(cx, spring, WIN.w + 24, x, y)[0] < 0 || y < 10) p.erase(x, y); }
  return snowed(p, 4, 9);
}

/** Wall between nave and aisle: pointed arches on columns, a row of windows above, ruined at the top. */
function arcade(seed: number): Px {
  const T = 26;
  const w = 12 * T;
  const h = 9 * T;
  const bay = 3 * T;
  const p = carve(w, h, (m) => {
    m.block(0, w, 0, h, 4, { bevel: 0 });
    for (let k = 0; k < 4; k++) { const cx = (k + 0.5) * bay; m.arch(cx, h - 5.1 * T, h, bay - 12, 5, { orders: 2, step: 3, glass: "hole" }); m.arch(cx, 14, 72, 34, 5, { orders: 2, glass: "hole" }); }
    m.ledge(0, w, 84, 9, 6);
    for (let k = 0; k <= 4; k++) m.shaft(k * bay, 0, 96, 9, 6);
  }, seed);
  for (let x = 0; x < w; x++) { const t = 4 + fbm(x / 30, seed, 4, 8) * 92 * smooth(0, 90, x) + (hash2(x >> 3, seed) * 6); for (let y = 0; y < t; y++) p.erase(x, y); }
  return snowed(p, 4, seed);
}

/** A rib of the fallen vault that still crosses the nave. */
function rib(seed: number, gap: number): Px {
  const w = 300;
  const h = 150;
  const p = new Px(w, h);
  p.each((x, y) => {
    const u = Math.abs(x + 0.5 - w / 2) / (w / 2);
    const arc = h - (h - 14) * Math.pow(1 - u ** 1.7, 0.62);
    const e = y - arc;
    if (e < 0 || e > 13) return;
    if (gap && Math.abs(x - w * gap) < 26 + (fbm(y / 4, x / 9, 2, seed) - 0.5) * 26) return;
    p.set(x, y, mul(STONE[Math.floor(hash2(Math.floor((x + y) / 9), 2, seed) * 3)], e < 2 ? 1.2 : e > 10 ? 0.55 : (x + y) % 9 === 0 ? 0.6 : 0.95));
  });
  return snowed(p, 4, seed);
}

function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.2, 0.27, 0.42];
  w.ground = [0.16, 0.2, 0.3];
  w.fog = { color: [96, 130, 172], density: 0.012, start: 9 };
  // snow on the floor, trodden along the middle; flagstones show through
  const floor = new Px(520, 700);
  const flags = stonework(520, 700, ramp("#667086", "#727c92", "#5c667c"), 5, 22);
  floor.rect(0, 0, 520, 700, (x, y) => {
    const way = Math.abs(x - 260 - Math.sin(y / 60) * 6) / 50;
    const bare = fbm(x / 30, y / 24, 4, 31) + 0.34 * Math.exp(-(way ** 2)) > 0.72;
    return bare ? flags.get(x, y) : mul(SNOW[clamp(Math.floor(fbm(x / 26, y / 16, 3, 19) * 4), 0, 3)], 0.94 + hash2(x, y, 3) * 0.1);
  });
  w.floor(-9, 0, 2.4, 18, 16, { img: floor }, { noOutline: true });
  const end = endWall();
  w.paste(end, CX - end.w / 2, Math.round(HZ + EYE * K) - end.h, ZW);
  // aisle walls far out, with small windows
  for (const s of [-1, 1] as const) {
    const out = carve(360, 200, (m) => { m.block(0, 360, 0, 200, 4, { bevel: 0 }); for (let k = 0; k < 4; k++) m.arch(45 + k * 90, 40, 150, 44, 5, { orders: 2, glass: k % 2 ? "hole" : {} }); }, 21 + s);
    w.side(s * 7.4, 6.6, 3.6, ZW, 6.6, s < 0 ? 1 : -1, { img: snowed(out, 4, 22) });
    const a = arcade(31 + s);
    const o: Vec = s < 0 ? [-AX, 9, 3.7] : [AX, 9, 15.7];
    w.quad(o, [0, 0, s < 0 ? 12 : -12], [0, -9, 0], { img: s < 0 ? a : flip(a) });
    w.quad([o[0] + s * 0.5, 9, o[2]], [0, 0, s < 0 ? 12 : -12], [0, -9, 0], { img: s < 0 ? a : flip(a) });
    for (const z of ROWS) {
      const x = s * AX;
      w.pole(x, z + 1.5, 0.34, 0.5, 4, { color: STONE[1] });
      for (const [dx, dz] of [[-0.32, 0], [0.32, 0], [0, -0.32]] as const) w.pole(x + dx, z + 1.5 + dz, 0.12, 0.5, 4, { color: STONE[2] });
      w.box(x - 0.52, 0.5, z + 0.98, 1.04, 0.5, 1.04, { front: { color: STONE[1] }, side: { color: STONE[0] }, top: { color: SNOW[2] } });
      w.box(x - 0.52, 4.22, z + 0.98, 1.04, 0.26, 1.04, { front: { color: STONE[3] }, side: { color: STONE[1] }, top: { color: SNOW[2] }, bottom: { color: STONE[0] } });
      w.ball(x + s * 0.1, 0, z + 0.9, 1.05, 0.34, 0.6, { color: SNOW[2] }, { noOutline: true });
    }
  }
  // ribs of the vault, two of them broken
  for (const [z, seed, gap] of [[6.7, 3, 0.62], [9.7, 5, 0], [12.7, 7, 0.4]] as const) { const r = rib(seed, gap); w.front(-AX - 0.2, 11.6, z, AX * 2 + 0.4, 5.2, { img: r }); }
  // altar on three steps
  for (let k = 0; k < 3; k++) w.box(-2.9 + k * 0.45, 0.18 * (k + 1), 14 + k * 0.5, 5.8 - k * 0.9, 0.18, 3, { front: { color: STONE[1] }, top: { color: SNOW[2] }, side: { color: STONE[0] } });
  const altar = carve(60, 28, (m, R) => { m.block(0, 60, 0, 28, 4); for (let k = 0; k < 4; k++) m.arch(9 + k * 14, 6, 26, 10, 4, { orders: 1, step: 1, fill: (x, y, _d, z) => R.dot(x, y, 0, 0, 1, z, { c: hex("#4a546c") }, 0) }); }, 41);
  w.box(-1.1, 1.52, 15.6, 2.2, 0.98, 0.7, { front: { img: altar }, top: { color: SNOW[3] }, side: { color: STONE[0] } });
  // broken pews and fallen stones under the snow
  const pew = hex("#5a4034");
  for (const [x, z, l] of [[-2.9, 5.6, 1.6], [1.4, 6.9, 1.7], [-2.95, 8.6, 1.5], [1.5, 9.9, 1.6]] as const) {
    w.box(x, 0.95, z + 0.5, l, 0.5, 0.07, { front: { color: pew }, top: { color: SNOW[2] }, side: { color: mul(pew, 0.7) } });
    w.box(x, 0.48, z, l, 0.07, 0.5, { front: { color: mul(pew, 1.2) }, top: { color: SNOW[1] }, side: { color: pew } });
    for (const e of [x, x + l - 0.08]) w.box(e, 1.05, z, 0.08, 1.05, 0.58, { front: { color: mul(pew, 1.3) }, side: { color: mul(pew, 0.85) }, top: { color: SNOW[2] } });
  }
  for (const [x, z, a] of [[2.4, 4.6, 0.5], [2.95, 5.1, 0.34], [-1.9, 11.6, 0.4], [-2.7, 4.3, 0.36], [2.3, 12.6, 0.42]] as const) { w.box(x - a / 2, a * 0.7, z, a, a * 0.7, a, { front: { color: STONE[1] }, side: { color: STONE[0] }, top: { color: SNOW[2] } }); w.ball(x, 0.02, z - 0.1, a * 1.1, 0.12, a * 0.8, { color: SNOW[1] }, { noOutline: true }); }

  // the window lights the nave; the moon falls through the open roof
  w.area([-3.8, 9.4, ZW + 0.3], [7.6, 0, 0], [0, -7, 0], hex("#9fd0ff"), 2.6, "moon", true);
  w.area([-9, 26, 4], [8, 0, 0], [0, 0, 10], hex("#b4d0ff"), 2.4);
  for (const s of [-1, 1]) w.bulb(s * 0.75, 1.95, 15.3, 0.14, WARM, 2.4, "altar");
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) w.bulb(s * 1.18, 0.42, 8.1 + k * 1.04, 0.09, WARM, 1.5, `c${k >> 1}`);
  return w;
}
const flip = (p: Px) => new Px(p.w, p.h).blit(p, 0, 0, { flipX: true });

/** A pilgrim from behind, `h` pixels tall. 0..3 walk, 4 kneels. */
function pilgrim(f: number, h: number): Px {
  const k = h / 70;
  const p = new Px(Math.ceil(52 * k) + 2, Math.ceil(76 * k) + 2);
  const cloak = hex("#a02c3c");
  const kneel = f === 4;
  const s = kneel ? 0 : Math.sin((f / 4) * Math.PI * 2) * 1.8;
  const y0 = kneel ? 22 : 0;
  const P = (l: readonly (readonly [number, number])[], m: number, c = cloak) => p.poly(l.map(([x, y]) => [x * k + 1, y * k + 1] as const), (x) => mul(c, m * (x < 15 * k ? 0.66 : x < 28 * k ? 1 : 0.8)));
  if (!kneel) { P([[15 + s, 66], [21 + s, 66], [21 + s, 74], [14 + s, 74]], 1, hex("#3a2a28")); P([[24 - s, 66], [30 - s, 66], [31 - s, 74], [24 - s, 74]], 1, hex("#3a2a28")); }
  P([[14, 22 + y0], [31, 22 + y0], [36, 38 + y0], [kneel ? 42 : 38 + s, kneel ? 74 : 68], [kneel ? 4 : 7 + s, kneel ? 74 : 68], [9, 38 + y0]], 1);
  if (k > 0.45) for (const x of [15, 22, 29]) p.line((x + 1) * k, (32 + y0) * k, (x + (x - 22) * 0.4 + s) * k, 66 * k + (kneel ? 6 * k : 0), mul(cloak, 0.55));
  P([[13, 24 + y0], [12, 12 + y0], [17, 3 + y0], [23, 0 + y0], [29, 3 + y0], [33, 12 + y0], [32, 24 + y0], [22, 30 + y0]], 1.12);
  P([[21, 2 + y0], [24, 2 + y0], [24, 28 + y0], [21, 28 + y0]], 0.8);
  P([[13, 26 + y0], [32, 26 + y0], [34, 31 + y0], [11, 31 + y0]], 0.7);
  if (!kneel) {
    const w = Math.max(1, Math.round(1.8 * k));
    P([[31, 32], [42, 30], [42, 36], [33, 42]], 1.1);
    p.rect(43 * k, 8 * k, w, 66 * k, hex("#7a5840")).rect(43 * k, 8 * k, 7 * k, w, hex("#7a5840"));
    p.rect(46 * k, 11 * k, Math.max(2, 7 * k), Math.max(3, 10 * k), hex("#ffc85a")).rect(48 * k, 13 * k, Math.max(1, 3 * k), Math.max(1, 6 * k), hex("#fff6d8"));
  }
  return p.rim(0, -1, (c) => mix(c, hex("#cfe6ff"), 0.5)).rim(1, 0, (c) => mix(c, hex("#cfe6ff"), 0.25));
}
/** Heights of the pilgrim on the way to the altar. */
export const SIZES = [124, 106, 90, 77, 66, 57] as const;

function raven(turn: number): Px {
  const p = new Px(22, 18);
  const c = hex("#141624");
  p.ellipse(11, 10, 6.4, 4.6, c).poly([[4, 9], [0, 15], [7, 13]], c).ellipse(16, 5.6, 3.6, 3.4, c);
  if (turn) p.poly([[13, 4.4], [8.6, 6.4], [13.4, 7]], hex("#2a2c3c")).set(14, 5, hex("#c9e4ff"));
  else p.poly([[18.6, 4.6], [22, 6.6], [18.6, 7]], hex("#2a2c3c")).set(17, 5, hex("#c9e4ff"));
  p.rect(10, 14, 1, 3, c).rect(13, 14, 1, 3, c);
  return p.rim(0, -1, (q) => mix(q, hex("#a9c4ee"), 0.55));
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/chapel", W, H);
  addBaked(art, await bake(world(), ["main"], q, { exposure: 1.18, outline: 0.42, glow: 0.7 }));
  art.add("sky", skyGradient(W, 330, ramp("#060b1e", "#0a1430", "#102248", "#183462", "#24507c", "#3a7094", "#68a0b0"), { curve: 1.05 }), { trim: false });
  const st = new Px(W, 300);
  const r = rng(91);
  for (let i = 0; i < 620; i++) { const x = r.int(0, W - 1); const y = Math.floor(r() ** 1.2 * 298); st.set(x, y, mul(r.pick(ramp("#ffffff", "#cfe0ff", "#a9c8ff")), r.range(0.25, 0.95))); if (r.chance(0.05)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) st.set(x + a, y + b, [90, 100, 116]); }
  art.add("stars", st);
  art.add("auroraA", aurora(900, 230, 5, hex("#4fffa8"), hex("#6a5cff")), { trim: false }).add("auroraB", aurora(1000, 200, 11, hex("#38e8d0"), hex("#b45cff")), { trim: false });
  art.add("moon", moon(34, ramp("#98b0cd", "#b7cadf", "#d3e0ed", "#ebf2f8", "#ffffff"), { seed: 8 }), { trim: false }).add("moonGlow", glow(120, hex("#9fc4f0"), 0.6), { trim: false });
  art.add("wisps", cloudBank(960, 70, ramp("#28466a", "#3c6084", "#5f86a2", "#8fb0c2"), { seed: 17, cover: 0.42, sx: 170, sy: 15, lx: 0, ly: 4 }), { trim: false });
  art.add("peaks", N.mountains(W, 130, { seed: 21, tones: ramp("#28486a", "#3a5c7e", "#547a9a", "#7c9fbb", "#c0d8e6"), mist: hex("#6a9aac"), mistAt: 0.34, peak: 0.92, scale: 110, light: 1 }), { x: 0, y: 190, trim: false });
  art.add("woods", N.treeline(W, 130, { seed: 6, tones: ramp("#3a5c78", "#2c4a64", "#1f3850"), kind: "fir", min: 24, max: 56, step: 5, ground: () => 68 }).rect(0, 66, W, 64, (x, y) => mix(hex("#1f3850"), hex("#8ba6c2"), clamp((y - 66) / 8 + bayer4(x, y) * 0.3 - 0.15))), { x: 0, y: 250 });

  const ice = ramp("#3fc4ff", "#7fe0ff", "#c4f4ff", "#ffffff");
  const digits = runeDigits(56, 27, 6.4, ice);
  addDigits(art, digits.cut.map((p) => p.outline(hex("#12305a"))));
  addDigits(art, digits.halo, "g");
  const candle = (h: number) => { const p = new Px(9, h + 3); p.rect(2, 0, 5, h, (x, y) => mul(hex("#f4ead6"), x === 2 ? 0.8 : x === 6 ? 0.62 : y < 2 ? 1.05 : 0.94)).rect(1, h - 1, 7, 3, hex("#c8ccd8")).rect(2, 3, 1, 5, hex("#fffaf0")); return p; };
  art.frames("candle", [14, 12, 11, 10, 9, 8].map(candle));
  art.add("lamp", glow(24, hex("#ffb85c"), 0.8), { trim: false }).add("big", glow(70, hex("#ffb85c"), 0.55), { trim: false });
  SIZES.forEach((h, i) => art.frames(`pilgrim${i}_`, [0, 1, 2, 3, 4].map((f) => pilgrim(f, h))));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#1c2032"), hex("#a9c8f4"), f)));
  art.frames("raven", [raven(0), raven(1)]);
  const beam = new Px(420, 300);
  beam.each((x, y) => { const u = (x - 210) / (70 + y * 0.42); if (Math.abs(u) > 1) return; const v = (1 - Math.abs(u)) * (1 - y / 300) * (0.6 + 0.4 * Math.sin(u * 16)); if (v * 0.6 > hash2(x >> 1, y >> 1, 4) * 0.5 + (((x + y) & 1) ? 0.1 : 0)) beam.set(x, y, [16, 28, 40]); });
  art.add("beam", beam, { trim: false });
  art.add("spark", spark(), { trim: false });
  art.frames("puff", puffs(hex("#b9cfe0")));
  const put = (n: string, s: string) => { const p = new Px(80, 15); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]] as const) text(p, "s12", s, 40 + a, 2 + b, hex("#12305a"), { align: "center", gap: 5 }); text(p, "s12", s, 40, 2, hex("#d0f6ff"), { align: "center", gap: 5 }); art.add(n, p, { trim: false }); };
  put("phaseFocus", "FOCUS"); put("phaseShort", "BREAK"); put("phaseLong", "REST");
  return art;
}
