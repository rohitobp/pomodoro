import { SceneArt, addBaked } from "../lib/atlas";
import { haze } from "../lib/brand";
import { bake } from "../lib/bake";
import { puffs, spark } from "../lib/bits";
import { mast, skyline } from "../lib/city";
import * as D from "../lib/clutter";
import { type RGB, hex, mix, mul, ramp } from "../lib/color";
import { rooftiles, stonework, sunlight } from "../lib/daylight";
import { etch, letters, lichen, moss, silhouette } from "../lib/detail";
import { neonText } from "../lib/neon";
import { cook, diner, guest, smallCat } from "../lib/diners";
import { text, textWidth } from "../lib/font";
import { BOWL, HOT_SPRING, boards, corrugated, kitchenWall, potted, railing, tubes, vine } from "../lib/house";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { type Paint, addNumerals, smallWord } from "../lib/numerals";
import { bookPile } from "../lib/props";
import { type Pt, Px, glow } from "../lib/px";
import { Relief } from "../lib/relief";
import { inhabited } from "../lib/roofs";
import { type Quality, World } from "../lib/rt";
import { cloudBank, moon, skyGradient } from "../lib/sky";
import * as S from "../lib/street";
import { aged } from "../lib/wear";

/** A ramen house at nightfall. Twelve lanterns light up under the eaves as the session goes on. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 262;
const F = 420;
/** Distance of the front wall: 30 art pixels per metre there. The eye is at height 0. */
const Z = 14;
const px = (sx: number, z = Z) => ((sx - CX) * z) / F;
const py = (sy: number, z = Z) => -((sy - HZ) * z) / F;

/** Heights of the terrace floor, its roof and the floor by the counter. */
const TY = 1.86;
const RY = 4.52;
const FY = -3.2;
const XL = px(236);
const XR = px(524);
/** "15:30 left" beside a neon bowl; the phase is written in a gap of the frame under them. */
export const SIGN = { x: 314, y: 207, w: 172, h: 59, mid: 84, gap: 76 };

const PINK = hex("#ff4f9c");
const CYAN = hex("#4fd8ff");
const LAMP = hex("#ffb45a");
const WOOD = hex("#6d4c44");

const INK = hex("#12141f");
const near = { layer: "near" } as const;

function board(): S.Painted {
  const img = new Px(SIGN.w, SIGN.h);
  img.rect(0, 0, SIGN.w, SIGN.h, (x, y) => mul(hex("#2a1a38"), 0.8 + 0.25 * hash2(x >> 1, y >> 3, 5) + (x % 43 === 0 ? -0.25 : 0))).frame(0, 0, SIGN.w, SIGN.h, hex("#5a3a62")).frame(1, 1, SIGN.w - 2, SIGN.h - 2, hex("#140c1e"));
  const emit = new Px(SIGN.w, SIGN.h);
  const foot = SIGN.h - 6;
  const ring: Pt[] = [[SIGN.mid - SIGN.gap / 2, foot], [7, foot], [4, foot - 3], [4, 7], [7, 4], [SIGN.w - 8, 4], [SIGN.w - 5, 7], [SIGN.w - 5, foot - 3], [SIGN.w - 8, foot], [SIGN.mid + SIGN.gap / 2, foot]];
  const t = tubes(SIGN.w, SIGN.h, [ring], PINK, { t: 1.6 });
  const b = tubes(SIGN.w, SIGN.h, BOWL, hex("#ffc24a"), { x: 129, y: 14, t: 1.7 });
  // the glass stands off the wood and leaves its shadow there
  for (const q of [t, b]) img.blit(q.img, 1, 2, { map: (_, x, y) => mul(img.get(x + 1, y + 2), 0.5) });
  for (const q of [t, b]) { img.blit(q.img, 0, 0); emit.blit(q.emit, 0, 0); }
  const metal = (x: number, y: number, w: number, h: number, c = hex("#8c7a9c")) => { img.rect(x, y, w, h, (a, b2) => mul(c, a === x || b2 === y ? 1.15 : 0.6)); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) emit.erase(i, j); };
  // clips that hold the tube, a cap on each of its ends and the lead that feeds it
  for (const x of [30, 62, 94, 126, 150]) metal(x, 3, 2, 4);
  for (const x of [22, 146]) metal(x, foot - 1, 2, 4);
  for (const y of [18, 38]) { metal(3, y, 4, 2); metal(SIGN.w - 7, y, 4, 2); }
  for (const x of [SIGN.mid - SIGN.gap / 2 - 2, SIGN.mid + SIGN.gap / 2 - 1]) metal(x, foot - 1, 3, 3, hex("#4a3a58"));
  for (const [x, y] of [[143, 40], [131, 22], [154, 22]] as const) metal(x, y, 2, 2);
  // screwed to the beams at its corners
  for (const x of [1, SIGN.w - 5]) for (const y of [1, SIGN.h - 5]) img.rect(x, y, 4, 4, (a, b2) => mul(hex("#7a6488"), a === x || b2 === y ? 1.2 : 0.7)).set(x + 2, y + 2, hex("#1c1226"));
  return { img, emit };
}

/** What the neighbours of a hot spring lean against its wall: tubs, sandals, a board with the hours. */
const tubs = () => {
  const p = new Px(31, 20), tub = (x: number, y: number) => p.poly([[x, y], [x + 9, y], [x + 8, y + 6], [x + 1, y + 6]], (a) => mul(hex("#d8a868"), a < x + 3 ? 1.15 : a > x + 6 ? 0.7 : 0.95)).rect(x, y, 9, 1, hex("#f2cc92")).rect(x + 1, y + 3, 7, 1, hex("#8a5a38"));
  for (const [n, y, x0] of [[3, 14, 0], [2, 7, 5], [1, 0, 10]] as const) for (let i = 0; i < n; i++) tub(x0 + i * 10, y);
  return p;
};
const sandals = (c: RGB) => { const p = new Px(9, 5); for (const x of [0, 5]) p.rect(x, 0, 4, 4, hex("#b07a4c")).rect(x, 3, 4, 1, hex("#5a3828")).rect(x + 1, 1, 2, 1, c).rect(x, 4, 4, 1, hex("#241822")); return p; };
/** A ridge ends in a big tile with a face. */
const ridgeEnd = (flip: boolean) => { const p = letters("..ddd....|.dlllld..|dllhllldd|dlhllmlld|dlldmdlld|dllmmmlld|.dlldlld.|ddllllldd|dddddddd.", { d: hex("#262c48"), l: hex("#6a76a4"), h: hex("#a4b0da"), m: hex("#3c4468") }); return flip ? new Px(p.w, p.h).blit(p, 0, 0, { flipX: true }) : p; };
/** The cat that calls people in. */
const beckoning = () => letters("..o....o.o.|.oWo..oWoWo|.oWWooWWoWo|oWWWWWWWoWo|oWkWWkWWoWo|oWWpWWWWoWo|.oWWWWWooWo|.orrrrrrWWo|oWWgyWWWWo.|oWWyyWWWo..|oWWWWWWWo..|.ooooooooo..", { o: hex("#2c1c24"), W: hex("#fff6e8"), k: hex("#2c1c24"), p: hex("#e8707c"), r: hex("#d8362c"), g: hex("#fff0a0"), y: hex("#e8b23a") });

