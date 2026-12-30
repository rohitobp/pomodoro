import { type Look, furred, sittingCat, walker } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import * as K from "../lib/clutter";
import { cup, pantry, siphon, tiffany } from "../lib/coffee";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { rooftiles, sunlight } from "../lib/daylight";
import { crack, etch } from "../lib/detail";
import { text } from "../lib/font";
import { cafeChair, house, roundTable, rug, wainscot } from "../lib/furniture";
import { potted, vine } from "../lib/house";
import * as N from "../lib/nature";
import { type Rng, fbm, hash2, rng, vnoise } from "../lib/noise";
import { type NumeralStyle, addNumerals, smallWord } from "../lib/numerals";
import * as P from "../lib/props";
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
const LEAD = hex("#1c1612");

/** Pixels from the glass of a window to a point of its frame: 1 to 10, or 11 beyond it. */
function moulding(s: (typeof WINDOWS)[number], x: number, y: number) {
  for (let k = 1; k <= 10; k++) if (inside({ ...s, r: (s.r + k) as never, top: (s.top - k) as never, sill: (s.sill + Math.min(k, 8)) as never }, x, y)) return k;
  return 11;
}
/** Beads and grooves of the frame, from the glass outwards. */
const PROFILE = [1, 0.58, 1.26, 1.08, 0.6, 0.94, 0.98, 0.94, 0.62, 1.3, 0.86];

/** Piece of the coloured rim a point belongs to, counted from the left. */
const RIM = { first: 5, count: 22 };
const rimPiece = (x: number, y: number) => Math.floor(((Math.atan2(y - WINDOWS[0].mid, (x - WINDOWS[0].x) * 0.7) + 4) * 40) / 6);

function windowWall(): Px {
  const w = 900;
  const h = Math.round(TOP * 92);
  const y0 = Math.round(HZ - (TOP - EYE) * 92);
  const p = S.plaster(w, h, hex("#efdcb8"), 5, { stain: 0.35 });
  weathered(p);
  p.blit(chipped(wainscot(w, 74, hex("#4f7a68"), 9, 44)), 0, h - 74);
  p.rect(0, 0, w, 10, (x, y) => mul(TIMBER, (y === 0 || y === 8 ? 1.3 : y === 2 ? 0.62 : 0.96) * (0.86 + fbm(x / 22, y / 1.6, 3, 81) * 0.3))).rect(0, 10, w, 1, mul(TIMBER, 0.5));
  for (const s of WINDOWS) {
    for (let y = s.top - 12; y < s.sill + 10; y++) for (let x = s.x - s.r - 12; x < s.x + s.r + 12; x++) {
      const X = x + 50;
      const Y = y - y0;
      if (inside(s, x, y)) {
        const across = s.r > 100 ? [-58, 0, 58] : [-25, 25];
        const post = across.map((b) => x - s.x - b).find((d) => Math.abs(d) < 2);
        const rail = y - s.mid, thin = y > s.mid + 4 && Math.abs(rail - 58) < 1;
        const pane = !inside(s, x, y, 4);
        const bar = post !== undefined || Math.abs(rail) < 3 || thin;
        if (pane) { const m = [1, 2, 3, 4].find((k) => !inside(s, x, y, k)) ?? 4; p.set(X, Y, mul(TIMBER, [0, 0.6, 1.12, 1.36, 0.74][m] * (x < s.x ? 0.86 : 1.06) * (0.9 + hash2(x >> 1, y >> 3, 7) * 0.16))); }
        else if (bar && !(s.r > 100 && y < s.mid - 3)) p.set(X, Y, mul(TIMBER, Math.abs(rail) < 3 ? [1.5, 1.2, 1, 0.8, 0.52][rail + 2] : thin ? 1.08 : [1.42, 1, 0.6][(post ?? 0) + 1]));
        else p.erase(X, Y);
      } else {
        const k = moulding(s, x, y);
        if (k > 10) continue;
        const arch = y < s.mid, along = arch ? Math.atan2(y - s.mid, x - s.x) * 60 : y, joint = arch && Math.abs((((along % 38) + 38) % 38) - 19) < 0.7;
        const key = Math.abs(x + 0.5 - s.x) < 7 && y < s.top + 1;
        const c = mul(TIMBER, (y > s.sill + 2 ? 1.35 : PROFILE[k]) * (0.88 + fbm(k * 1.3, along / 7, 3, 4) * 0.24) * (joint ? 0.62 : 1) * (arch && x > s.x ? 0.9 : 1));
        // the keystone, a shade lighter than the rest
        p.set(X, Y, key ? mul(TIMBER, (Math.abs(x + 0.5 - s.x) > 6 ? 0.6 : k === 10 ? 1.7 : k < 2 ? 0.7 : 1.42) * (Math.hypot(x + 0.5 - s.x, k - 5.5) < 2.4 ? 0.72 : 1)) : c);
      }
    }
    // pegs that hold the frame together, and light on the corner of the sill
    for (const [dx, y] of [[-s.r - 6, s.mid + 8], [s.r + 5, s.mid + 8], [-s.r - 6, s.sill - 12], [s.r + 5, s.sill - 12], [-s.r - 6, 250], [s.r + 5, 250]] as const) p.rect(s.x + dx + 50, y - y0, 2, 2, mul(TIMBER, 0.45)).set(s.x + dx + 50, y - y0, mul(TIMBER, 1.6));
  }
  stainedGlass(p, y0);
  // between the windows: pictures, price slips, hooks
  const at2 = (q: Px, x: number, y: number) => p.rect(x + 52, y - y0 + 3, q.w, q.h, (a, b) => mul(p.get(a, b) ?? hex("#efdcb8"), 0.66)).blit(q, x + 50, y - y0);
  const frame = (fw: number, fh: number, draw: (q: Px) => void) => { const q = new Px(fw, fh).rect(0, 0, fw, fh, hex("#fbf4e2")); draw(q); return q.frame(0, 0, fw, fh, hex("#a8703c")).frame(1, 1, fw - 2, fh - 2, hex("#5a3020")); };
  const harbour = frame(26, 32, (q) => {
    q.rect(2, 2, 22, 28, (x, y) => (y < 16 ? mul(hex("#9ad0f0"), y < 6 ? 0.94 : 1.04) : (x * 3 + y * 5) % 11 < 2 ? hex("#7ab8dc") : y > 24 ? hex("#2f6f9e") : hex("#3f86b8"))).ellipse(18, 7, 4, 1.6, hex("#f4fbff")).ellipse(15, 8, 3, 1.2, hex("#f4fbff")).rect(2, 14, 7, 2, hex("#6aa08a")).rect(4, 11, 2, 3, hex("#fff4e4")).set(4, 10, hex("#e8604a")).set(5, 10, hex("#e8604a"));
    q.poly([[8, 20], [13, 7], [13, 20]], (x) => mul(hex("#ffffff"), x < 11 ? 0.92 : 1)).poly([[14, 20], [14, 9], [19, 20]], (x) => mul(hex("#ff9a7a"), x > 16 ? 0.9 : 1)).rect(13, 5, 1, 16, hex("#5a3424")).rect(7, 21, 13, 2, hex("#7a3a24")).rect(8, 23, 11, 1, hex("#2a5a80")).rect(6, 25, 5, 1, hex("#a8d8ec")).rect(15, 27, 6, 1, hex("#a8d8ec"));
    q.set(20, 4, hex("#5a6a7a")).set(21, 5, hex("#5a6a7a")).set(22, 4, hex("#5a6a7a"));
  });
  const portrait = frame(24, 30, (q) => {
    q.rect(2, 2, 20, 26, (x, y) => mul(hex("#e8b85a"), 1.06 - Math.hypot(x - 12, y - 14) * 0.02 + ((x + y) % 5 === 0 ? 0.06 : 0))).ellipse(12, 18, 7, 9, hex("#2a2430")).poly([[6, 13], [6, 5], [11, 10]], hex("#2a2430")).poly([[13, 10], [18, 5], [18, 13]], hex("#2a2430")).rect(9, 14, 2, 2, hex("#ffe07a")).rect(14, 14, 2, 2, hex("#ffe07a"));
    q.set(7, 8, hex("#c87a7a")).set(17, 8, hex("#c87a7a")).set(10, 15, hex("#2a2430")).set(14, 15, hex("#2a2430")).set(12, 17, hex("#d88a8a")).rect(4, 17, 4, 1, hex("#8a7a70")).rect(16, 17, 4, 1, hex("#8a7a70")).rect(8, 22, 8, 2, hex("#c8404a")).set(12, 24, hex("#ffe07a")).line(6, 14, 6, 21, hex("#4a4254"));
  });
  // nails, cords, the light that slides over the glass and a plate with a name
  const hang = (q: Px, x: number, y: number) => {
    const c = x + (q.w >> 1) + 50, t = y - y0;
    p.line(c, t - 6, c - 8, t, hex("#6a4a30")).line(c, t - 6, c + 8, t, hex("#6a4a30")).rect(c, t - 7, 2, 2, hex("#d8b060"));
    q.line(4, q.h - 9, 12, 3, (a, b) => mix(q.get(a, b), hex("#ffffff"), 0.34)).line(6, q.h - 9, 14, 3, (a, b) => mix(q.get(a, b), hex("#ffffff"), 0.18)).rect(0, 0, q.w, 1, hex("#d89a5c")).rect(0, 0, 1, q.h, hex("#d0925a"));
    at2(q, x, y);
  };
  hang(harbour, 254, 178); hang(portrait, 522, 176);
  at2(P.slips(["紅茶"], 4), 257, 218); at2(P.record(hex("#3a7a8a"), hex("#ffd86a")).crop(4, 4, 30, 30), 519, 214);
  return p;
}

