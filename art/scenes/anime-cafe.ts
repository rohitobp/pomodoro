import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import { cup, pantry } from "../lib/coffee";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { rooftiles, sunlight } from "../lib/daylight";
import { text } from "../lib/font";
import { cafeChair, house, roundTable, wainscot } from "../lib/furniture";
import { potted, vine } from "../lib/house";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { type Pt, Px } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import { type Pupil, pupilSide } from "../lib/school";
import { billow, skyGradient } from "../lib/sky";
import * as S from "../lib/street";

/** An old corner cafe in the morning sun. The time is set in the coloured glass over the big window. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 250;
const EYE = 1.35;
const Z = 5;
const F = 92 * Z;
const TOP = 3.35;
const at = (x: number, y: number, z: number): Pt => [CX + (F * x) / z, HZ - (F * (y - EYE)) / z];
const px = (sx: number, z = Z) => ((sx - CX) * z) / F;
const py = (sy: number, z = Z) => EYE - ((sy - HZ) * z) / F;
/** Arched windows: middle, half width, top of the glass, start of the plain panes, sill. */
const WINDOWS = [{ x: 400, r: 116, top: 88, mid: 172, sill: 322 }, { x: 175, r: 74, top: 112, mid: 172, sill: 322 }, { x: 625, r: 74, top: 112, mid: 172, sill: 322 }] as const;
export const CLOCK = { x: 322, y: 104, w: 156, h: 62 };

/** Distance inside an arched window, in pixels; negative outside. */
function inside(w: (typeof WINDOWS)[number], x: number, y: number, m = 0) {
  const r = w.r - m;
  if (y >= w.sill - m) return false;
  if (y >= w.mid) return Math.abs(x + 0.5 - w.x) < r;
  const u = Math.abs(x + 0.5 - w.x) / r;
  const v = (w.mid - y - 0.5) / (w.mid - w.top - m);
  return u ** 2.7 + v ** 2.7 < 1;
}

const TIMBER = hex("#8a5030");

function windowWall(): Px {
  const w = 900;
  const h = Math.round(TOP * 92);
  const y0 = Math.round(HZ - (TOP - EYE) * 92);
  const p = S.plaster(w, h, hex("#efdcb8"), 5, { stain: 0.35 });
  p.blit(wainscot(w, 74, hex("#4f7a68"), 9, 44), 0, h - 74);
  p.rect(0, 0, w, 10, TIMBER).rect(0, 10, w, 1, mul(TIMBER, 0.5));
  for (const s of WINDOWS) {
    for (let y = s.top - 12; y < s.sill + 10; y++) for (let x = s.x - s.r - 12; x < s.x + s.r + 12; x++) {
      const X = x + 50;
      const Y = y - y0;
      if (inside(s, x, y)) {
        const across = s.r > 100 ? [-58, 0, 58] : [-25, 25];
        const bar = across.some((b) => Math.abs(x - s.x - b) < 2) || Math.abs(y - s.mid) < 3 || (y > s.mid + 4 && Math.abs(y - s.mid - 58) < 1);
        const pane = !inside(s, x, y, 4);
        if (pane || (bar && !(s.r > 100 && y < s.mid - 3))) p.set(X, Y, mul(TIMBER, pane && x < s.x ? 0.8 : y === s.mid - 2 ? 1.4 : 1.08));
        else p.erase(X, Y);
      } else if (inside({ ...s, r: (s.r + 10) as never, top: (s.top - 10) as never, sill: (s.sill + 8) as never }, x, y)) p.set(X, Y, mul(TIMBER, y > s.sill + 2 ? 1.35 : 0.9 + hash2(x >> 2, y >> 3, 4) * 0.2));
    }
  }
  // stained glass in the middle arch: leaded pieces round a quiet field for the cup
  const m = WINDOWS[0];
  const deep = ramp("#123a52", "#16465e", "#1a5068");
  const rim = ramp("#e8a03a", "#d8584a", "#5aa86a", "#f0c860", "#3a8aa8");
  for (let y = m.top + 4; y < m.mid - 2; y++) for (let x = m.x - m.r; x < m.x + m.r; x++) {
    if (!inside(m, x, y, 4)) continue;
    const edge = !inside(m, x, y, 13);
    const lead = !inside(m, x, y, 5) || (!edge && !inside(m, x, y, 14)) || (edge && (Math.floor((Math.atan2(y - m.mid, (x - m.x) * 0.7) + 4) * 40) % 6 === 0)) || (!edge && (Math.abs(((x - m.x + (y - m.mid) * 0.9 + 400) % 48) - 1) < 0.9 && !(y > 106 && y < 160 && Math.abs(x - m.x) < 80)));
    const c = lead ? hex("#1c1612") : edge ? rim[Math.floor(hash2(Math.floor((Math.atan2(y - m.mid, (x - m.x) * 0.7) + 4) * 40 / 6), 3) * 5)] : mul(deep[Math.floor(hash2(Math.floor((x + y * 0.9) / 24), Math.floor(y / 22), 5) * 3)], 0.9 + fbm(x / 8, y / 8, 2, 6) * 0.3);
    p.set(x + 50, y - y0, c);
  }
  // little pictures and a bracket clock's empty place are left to the plants
  return p;
}