/** The curved gable over a bathhouse door. */
function gable(w: number, h: number): Px {
  const p = new Px(w, h);
  const top = (x: number) => { const u = (x + 0.5 - w / 2) / (w / 2); return h - 7 - (h - 9) * Math.exp(-((u * 1.9) ** 2)) - 5 * Math.abs(u) ** 3; };
  for (let x = 0; x < w; x++) {
    const y0 = Math.round(top(x));
    for (let y = y0; y < h; y++) {
      const d = y - y0;
      p.set(x, y, d < 3 ? mul(hex("#5a6284"), x % 5 === 0 ? 0.7 : 1.1) : d < 4 ? hex("#1c1828") : d < 8 ? hex("#b8a48c") : d < 9 ? hex("#3a2a2c") : mul(WOOD, 0.7 + hash2(x, y >> 1, 3) * 0.2));
    }
  }
  // clouds cut into the wood, and a carving that hangs from the peak
  for (const s of [-1, 1]) for (const [x, y, n] of [[14, 9, 9], [22, 7, 8], [31, 5, 7]] as const) p.path([[w / 2 + s * x, h - y], [w / 2 + s * (x + n * 0.5), h - y - 2], [w / 2 + s * (x + n), h - y], [w / 2 + s * (x + n - 2), h - y + 1]], (a, b) => (p.alpha(a, b) ? mul(hex("#a4785c"), 1.05) : null));
  p.poly([[w / 2 - 5, 11], [w / 2 + 5, 11], [w / 2 + 3, 15], [w / 2, 18], [w / 2 - 3, 15]], (x) => mul(hex("#9a7a62"), x < w / 2 ? 1.2 : 0.75)).set(w / 2, 13, hex("#2c1c20"));
  p.ellipse(w / 2, h - 8, 7, 5, hex("#d8a03c")).ellipse(w / 2, h - 8, 4, 3, hex("#7a4a1c"));
  return p;
}

/** Tiles that have been rained on for sixty years: moss in the joints, lichen, some that were changed and one that slipped. */
function weathered(p: Px, seed: number): Px {
  const r = rng(seed + 300);
  for (let i = 0; i < 9; i++) { const x = r.int(0, Math.floor(p.w / 8) - 1) * 8, y = r.int(0, Math.floor(p.h / 6) - 1) * 6, k = r.pick([0.72, 0.8, 1.22, 1.3]); etch(p, x, y, 8, 6, (c) => mul(c, k)); }
  lichen(p, 0, 0, p.w, p.h, hex("#98a08c"), { seed: seed + 1, cover: 0.4, k: 0.5 });
  return etch(p, 0, 0, p.w, p.h, (c, x, y) => (y % 6 === 5 && fbm(x / 8, y / 9, 3, seed + 2) > 0.54 ? mix(c, hex(hash2(x, y, seed) > 0.5 ? "#4c6a44" : "#6a8450"), 0.75) : null));
}