/** Years on the plaster over the windows: cracks, a patch where bricks show, damp, holes of old nails. */
function weathered(p: Px) {
  const r = rng(271), dark = hex("#b49a72"), light = hex("#fff6dc");
  for (const [x, y, n, a] of [[318, 6, 40, 1.1], [330, 40, 26, 2.4], [585, 8, 44, 1.9], [574, 52, 22, 0.8], [116, 14, 30, 0.6], [770, 20, 36, 2.2], [310, 118, 22, 1.5], [580, 112, 24, 1.7], [790, 90, 40, 1.4], [60, 80, 40, 1.8]] as const) crack(p, r, x, y, n, a, dark, light, { k: 0.75, fork: 0.1 });
  const bricks = S.brick(60, 30, ramp("#b8694a", "#c47a56", "#a85c42"), 6);
  for (const [cx, cy, w, h] of [[576, 30, 15, 8], [322, 74, 9, 6], [796, 40, 16, 10], [70, 34, 14, 8]] as const)
    p.ellipse(cx, cy, w, h, (x, y) => { const d = Math.hypot((x - cx) / w, (y - cy) / h) + (vnoise(x / 3, y / 3, 8) - 0.5) * 0.6; return d < 0.66 ? bricks.get((x + 60) % 60, (y + 60) % 30) : d < 0.8 ? (y > cy ? hex("#fff2d4") : hex("#a08a68")) : null; });
  etch(p, 0, 10, p.w, 26, (c, x, y) => (fbm(x / 24, y / 10, 3, 92) - (y - 10) / 60 > 0.5 ? mix(c, hex("#b8935c"), 0.22) : null));
  for (let i = 0; i < 40; i++) p.set(r.int(4, p.w - 4), r.int(14, 230), hex("#a88c62"));
}

/** Panelling that has been painted many times: the wood shows on its edges, brooms and shoes have marked its foot. */
function chipped(p: Px): Px {
  const r = rng(272), bare = hex("#b08a5c");
  p.map((c, x, y) => mul(c, 0.94 + fbm(x / 2, y / 30, 2, 93) * 0.14));
  for (let x = 0; x < p.w; x += 44) for (const [a, b, w, h] of [[x + 4, 7, 36, 1], [x + 4, p.h - 8, 36, 1], [x + 4, 7, 1, p.h - 14], [x + 39, 7, 1, p.h - 14]] as const) for (let j = b; j < b + h; j++) for (let i = a; i < a + w; i++) if (vnoise(i / 3, j / 3, 94) > 0.7) p.set(i, j, mix(p.get(i, j), bare, 0.6));
  p.rect(0, 0, p.w, 1, (x) => (vnoise(x / 5, 1, 95) > 0.62 ? bare : hex("#8fc0a8")));
  for (let i = 0; i < 90; i++) { const x = r.int(0, p.w), y = p.h - 5 - Math.floor(r() ** 2 * 26), n = r.int(3, 11); p.line(x, y, x + n, y + r.int(-1, 1), (a, b) => (p.alpha(a, b) ? mul(p.get(a, b), i % 3 ? 0.78 : 1.3) : null)); }
  for (let i = 0; i < 26; i++) { const x = r.int(2, p.w - 4), y = r.int(6, p.h - 8); p.rect(x, y, 2, 1, bare).set(x + 1, y + 1, bare); }
  return p;
}

/**
 * The middle arch: a rim of coloured pieces, tomato plants that climb along it and a field of deep blue where the
 * time is set. Every piece has its own glass, with streaks and bubbles, and lead around it.
 */
function stainedGlass(p: Px, y0: number) {
  const m = WINDOWS[0];
  const deep = ramp("#123a52", "#16465e", "#1a5068");
  const rim = ramp("#e8a03a", "#d8584a", "#5aa86a", "#f0c860", "#3a8aa8");
  for (let y = m.top + 4; y < m.mid - 2; y++) for (let x = m.x - m.r; x < m.x + m.r; x++) {
    if (!inside(m, x, y, 4)) continue;
    const edge = !inside(m, x, y, 13);
    const lead = !inside(m, x, y, 5) || (!edge && !inside(m, x, y, 14)) || (edge && (Math.floor((Math.atan2(y - m.mid, (x - m.x) * 0.7) + 4) * 40) % 6 === 0)) || (!edge && (Math.abs(((x - m.x + (y - m.mid) * 0.9 + 400) % 48) - 1) < 0.9 && !(y > 100 && y < 169 && Math.abs(x - m.x) < 80)));
    const streak = 0.9 + fbm(x / 3 + y / 5, y / 14, 2, 61) * 0.22 + (hash2(x, y, 62) > 0.994 ? 0.5 : 0);
    // the field is cut in rays that come from under the cup
    const ray = Math.floor((Math.atan2(y - m.mid - 22, x - m.x) / Math.PI) * 18) % 2 ? 1.05 : 0.95;
    const c = lead ? (hash2(x, y, 63) > 0.86 ? hex("#4a423c") : LEAD) : edge ? mul(rim[Math.floor(hash2(rimPiece(x, y), 3) * 5)], streak * (inside(m, x, y, 6) ? 1 : 1.24) * (inside(m, x, y, 12) ? 0.86 : 1.02)) : mul(deep[Math.floor(hash2(Math.floor((x + y * 0.9) / 24), Math.floor(y / 22), 5) * 3)], (0.9 + fbm(x / 8, y / 8, 2, 6) * 0.3) * streak * ray);
    p.set(x + 50, y - y0, c);
  }
  // the plants: stems, leaves in two greens on each side of the vein, tomatoes
  const q = new Px(m.r * 2, m.mid - m.top);
  const leaf = (x: number, y: number, a: number, l: number, k: number) => {
    const t = new Px(q.w, q.h), ca = Math.cos(a), sa = Math.sin(a);
    t.ellipse(x + (ca * l) / 2, y + (sa * l) / 2, l, l, (i, j) => { const u = ((i + 0.5 - x) * ca + (j + 0.5 - y) * sa) / l, v = -(i + 0.5 - x) * sa + (j + 0.5 - y) * ca; return u < 0 || u > 1 || Math.abs(v) > l * 0.36 * Math.sin(Math.PI * u ** 0.8) + 0.4 ? null : mul(v < 0 ? hex("#7cc268") : hex("#3f8f56"), k * (0.92 + hash2(i, j, 64) * 0.16)); });
    q.blit(t.outline(LEAD), 0, 0);
  };
  for (const side of [-1, 1]) {
    const X = (d: number) => m.r + side * d, stem: Pt[] = [[X(99), 84], [X(94), 66], [X(86), 50], [X(74), 36], [X(62), 26], [X(50), 20]];
    q.path(stem, LEAD, 4).path(stem, hex("#5a9a52"), 2);
    const t = side < 0 ? (a: number) => Math.PI - a : (a: number) => a;
    leaf(X(92), 70, t(2.5), 13, 1); leaf(X(97), 72, t(-1.1), 9, 0.9); leaf(X(82), 52, t(2.2), 14, 0.94); leaf(X(88), 54, t(-0.7), 9, 1.05); leaf(X(70), 38, t(2.0), 12, 1); leaf(X(74), 38, t(-0.9), 9, 1.06); leaf(X(56), 26, t(1.7), 10, 0.96); leaf(X(52), 22, t(3.5), 9, 1.02);
    for (const [d, y, r] of [[78, 71, 6.4], [66, 55, 5.4], [90, 82, 5]] as const) {
      q.line(X(d), y - r - 4, X(d), y - r, LEAD);
      q.ellipse(X(d), y, r + 1, r + 1, LEAD).ellipse(X(d), y, r, r, (i, j) => { const e = Math.hypot(i + 0.5 - X(d) + r * 0.36, j + 0.5 - y + r * 0.4) / r; return e < 0.32 ? hex("#ffd8b8") : mul(hex("#f0503a"), 1.24 - e * 0.42); });
      q.rect(X(d) - 2, y - r, 5, 1, hex("#6ab858")).rect(X(d) - 1, y - r - 1, 3, 1, hex("#6ab858")).rect(X(d) - 1, y - r + 1, 1, 1, hex("#6ab858")).rect(X(d) + 1, y - r + 1, 1, 1, hex("#6ab858"));
    }
  }
  q.each((x, y, i) => { if (q.d[i + 3] && inside(m, x + m.x - m.r, y + m.top, 14) && y + m.top < m.mid - 2) p.set(x + m.x - m.r + 50, y + m.top - y0, q.get(x, y)); });
}

/** Lace over the top of every plain pane: a net, a flower in each scallop, a border with loops. */
function lace(): Px {
  const p = new Px(W, 27);
  for (const s of WINDOWS) {
    const x0 = s.x - s.r + 5, x1 = s.x + s.r - 5, n = Math.round((x1 - x0) / 15), step = (x1 - x0) / n;
    for (let x = x0; x < x1; x++) {
      const u = (x + 0.5 - x0) / step, c = u - Math.floor(u), cx = (c - 0.5) * step, drop = 15 + Math.sin(c * Math.PI) * 6, fold = 0.85 + 0.15 * Math.sin((x - x0) * 0.42) + 0.05 * Math.sin((x - x0) * 0.13);
      for (let v = 0; v <= drop; v++) {
        const left = drop - v, d = Math.hypot(cx, v - 10.5), petal = d > 1.5 && d < 4.9 && Math.cos(Math.atan2(v - 10.5, cx) * 5 + 1.57) > -0.25;
        const hem = v < 3, border = left < 1.2 || (left > 2.4 && left < 3.6), loop = left >= 1.2 && left <= 2.4 && x % 3 === 0, net = (x + v) % 4 === 0 || (x - v + 4000) % 4 === 0;
        if (hem || border || loop || petal || d < 1 || net) p.set(x, v + 3, mul(hex("#fffaf0"), fold * (hem ? (v === 2 ? 0.86 : 1.04) : border || petal ? 1 : 0.88)));
      }
    }
  }
  return p;
}