/** Glass emission: the arch glows because the sun is behind it. */
function glassLight(): Px {
  const m = WINDOWS[0];
  const p = new Px(m.r * 2, m.mid - m.top);
  p.each((x, y) => { if (inside(m, x + m.x - m.r, y + m.top, 5) && y + m.top < m.mid - 3) p.set(x, y, [255, 255, 255]); });
  return p;
}

const parquet = (w: number, h: number) => new Px(w, h).rect(0, 0, w, h, (x, y) => {
  const a = Math.floor((x + y) / 13);
  const b = Math.floor((x - y + 4000) / 13);
  const flip = (a + b) % 2;
  const u = ((x + y) % 13 + 13) % 13;
  const v = ((x - y + 4000) % 13 + 13) % 13;
  return mul(hex("#c08850"), (0.84 + hash2(a, b, 4) * 0.26) * (u < 1 || v < 1 ? 0.66 : 1) * (0.94 + fbm((flip ? x : y) / 3, (flip ? y : x) / 14, 2, 6) * 0.14));
});

const HER: Pupil = { hair: hex("#6a4a3a"), shine: hex("#d8a070"), top: hex("#f4e4c8"), collar: hex("#e8d0a8"), skirt: hex("#5a7a9a"), ribbon: hex("#e8606a"), tail: "pony" };
const LIGHT = { ambient: hex("#e4ccc0"), rim: hex("#fff4d0"), glow: hex("#fff0c8"), k: 1.12 };
const TABLE = { x: -0.25, z: 3.95 };