export function world(): World {
  const w = new World({ x: 0, y: 0, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.062, 0.052, 0.13];
  w.ground = [0.05, 0.032, 0.06];
  w.fog = { color: [70, 48, 110], density: 0.012, start: 15 };
  // what is left of the evening light
  sunlight(w, [-0.8, 0.5, -0.62], hex("#ff9a8c"), 0.62, { group: "dusk", soft: 0.5 });

  // ── front wall ──
  const wall = new S.Wall(boards(288, 424, hex("#76606c"), 3));
  const y0 = 96;
  wall.img.blit(corrugated(288, 72, hex("#6f7a96"), 8), 0, 200 - y0);
  wall.img.blit(corrugated(288, 160, hex("#66708c"), 12), 0, 364 - y0);
  wall.rect(0, 360 - y0, 288, 4, mul(WOOD, 0.8));
  wall.add(S.windowPane(46, 50, { lit: hex("#ffc06a"), kind: "curtain", frame: hex("#3a2430"), sill: true }), 16, 128 - y0);
  wall.add(S.windowPane(44, 46, { lit: hex("#ffb45c"), kind: "shoji", frame: hex("#3a2430") }), 8, 296 - y0);
  // below the balcony
  wall.add(S.windowPane(46, 44, { lit: hex("#ffc674"), kind: "plain", frame: hex("#33283c"), sill: true }), 200, 398 - y0).add(S.windowPane(40, 44, { lit: hex("#f4a860"), kind: "curtain", frame: hex("#33283c"), sill: true }), 22, 400 - y0);
  wall.add(S.acUnit(34, 25), 150, 396 - y0, { shadow: 3 }).add(S.acUnit(34, 25), 150, 430 - y0, { shadow: 3 });
  for (const [x, a, b] of [[190, 388, 520], [144, 388, 520], [270, 210, 520]] as const) wall.rect(x, a - y0, 3, b - a, (i, j) => mul(hex("#7f8aa6"), (i - x === 0 ? 1.15 : i - x === 1 ? 0.9 : 0.55) * (j % 26 < 2 ? 1.3 : 1)));
  // everything a kitchen and four tenants need on the outside
  wall.add(D.sash(30, 30, 14, { lit: hex("#bfe0e8"), sill: true, bars: true }), 74, 404 - y0).add(D.sash(38, 34, 21, { lit: hex("#ffc674"), sill: true }), 22, 460 - y0).add(D.sash(34, 34, 33, { lit: null, sill: true }), 204, 462 - y0);
  wall.add(D.ventHood(), 250, 388 - y0).add(D.ventHood(), 126, 470 - y0).add(D.gasMeter(), 206, 500 - y0).add(D.gasMeter(), 222, 500 - y0).add(D.fuseBox(18, 24), 254, 420 - y0).add(D.fuseBox(14, 18), 126, 404 - y0);
  wall.add(D.plate("麺処", hex("#8a3a2c"), hex("#ffe8c0"), { vertical: true, font: "s12", pad: 4 }), 258, 452 - y0).add(S.poster(18, 26, 34, ["祭"]), 124, 434 - y0).add(S.poster(16, 22, 41), 106, 440 - y0).add(D.washing(48, 18, 9), 18, 444 - y0);
  for (const [c, pts] of [["#8a94b0", [[72, 372], [72, 448], [118, 448], [118, 519]]], ["#7a5a50", [[138, 372], [138, 500], [200, 500]]], ["#8a94b0", [[250, 372], [250, 500], [236, 500]]], ["#5a6488", [[4, 102], [4, 200]]]] as [string, Pt[]][]) D.pipe(wall.img, pts.map(([x, y]) => [x, y - y0] as Pt), hex(c), 2);
  D.stickers(wall.img, 256, 422 - y0, 14, 20, 4, 3); D.stickers(wall.img, 74, 200 - y0, 30, 10, 4, 5);
  wall.add(D.sash(18, 16, 45, { lit: hex("#ffd9a0"), sill: true }), 66, 136 - y0).add(S.acUnit(20, 14), 62, 166 - y0, { shadow: 2 });
  // beside the sign: what feeds it, an old enamel plate for soy sauce, a vent and a note
  wall.add(D.fuseBox(13, 18), 254, 212 - y0, { shadow: 2 }).add(D.ventHood(), 276, 212 - y0).add(S.poster(10, 14, 27), 275, 231 - y0).add(D.plate("しょうゆ", hex("#24408a"), hex("#f4ead0"), { vertical: true, pad: 3 }), 52, 213 - y0, { shadow: 2 });
  for (const y of [218, 223]) D.pipe(wall.img, [[246, y - y0], [254, y - y0]], hex("#4a4460"), 1);
  D.pipe(wall.img, [[260, 230 - y0], [260, 262 - y0]], hex("#7f8aa6"), 1);
  D.stickers(wall.img, 253, 236 - y0, 6, 18, 3, 11);
  // upstairs somebody keeps books and a plant on the sill
  silhouette(wall, bookPile(3, 21, 17), 43, 66, 0.42);
  silhouette(wall, potted(78, WOOD, 13, 19), 27, 62, 0.36);
  const cut = (x0: number, a: number, x1: number, b: number) => { for (let y = a; y < b; y++) for (let x = x0; x < x1; x++) { wall.img.erase(x - 236, y - y0); wall.emit.erase(x - 236, y - y0); } };
  cut(318, 90, 524, 206);
  cut(296, 272, 496, 360);
  w.paste(aged(wall.painted, 971, hex("#7f8aa6"), { things: 9, wires: 5, dirt: 0.7, small: true }), 236, y0, Z, { gain: 0.9 });
  const night = S.neon("夜桜", hex("#ff6fb4"), { vertical: true, font: "s12", scale: 2, pad: 7, gap: 2, frame: hex("#b06cff"), bg: hex("#2a1540") });
  w.paste(night, 322, 394, Z - 0.12, { gain: 1.1, group: "sign" });
  w.area([px(322), py(394), Z - 0.2], [1.3, 0, 0], [0, -2, 0], hex("#ff6fb4"), 0.35, "sign");

  // ── terrace ──
  const deck = XR - XL + 0.2;
  w.box(XL - 0.1, TY, 12.6, deck, 0.27, 4.4, { front: { img: boards(326, 9, hex("#8a5e4c"), 21, { pitch: 5 }) }, side: { color: WOOD }, top: { img: boards(200, 90, hex("#9a6c50"), 22, { upright: true }) }, bottom: { color: mul(WOOD, 0.8) } });
  const eaves = new Px(371, 13);
  eaves.rect(0, 0, 371, 13, (x, y) => (y < 3 ? mul(hex("#5a6284"), x % 7 < 2 ? 0.7 : 1.15) : y < 9 ? (Math.hypot((x % 7) - 3, y - 5.5) < 3 ? mul(hex("#6b749a"), y < 5 ? 1.25 : 0.85) : hex("#2a2438")) : mul(WOOD, y === 9 ? 1.3 : 0.9)));
  const rx = XL - 0.5;
  const rw = XR - XL + 1.1;
  w.front(rx, RY + 0.375, 12.1, rw, 0.375, { img: eaves });
  w.floor(rx, RY + 0.375, 12.1, rw, 4.6, { color: hex("#4a5274") });
  const rafters = new Px(300, 120).rect(0, 0, 300, 120, (x, y) => mul(hex("#a87850"), x % 15 < 4 ? 0.62 : (x % 15 === 4 ? 1.2 : 0.96) * (y % 40 < 2 ? 0.6 : 1) * (0.92 + hash2(x >> 2, y >> 3, 4) * 0.14)));
  w.ceil(rx, RY, 12.1, rw, 4.6, { img: rafters });
  for (const x of [px(318), 0.86, XR - 0.2]) w.box(x, RY, 12.72, 0.14, RY - TY, 0.14, { front: { color: hex("#7a5444") }, side: { color: hex("#5a3c38") } });
  w.paste(potted(4, hex("#b85a3c")), 330, 177, 13.6).paste(potted(9, hex("#5a7a9a"), 26, 32, hex("#ff8fb8")), 496, 173, 13.6);
  // three stretches of lantern light under the eaves
  for (let i = 0; i < 3; i++) w.area([px(306 + i * 66, 12.35), RY - 0.38, 12.3], [66 * (12.35 / F), 0, 0], [0, 0, 0.5], LAMP, 2.1, `eave${i}`, true);
  // roof clutter
  w.paste(S.acUnit(30, 22), 262, 66, 14.4);
  const dish = new Px(30, 30);
  dish.ellipse(13, 13, 11, 12, (x, y) => mul(hex("#a9b0c8"), 1.1 - (x + y) * 0.018)).ellipse(14.5, 14, 8, 9, (x, y) => mul(hex("#8088a8"), 0.7 + (x + y) * 0.012)).line(14, 14, 22, 6, hex("#d8deee")).rect(21, 5, 3, 3, hex("#e8ecf6")).rect(12, 24, 2, 6, hex("#5a6284"));
  w.paste(dish, 300, 58, 14.2);
  for (const [x, a, b] of [[420, 4.8, 7.2], [508, 4.8, 6.4]] as const) { w.pole(px(x, 14), 14, 0.035, a, b, { color: hex("#8a92b0") }); for (let k = 0; k < 3; k++) w.front(px(x, 14) - 0.4 + k * 0.09, b - 0.12 - k * 0.24, 13.98, 0.8 - k * 0.18, 0.035, { color: hex("#8a92b0") }); }
  w.paste(D.tank(36, 42), 466, 52, 14.6).paste(D.parapet(130, hex("#6a6488")), 372, 82, 14.8).paste(D.washing(46, 16, 12), 340, 76, 14.5).paste(D.dish(14), 446, 78, 14.3);
  // the terrace is somebody's garden
  for (const [x, s, c] of [[352, 41, "#8a5a4a"], [372, 43, "#5a6a8a"], [446, 45, "#b85a3c"], [470, 47, "#6a5a7a"]] as const) w.paste(potted(s, hex(c), 18, 22, s === 45 ? hex("#ffd070") : undefined), x, 184, 13.7);
  w.paste(D.washing(54, 20, 31), 462, 122, 15.4).paste(D.crates(2, hex("#c8382e"), 8), 326, 170, 14.4);
  w.paste(railing(204, 31, hex("#51405a"), { gap: 5, post: 51 }), 332, 170, 12.55, {}, near);
  // a bamboo blind rolled up at the back, and what has been read already
  const blind = new Px(84, 19).rect(0, 0, 84, 6, (x, y) => mul(hex("#c89c5a"), [1.25, 1, 0.92, 1.06, 0.8, 0.52][y] * (x % 21 < 2 ? 0.6 : 0.94 + hash2(x >> 2, y, 3) * 0.12)));
  for (const x of [14, 68]) blind.rect(x, 0, 1, 13, hex("#8a3a34")).rect(x - 1, 13, 3, 2, hex("#d8584a")).rect(x - 1, 15, 3, 4, (a, b) => ((a + b) % 2 ? hex("#b8443a") : hex("#8a3430")));
  w.paste(blind, 437, 146, 16.4).paste(bookPile(2, 5, 17), 414, 192, 13).paste(D.fuseBox(9, 12), 322, 158, 14.35);

  // ── the sign that tells the time ──
  const zs = 12.5;
  w.paste(board(), SIGN.x, SIGN.y, zs, { group: "sign", gain: 1.15 });
  const s0 = px(SIGN.x, zs);
  const s1 = py(SIGN.y, zs);
  const sw = (SIGN.w * zs) / F;
  const sh = (SIGN.h * zs) / F;
  w.box(s0, s1, zs + 0.01, sw, sh, 0.24, { side: { color: hex("#3a2846") }, top: { color: hex("#4a3458") } });
  w.area([s0, s1, zs - 0.06], [sw, 0, 0], [0, -sh, 0], PINK, 0.55, "sign", true);

  // ── counter ──
  w.quad([px(284), -0.05, Z], [px(508) - px(284), 0, 0], [0, -0.36, -1.85], { img: rooftiles(232, 26, hex("#5a648a"), 7, 8, 6) });
  w.front(px(284), -0.41, 12.14, px(508) - px(284), 0.09, { color: hex("#7a5444") });
  const k0 = px(296);
  const k1 = px(496);
  const curtain = S.noren(172, 18, hex("#c22c40"), "らーめん", 4);
  w.paste({ img: curtain, emit: curtain }, 314, 276, 12.3, { gain: 0.34 }, near);
  w.paste(kitchenWall(167, 68, 9), 313, 274, 17);
  w.floor(k0, FY, Z, k1 - k0, 3, { img: S.tiles(200, 90, hex("#9a8478"), 10) });
  w.ceil(k0, -0.42, Z, k1 - k0, 3, { color: hex("#9a7450") });
  w.side(k0, -0.42, Z, 17, 2.8, 1, { img: boards(90, 84, hex("#a87850"), 31) });
  w.side(k1, -0.42, Z, 17, 2.8, -1, { img: boards(90, 84, hex("#a87850"), 32) });
  w.area([k0 + 0.5, -0.46, 14.5], [k1 - k0 - 1, 0, 0], [0, 0, 1.8], hex("#ffd9a0"), 2.2);
  // stove with its pots
  w.box(-1.2, FY + 0.92, 15.5, 3.9, 0.92, 0.7, { front: { color: hex("#8d97a8") }, top: { color: hex("#b8c0cc") } });
  for (const [x, r, h] of [[1.2, 0.34, 0.52], [2.1, 0.26, 0.36], [-0.5, 0.24, 0.3]] as const) w.pole(x, 15.8, r, FY + 0.92, FY + 0.92 + h, { color: hex("#aab4c4") });
  w.paste(D.bottleRow(60, 15, 4), 318, 340, 14.05).paste(D.bottleRow(28, 12, 7), 462, 343, 14.05);
  const front = boards(196, 31, hex("#a4643e"), 41, { upright: true, pitch: 8 });
  front.rect(0, 0, 196, 3, hex("#d89a5c")).rect(0, 3, 196, 1, hex("#5a3024"));
  // strips of paper with what there is today
  for (const [s, x, bg, fg] of [["餃子", 23, "#f4ead0", "#a83028"], ["冷麺", 57, "#e8f0f4", "#2a5aa0"], ["替玉", 91, "#f0d060", "#3a2420"], ["半熟", 125, "#f4ead0", "#a83028"]] as const) { front.rect(x, 5, 20, 11, (a, y) => mul(hex(bg), y === 15 || a === x + 19 ? 0.72 : 1)).rect(x + 7, 4, 6, 2, hex("#c8bc98")); text(front, "s8", s, x + 2, 7, hex(fg)); }
  w.box(k0 + 0.1, FY + 1, 13.75, k1 - k0 - 0.2, 1, 0.5, { front: { img: front }, top: { img: boards(196, 16, hex("#dca068"), 42) }, side: { color: WOOD } });
  for (let i = 0; i < 6; i++) { const x = -2.75 + i * 1.06; w.pole(x, 13.1, 0.045, FY, FY + 0.72, { color: hex("#8a92a8") }).pole(x, 13.1, 0.19, FY + 0.7, FY + 0.79, { color: hex("#c23a38") }); }
  // balcony in front of it
  w.box(XL - 0.1, FY, 11.5, XR - XL + 0.35, 0.26, 2.5, { front: { img: boards(364, 10, hex("#7a5a50"), 51, { pitch: 5 }) }, top: { img: boards(200, 60, hex("#8a6650"), 52, { upright: true }) }, side: { color: WOOD }, bottom: { color: mul(WOOD, 0.7) } });
  w.paste(railing(262, 34, hex("#4a3a54"), { gap: 5, post: 52 }), 294, 344, 11.55, {}, near);
  for (const [x, s] of [[288, "麺"], [492, "酒"]] as const) {
    w.paste(S.lantern(20, 30, hex("#f0402f"), s), x, 281, 12.05, { group: "akari", gain: 1.25 }, near);
    w.bulb(px(x + 10, 11.9), py(297, 11.9), 11.85, 0.2, hex("#ff9058"), 1.3, "akari");
  }
  w.paste(S.lightbox("ラーメン", { vertical: true, font: "s12", bg: hex("#e8c07a"), fg: hex("#2c1a1a"), edge: hex("#6a4028"), pad: 4 }), 514, 290, 12.9, { gain: 0.6 }, near);
  w.paste(vine(64, 54, 5, { min: 0.3 }), 224, 98, 12.05, {}, near).paste(vine(40, 40, 8), 508, 98, 12.05, {}, near);
  w.paste(vine(50, 42, 15), 486, 376, 11.45, {}, near).paste(vine(34, 30, 17), 300, 376, 11.45, {}, near).paste(vine(26, 34, 19), 236, 205, 12.55);

  w.paste(vine(90, 70, 61, { bushy: 3.4 }), 420, 372, 11.44, {}, near).paste(vine(60, 60, 63, { bushy: 3 }), 468, 96, 12.04, {}, near).paste(vine(44, 74, 65), 232, 96, 12.52);
  w.paste(beckoning(), 464, 315, 13.8, { emit: 0.42 }).paste(potted(33, hex("#5a7a9a"), 13, 17), 168, 268, 12.1, {}, near);
  w.paste(D.menuBoard("本日", 5), 476, 334, 11.8, {}, near).paste(potted(71, hex("#8a4a3a"), 22, 28), 300, 346, 11.75, {}, near).paste(D.crates(1, hex("#3a6ab0"), 12), 448, 350, 11.8, {}, near);

  // ── iron stairs ──
  const iron = hex("#5c6a8c");
  const zf = 11.7;
  const deep = 0.85;
  const TOP = -2.9;
  const LAND = -5.5;
  const MID = (TY + FY) / 2;
  const n = 13;
  const flight = (x0: number, a: number, x1: number, b: number) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const step = (x1 - x0) / n;
      const y = a + ((b - a) * (i + 1)) / n;
      w.box(Math.min(x, x + step) - 0.02, y, zf, Math.abs(step) + 0.05, 0.05, deep, { front: { color: mul(iron, 1.25) }, top: { color: mul(iron, 1.1) }, side: { color: mul(iron, 0.7) } }, near);
      if (i % 2 === 0) w.front(x + step / 2, y + 0.92, zf - 0.01, 0.03, 0.92, { color: mul(iron, 0.9) }, near);
    }
    const u = [x1 - x0, b - a, 0] as const;
    for (const z of [zf - 0.02, zf + deep]) w.quad([x0, a - 0.02, z], u, [0, -0.24, 0], { color: iron }, near);
    for (const [h, t] of [[0.95, 0.05], [0.5, 0.03]] as const) w.quad([x0, a + h, zf - 0.03], u, [0, -t, 0], { color: mul(iron, 1.35) }, near);
  };
  flight(TOP, TY, LAND, MID);
  flight(LAND, MID, TOP, FY);
  w.box(TOP - 0.02, TY, zf, 0.95, 0.1, 0.92, { front: { color: iron }, top: { color: iron }, side: { color: iron } }, near);
  w.box(LAND - 1.15, MID, zf, 1.17, 0.12, 1.1, { front: { color: iron }, top: { color: mul(iron, 1.1) }, side: { color: iron } }, near);
  w.paste(railing(42, 34, iron, { gap: 6, post: 40 }), 161, 252, zf - 0.03, {}, near);
  for (const x of [LAND - 1.1, LAND - 0.1]) w.pole(x, zf + 0.1, 0.05, -9, MID, { color: mul(iron, 0.9) }, near);
  w.pole(LAND - 1.1, zf + 0.9, 0.04, MID, MID + 2.5, { color: iron }, near);
  w.paste(S.lantern(15, 21, hex("#ffb84a"), ""), 160, 202, zf + 0.7, { gain: 1.15 }, near);
  w.bulb(px(168, zf), py(212, zf), zf + 0.4, 0.16, LAMP, 1.1);

  // ── the bathhouse next door ──
  const zb = 15.2;
  const bath = new S.Wall(boards(176, 92, hex("#7c5a50"), 61, { upright: true, pitch: 7 }));
  bath.rect(0, 74, 176, 18, (x, y) => mul(hex("#a8a0a4"), 0.8 + hash2(x >> 3, y >> 2, 6) * 0.25));
  for (const x of [8, 122]) bath.add(S.windowPane(46, 44, { lit: hex("#ffcf86"), kind: "shoji", frame: hex("#3a2430") }), x, 24);
  bath.add(S.windowPane(26, 60, { lit: hex("#ffd890"), kind: "shoji", frame: hex("#3a2430") }), 62, 32).add(S.windowPane(26, 60, { lit: hex("#ffd890"), kind: "shoji", frame: hex("#3a2430") }), 88, 32);
  // men to the left and women to the right, a hood over the boiler and a drainpipe
  bath.add(D.plate("男湯", hex("#2c4f9c"), hex("#f4ead0")), 21, 9, { shadow: 1 }).add(D.plate("女湯", hex("#b03a4a"), hex("#f4ead0")), 135, 9, { shadow: 1 }).add(D.ventHood(), 4, 8).add(D.fuseBox(9, 12), 160, 27);
  D.pipe(bath.img, [[172, 0], [172, 91]], hex("#8a7a80"), 2); D.pipe(bath.img, [[2, 0], [2, 91]], hex("#8a7a80"), 2);
  for (const y of [24, 58]) for (const x of [1, 171]) bath.img.rect(x, y, 4, 2, hex("#4a3a40"));
  moss(bath.img, 0, 70, 176, 22, ramp("#2c3a30", "#46583a", "#6a7a48"), { seed: 5, least: 0.62, where: (x, y) => !bath.emit.alpha(x, y) });
  // whoever is in there has left a shadow on the paper
  silhouette(bath, potted(82, WOOD, 12, 17), 132, 50, 0.55); silhouette(bath, D.bottleRow(24, 10, 9), 22, 57, 0.5);
  w.paste(bath.painted, 546, 282, zb, { gain: 0.85 });
  w.area([px(566, zb), py(300, zb), zb - 0.05], [5, 0, 0], [0, -1.8, 0], hex("#ffc070"), 0.5);
  w.paste(S.noren(60, 24, hex("#2c4f9c"), "ゆ湯", 2), 606, 304, zb - 0.3);
  const eave = -0.66;
  const ridge = 1.25;
  w.quad([px(546, 17.6), ridge, 17.6], [px(716, 14.1) - px(536, 14.1), 0, 0], [0, eave - ridge, 14.1 - 17.6], { img: weathered(rooftiles(188, 54, hex("#566088"), 71, 8, 6), 71) });
  w.front(px(534, 14.1), eave, 14.09, px(716, 14.1) - px(534, 14.1), 0.12, { color: hex("#6a4a44") });
  w.box(px(546, 17.6), ridge + 0.25, 17.4, 7, 0.3, 0.3, { front: { color: hex("#6a74a0") } });
  w.paste(gable(104, 34), 584, 252, 13.95);
  w.paste(ridgeEnd(false), 552, 219, 17.2).paste(ridgeEnd(true), 709, 219, 17.2);
  const yu = S.neon("宵の湯", CYAN, { font: "s12", scale: 1, gap: 4, pad: 5, frame: CYAN, bg: hex("#10203a") });
  w.paste(yu, 636 - (yu.img.w >> 1), 229, 14.2, { group: "yu", gain: 1.25 });
  w.paste(tubes(26, 28, HOT_SPRING, CYAN, { x: 3, y: 5, k: 1.3, t: 2 }), 623, 199, 14.2, { group: "yu", gain: 1.25 });
  w.area([px(606, 14.2), py(205, 14.2), 14.1], [2, 0, 0], [0, -1.5, 0], CYAN, 0.9, "yu", true);
  for (const x of [592, 668]) {
    w.paste(S.lantern(15, 22, hex("#fff0cc"), "湯"), x, 300, zb - 0.5, { gain: 1 });
    w.bulb(px(x + 7, zb - 0.7), py(312, zb - 0.7), zb - 0.75, 0.14, hex("#ffe0a8"), 0.7);
  }
  // its yard, held up by a stone wall
  const yard = -3.98;
  w.floor(px(546, 11.8), yard, 11.8, 9, 3.4, { img: S.tiles(260, 100, hex("#8a8494"), 12) });
  w.front(px(546, 11.8), yard, 11.8, 9, 5, { img: stonework(320, 178, ramp("#6a6482", "#767090", "#827c9a", "#5e5876"), 81, 17) });
  w.side(px(546, 11.8), yard, 11.8, 15.2, 5, -1, { img: stonework(100, 178, ramp("#5a5476", "#666084"), 82, 17) });
  w.paste(railing(240, 30, hex("#4a4466"), { gap: 8, post: 48, mid: true }), 548, 374, 11.85);
  w.paste(potted(21, hex("#7a6a8a"), 26, 34, hex("#ffb0d0")), 572, 344, 14).paste(potted(25, hex("#8a5a4a"), 24, 30), 680, 348, 14);
  w.paste(vine(70, 50, 27, { bloom: hex("#ff9ac8") }), 560, 402, 11.7).paste(vine(60, 40, 29), 680, 402, 11.7);
  // the yard: a machine with cold milk, a bicycle, a flag and the firewood
  const milk = S.vending(34, 58, hex("#e8e4da"), 14, "牛乳");
  w.paste(milk, 744, 318, 13.6, { gain: 0.8 }); w.area([px(746, 13.5), py(330, 13.5), 13.5], [0.9, 0, 0], [0, -0.8, 0], hex("#eaf6ff"), 0.5);
  w.paste(D.bicycle(hex("#4a8a9a")), 700, 348, 12.6).paste(D.flag("ゆ", hex("#2c5aa8"), [255, 255, 255]), 556, 314, 13).paste(D.gasMeter(), 716, 342, 15.1).paste(D.plate("営業中", hex("#c23a30"), hex("#fff0d0"), { vertical: true }), 697, 318, 15.1);
  const logs = new Px(40, 22); for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) logs.ellipse(4 + x * 6 + (y % 2) * 3, 18 - y * 6, 3.2, 3.2, (a, b) => mul(hex("#c89a68"), 0.7 + 0.4 * hash2(a, b, 5))).ellipse(4 + x * 6 + (y % 2) * 3, 18 - y * 6, 1.4, 1.4, hex("#8a5a3a"));
  w.paste(logs, 600, 356, 12.4).paste(D.dish(14), 716, 236, 15).paste(D.aerial(28), 600, 196, 17.4);
  w.paste(vine(120, 84, 81, { bushy: 3.2 }), 600, 398, 11.68).paste(vine(50, 100, 83, { bloom: hex("#ff9ac8") }), 752, 398, 11.68);
  for (const x of [590, 716]) { const q = new Px(9, 60).rect(1, 0, 6, 6, hex("#5a5470")).rect(2, 1, 4, 4, INK).rect(2, 6, 4, 54, (a, b) => (hash2(a, b >> 2, 7) > 0.3 ? mul(hex("#4a5a50"), 1 - (b - 6) / 90) : null)); w.paste(q, x, 446, 11.72); }
  // tubs drying by the door, and the sandals of those who are inside
  w.paste(tubs(), 642, 353, 13.1).paste(sandals(hex("#c23a38")), 606, 382, 12.7).paste(sandals(hex("#3a5aa0")), 646, 384, 12.6).paste(D.plate("本日の湯 ゆず", hex("#6a4a34"), hex("#ffe8b8"), { pad: 2 }), 617, 283, 15.05, { gain: 1 });
  // chimney
  const zc = 21;
  const ch = px(682, zc);
  w.pole(ch, zc, 0.62, -3, 8.4, { color: hex("#b0949c") }).pole(ch, zc, 0.7, 8.1, 8.5, { color: hex("#6a5464") }).pole(ch, zc, 0.66, 6.2, 6.36, { color: hex("#6a5464") });
  w.paste(text(new Px(12, 52), "s12", "宵の湯", 0, 0, hex("#33283c"), { vertical: true, gap: 5 }), 677, 146, zc - 0.75, {}, { noOutline: true });
  // poured in rings, black with soot at the mouth, with rungs up one side and a lamp for whoever flies low
  const skin = new Px(24, 158), dirt = rng(77);
  for (let y = 4; y < 158; y += 17) skin.rect(0, y, 24, 1, (x) => (hash2(x, y, 6) > 0.16 ? hex("#7c6470") : null)).rect(0, y + 1, 24, 1, (x) => (hash2(x, y, 8) > 0.72 ? hex("#d0b4ba") : null));
  skin.rect(0, 0, 24, 46, (x, y) => (fbm(x / 4, y / 11, 3, 41) * 1.1 - y / 74 > 0.42 + ((x + y) % 2) * 0.09 ? hex("#5c4656") : null));
  for (let i = 0; i < 6; i++) { let x = dirt.range(7, 19), y = i < 3 ? dirt.range(14, 32) : dirt.range(108, 138); for (let k = dirt.int(7, 15); k > 0; k--) { skin.set(x, y, hex("#64505e")); x += dirt.range(-0.9, 0.9); y += 1; } }
  for (const x of [1, 5]) skin.rect(x, 2, 1, 156, hex("#4c3a4c"));
  for (let y = 5; y < 158; y += 4) skin.rect(2, y, 3, 1, hex("#6c5668"));
  w.paste(skin, 670, 96, zc - 0.68, {}, { noOutline: true, noShadow: true });
  const beacon = new Px(5, 6).rect(1, 2, 3, 4, hex("#8a2a30")).rect(1, 1, 3, 3, hex("#ff6a5a")).set(2, 0, hex("#5a4a58"));
  w.paste({ img: beacon, emit: new Px(5, 6).rect(1, 1, 3, 3, [255, 255, 255]) }, 681, 82, zc - 0.7, { gain: 1.2 });

  // ── the house down on the left ──
  w.quad([px(52, 18), -2.1, 18], [6.4, 0, 0], [0, -1.7, -3.4], { img: weathered(rooftiles(196, 60, hex("#4f5880"), 91, 8, 6), 91) });
  w.box(px(50, 14.8), -3.8, 14.7, 6, 6, 3, { front: D.block(170, 170, hex("#86758a"), 93, { floor: 40, col: 40, lit: 0.75, balcony: 0.55, top: 12 }), side: { color: hex("#5a4a62") } });
  // utility pole
  const zu = 13.2;
  const ux = px(110, zu);
  w.pole(ux, zu, 0.13, -9, 6.5, { color: hex("#7a708a") });
  for (const y of [5.9, 5.1]) w.front(ux - 1.1, y, zu - 0.14, 2.2, 0.11, { color: hex("#6a6080") });
  w.paste(D.transformer(), 113, 138, zu - 0.2).paste(D.transformer(), 82, 142, zu - 0.1).paste(D.fuseBox(16, 22), 102, 226, zu - 0.2).paste(D.plate("坂の上", hex("#2f5aa8"), [255, 255, 255], { vertical: true }), 104, 186, zu - 0.2);
  const notes = new Px(9, 60); D.stickers(notes, 0, 0, 9, 60, 9, 4); w.paste(notes, 106, 262, zu - 0.18);
  // steps to climb it, a clamp every so often and the pipe of the earth lead
  const steps = new Px(17, 230);
  for (let y = 6; y < 230; y += 9) steps.rect(y % 2 ? 0 : 13, y, 4, 1, hex("#b0a8be")).set(y % 2 ? 0 : 16, y - 1, hex("#b0a8be"));
  for (const y of [28, 84, 142, 196]) steps.rect(4, y, 9, 2, (x) => mul(hex("#8a829a"), x < 7 ? 1.2 : 0.7));
  steps.rect(11, 90, 1, 140, hex("#58506a"));
  w.paste(steps, 102, 96, zu - 0.15);
  return w;
}