/** Glass emission: the arch glows because the sun is behind it. */
function glassLight(): Px {
  const m = WINDOWS[0];
  const p = new Px(m.r * 2, m.mid - m.top);
  p.each((x, y) => { if (inside(m, x + m.x - m.r, y + m.top, 5) && y + m.top < m.mid - 3) p.set(x, y, [255, 255, 255]); });
  return p;
}

/** Blocks of oak laid crosswise, each with its own grain; the wax is gone where people walk. */
const parquet = (w: number, h: number) => {
  const p = new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const a = Math.floor((x + y) / 26);
    const b = Math.floor((x - y + 8000) / 26);
    const flip = (a + b) % 2;
    const u = (x + y) % 26;
    const v = (x - y + 8000) % 26;
    const grain = fbm((flip ? u : v) / 1.6 + a * 7, (flip ? v : u) / 15 + b * 5, 2, 6);
    return mul(hex("#c08850"), (0.84 + hash2(a, b, 4) * 0.26) * (u < 2 || v < 2 ? 0.62 : u === 2 || v === 2 ? 1.12 : 1) * (0.88 + grain * 0.26));
  });
  const r = rng(273);
  etch(p, 0, 0, w, h, (c, x, y) => { const t = fbm(x / 90, y / 60, 3, 74); return t > 0.55 ? mul(c, 1 + (t - 0.55) * 0.9) : t < 0.36 ? mul(c, 0.94) : null; });
  for (let i = 0; i < 260; i++) { const x = r.int(0, w), y = r.int(0, h), n = r.int(6, 34), a = r.range(-0.6, 0.6), k = r.chance(0.6) ? 1.16 : 0.8; p.line(x, y, x + n, y + n * a, (c, d) => (p.alpha(c, d) ? mul(p.get(c, d), k) : null)); }
  return p;
};

/** The rug of the house at twice its size: knots, a flower in every lozenge, a second border, threads worn by chairs. */
function carpet(w: number, h: number): Px {
  const small = rug(w, h, hex("#a8484a"), hex("#e8c88a"), hex("#3a5a6a")), W2 = w * 2, H2 = h * 2;
  return new Px(W2, H2).rect(0, 0, W2, H2, (x, y) => {
    const c = small.get(x >> 1, y >> 1), d = Math.min(x, y, W2 - 1 - x, H2 - 1 - y) / 2;
    const u = Math.abs(((x / 2 - w / 2) % 26) + (x / 2 < w / 2 ? 26 : 0) - 13), v = Math.abs(((y / 2 - h / 2) % 26) + (y / 2 < h / 2 ? 26 : 0) - 13);
    let q = c;
    if (d > 9 && d < 11) q = (x + y) % 6 < 3 ? hex("#e8c88a") : hex("#a8484a");
    else if (d >= 11 && u + v < 1.6) q = hex("#f0a05a");
    else if (d >= 11 && u + v > 15 && u + v < 17 && u > 3 && v > 3) q = hex("#d8806a");
    else if (d >= 11 && u + v > 24) q = hex("#4f8a72");
    const worn = fbm(x / 40, y / 26, 3, 75);
    return mul(worn > 0.6 ? mix(q, hex("#d8b89a"), (worn - 0.6) * 1.1) : q, (y % 2 ? 0.93 : 1.04) * (x % 3 === 0 ? 0.95 : 1));
  });
}
/** Threads at both ends of it. */
const fringe = (h: number) => new Px(14, h).rect(0, 0, 14, h, (x, y) => (hash2(0, y, 76) > 0.3 && x < 10 + hash2(1, y, 76) * 5 && x > 4 - hash2(2, y, 76) * 5 ? mul(hex("#e8d4a8"), y % 3 ? 1 : 0.82) : null));

/** Top of a table seen from its side: boards, a dark ring let into them, rings left by cups. */
function board(seed: number): Px {
  const p = new Px(220, 44), r = rng(seed), rings = Array.from({ length: 4 }, () => [r.range(-0.6, 0.6), r.range(-0.6, 0.6)] as const);
  return p.rect(0, 0, 220, 44, (x, y) => {
    const u = (x + 0.5) / 110 - 1, v = (y + 0.5) / 22 - 1, d = Math.hypot(u, v);
    if (d > 1) return null;
    const plank = Math.floor((v + 1) * 4.5), grain = fbm(x / 26 + plank * 9, y / 1.4, 3, seed);
    let k = (0.84 + grain * 0.34) * (0.96 + hash2(plank, seed) * 0.08);
    if (d > 0.965) k *= 1.22; else if (d > 0.85 && d < 0.895) k *= 0.62; else if (d >= 0.895 && d < 0.915) k *= 1.14;
    for (const [a, b] of rings) { const e = Math.hypot(u - a, v - b); if (e > 0.085 && e < 0.112 && hash2(x, y, seed) > 0.25) k *= 0.84; }
    return mul(hex("#c88a54"), k * (((v + 1) * 4.5) % 1 < 0.1 && d < 0.85 ? 0.78 : 1));
  });
}

const HER: Pupil = { hair: hex("#6a4a3a"), shine: hex("#d8a070"), top: hex("#f4e4c8"), collar: hex("#e8d0a8"), skirt: hex("#5a7a9a"), ribbon: hex("#e8606a"), tail: "pony" };
const LIGHT = { ambient: hex("#e4ccc0"), rim: hex("#fff4d0"), glow: hex("#fff0c8"), k: 1.12 };
const TABLE = { x: -0.25, z: 3.95 };