function room(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.7, 0.62, 0.54];
  w.ground = [0.66, 0.52, 0.4];
  w.floor(-4.9, 0, 1.1, 9.8, Z - 1.1, { img: parquet(960, 390), wet: 0.12 }, { noOutline: true });
  w.ceil(-4.9, TOP, 1.1, 9.8, Z - 1.1, { img: S.plaster(500, 220, hex("#f4e6c8"), 8, { stain: 0.1 }) });
  for (let k = 0; k < 6; k++) w.box(-4.2 + k * 1.6, TOP, 1.1, 0.17, 0.15, Z - 1.1, { front: { color: TIMBER }, bottom: { img: house(20, 200, TIMBER, k, { upright: true }) }, side: { color: mul(TIMBER, 0.85) } });
  const wall = windowWall();
  const y0 = Math.round(HZ - (TOP - EYE) * 92);
  w.paste(wall, -50, y0, Z);
  const gl = glassLight();
  const m = WINDOWS[0];
  w.paste({ img: wall.crop(m.x - m.r + 50, m.top - y0, gl.w, gl.h), emit: gl }, m.x - m.r, m.top, Z - 0.004, { gain: 0.9, group: "sun" }, { noShadow: true, noOutline: true });
  // deep sills with pots
  for (const s of WINDOWS) w.box(px(s.x - s.r - 10), py(s.sill + 2), Z - 0.24, px(s.x + s.r + 10) - px(s.x - s.r - 10), 0.05, 0.24, { front: { color: mul(TIMBER, 1.15) }, top: { color: hex("#c08050") }, side: { color: TIMBER }, bottom: { color: mul(TIMBER, 0.6) } });
  const pot = (x: number, seed: number, pw: number, ph: number, bloom?: string) => w.paste(potted(seed, ramp("#c8683a", "#e0d4c0", "#5a8a9a")[seed % 3], pw, ph, bloom ? hex(bloom) : undefined), x, 322 - ph, Z - 0.2, {}, { noOutline: true });
  pot(112, 3, 24, 30, "#ff8ab0"); pot(210, 4, 20, 26); pot(568, 5, 26, 34); pot(660, 6, 22, 28, "#ffd84a"); pot(488, 7, 18, 24, "#ffffff");

  // side walls, close by: books on the left, the counter on the right
  w.box(-4.4, 2.35, 3.2, 1.35, 2.35, 0.4, { front: { color: TIMBER }, side: { img: house(40, 220, TIMBER, 14, { upright: true }) }, top: { color: mul(TIMBER, 1.2) } });
  const books = new Px(170, 292);
  const r = rng(21);
  books.rect(0, 0, 170, 292, mul(TIMBER, 0.42));
  const spines = ramp("#b8483a", "#3f6a8a", "#d8a84a", "#5a8a5a", "#8a5a7a", "#e8dcc0", "#2f4a5a", "#c87a4a");
  for (let j = 0; j < 6; j++) {
    const base = 46 + j * 48;
    for (let x = 5; x < 160; ) {
      if (r.chance(0.08)) { books.blit(potted(r.int(1, 99), hex("#c8683a"), 18, 24), x, base - 24); x += 20; continue; }
      const bw = r.int(4, 9);
      const bh = r.int(26, 38);
      const c = r.pick(spines);
      books.rect(x, base - bh, bw, bh, (a) => mul(c, a === x ? 1.25 : a === x + bw - 1 ? 0.7 : 1)).rect(x + 1, base - bh + 5, bw - 2, 2, mul(c, 1.5)).rect(x + 1, base - 9, bw - 2, 1, mul(c, 1.5));
      x += bw + (r.chance(0.12) ? 5 : 0);
    }
    books.rect(0, base, 170, 6, (_, b) => mul(TIMBER, b === base ? 1.4 : 0.9));
  }
  books.frame(0, 0, 170, 292, TIMBER, 5);
  w.front(-4.4, 2.35, 3.19, 1.35, 2.35, { img: books }, { noOutline: true });
  // gramophone on a small cabinet beside the books
  const zg = 3.5;
  w.box(-2.92, 0.82, zg, 0.62, 0.82, 0.42, { front: { img: wainscot(80, 106, hex("#8a4c2c"), 31, 40) }, side: { color: mul(TIMBER, 0.8) }, top: { color: hex("#c08050") } });
  const gram = new Px(80, 96);
  gram.rect(14, 74, 48, 20, (x, y) => mul(hex("#a8623a"), (y === 74 ? 1.4 : 1) * (x < 18 ? 1.2 : x > 56 ? 0.7 : 1))).rect(18, 82, 40, 1, hex("#e8b85a")).ellipse(36, 73, 20, 3.4, hex("#221c22")).ellipse(36, 73, 6, 1.4, hex("#d8504a"));
  gram.path([[58, 74], [66, 62], [58, 50]] as Pt[], hex("#c9973f"), 3);
  const horn = ramp("#7a5220", "#b8862f", "#e0b04a", "#ffe08a");
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; const b = ((k + 1) / 11) * Math.PI * 2; gram.poly([[58, 50], [34 + Math.cos(a) * 32, 28 + Math.sin(a) * 27], [34 + Math.cos(b) * 32, 28 + Math.sin(b) * 27]], horn[k % 2 ? 2 : 1]); }
  gram.ellipse(35, 28, 26, 22, (x, y) => horn[clamp(Math.floor(3.4 - Math.hypot(x - 28, y - 20) / 11), 0, 3)]).ellipse(39, 32, 9, 8, hex("#3a2414"));
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; gram.line(39, 32, 34 + Math.cos(a) * 30, 28 + Math.sin(a) * 25, mul(horn[1], 0.8)); }
  const [gx, gy] = at(-2.6, 0.82, zg + 0.1);
  w.paste(gram, Math.round(gx) - 38, Math.round(gy) - 93, zg + 0.1, {}, { noOutline: true });

  // counter with cakes and a brass machine
  const zc = 3.1;
  w.box(2.05, 1.02, zc, 2.6, 0.05, 0.7, { front: { color: hex("#c88a54") }, top: { img: house(300, 80, hex("#c08050"), 41), wet: 0.2 }, side: { color: TIMBER } });
  w.box(2.1, 0.97, zc + 0.05, 2.6, 0.97, 0.6, { front: { img: wainscot(380, 144, hex("#3f6a5c"), 33, 48) }, side: { img: wainscot(90, 144, hex("#3f6a5c"), 34, 45) } });
  const cakes = new Px(96, 58);
  cakes.rect(0, 0, 96, 58, hex("#fff0d0")).rect(0, 0, 96, 3, hex("#c9973f")).rect(0, 28, 96, 2, hex("#c9d8dc")).rect(0, 55, 96, 3, hex("#c9973f"));
  const sweet = ramp("#f8d8e0", "#fff6e4", "#8a4a30", "#f0b860", "#e8707a");
  for (const y of [28, 55]) for (let x = 4; x < 86; x += 18) { const c = r.pick(sweet); if (r.chance(0.5)) cakes.poly([[x, y], [x + 14, y], [x + 14, y - 10], [x, y - 14]], c).rect(x, y - 6, 14, 2, mul(c, 0.8)).ellipse(x + 4, y - 15, 2.4, 2.4, hex("#e8303c")); else cakes.round(x, y - 10, 14, 10, 3, c).rect(x + 1, y - 10, 12, 3, hex("#fffaf0")).ellipse(x + 7, y - 12, 2.2, 2.2, hex("#5a8a4a")); }
  const [kx, ky] = at(2.62, 1.02, 3.3);
  w.paste({ img: cakes, emit: new Px(96, 58).rect(0, 0, 96, 58, [255, 255, 255, ]) }, Math.round(kx) - 48, Math.round(ky) - 58, 3.3, { gain: 0.28 });
  const shelf = (sy: number, k: number) => { w.box(px(724), py(sy), Z - 0.26, 1.7, 0.035, 0.24, { front: { color: hex("#c08050") }, top: { color: hex("#d89a64") }, side: { color: TIMBER } }); w.paste(pantry(120, 28, 60 + k, k % 2 ? "cups" : "mixed"), 726, sy - 28, Z - 0.1, {}, { noOutline: true }); };
  shelf(150, 0); shelf(196, 1); shelf(242, 2);

  // tables and chairs; she sits at the one by the middle window
  const top = { img: house(120, 120, hex("#c88a54"), 51) };
  const leg = { color: hex("#3a3230") };
  const bent = hex("#6a3a22");
  roundTable(w, TABLE.x, TABLE.z, 0.44, 0.72, top, leg);
  cafeChair(w, TABLE.x - 0.72, TABLE.z + 0.05, 1, bent, hex("#d8a86a"));
  cafeChair(w, TABLE.x + 0.74, TABLE.z, 1, bent, hex("#d8a86a"));
  roundTable(w, 1.35, 3.3, 0.42, 0.72, top, leg);
  cafeChair(w, 1.3, 2.75, -1, bent, hex("#d8a86a"));
  cafeChair(w, 1.95, 3.45, 1, bent, hex("#d8a86a"));
  roundTable(w, -1.5, 2.65, 0.44, 0.72, top, leg);
  cafeChair(w, -0.86, 2.6, 1, bent, hex("#d8a86a"));
  const on = (img: Px, x: number, z: number) => { const [a, b] = at(x, 0.74, z); w.paste(img, Math.round(a) - (img.w >> 1), Math.round(b) - img.h, z, {}, { noOutline: true }); };
  on(cup(hex("#fffaf0"), hex("#4a86a8"), 1), TABLE.x - 0.16, TABLE.z - 0.1);
  const vase = new Px(20, 34); vase.poly([[6, 20], [14, 20], [16, 33], [4, 33]], hex("#5a9ab8")).line(10, 20, 8, 6, hex("#4a8a4a")).line(10, 20, 14, 9, hex("#4a8a4a")).ellipse(8, 5, 3.6, 3.4, hex("#fff6f0")).ellipse(14, 9, 3.2, 3, hex("#ffb0c0")).rect(7, 4, 2, 2, hex("#f0b83c")).rect(13, 8, 2, 2, hex("#f0b83c"));
  on(vase, 1.35, 3.3); on(vase, -1.5, 2.65);
  const she = pupilSide(HER, "up", 0, LIGHT);
  const [sx, sy] = at(TABLE.x + 0.72, 0.47, TABLE.z);
  w.paste(she, Math.round(sx - 74 * LIGHT.k), Math.round(sy - 104 * LIGHT.k), TABLE.z, {}, { hidden: true });

  sunlight(w, [-0.42, 0.66, 0.8], hex("#ffeec4"), 3, { group: "sun", soft: 0.012 });
  for (const s of WINDOWS) w.area([px(s.x - s.r), py(s.mid), Z - 0.01], [px(s.x + s.r) - px(s.x - s.r), 0, 0], [0, -1.6, 0], hex("#d8ecff"), 1.05, "sun");
  return w;
}