/** Cherry tree: dark limbs under heaps of blossom. */
function sakura(w: number, h: number, seed: number, limbs: readonly (readonly [Pt, Pt, number, number])[], heaps: readonly N.Clump[]): { base: Px; lamp: Px } {
  const R = new Relief(w, h);
  for (const [a, b, r0, r1] of limbs) {
    const m: Pt = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.1, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.08];
    R.tube([[...a, r0], [...m, (r0 + r1) / 2], [...b, r1]], { c: (x, y) => mul(hex("#4a3040"), 0.75 + hash2(x >> 1, y >> 2, seed) * 0.5), z: 2 });
  }
  N.leaves(R, heaps, { colors: ramp("#f79cc6", "#ffb6d6", "#ff8fbe", "#ffd0e4", "#ee7fb4"), seed, density: 1.5, size: 1.7, z: 6, spread: 0.6, gap: 0.3 });
  const out = R.light([
    { color: hex("#c8a4ff"), power: 0.62, dir: [-0.4, -0.75, 0.5], wrap: 0.3, shadow: 0.5 },
    { group: "lamp", color: hex("#ffb070"), power: 1.5, dir: [0.85, 0.25, 0.4], wrap: 0.2, shadow: 0.4 },
  ], { sky: hex("#8a6ad0"), ground: hex("#5a2f6a"), ambient: 0.42, exposure: 1.05, ao: 0.8 });
  return { base: out.base, lamp: out.groups.lamp };
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("tokyo/lantern-house", W, H);
  const b = await bake(world(), ["main", "near"], q, { exposure: 1.5, glow: 1.1 });
  addBaked(art, b);

  art.add("sky", skyGradient(W, 340, ramp("#1d1650", "#2c1d68", "#46277e", "#6d3390", "#a3459a", "#d95f94", "#f58a86", "#ffb884"), { curve: 1.15 }), { trim: false });
  art.add("night", skyGradient(W, 340, ramp("#080a24", "#0d1033", "#151644", "#201d57", "#33276c", "#4d337f", "#6d428c", "#8a5292"), { curve: 1.1 }), { trim: false });
  const st = new Px(W, 220);
  const r = rng(44);
  for (let i = 0; i < 300; i++) { const x = r.int(0, W - 1); const y = Math.floor(r() ** 1.4 * 218); st.set(x, y, mul(r.pick(ramp("#ffffff", "#ffe2f4", "#c9ccff")), r.range(0.3, 0.95))); if (r.chance(0.06)) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) st.set(x + a, y + c, mul([210, 200, 255], 0.4)); }
  art.add("stars", st);
  const crescent = moon(20, ramp("#f7dda4", "#fff0c4", "#fffbe6"), { seed: 4, phase: 0.46 });
  art.add("moon", crescent, { trim: false }).add("moonGlow", glow(70, hex("#ffd9a0"), 0.42), { trim: false });
  art.add("cloudsA", cloudBank(960, 110, ramp("#5a3490", "#8a4298", "#c9589c", "#f5829c", "#ffb8a0"), { seed: 31, cover: 0.42, sx: 150, sy: 26, lx: 1, ly: -4 }), { trim: false });
  art.add("cloudsB", cloudBank(1040, 90, ramp("#6d3a94", "#a84a9c", "#e8709c", "#ffa49a", "#ffd0a4"), { seed: 53, cover: 0.38, sx: 200, sy: 15, lx: 1, ly: -4 }), { trim: false });

  const tones = (wall: string, shade: string, light: string, pane: string) => ({ wall: hex(wall), shade: hex(shade), light: hex(light), pane: hex(pane), lit: ramp("#ffd27a", "#ffb457", "#ffe6b0", "#ff9a5c", "#bfe4ff") });
  const far = skyline(W, 96, { seed: 12, tones: tones("#7c4a98", "#6a4190", "#b0609c", "#5e3a86"), min: 22, max: 88, wmin: 14, wmax: 34, detail: 0.4, glow: 0.42, sun: 260 });
  const mid = skyline(W, 110, { seed: 27, tones: tones("#553680", "#452d74", "#8a4a92", "#3a2766"), min: 26, max: 96, wmin: 20, wmax: 46, detail: 1, glow: 0.45, sun: 260 });
  inhabited(mid, { seed: 402, tones: { shade: hex("#452d74"), light: hex("#8a4a92"), pane: hex("#3a2766") }, signs: 4, roofs: 0.7 });
  // roofs going down the hill, the nearest ones last
  const low = { img: new Px(W, 258), lights: new Px(W, 258) };
  [["#4a3474", "#3a2a66", "#7a4888", "#2e2256"], ["#3e2c68", "#30235a", "#6a3f82", "#261c4c"], ["#33255c", "#271d4e", "#583674", "#1e163e"]].forEach(([a, c, d, e], i) => {
    const foot = 76 + i * 56;
    low.img.rect(0, foot - 30, W, 290 - foot, hex(c));
    const row = skyline(W, 120, { seed: 41 + i * 7, tones: tones(a, c, d, e), min: 50 + i * 8, max: 74 + i * 26, wmin: 26 + i * 8, wmax: 44 + i * 14, houses: 0.8, detail: 1, glow: 0.5, sun: 260 });
    inhabited(row, { seed: 411 + i, tones: { shade: hex(c), light: hex(d), pane: hex(e) }, signs: 3, roofs: 0.7 });
    for (let y = 0; y < 120; y++) for (let x = 0; x < W; x++) if (row.img.alpha(x, y)) low.lights.erase(x, y + foot - 120);
    low.img.blit(row.img, 0, foot - 120);
    low.lights.blit(row.lights, 0, foot - 120);
  });
  inhabited(far, { seed: 401, tones: { shade: hex("#6a4190"), light: hex("#b0609c"), pane: hex("#5e3a86") }, far: true, roofs: 0.5 });
  const steel = mast(150, 26, hex("#c25a86"), hex("#ffb27a"));
  art.add("mast", steel.img, { x: 166, y: 130, trim: false }).add("mast+", steel.lights, { x: 166, y: 130, trim: false });
  art.add("cityFar", far.img, { x: 0, y: 186, trim: false }).add("cityFar+", far.lights, { x: 0, y: 186, trim: false });
  art.add("cityMid", mid.img, { x: 0, y: 222, trim: false }).add("cityMid+", mid.lights, { x: 0, y: 222, trim: false });
  art.add("cityLow", low.img, { x: 0, y: 262, trim: false }).add("cityLow+", low.lights, { x: 0, y: 262 });

  const tube = neonText("らーめん", [PINK, hex("#ffe4f2")], hex("#12091a"));
  art.add("name", tube.tube, { trim: false }).add("nameGlow", tube.halo, { trim: false });
  // the time left, bent from the same glass
  const glass: Paint = (_, y, o) => (o.d < 0.4 ? hex("#ffffff") : o.side < 0 ? hex("#ffe2f1") : hex("#ffb4da"));
  addNumerals(art, { w: 14, h: 24, t: 3, round: 5, soft: true, pad: 2, paint: glass, finish: (p) => p.outline(hex("#f0418c")).outline(hex("#5c1642"), true) }, smallWord((p) => text(p, "s12", "min", 0, 0, hex("#ffe2f1"), { gap: 1 }), 30, 14));
  art.add("timeGlow", haze(PINK, 0.34, 38, 10, 7), { trim: false });
  art.add("left", text(new Px(27, 15), "s12", "あと", 1, 1, hex("#d8f8ff"), { gap: 1 }).outline(hex("#2a86b8")), { trim: false }).add("leftGlow", haze(CYAN, 0.26, 11, 4, 5), { trim: false });
  // a wind chime: glass, its tongue and a strip of paper that catches the air
  art.frames("chime", [-1, 0, 1].map((s) => {
    const p = new Px(13, 32).rect(6, 0, 1, 9, hex("#3a2a30"));
    p.ellipse(6.5, 12.5, 4.5, 4, (x, y) => (y > 14 ? null : mix(hex("#a8dcec"), hex("#4a8ab0"), Math.max(0, Math.min(1, (x - 3) / 7))))).set(4, 11, hex("#ffffff")).rect(6, 12, 3, 1, hex("#e8504a")).set(9, 11, hex("#e8504a"));
    p.line(6, 15, 6 + s, 20, hex("#6a5a68"));
    return p.poly([[4 + s, 20], [9 + s, 20], [9 + s * 2, 30], [4 + s * 2, 30]], (x, y) => mul(hex("#f4e6d0"), y > 27 ? 0.8 : 1)).rect(5 + s, 22, 2, 1, hex("#c8504a")).rect(5 + s, 24, 2, 1, hex("#c8504a"));
  }));
  const mark = (name: string, jp: string, en: string, c: RGB) => {
    const p = new Px(SIGN.gap - 4, 11);
    const jw = textWidth("s10", jp, 2);
    const x = Math.round((p.w - jw - 8 - textWidth("s10", en, 2)) / 2);
    text(p, "s10", jp, x, 0, c, { gap: 2 });
    text(p, "s10", en, x + jw + 8, 0, mix(c, [255, 255, 255], 0.35), { gap: 2 });
    art.add(name, p, { trim: false });
  };
  mark("phaseFocus", "集中", "FOCUS", CYAN);
  mark("phaseShort", "休憩", "BREAK", hex("#7dffb0"));
  mark("phaseLong", "休息", "REST", hex("#c9a0ff"));

  // twelve lanterns for the eaves, dark and lit
  const lamp = S.lantern(13, 17, hex("#ff8a3c"));
  art.add("lampOn", lamp.img, { trim: false }).add("lampOff", lamp.img.clone().map((c) => mul(mix(c, hex("#5a4a78"), 0.72), 0.62)), { trim: false });
  art.add("lampGlow", glow(22, LAMP, 0.7), { trim: false }).add("spark", spark(), { trim: false });

  const looks = [
    { top: hex("#e8b84a"), legs: hex("#3a4a7a"), hair: hex("#2a1a24"), long: true },
    { top: hex("#3f8f8a"), legs: hex("#4a3a4a"), hair: hex("#5a3424"), scarf: hex("#e8564a") },
    { top: hex("#c8506a"), legs: hex("#2f3450"), hair: hex("#1c1624"), long: true },
    { top: hex("#5a6ab8"), legs: hex("#3a3040"), hair: hex("#3a2620") },
  ];
  art.frames("read", [0, 1].map((f) => diner(looks[0], "read", f)));
  art.frames("eatA", [0, 1, 2, 3].map((f) => diner(looks[0], "eat", f)));
  art.frames("eatB", [0, 1, 2, 3].map((f) => diner(looks[1], "eat", f)));
  [looks[2], looks[3], looks[1]].forEach((l, i) => art.frames(`guest${i}_`, [0, 1].map((f) => guest(l, f))));
  art.frames("cook", [0, 1, 2, 3].map(cook));
  art.frames("cat", [0, 1, 2, 3].map(smallCat));
  const table = new Px(36, 24);
  table.rect(0, 0, 36, 3, (x, y) => mul(hex("#c98a58"), y ? 0.75 : 1.2)).rect(4, 3, 3, 21, hex("#6a4436")).rect(29, 3, 3, 21, hex("#6a4436"));
  art.add("table", table, { trim: false });
  art.add("book", new Px(14, 4).poly([[0, 4], [2, 1], [7, 2], [12, 1], [14, 4]], hex("#f6efe0")).line(7, 2, 7, 3, hex("#a89aa8")), { trim: false });
  const bowl = (c: RGB) => new Px(11, 6).poly([[0, 1], [11, 1], [8, 6], [3, 6]], (x) => mul(c, x < 4 ? 1.2 : x > 7 ? 0.75 : 1)).rect(0, 0, 11, 1, hex("#fff2dc")).rect(3, 3, 5, 1, hex("#fff2dc"));
  art.add("bowl", bowl(hex("#d8382f")), { trim: false }).add("bowlBlue", bowl(hex("#3a62b0")), { trim: false });

  const tree = sakura(270, 300, 7, [[[30, 300], [70, 170], 15, 9], [[70, 172], [150, 84], 8, 3], [[70, 172], [20, 70], 8, 3], [[66, 200], [176, 160], 6, 2], [[92, 140], [100, 40], 5, 2]], [[150, 84, 34], [112, 58, 36, 4], [60, 44, 40, 2], [14, 78, 36], [172, 126, 28, 3], [196, 162, 24, 5], [130, 120, 30, 8], [84, 100, 34, 10], [36, 126, 34, 8], [150, 176, 26, 9], [210, 190, 15, 6], [10, 176, 30, 6]]);
  art.add("tree", tree.base, { x: -40, y: 250 }).add("tree+", tree.lamp, { x: -40, y: 250 });
  // it comes in from beyond the left edge and is drawn with room to spare, so that no blossom is cut
  const M = 60;
  const bough = sakura(360, 200, 19, ([[[-60, -6], [120, 40], 7, 3], [[120, 40], [230, 44], 3, 1], [[70, 26], [110, 90], 3, 1], [[150, 42], [190, 84], 2, 1]] as [Pt, Pt, number, number][]).map(([a, b, r0, r1]) => [[a[0] + M, a[1] + M], [b[0] + M, b[1] + M], r0, r1] as const), ([[-40, 4, 30], [-14, -10, 24, 2], [30, 14, 26], [76, 24, 24, 3], [118, 38, 24, 5], [104, 74, 20, 4], [160, 40, 22, 2], [204, 46, 17, 4], [186, 78, 15, 3], [236, 48, 10, 2], [10, 46, 20]] as [number, number, number, number?][]).map(([x, y, s, d]) => [x + M, y + M, s, d ?? 0] as N.Clump));
  art.add("bough", bough.base, { x: 40 - M, y: 40 - M }).add("bough+", bough.lamp, { x: 40 - M, y: 40 - M });

  const wires = new Px(W, 200);
  const line = hex("#160f2c");
  for (const [a, z, sag] of [[78, 52, 22], [78, 66, 30], [100, 92, 26]] as const) wires.cable(-10, z, 110, a, 8, line).cable(110, a, 262, z + 20, sag * 0.5, line);
  for (const [a, z, sag] of [[84, 58, 26], [88, 72, 34], [118, 104, 30]] as const) wires.cable(-10, z, 110, a, 10, line).cable(110, a, 262, z + 26, sag * 0.6, line);
  wires.cable(110, 90, 560, 60, 40, line).cable(110, 120, 236, 170, 18, line).cable(520, 100, 812, 60, 30, line).cable(520, 106, 812, 72, 34, line);
  art.add("wires", wires);
  const cars = new Px(150, 7);
  for (let i = 0; i < 5; i++) { cars.rect(i * 30, 0, 29, 7, hex("#4a3a78")).rect(i * 30, 5, 29, 1, hex("#ff8fb8")); for (let k = 2; k < 27; k += 5) cars.rect(i * 30 + k, 1, 4, 3, hex("#ffe6a8")); }
  art.add("train", cars, { trim: false });
  art.frames("puff", puffs(hex("#e8d4e8")));
  return art;
}