function room(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.7, 0.62, 0.54];
  w.ground = [0.66, 0.52, 0.4];
  w.floor(-4.9, 0, 1.1, 9.8, Z - 1.1, { img: parquet(1920, 780), wet: 0.12 }, { noOutline: true });
  w.ceil(-4.9, TOP, 1.1, 9.8, Z - 1.1, { img: S.plaster(500, 220, hex("#f4e6c8"), 8, { stain: 0.1 }) });
  w.floor(-1.35, 0.006, 3.25, 2.3, 1.35, { img: carpet(230, 135) }, { noOutline: true });
  for (const [x, flip] of [[-1.42, false], [0.95, true]] as const) { const f = fringe(270); w.floor(x, 0.0055, 3.25, 0.07, 1.35, { img: flip ? new Px(14, 270).blit(f, 0, 0, { flipX: true }) : f }, { noOutline: true }); }
  for (let k = 0; k < 6; k++) w.box(-4.2 + k * 1.6, TOP, 1.1, 0.17, 0.15, Z - 1.1, { front: { color: TIMBER }, bottom: { img: house(20, 200, TIMBER, k, { upright: true }) }, side: { color: mul(TIMBER, 0.85) } });
  const wall = windowWall();
  const y0 = Math.round(HZ - (TOP - EYE) * 92);
  w.paste(wall, -50, y0, Z);
  const gl = glassLight();
  const m = WINDOWS[0];
  w.paste({ img: wall.crop(m.x - m.r + 50, m.top - y0, gl.w, gl.h), emit: gl }, m.x - m.r, m.top, Z - 0.004, { gain: 0.9, group: "sun" }, { noShadow: true, noOutline: true });
  const veil = lace();
  w.paste({ img: veil, emit: veil.clone().map(() => [255, 255, 255]) }, 0, 172, Z - 0.008, { gain: 0.5, group: "sun" }, { noShadow: true, noOutline: true });
  // deep sills with pots
  for (const s of WINDOWS) w.box(px(s.x - s.r - 10), py(s.sill + 2), Z - 0.24, px(s.x + s.r + 10) - px(s.x - s.r - 10), 0.05, 0.24, { front: { color: mul(TIMBER, 1.15) }, top: { color: hex("#c08050") }, side: { color: TIMBER }, bottom: { color: mul(TIMBER, 0.6) } });
  const pot = (x: number, seed: number, pw: number, ph: number, bloom?: string) => w.paste(potted(seed, ramp("#c8683a", "#e0d4c0", "#5a8a9a")[seed % 3], pw, ph, bloom ? hex(bloom) : undefined), x, 322 - ph, Z - 0.2, {}, { noOutline: true });
  pot(112, 3, 24, 30, "#ff8ab0"); pot(210, 4, 20, 26); pot(568, 5, 26, 34); pot(660, 6, 22, 28, "#ffd84a"); pot(140, 11, 18, 24); pot(596, 13, 20, 26, "#ff9ab0");
  const sill = (q: Px, x: number) => w.paste(q, x, 322 - q.h, Z - 0.21, {}, { noOutline: true });
  sill(P.bookPile(4, 12, 32), 166); sill(P.vase(hex("#5a8ab0"), hex("#fff0a0"), 5), 236); sill(P.bookPile(3, 17, 28), 628); sill(cup(hex("#fffaf0"), hex("#5a8a6a"), 9), 688); sill(P.bookPile(3, 23, 26), 450);
  // lamps of coloured glass between the windows, a big plant below them
  for (const [x, sd] of [[250, 3], [516, 8]] as const) {
    const shade = tiffany(34, 20, sd, ramp("#ffcf6a", "#f09a4a", "#7ac08a", "#fff0c0", "#e8705a"));
    // a chain down to a brass cap, and a string of beads to switch it on
    w.paste(new Px(6, 72).rect(2, 0, 2, 66, (_, b) => mul(hex("#8a6434"), b % 4 === 0 ? 0.5 : b % 4 === 1 ? 1.5 : 1)).rect(1, 64, 4, 3, hex("#d8a850")).rect(0, 67, 6, 3, hex("#a87a34")).rect(0, 67, 6, 1, hex("#f0cc80")), x + 14, 60, Z - 0.35, {}, { noOutline: true, noShadow: true });
    w.paste(new Px(3, 18).rect(1, 0, 1, 14, (_, b) => (b % 2 ? hex("#c89a50") : null)).rect(0, 14, 3, 4, hex("#e8c070")), x + 22, 147, Z - 0.36, { emit: 0.2 }, { noOutline: true, noShadow: true });
    w.paste(shade, x, 128, Z - 0.35, { gain: 0.5, group: "sun" }, { noOutline: true });
  }
  w.paste(P.monstera(6, 58, 84), 508, 300, Z - 0.45, {}, { noOutline: true });
  // glass birds that hang in the light
  for (const [x, y, l, c] of [[338, 196, 14, "#ff9a5a"], [462, 196, 20, "#5ab8d8"], [150, 194, 16, "#8ad08a"], [650, 196, 18, "#ff9ab4"]] as const) w.paste(new Px(16, l + 12).rect(8, 0, 1, l, hex("#c8b89a")).ellipse(8, l + 4, 5, 3, hex(c)).ellipse(3, l + 2, 2.4, 2.2, hex(c)).poly([[10, l + 3], [16, l + 8], [9, l + 7]], mul(hex(c), 0.75)).poly([[7, l + 3], [10, l - 3], [12, l + 3]], mul(hex(c), 1.25)).rect(2, l + 1, 1, 1, hex("#2a2028")), x, y, Z - 0.06, {}, { noOutline: true, noShadow: true });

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
  const flank = house(60, 110, mul(TIMBER, 0.8), 32, { upright: true, board: 15 });
  flank.frame(5, 6, 50, 96, mul(TIMBER, 0.5)).frame(6, 7, 48, 94, mul(TIMBER, 1.15)).rect(0, 104, 60, 6, mul(TIMBER, 0.6)).rect(0, 0, 60, 2, mul(TIMBER, 1.3));
  w.box(-2.92, 0.82, zg, 0.62, 0.82, 0.42, { front: { img: wainscot(80, 106, hex("#8a4c2c"), 31, 40) }, side: { img: flank }, top: { img: house(80, 40, hex("#c08050"), 35) } });
  const gram = new Px(80, 96);
  gram.rect(14, 74, 48, 20, (x, y) => mul(hex("#a8623a"), (y === 74 ? 1.4 : 1) * (x < 18 ? 1.2 : x > 56 ? 0.7 : 1))).rect(18, 82, 40, 1, hex("#e8b85a")).ellipse(36, 73, 20, 3.4, hex("#221c22")).ellipse(36, 73, 6, 1.4, hex("#d8504a"));
  gram.path([[58, 74], [66, 62], [58, 50]] as Pt[], hex("#c9973f"), 3);
  const horn = ramp("#7a5220", "#b8862f", "#e0b04a", "#ffe08a");
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; const b = ((k + 1) / 11) * Math.PI * 2; gram.poly([[58, 50], [34 + Math.cos(a) * 32, 28 + Math.sin(a) * 27], [34 + Math.cos(b) * 32, 28 + Math.sin(b) * 27]], horn[k % 2 ? 2 : 1]); }
  gram.ellipse(35, 28, 26, 22, (x, y) => horn[clamp(Math.floor(3.4 - Math.hypot(x - 28, y - 20) / 11), 0, 3)]).ellipse(39, 32, 9, 8, hex("#3a2414"));
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; gram.line(39, 32, 34 + Math.cos(a) * 30, 28 + Math.sin(a) * 25, mul(horn[1], 0.8)); }
  const [gx, gy] = at(-2.6, 0.82, zg + 0.1);
  w.paste(gram, Math.round(gx) - 38, Math.round(gy) - 93, zg + 0.1, {}, { noOutline: true });

  // records that lean on the cabinet, a crate of them on the floor
  for (const [x, c, l] of [[-2.52, "#d8605a", "#ffe07a"], [-2.3, "#3f7a9a", "#ff9a7a"]] as const) { const [a, b] = at(x, 0, 3.3); w.paste(P.record(hex(c), hex(l)), Math.round(a) - 19, Math.round(b) - 40, 3.3, {}, { noOutline: true }); }

  // counter with cakes and a brass machine
  const zc = 3.1;
  w.box(2.05, 1.02, zc, 2.6, 0.05, 0.7, { front: { color: hex("#c88a54") }, top: { img: house(300, 80, hex("#c08050"), 41), wet: 0.2 }, side: { color: TIMBER } });
  w.box(2.1, 0.97, zc + 0.05, 2.6, 0.97, 0.6, { front: { img: wainscot(380, 144, hex("#3f6a5c"), 33, 48) }, side: { img: chipped(wainscot(90, 144, hex("#3f6a5c"), 34, 45)) } });
  const cakes = new Px(96, 58);
  cakes.rect(0, 0, 96, 58, hex("#fff0d0")).rect(0, 0, 96, 3, hex("#c9973f")).rect(0, 28, 96, 2, hex("#c9d8dc")).rect(0, 55, 96, 3, hex("#c9973f"));
  const sweet = ramp("#f8d8e0", "#fff6e4", "#8a4a30", "#f0b860", "#e8707a");
  for (const y of [28, 55]) for (let x = 4; x < 86; x += 18) { const c = r.pick(sweet); if (r.chance(0.5)) cakes.poly([[x, y], [x + 14, y], [x + 14, y - 10], [x, y - 14]], c).rect(x, y - 6, 14, 2, mul(c, 0.8)).ellipse(x + 4, y - 15, 2.4, 2.4, hex("#e8303c")); else cakes.round(x, y - 10, 14, 10, 3, c).rect(x + 1, y - 10, 12, 3, hex("#fffaf0")).ellipse(x + 7, y - 12, 2.2, 2.2, hex("#5a8a4a")); }
  const [kx, ky] = at(2.62, 1.02, 3.3);
  w.paste({ img: cakes, emit: new Px(96, 58).rect(0, 0, 96, 58, [255, 255, 255, ]) }, Math.round(kx) - 48, Math.round(ky) - 58, 3.3, { gain: 0.28 });
  const dome = new Px(40, 44).rect(16, 34, 8, 6, hex("#e8dcc8")).ellipse(20, 41, 11, 2.4, hex("#c8b8a0")).ellipse(20, 32, 19, 3.4, hex("#fffaf0")).round(7, 18, 26, 13, 3, hex("#fff0d8")).rect(7, 24, 26, 2, hex("#f08a8a")).rect(7, 18, 26, 4, hex("#ffffff"));
  for (const x of [11, 17, 23, 29]) dome.ellipse(x, 16.5, 2.4, 2.6, hex("#e8303c"));
  for (let a = 0; a < 60; a++) { const t = Math.PI + (a / 59) * Math.PI; dome.set(20 + Math.cos(t) * 17, 31 + Math.sin(t) * 25, hex("#e4f4fc")); }
  dome.ellipse(20, 5, 2, 2, hex("#e4f4fc")).line(10, 14, 13, 9, hex("#ffffff"));
  const stand = (q: Px, x: number, y: number, z: number) => { const [a, b] = at(x, y, z); w.paste(q, Math.round(a) - (q.w >> 1), Math.round(b) - q.h, z, {}, { noOutline: true }); };
  stand(dome, 2.2, 1.02, 3.62); stand(P.register(), 2.42, 1.02, 3.45); stand(siphon(0.6), 2.2, 1.02, 3.24);
  const shelf = (sy: number, k: number) => { w.box(px(724), py(sy), Z - 0.26, 1.7, 0.035, 0.24, { front: { color: hex("#c08050") }, top: { color: hex("#d89a64") }, side: { color: TIMBER } }); w.paste(pantry(120, 28, 60 + k, k % 2 ? "cups" : "mixed"), 726, sy - 28, Z - 0.1, {}, { noOutline: true }); };
  shelf(150, 0); shelf(196, 1); shelf(242, 2);

  // tables and chairs; she sits at the one by the middle window
  const top = { img: house(120, 120, hex("#c88a54"), 51) };
  const leg = { color: hex("#3a3230") };
  // the boards of the tables lie on their rounded edge; cast iron below, with rings and four toes
  const dressed = (x: number, z: number, r: number, seed: number) => {
    w.floor(x - r + 0.004, 0.7425, z - r + 0.004, r * 2 - 0.008, r * 2 - 0.008, { img: board(seed) }, { noOutline: true });
    w.floor(x - r, 0.7422, z - r, r * 2, r * 2, { img: new Px(240, 240).ellipse(120, 120, 120, 120, mul(hex("#c88a54"), 1.12)) }, { noOutline: true });
    w.pole(x, z, r - 0.004, 0.715, 0.742, { img: new Px(90, 6).rect(0, 0, 90, 6, (a, b) => mul(hex("#b87a48"), [1.3, 1.05, 0.72, 0.98, 0.9, 0.7][b] * (0.9 + hash2(a >> 1, seed) * 0.16))) }, { noOutline: true });
    for (const [y, q, t] of [[0.62, 0.06, 0.016], [0.34, 0.052, 0.03], [0.1, 0.085, 0.045]] as const) w.ball(x, y, z, q, t, q, leg);
    for (const [a, b] of [[-1, -0.3], [1, -0.3], [-0.45, -0.9], [0.45, -0.9]] as const) w.ball(x + a * r * 0.52, 0.018, z + b * r * 0.52, 0.045, 0.02, 0.04, leg);
  };
  const bent = hex("#6a3a22");
  roundTable(w, TABLE.x, TABLE.z, 0.44, 0.72, top, leg);
  dressed(TABLE.x, TABLE.z, 0.44, 51); dressed(1.35, 3.3, 0.42, 52); dressed(-1.5, 2.65, 0.44, 53);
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
  // what the other tables were having, and what she has brought
  const cake = new Px(36, 22).ellipse(18, 18, 17, 3.6, hex("#ffffff")).ellipse(18, 17.4, 14, 2.4, hex("#dce8f0")).poly([[8, 16], [24, 16], [24, 7], [8, 4]], hex("#fff0d8")).poly([[8, 11], [24, 12.4], [24, 10.6], [8, 9]], hex("#f07a7a")).poly([[8, 4], [24, 7], [24, 5], [8, 2]], hex("#ffffff")).ellipse(12, 1.8, 2.6, 2.4, hex("#e8303c")).line(29, 16, 34, 12, hex("#c8d0d8"));
  const flan = new Px(28, 20).ellipse(14, 17, 13, 2.8, hex("#ffffff")).poly([[7, 15], [21, 15], [19, 6], [9, 6]], (x) => mul(hex("#ffd870"), x < 11 ? 1.1 : x > 18 ? 0.8 : 1)).ellipse(14, 6, 5.4, 1.8, hex("#8a3a18")).ellipse(14, 4, 2.2, 2, hex("#e8303c"));
  const soda = new Px(16, 40).poly([[2, 8], [14, 8], [12, 36], [4, 36]], (x, y) => mul(y < 14 ? hex("#c8f4c0") : hex("#5ad08a"), x < 5 ? 1.25 : x > 10 ? 0.8 : 1)).ellipse(8, 7, 5.4, 4.4, hex("#fffaf0")).ellipse(12, 3, 2.2, 2.2, hex("#e8303c")).line(5, 8, 1, 0, hex("#ff7a7a"), 2).rect(3, 36, 10, 3, hex("#d8f0e8"));
  const paper = new Px(52, 20).poly([[2, 6], [30, 2], [50, 14], [18, 19]], hex("#f0ece0")).poly([[2, 6], [30, 2], [36, 5.6], [7, 10]], hex("#d8d2c4"));
  for (let k = 0; k < 6; k++) paper.line(14 + k * 5, 12 + k * 0.4, 20 + k * 5, 15 + k * 0.4, hex("#8a8a94"));
  const menu = (s: string, c: string) => { const q = new Px(20, 36).rect(0, 0, 20, 34, (x, y) => mul(hex(c), 1.06 - y * 0.006 - (x > 16 ? 0.12 : 0))).frame(0, 0, 20, 34, hex("#5a3020")).rect(0, 0, 20, 1, hex("#a8683c")).frame(2, 2, 16, 30, mix(hex(c), hex("#fff4d8"), 0.4)); return text(q, "s8", s, 6, [...s].length > 2 ? 4 : 8, hex("#fff4d8"), { vertical: true, gap: 1 }).rect(2, 34, 16, 2, hex("#5a3020")); };
  // small things that belong on every table: sugar, a spoon, a folded napkin, the bill under its clip
  const sugar = new Px(14, 17).rect(2, 6, 10, 10, (x, y) => (y < 9 ? hex("#dceaf0") : mul(hex("#fbf6ea"), hash2(x, y, 4) > 0.6 ? 0.86 : 1))).rect(2, 6, 1, 10, hex("#ffffff")).rect(11, 6, 1, 10, hex("#a8c0cc")).rect(1, 3, 12, 3, hex("#c8ccd4")).rect(1, 3, 12, 1, hex("#ffffff")).rect(6, 1, 3, 2, hex("#a8acb8")).rect(2, 16, 10, 1, hex("#9ab0bc"));
  const napkin = new Px(18, 11).poly([[2, 10], [9, 0], [16, 10]], (x) => mul(hex("#fdf6ea"), x > 9 ? 0.84 : 1)).line(9, 1, 7, 10, hex("#e0d4c0")).rect(0, 10, 18, 1, hex("#d8ccb8"));
  const bill = new Px(16, 7).poly([[2, 1], [14, 0], [16, 6], [3, 7]], hex("#fffdf4")).line(5, 2, 12, 2, hex("#9a94a4")).line(5, 4, 10, 4, hex("#9a94a4")).rect(1, 0, 4, 2, hex("#8a8f9a"));
  on(cake, 1.18, 3.12); on(cup(hex("#fffaf0"), hex("#d8605a"), 5), 1.56, 3.12); on(menu("お菓子", "#a8484a"), 1.6, 3.42); on(soda, 1.08, 3.4);
  on(flan, -1.26, 2.5); on(cup(hex("#e8f0f4"), hex("#5a8a6a"), 7), -1.62, 2.42); on(paper, -1.66, 2.82); on(menu("本日", "#3f6a5c"), -1.24, 2.8);
  on(P.bookPile(3, 31, 26), TABLE.x - 0.33, TABLE.z + 0.12);
  on(sugar, 1.4, 3.06); on(napkin, -1.44, 2.38); on(bill, 1.5, 2.98); on(sugar, -1.42, 2.92); on(napkin, TABLE.x + 0.08, TABLE.z + 0.2); on(bill, -1.08, 2.44);
  // her bag by the chair, a ball of wool the cat has brought in
  const tote = new Px(34, 44).poly([[2, 16], [32, 16], [30, 43], [4, 43]], (x) => mul(hex("#e8dcc0"), x < 6 ? 1.1 : x > 26 ? 0.8 : 1)).path([[9, 17], [11, 3], [22, 3], [24, 17]], hex("#c8b48a"), 2).ellipse(17, 29, 6, 5.4, hex("#e8503c")).poly([[13, 25], [21, 25], [17, 22]], hex("#4f9a44")).poly([[24, 16], [25, 8], [30, 9], [30, 16]], hex("#4a86a8"));
  { const [a, b] = at(TABLE.x + 1.18, 0, TABLE.z); w.paste(tote, Math.round(a) - 17, Math.round(b) - 44, TABLE.z, {}, { noOutline: true }); }
  const wool = new Px(24, 20).ellipse(11, 11, 8.6, 8.6, (x, y) => mul(hex("#f08aa0"), (x + y * 2) % 5 < 1 || (x * 2 - y + 60) % 7 < 1 ? 0.72 : 1.05)).path([[18, 16], [22, 18], [23, 14]] as Pt[], hex("#f08aa0"), 1);
  { const [a, b] = at(-1.0, 0, 3.5); w.paste(wool, Math.round(a), Math.round(b) - 20, 3.5, {}, { noOutline: true }); }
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
  const wall = new S.Wall(p), homes: Home[] = [];
  for (let x = -14, i = 0; x < w; i++) {
    const bw = r.int(74, 108);
    const bh = r.int(92, 122);
    const y = 216 - bh;
    const c = walls[i % walls.length];
    wall.add(S.plaster(bw, bh, c, 30 + i, { stain: 0.35 }), x, y, { shadow: 0 });
    wall.add(new Px(bw + 8, 22).blit(rooftiles(bw + 8, 22, r.pick(roofs), i, 6, 4), 0, 0), x - 4, y - 18, { shadow: 3 });
    const stack = r.chance(0.6);
    if (stack) wall.rect(x + 12, y - 32, 10, 16, (a, b) => mul(hex("#c89a80"), (b % 4 === 3 || (a + ((b >> 2) % 2) * 3) % 6 === 0 ? 0.84 : 1.02) * (a > x + 19 ? 0.86 : 1))).rect(x + 11, y - 34, 12, 3, hex("#a87860")).rect(x + 11, y - 34, 12, 1, hex("#d0a488")).rect(x + 14, y - 37, 2, 3, hex("#a86a50")).rect(x + 18, y - 37, 2, 3, hex("#a86a50"));
    const shut = r.pick(ramp("#4a8a7a", "#5a86b0", "#8a5a48", "#5a7a4a"));
    for (let j = 0; j < Math.floor((bh - 44) / 34); j++) for (let a = 10; a < bw - 20; a += 32) {
      wall.rect(x + a - 5, y + 10 + j * 34, 26, 22, mul(c, 0.86)).rect(x + a - 5, y + 10 + j * 34, 6, 21, (_, b) => mul(shut, b % 3 ? 1 : 0.76)).rect(x + a + 15, y + 10 + j * 34, 6, 21, (_, b) => mul(shut, b % 3 ? 1 : 0.76)).rect(x + a + 1, y + 10 + j * 34, 14, 21, hex("#fffaf0")).rect(x + a + 2, y + 11 + j * 34, 12, 19, (q, b) => ((q + b) % 13 < 4 ? hex("#c8ecfa") : hex("#6a9ac0"))).rect(x + a + 7, y + 11 + j * 34, 1, 19, hex("#fffaf0"));
      if (r.chance(0.5)) for (let k = 0; k < 14; k++) wall.rect(x + a - 2 + r.int(0, 20), y + 29 + j * 34 + r.int(0, 4), 2, 2, r.pick(ramp("#e8505a", "#ff9ab0", "#4a9a4a", "#5aac4a")));
    }
    // shop on the ground floor under a striped awning
    wall.rect(x + 5, 190, bw - 10, 26, mul(shut, 0.8)).rect(x + 9, 196, bw - 18, 20, (q, b) => ((q + b) % 17 < 5 ? hex("#fff0c0") : hex("#8a6a50")));
    wall.add(S.awning(bw - 6, 12, r.pick(ramp("#e8605a", "#5aa08a", "#5a86c0", "#e8a84a")), hex("#fff8ea"), 6), x + 3, 180);
    homes.push({ x, y, w: bw, h: bh, c, shut });
    x += bw;
  }
  const own = rng(1414);
  homes.forEach((h, i) => lookAfter(wall, h, i, own));
  // street trees and the pavement
  const out = wall.img;
  out.rect(0, 214, w, 32, (x, y) => mul(y < 222 ? hex("#e4d8c4") : hex("#a8a4a0"), (y === 221 ? 0.8 : 1) * (0.92 + hash2(x >> 2, y, 3) * 0.12)));
  // slabs, a kerb, cobbles between the rails, a drain
  for (let x = 0; x < w; x += 19) out.rect(x, 214, 1, 7, hex("#c0b4a2")).rect(x + 1, 214, 1, 7, hex("#f2e8d6"));
  out.rect(0, 217, w, 1, (x) => (x % 38 < 19 ? hex("#cbbfac") : null)).rect(0, 220, w, 1, hex("#f4ecdc")).rect(0, 222, w, 1, hex("#8a8688"));
  for (let y = 223; y < 246; y++) for (let x = 0; x < w; x++) { const row = Math.floor((y - 223) / 4), u = (x + row * 4) % 9; if ((y - 223) % 4 === 3 || u === 8) out.set(x, y, mul(out.get(x, y), 0.9)); else if ((y - 223) % 4 === 0 && hash2(Math.floor((x + row * 4) / 9), row, 9) > 0.6) out.set(x, y, mul(out.get(x, y), 1.07)); }
  out.rect(360, 223, 14, 3, (x) => (x % 2 ? hex("#4a4850") : hex("#7a7880")));
  for (const y of [230, 238]) out.rect(0, y, w, 1, hex("#6a6a72")).rect(0, y - 1, w, 1, hex("#d8dce0"));
  for (const x of [70, 214, 452, 596]) {
    out.ellipse(x + 6, 217.5, 26, 2.6, (a, b) => (b > 213 && hash2(a, b, 12) > 0.24 ? mul(out.get(a, b), 0.8) : null));
    out.rect(x - 2, 150, 4, 68, (a, b) => mul(hex("#7a5a44"), (a === x - 2 ? 1.3 : a === x + 1 ? 0.72 : 1) * (hash2(a, b >> 2, 13) > 0.7 ? 0.82 : 1))).rect(x - 3, 215, 6, 3, hex("#6a4c3a")).line(x + 1, 166, x + 6, 160, hex("#6a4c3a")).line(x - 2, 172, x - 7, 165, hex("#8a6850")).rect(x - 8, 218, 17, 2, (a) => (a % 3 ? hex("#6a6870") : hex("#a09aa0")));
    for (let k = 0; k < 420; k++) { const a = r() * 6.28; const d = Math.sqrt(r()); const lx = x + Math.cos(a) * d * 34; const ly = 128 + Math.sin(a) * d * 30; out.ellipse(lx, ly, 3, 2.2, ramp("#2f7a40", "#4a9a48", "#70b850", "#a4d860")[clamp(Math.floor(1.8 - Math.sin(a) * d * 1.4 - Math.cos(a) * d * 0.8 + r()), 0, 3)]); }
  }
  // leaves that have fallen, a sparrow, a light in the crown
  const wind = rng(1415);
  for (let k = 0; k < 90; k++) { const x = wind.pick([70, 214, 452, 596]) + wind.range(-46, 46); out.rect(x, wind.int(214, 221), 2, 1, wind.pick(ramp("#5aa04a", "#8ac058", "#3f8a44", "#c8c85a"))); }
  for (const x of [70, 214, 452, 596]) for (let k = 0; k < 60; k++) { const a = wind() * 6.28, d = Math.sqrt(wind()); out.rect(x + Math.cos(a) * d * 32 - 4, 122 + Math.sin(a) * d * 26, 2, 1, wind.chance(0.6) ? hex("#cdf08a") : hex("#2a6a38")); }
  for (const x of [196, 382, 392]) out.rect(x, 212, 4, 3, hex("#8a6a50")).rect(x + 3, 211, 2, 2, hex("#6a4c38")).rect(x + 1, 214, 2, 1, hex("#e8dcc8")).set(x - 1, 213, hex("#5a4030"));
  // street furniture and what the shops have put outside
  out.blit(P.pennants(250, 12, 1), 88, 128).blit(P.pennants(240, 13, 3), 330, 126);
  for (const x of [148, 330, 520]) out.rect(x - 2, 214, 6, 4, hex("#2f4a4a")).rect(x - 1, 196, 4, 2, hex("#5a8080")).rect(x + 2, 164, 9, 1, hex("#3a5a5a")).rect(x + 4, 165, 7, 13, (a, b) => (b > 175 && (a - x) % 2 ? null : mul(hex(x === 330 ? "#e8605a" : "#4a8ab0"), a === x + 4 ? 1.2 : 1))).rect(x + 6, 169, 3, 3, hex("#fff4dc"));
  for (const x of [148, 330, 520]) out.rect(x, 158, 2, 60, (a) => (a === x ? hex("#4f7676") : hex("#2f4a4a"))).rect(x - 5, 156, 12, 2, hex("#3a5a5a")).poly([[x - 3, 156], [x + 5, 156], [x + 4, 147], [x - 2, 147]], hex("#ffeec0")).rect(x - 3, 145, 8, 2, hex("#3a5a5a"));
  out.blit(K.bicycle(hex("#d8504a"), { basket: true }), 264, 192).blit(K.postbox(), 396, 188).blit(K.menuBoard("本", 4), 180, 188).blit(K.menuBoard("花", 9), 566, 188);
  for (const [x, seed] of [[108, 3], [124, 6], [300, 8], [486, 5], [500, 12], [540, 14]] as const) out.blit(potted(seed, hex("#c2663c"), 14, 18, r.pick(ramp("#ff8ab0", "#ffd84a", "#ffffff"))), x, 201);
  for (const x of [236, 430]) { out.rect(x + 14, 178, 1, 40, hex("#fffaf0")).poly([[x, 186], [x + 29, 186], [x + 15, 174]], (a) => (Math.floor((a - x) / 6) % 2 ? hex("#fffaf0") : hex("#e8605a"))).rect(x + 6, 206, 17, 2, hex("#fffaf0")); }
  // the air between us and the houses is full of light
  return out.map((c) => mix(c, hex("#fff6e0"), 0.13));
}