/** Old town across the street. */
function town(): Px {
  const w = 660;
  const h = 246;
  const p = skyGradient(w, h, ramp("#4aa0ec", "#74bcf4", "#a4d6f8", "#d0ecfc", "#f0faff"), { curve: 0.9 });
  p.blit(billow(w, 130, { seed: 31, peaks: [[0.12, 0.1, 0.7], [0.36, 0.12, 0.5], [0.62, 0.13, 0.95], [0.9, 0.1, 0.7]], tones: ramp("#a8c8f0", "#cce0f8", "#e8f2fd", "#ffffff"), lx: -0.6, ly: -0.7 }), 0, 0);
  const r = rng(14);
  const walls = ramp("#f4e0b8", "#e8b890", "#d8e0d0", "#f0d0b8", "#c8d8e0", "#f0e8d0");
  const roofs = ramp("#c8684a", "#b85a48", "#7a8a9a", "#d07a50");
  const wall = new S.Wall(p);
  for (let x = -14, i = 0; x < w; i++) {
    const bw = r.int(74, 108);
    const bh = r.int(92, 122);
    const y = 216 - bh;
    const c = walls[i % walls.length];
    wall.add(S.plaster(bw, bh, c, 30 + i, { stain: 0.35 }), x, y, { shadow: 0 });
    wall.add(new Px(bw + 8, 22).blit(rooftiles(bw + 8, 22, r.pick(roofs), i, 6, 4), 0, 0), x - 4, y - 18, { shadow: 3 });
    if (r.chance(0.6)) wall.rect(x + 12, y - 32, 10, 16, hex("#c89a80")).rect(x + 11, y - 34, 12, 3, hex("#a87860"));
    const shut = r.pick(ramp("#4a8a7a", "#5a86b0", "#8a5a48", "#5a7a4a"));
    for (let j = 0; j < Math.floor((bh - 44) / 34); j++) for (let a = 10; a < bw - 20; a += 32) {
      wall.rect(x + a - 5, y + 10 + j * 34, 26, 22, mul(c, 0.86)).rect(x + a - 5, y + 10 + j * 34, 6, 21, (_, b) => mul(shut, b % 3 ? 1 : 0.76)).rect(x + a + 15, y + 10 + j * 34, 6, 21, (_, b) => mul(shut, b % 3 ? 1 : 0.76)).rect(x + a + 1, y + 10 + j * 34, 14, 21, hex("#fffaf0")).rect(x + a + 2, y + 11 + j * 34, 12, 19, (q, b) => ((q + b) % 13 < 4 ? hex("#c8ecfa") : hex("#6a9ac0"))).rect(x + a + 7, y + 11 + j * 34, 1, 19, hex("#fffaf0"));
      if (r.chance(0.5)) for (let k = 0; k < 14; k++) wall.rect(x + a - 2 + r.int(0, 20), y + 29 + j * 34 + r.int(0, 4), 2, 2, r.pick(ramp("#e8505a", "#ff9ab0", "#4a9a4a", "#5aac4a")));
    }
    // shop on the ground floor under a striped awning
    wall.rect(x + 5, 190, bw - 10, 26, mul(shut, 0.8)).rect(x + 9, 196, bw - 18, 20, (q, b) => ((q + b) % 17 < 5 ? hex("#fff0c0") : hex("#8a6a50")));
    wall.add(S.awning(bw - 6, 12, r.pick(ramp("#e8605a", "#5aa08a", "#5a86c0", "#e8a84a")), hex("#fff8ea"), 6), x + 3, 180);
    x += bw;
  }
  // street trees and the pavement
  const out = wall.img;
  out.rect(0, 214, w, 32, (x, y) => mul(y < 222 ? hex("#e4d8c4") : hex("#a8a4a0"), (y === 221 ? 0.8 : 1) * (0.92 + hash2(x >> 2, y, 3) * 0.12)));
  for (const y of [230, 238]) out.rect(0, y, w, 1, hex("#6a6a72")).rect(0, y - 1, w, 1, hex("#d8dce0"));
  for (const x of [70, 214, 452, 596]) {
    out.rect(x - 2, 150, 4, 68, hex("#7a5a44"));
    for (let k = 0; k < 420; k++) { const a = r() * 6.28; const d = Math.sqrt(r()); const lx = x + Math.cos(a) * d * 34; const ly = 128 + Math.sin(a) * d * 30; out.ellipse(lx, ly, 3, 2.2, ramp("#2f7a40", "#4a9a48", "#70b850", "#a4d860")[clamp(Math.floor(1.8 - Math.sin(a) * d * 1.4 - Math.cos(a) * d * 0.8 + r()), 0, 3)]); }
  }
  // the air between us and the houses is full of light
  return out.map((c) => mix(c, hex("#fff6e0"), 0.13));
}

function tram(): Px {
  const w = 190;
  const p = new Px(w, 84);
  const body = hex("#e8b04a");
  p.round(0, 14, w, 60, 5, (_, y) => mul(y < 44 ? hex("#fff4dc") : body, y > 68 ? 0.8 : 1)).rect(0, 43, w, 2, hex("#a8562e")).round(6, 8, w - 12, 8, 3, hex("#8a4a34")).rect(60, 4, 40, 4, hex("#6a6a72"));
  for (let k = 0; k < 6; k++) { const x = 28 + k * 23; p.rect(x, 20, 19, 20, hex("#a8562e")).rect(x + 1, 21, 17, 18, (a, b) => ((a + b) % 15 < 5 ? hex("#d8f0fa") : hex("#7ab0cc"))); if (k % 2) p.ellipse(x + 9, 32, 4, 4.6, hex("#5a3a34")).rect(x + 4, 36, 11, 3, [hex("#d8606a"), hex("#4a7a9a"), hex("#6a9a5a")][k % 3]); }
  for (const x of [5, w - 23]) p.rect(x, 18, 18, 52, hex("#c8843a")).rect(x + 2, 20, 6, 28, hex("#7ab0cc")).rect(x + 10, 20, 6, 28, hex("#7ab0cc"));
  p.rect(6, 72, w - 12, 8, hex("#4a4450"));
  for (const x of [34, 54, 134, 154]) p.ellipse(x, 79, 5, 5, hex("#2a2a32")).ellipse(x, 79, 2, 2, hex("#9a9aa6"));
  text(p, "s8", "12", 95, 8, hex("#fff4dc"), { align: "center" });
  return p.map((c) => mix(c, hex("#fff6e0"), 0.08));
}