type Home = { x: number; y: number; w: number; h: number; c: RGB; shut: RGB };
/** What each shop sells, and its name. */
const TRADES = ["本屋", "花屋", "パン", "時計", "くすり", "文具", "帽子", "お茶"];

/** A house of the street from near: worn corners, a gutter, curtains, the board of the shop and what is in its window. */
function lookAfter(wall: S.Wall, { x, y, w, h, c, shut }: Home, i: number, r: Rng) {
  const p = wall.img, foot = 216, near = (a: number, b: number) => { const q = p.get(a, b); return Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) < 90; };
  // the shadow of the roof, a gutter with its pipe, ridge tiles, a little moss
  p.rect(x, y + 4, w, 4, (a, b) => mul(p.get(a, b), b < y + 6 ? 0.8 : 0.9)).rect(x - 4, y + 3, w + 8, 2, (_, b) => (b === y + 3 ? hex("#a8a4a4") : hex("#6f6c72")));
  p.rect(x + w - 3, y + 5, 2, foot - y - 26, (a) => mul(c, a === x + w - 3 ? 0.9 : 0.62)); for (let b = y + 20; b < foot - 30; b += 26) p.rect(x + w - 4, b, 4, 1, mul(c, 0.5));
  p.rect(x - 4, y - 19, w + 8, 2, (a, b) => mul(p.get(a, y - 15), b === y - 19 ? 1.3 : a % 7 === 0 ? 0.6 : 0.9));
  for (let k = 0; k < 16; k++) { const a = r.int(x - 2, x + w), b = r.int(y - 14, y + 2); p.rect(a, b, r.int(2, 4), 1, hex("#8aa86a")); }
  if (i % 3 === 1) for (const a of [x + w - 26, x + w - 20]) p.rect(a, y - 22, 4, 3, hex("#7a7a88")).rect(a + 3, y - 24, 2, 3, hex("#5a5a6a")).set(a - 1, y - 21, hex("#5a5a6a"));
  // corner stones, a moulding between the floors, cracks, and brick where the plaster has come off
  for (let b = y + 8, k = 0; b < foot - 26; b += 7, k++) for (const [a, n] of [[x, k % 2 ? 4 : 3], [x + w - 7, k % 2 ? 4 : 3]] as const) p.rect(a, b, n, 6, (e, d) => (near(e, d) ? mul(p.get(e, d), d === b ? 1.13 : 1.05) : null));
  if (h > 112) p.rect(x, y + 38, w, 3, (a, b) => (near(a, b) ? mul(c, b === y + 38 ? 1.15 : b === y + 39 ? 1 : 0.74) : null));
  for (let k = 0; k < 3; k++) crack(p, r, x + r.int(8, w - 8), y + r.int(10, h - 60), r.int(10, 22), r.range(0.8, 2.4), mul(c, 0.66), mul(c, 1.14), { where: near, k: 0.7 });
  { const cx = x + r.int(14, w - 14), cy = 166, rx = r.int(5, 9); p.ellipse(cx, cy, rx, 4, (a, b) => (near(a, b) && Math.hypot((a - cx) / rx, (b - cy) / 4) + (vnoise(a / 2, b / 2, i) - 0.5) * 0.7 < 0.8 ? ((b % 3 === 0 || (a + (b % 6 < 3 ? 0 : 3)) % 6 === 0) ? hex("#e0b89a") : hex("#c88468")) : null)); }
  // windows: curtains drawn aside, a sill with its shadow, someone's plant or cat
  for (let j = 0; j < Math.floor((h - 44) / 34); j++) for (let a = 10; a < w - 20; a += 32) {
    const wx = x + a + 2, wy = y + 11 + j * 34, k = r.int(0, 5), veil = r.pick(ramp("#fff4e4", "#ffe4dc", "#e8f0f8", "#fff0c8"));
    if (k < 4) for (let b = 0; b < 19; b++) { const n = b < 11 ? 4 - Math.floor(b / 4) : 2; p.rect(wx, wy + b, n, 1, mul(veil, b % 5 === 4 ? 0.86 : 1)).rect(wx + 12 - n, wy + b, n, 1, mul(veil, b % 5 === 4 ? 0.8 : 0.93)); }
    else p.rect(wx, wy, 12, 9, (_, b) => mul(veil, (b - wy) % 3 === 2 ? 0.76 : 0.96));
    if (k === 1) p.rect(wx + 3, wy + 14, 5, 5, hex("#4a3a40")).rect(wx + 3, wy + 12, 1, 2, hex("#4a3a40")).rect(wx + 6, wy + 12, 1, 2, hex("#4a3a40"));
    if (k === 2) p.rect(wx + 3, wy + 15, 4, 4, hex("#c87a50")).ellipse(wx + 5, wy + 13, 3, 2.4, hex("#5a9a4a"));
    p.rect(wx + 5, wy, 1, 19, hex("#fffaf0")).rect(wx - 3, wy + 20, 18, 2, hex("#f4ead6")).rect(wx - 2, wy + 22, 17, 1, (d, b) => (near(d, b) ? mul(c, 0.7) : null));
    for (const s of [x + a - 5, x + a + 20]) p.rect(s, wy - 1, 1, 21, (d, b) => mul(p.get(d, b), 0.8));
    p.rect(x + a - 4, wy - 4, 24, 2, (d, b) => (near(d, b) ? mul(c, b === wy - 4 ? 1.18 : 0.8) : null));
  }
  // the board over the awning with its two lamps
  const bx = x + 13, bw = w - 26, name = TRADES[i % TRADES.length], dark = mul(shut, 0.62);
  p.rect(bx + 1, 168, bw, 12, (a, b) => mul(p.get(a, b), 0.74)).rect(bx, 167, bw, 12, (a, b) => mul(dark, b === 167 ? 1.7 : b === 178 ? 0.7 : 0.96 + hash2(a >> 2, b, 5) * 0.1)).frame(bx + 1, 168, bw - 2, 10, mix(dark, hex("#ffe0a0"), 0.5));
  text(p, "s8", name, bx + (bw >> 1), 167, hex("#fff4d8"), { align: "center", gap: 3 });
  for (const a of [bx + 6, bx + bw - 9]) p.rect(a + 1, 163, 1, 3, hex("#4a4650")).rect(a, 165, 4, 2, hex("#4a4650")).rect(a, 167, 4, 1, hex("#fff0b8"));
  // the shop window, a door beside it with its handle and a card
  const sx = x + 9, sw = w - 34;
  p.blit(shopWindow(i % TRADES.length, sw, 20, i), sx, 196).rect(sx - 1, 195, sw + 2, 1, mul(shut, 1.1)).rect(sx + sw, 192, 2, 24, mul(shut, 0.6));
  const dx = sx + sw + 2;
  p.rect(dx, 193, 14, 23, (a, b) => mul(shut, a === dx || b === 193 ? 0.66 : a === dx + 13 ? 0.5 : 0.92)).rect(dx + 3, 196, 8, 11, (a, b) => ((a + b) % 9 < 3 ? hex("#d8f0f4") : hex("#7aa4b4"))).rect(dx + 11, 207, 1, 3, hex("#f0d080")).rect(dx + 3, 209, 8, 5, mul(shut, 0.74)).rect(dx + 5, 200, 4, 3, hex("#fffaf0")).set(dx + 6, 201, hex("#d8504a")).set(dx + 7, 201, hex("#d8504a"));
  p.rect(x + 1, 213, w - 2, 3, (a, b) => (b === 213 ? mul(p.get(a, b), 1.1) : mul(p.get(a, b), 0.8)));
}