/** Clusters of wisteria. `open` 0..3 is how far they have come out. */
function wisteria(open: number, seed: number): Px {
  const p = new Px(34, 70);
  const r = rng(seed);
  const len = [14, 28, 44, 62][open];
  const tones = open ? ramp("#7a5ad0", "#9a7ae8", "#c0a4f8", "#e4d4ff") : ramp("#5a8a4a", "#7aa85a", "#9ac070");
  p.line(17, 0, 17, len * 0.7, hex("#5a7a44"));
  for (let k = 0; k < len * 5; k++) { const v = Math.pow(r(), 0.8); const wd = (1 - v) * (4 + open * 2.6) + 1; const x = 17 + r.range(-wd, wd); const y = v * len; p.ellipse(x, y, r.range(1, 2.1), r.range(1, 1.8), tones[clamp(Math.floor((1 - v) * 2 + r() * 2), 0, tones.length - 1)]); }
  return p;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("anime/cafe", W, H);
  addBaked(art, await bake(room(), ["main"], q, { exposure: 0.92, outline: 0.42, glow: 0.25 }));
  art.add("town", town(), { x: 70, y: 86, trim: false }).add("tram", tram(), { trim: false });
  const book = (p: Px, f: number) => { const k = LIGHT.k; const x = (74 - 35) * k; const y = (104 - 38) * k; return p.poly([[x - 9, y - 9 + f], [x, y - 6], [x + 1, y + 8], [x - 8, y + 6 + f]], hex("#fff8ea")).poly([[x, y - 6], [x + 9, y - 10], [x + 10, y + 5], [x + 1, y + 8]], hex("#d8505a")).line(x, y - 6, x + 1, y + 8, hex("#a83a48")); };
  art.frames("read", [0, 1, 2, 3].map((f) => book(pupilSide(HER, "up", f === 3 ? 3 : f % 2, LIGHT), f === 2 ? 1 : 0)));
  art.frames("sip", [0, 1].map((f) => pupilSide(HER, "rest", f, LIGHT)));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#f0e8e0"), hex("#ffffff"), f).map((c, x, y) => (fbm(x / 8, y / 8, 2, 5) > 0.6 ? mix(c, hex("#c87a3a"), 0.85) : mul(c, 0.86)))));
  for (const o of [0, 1, 2, 3]) art.frames(`wist${o}_`, [wisteria(o, 5), wisteria(o, 9)]);
  art.add("vineL", vine(150, 96, 41, { tones: ramp("#2f6a3c", "#4a8a44", "#74b050", "#a4d468"), bushy: 4, min: 0.2 }), { trim: false }).add("vineR", vine(170, 80, 47, { tones: ramp("#2f6a3c", "#4a8a44", "#74b050", "#a4d468"), bushy: 4, min: 0.2 }), { trim: false });
  art.frames("puff", puffs(hex("#fff8ee")));
  art.add("grass", N.grassStrip(10, 10, ramp("#2f6a3c"), { seed: 1 }), { trim: false });
  const note = new Px(9, 12).rect(3, 0, 1, 9, [255, 255, 255]).rect(3, 0, 5, 2, [255, 255, 255]).rect(7, 1, 1, 6, [255, 255, 255]).ellipse(2, 9.6, 2, 1.8, [255, 255, 255]).ellipse(6.4, 7.6, 2, 1.8, [255, 255, 255]);
  art.add("note", note, { trim: false });
  // sunbeams from the windows, towards us and to the right
  const beam = new Px(560, 330);
  beam.each((x, y) => { let v = 0; for (const [a, wd] of [[10, 96], [180, 170], [420, 110]] as const) { const u = (x - a - y * 0.42) / wd; if (u > 0 && u < 1) v += Math.sin(u * Math.PI) ** 0.6 * (1 - y / 330) * smooth(0, 30, y); } if (v * 0.7 > bayer4(x, y)) beam.set(x, y, [26, 22, 13]); });
  art.add("beam", beam, { trim: false });

  // a steaming cup of yellow glass
  const lead = hex("#140f10");
  const cup = new Px(96, 58);
  const pane = (x: number, y: number) => mix(y < 30 ? hex("#fff3c0") : y < 40 ? hex("#ffdc80") : hex("#f4ab48"), hex("#ffffff"), hash2(x >> 2, y >> 2, 4) * 0.3);
  cup.ellipse(48, 52, 40, 5, lead).ellipse(48, 51.5, 38, 3.4, hex("#e8f4e8"));
  cup.ellipse(74, 35, 11, 9, lead).ellipse(74, 35, 8.5, 6.8, pane).ellipse(74, 35, 5.4, 4, lead);
  cup.poly([[20, 23], [74, 23], [72, 37], [62, 49], [32, 49], [22, 37]], lead).poly([[22, 25], [72, 25], [70, 36], [61, 47], [33, 47], [24, 36]], pane);
  cup.rect(46, 25, 1, 22, lead).rect(23, 34, 48, 1, lead).ellipse(47, 25, 25, 3.4, lead).ellipse(47, 25, 23, 2, hex("#8a4a2a"));
  for (const [sx, s] of [[34, 0], [47, 1.4], [60, 2.8]] as const) for (let y = 1; y < 19; y++) { const x = Math.round(sx + Math.sin(y / 3.4 + s) * 3); cup.rect(x - 1, y, 4, 1, lead).rect(x, y, 2, 1, hex("#e4f6ff")); }
  art.add("cup", cup, { trim: false });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(120, 14); for (const [d, k] of [[1, hex("#0c1a22")], [0, c]] as const) { text(p, "s10", jp, 36 + d, 1 + d, k, { align: "center", gap: 3 }); text(p, "s10", en, 82 + d, 1 + d, k, { align: "center", gap: 2 }); } return p; };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ffb08a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#a8f0c8")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#b8d8ff")), { trim: false });
  return art;
}