/** Behind the glass: books, flowers, loaves, clocks, bottles, pencils, hats or tins, and the sky on the pane. */
function shopWindow(kind: number, w: number, h: number, seed: number): Px {
  const r = rng(900 + seed * 7), p = new Px(w, h).rect(0, 0, w, h, (_, y) => mul(hex("#8a6a50"), 0.62 + (y / h) * 0.34)), wood = hex("#c89a68");
  const row = (y: number) => p.rect(0, y, w, 1, mul(wood, 1.15)).rect(0, y + 1, w, 1, mul(wood, 0.6));
  if (kind === 0 || kind === 7) row(8);
  if (kind === 0) for (const y of [8, 19]) for (let x = 1; x < w - 2; ) { const n = r.int(2, 3), t = r.int(5, 7); p.rect(x, y - t, n, t, r.pick(ramp("#d8584a", "#4a86b8", "#f0c050", "#5a9a6a", "#8a5a9a", "#f4ead8"))); x += n + (r.chance(0.12) ? 2 : 0); }
  else if (kind === 1) for (let x = 2; x < w - 7; x += 9) { const c = r.pick(ramp("#ff7a9a", "#ffd84a", "#ffffff", "#c89af0", "#ff9a5a")); p.rect(x + 1, 13, 6, 7, (a) => mul(hex("#a8b4bc"), a < x + 3 ? 1.2 : 0.86)); for (let k = 0; k < 15; k++) { const a = x + r.int(-1, 8), b = r.int(3, 13); p.set(a, b, k % 3 ? c : hex("#5aa04a")).set(a + 1, b, k % 3 ? mul(c, 0.86) : hex("#3f8a44")); } }
  else if (kind === 2) { row(9); for (const y of [9, 19]) for (let x = 2; x < w - 8; x += 9) { const long = r.chance(0.3); p.ellipse(x + 3.5, y - 2, long ? 4.4 : 3.6, long ? 1.8 : 2.8, (a, b) => mul(hex("#e0a050"), b < y - 3 ? 1.16 : 0.86)).set(x + 2, y - 3, hex("#f8dca0")).set(x + 4, y - 3, hex("#f8dca0")); } }
  else if (kind === 3) for (let x = 5; x < w - 5; x += 11) { const y = 6 + (x % 3) * 3, q = 4 + (x % 2); p.ellipse(x, y, q + 0.8, q + 0.8, r.pick(ramp("#c8963a", "#5a3a28", "#d8584a"))).ellipse(x, y, q - 0.6, q - 0.6, hex("#fffaf0")).line(x, y, x, y - 3, hex("#3a3440")).line(x, y, x + 2, y + 1, hex("#3a3440")); }
  else if (kind === 4) { row(9); for (const y of [9, 19]) for (let x = 2; x < w - 5; x += 6) { const c = r.pick(ramp("#5ab08a", "#8a5a3a", "#6a9ad0", "#f0e8d8")); p.rect(x, y - 5, 4, 5, (a) => mul(c, a === x ? 1.3 : 0.92)).rect(x + 1, y - 7, 2, 2, hex("#e8dcc0")).rect(x, y - 3, 4, 2, hex("#fffaf0")); } p.rect((w >> 1) - 1, 1, 3, 7, hex("#4ac08a")).rect((w >> 1) - 3, 3, 7, 3, hex("#4ac08a")); }
  else if (kind === 5) { row(10); for (let x = 2; x < w - 8; x += 8) { p.rect(x, 5, 6, 5, (a) => mul(hex("#8ab0c8"), a === x ? 1.2 : 0.9)); for (let k = 0; k < 4; k++) p.rect(x + 1 + k, 1 + (k % 2), 1, 4, r.pick(ramp("#e8504a", "#f0c040", "#4a90d0", "#5aa85a"))); p.rect(x, 14, 6, 5, r.pick(ramp("#f4d0d8", "#d0e4f4", "#f8ecc0"))).rect(x + 1, 16, 4, 1, hex("#8a8a9a")); } }
  else if (kind === 6) for (let x = 6; x < w - 5; x += 13) { const c = r.pick(ramp("#5a4a6a", "#c8a06a", "#a8484a", "#f0e4c8")), y = 7 + (x % 2) * 3; p.rect(x, y, 1, 19 - y, hex("#5a4030")).ellipse(x + 0.5, y, 6, 1.6, mul(c, 0.86)).round(x - 3, y - 5, 7, 5, 2, c).rect(x - 3, y - 2, 7, 1, mul(c, 0.5)); }
  else for (const y of [8, 19]) for (let x = 2; x < w - 7; x += 8) { const c = r.pick(ramp("#c8504a", "#3f7a5a", "#d8a84a", "#4a6a9a")); if (r.chance(0.3)) p.ellipse(x + 3, y - 2, 3, 2.4, c).rect(x + 6, y - 3, 2, 1, c).rect(x + 2, y - 5, 2, 1, mul(c, 1.3)); else p.rect(x, y - 6, 6, 6, (a) => mul(c, a === x ? 1.3 : 0.94)).rect(x, y - 4, 6, 2, hex("#f8ecd0")); }
  // the glass: a mullion, two bands of sky, a line of light below
  p.map((c, x, y) => { const u = (x + y * 1.1) % 44; return u > 8 && u < 15 ? mix(c, hex("#fff8e0"), 0.42) : u > 17 && u < 19 ? mix(c, hex("#fff8e0"), 0.3) : c; });
  return p.rect(w >> 1, 0, 1, h, hex("#5a4438")).rect(0, 0, w, 1, hex("#4a382e")).rect(0, h - 1, w, 1, hex("#d8c4a4"));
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
  // rivets, a name along its side, lamps, handles, rods below and the arm that takes the current
  for (let x = 28; x < w - 26; x += 6) p.set(x, 46, hex("#a8562e")).set(x, 66, hex("#a8743a"));
  text(p, "s8", "まちかど", 95, 52, hex("#8a4a26"), { align: "center", gap: 6 }).rect(30, 63, w - 60, 1, hex("#fff0c8"));
  for (const x of [2, w - 5]) p.rect(x, 50, 3, 4, hex("#fff8d8")).rect(x, 54, 3, 1, hex("#8a5a30"));
  for (const x of [13, w - 15]) p.rect(x, 52, 1, 8, hex("#fff0c8"));
  p.path([[78, 4], [86, 0], [104, 0], [112, 4]], hex("#5a5862")).rect(0, 14, w, 1, hex("#fffaf0")).rect(8, 71, w - 16, 1, hex("#8a6a3a")).rect(66, 74, 56, 3, hex("#6a6470"));
  for (let k = 0; k < 6; k++) p.rect(29 + k * 23, 21, 17, 2, hex("#5a86a0")).rect(28 + k * 23, 40, 19, 1, hex("#ffe0a8"));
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
  // single florets: a light lip over a dark throat, thinner towards the tip, and the leaves they hang from
  const q = rng(seed + 400);
  for (let k = 0; k < len * 1.3; k++) { const v = q() ** 0.8, wd = (1 - v) * (4 + open * 2.4) + 0.6, x = Math.round(17 + q.range(-wd, wd)), y = Math.round(v * len); if (p.alpha(x, y)) p.set(x, y, mix(tones[tones.length - 1], hex("#ffffff"), 0.4)).set(x + 1, y, tones[tones.length - 1]).set(x, y + 1, mul(tones[0], 0.86)); }
  for (const [x, y, s] of [[11, 2, -1], [22, 3, 1], [14, 5, -1]] as const) p.ellipse(x, y, 4, 1.6, (a) => mul(hex("#6aa850"), (a - x) * s > 0 ? 1.14 : 0.84)).set(x + s * 4, y + 1, hex("#4a8a3e"));
  return p;
}

/** Figures cut out of amber glass: pale above, deep orange below, a light edge, lead around them. */
const amber: NumeralStyle = {
  w: 17, h: 26, t: 6, round: 5, pad: 2, colon: 6,
  paint: (x, y, { d, side }) => {
    const c = y < 10 ? mix(hex("#fffbe4"), hex("#ffe79a"), y / 10) : mix(hex("#ffe08a"), hex("#f59a3a"), (y - 10) / 16), streak = 0.95 + fbm(x / 2.4 + y / 4, y / 9, 2, 66) * 0.12;
    return mul(d > 0.7 ? (side < 0 ? mix(c, hex("#ffffff"), 0.5) : mul(c, 0.84)) : c, streak);
  },
  finish: (p) => p.outline(hex("#140f10"), true),
};

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("anime/cafe", W, H);
  addBaked(art, await bake(room(), ["main"], q, { exposure: 0.92, outline: 0.42, glow: 0.25 }));
  art.add("town", town(), { x: 70, y: 86, trim: false }).add("tram", tram(), { trim: false });
  const book = (p: Px, f: number) => { const k = LIGHT.k; const x = (74 - 35) * k; const y = (104 - 38) * k; return p.poly([[x - 9, y - 9 + f], [x, y - 6], [x + 1, y + 8], [x - 8, y + 6 + f]], hex("#fff8ea")).poly([[x, y - 6], [x + 9, y - 10], [x + 10, y + 5], [x + 1, y + 8]], hex("#d8505a")).line(x, y - 6, x + 1, y + 8, hex("#a83a48")); };
  art.frames("read", [0, 1, 2, 3].map((f) => book(pupilSide(HER, "up", f === 3 ? 3 : f % 2, LIGHT), f === 2 ? 1 : 0)));
  art.frames("sip", [0, 1].map((f) => pupilSide(HER, "rest", f, LIGHT)));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => furred(sittingCat(hex("#f0e8e0"), hex("#ffffff"), f), { coat: "patches", mark: hex("#d8843c") }).map((c) => mul(c, 0.9))));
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

  // people of the quarter on their way
  const looks: Look[] = [{ coat: hex("#fff0d8"), trousers: hex("#5a7a9a"), umbrella: hex("#ffd884"), skirt: true, bag: hex("#c9985a") }, { coat: hex("#5a8a7a"), trousers: hex("#c8a87a"), umbrella: hex("#f4f0e4") }];
  looks.forEach((l, i) => art.frames(`walker${i}_`, Array.from({ length: 8 }, (_, f) => walker(l, f).map((c) => mix(c, hex("#fff6e0"), 0.13)))));
  // a steaming cup of yellow glass
  const lead = hex("#140f10");
  addNumerals(art, amber, smallWord((p) => text(p, "s12", "min", 0, 0, (_, y) => (y < 6 ? hex("#fff0b8") : hex("#ffc868")), { gap: 1, bold: true }), 40, 14));
  // light that comes through them, and through each piece of the rim when its turn comes
  const shine = new Px(150, 64);
  shine.each((x, y) => { const d = Math.hypot((x - 74.5) / 75, (y - 31.5) / 32), k = clamp(1 - d) ** 1.4; if (k * 1.5 > bayer4(x, y)) shine.set(x, y, [70 * k + 8, 48 * k + 5, 14 * k + 2]); });
  art.add("shine", shine, { trim: false });
  { const m = WINDOWS[0], wall = windowWall(), y0 = Math.round(HZ - (TOP - EYE) * 92);
    for (let k = 0; k < RIM.count; k++) {
      const q = new Px(m.r * 2, m.mid - m.top);
      q.each((x, y) => { const X = x + m.x - m.r, Y = y + m.top; if (Y > m.mid - 3 || !inside(m, X, Y, 5) || inside(m, X, Y, 13) || rimPiece(X, Y) !== RIM.first + k) return; const c = wall.get(X + 50, Y - y0); if (Math.max(...c) > 90) q.set(x, y, mix(mul(c, 0.62), hex("#fff0c0"), 0.16)); });
      art.add(`rim${k}`, q, { x: m.x - m.r, y: m.top });
    }
  }
  const cup = new Px(96, 58);
  const pane = (x: number, y: number) => mix(y < 30 ? hex("#fff3c0") : y < 40 ? hex("#ffdc80") : hex("#f4ab48"), hex("#ffffff"), hash2(x >> 2, y >> 2, 4) * 0.3);
  cup.ellipse(48, 52, 40, 5, lead).ellipse(48, 51.5, 38, 3.4, hex("#e8f4e8"));
  cup.ellipse(74, 35, 11, 9, lead).ellipse(74, 35, 8.5, 6.8, pane).ellipse(74, 35, 5.4, 4, lead);
  cup.poly([[20, 23], [74, 23], [72, 37], [62, 49], [32, 49], [22, 37]], lead).poly([[22, 25], [72, 25], [70, 36], [61, 47], [33, 47], [24, 36]], pane);
  cup.rect(46, 25, 1, 22, lead).rect(23, 34, 48, 1, lead).ellipse(47, 25, 25, 3.4, lead).ellipse(47, 25, 23, 2, hex("#8a4a2a"));
  for (const [sx, s] of [[34, 0], [47, 1.4], [60, 2.8]] as const) for (let y = 1; y < 19; y++) { const x = Math.round(sx + Math.sin(y / 3.4 + s) * 3); cup.rect(x - 1, y, 4, 1, lead).rect(x, y, 2, 1, hex("#e4f6ff")); }
  art.add("cup", cup, { trim: false });
  // the same cup, small, over the time
  const mini = new Px(50, 30);
  mini.ellipse(23, 26.5, 21, 3.4, lead).ellipse(23, 26, 19, 2, hex("#e8f4e8")).ellipse(38, 17, 7, 6, lead).ellipse(38, 17, 5, 4, pane).ellipse(38, 17, 2.8, 2, lead);
  mini.poly([[8, 10], [38, 10], [36, 18], [30, 25], [16, 25], [10, 18]], lead).poly([[10, 12], [36, 12], [35, 17], [29, 23.4], [17, 23.4], [11, 17]], (x, y) => pane(x, y + 18)).rect(22, 12, 1, 11, lead).ellipse(23, 11, 14, 2.4, lead).ellipse(23, 11, 12.4, 1.3, hex("#8a4a2a"));
  for (const [sx, s] of [[16, 0], [23, 1.4], [30, 2.8]] as const) for (let y = 0; y < 8; y++) { const x = Math.round(sx + Math.sin(y / 2.4 + s) * 1.6); mini.rect(x - 1, y, 3, 1, lead).rect(x, y, 1, 1, hex("#e4f6ff")); }
  art.add("mini", mini, { trim: false });
  const mark = (jp: string, en: string, c: RGB) => { const p = new Px(120, 14); for (const [d, k] of [[1, hex("#0c1a22")], [0, c]] as const) { text(p, "s10", jp, 36 + d, 1 + d, k, { align: "center", gap: 3 }); text(p, "s10", en, 82 + d, 1 + d, k, { align: "center", gap: 2 }); } return p; };
  art.add("phaseFocus", mark("集中", "FOCUS", hex("#ffb08a")), { trim: false }).add("phaseShort", mark("休憩", "BREAK", hex("#a8f0c8")), { trim: false }).add("phaseLong", mark("休息", "REST", hex("#b8d8ff")), { trim: false });
  return art;
}
