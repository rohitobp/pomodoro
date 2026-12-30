/**
 * The mark of the site for the scenes: an hourglass with a tomato on top. Also the figures of their clocks.
 * src/engine/brand.ts puts the parts together and lets the sand run.
 */
import { GLASS, type GlassSize, TURNS, grains, heap } from "../../src/engine/brand";
import type { SceneArt } from "./atlas";
import { type RGB, bayer4, hex, mix, mul, ramp } from "./color";
import { bigText, text } from "./font";
import { type Fill, Px, glow } from "./px";

const INK = hex("#1a0d14");
/** The same tomato as in src/ui/Tomato.tsx, and a smaller one. */
const TOMATO = {
  16: ".......g........|.......gG.......|...gg..gg..gg...|....gggGggggG...|..rrrgGgggGrrr..|.rrhhrgrrgGrrrr.|.rhhrrrrrrrrrrr.|rrhrrrrrrrrrrrdr|rrrrrrrrrrrrrrdd|rrrrrrrrrrrrrrdd|rrrrrrrrrrrrrddd|rrrrrrrrrrrrrddd|.rrrrrrrrrrrddd.|.ddrrrrrrrddddd.|..dddddddddddd..|....dddddddd....",
  12: ".....gG.....|..gg.gg.gg..|...gggGgG...|.rrrgGgGrrr.|rrhhrgrGrrrr|rhhrrrrrrrrr|rrrrrrrrrrdr|rrrrrrrrrrdd|rrrrrrrrrddd|.rrrrrrrrdd.|.ddrrrrdddd.|...dddddd...",
} as const;
const COLORS: Record<string, RGB> = { r: hex("#e2432f"), h: hex("#ffb09a"), d: hex("#a82a24"), g: hex("#5fae4a"), G: hex("#38783a") };

export function tomato(size: 16 | 12): Px {
  const p = new Px(size + 2, size + 2);
  TOMATO[size].split("|").forEach((row, y) => [...row].forEach((ch, x) => { if (COLORS[ch]) p.set(x + 1, y + 1, COLORS[ch]); }));
  return p.outline(INK);
}

type Look = { wood: readonly RGB[]; metal: readonly RGB[] };
const LOOKS = {
  dark: { wood: ramp("#3a1f1c", "#6b3a2a", "#96583a", "#c4814e"), metal: ramp("#7a4a1e", "#c98f3a", "#ffdf8a") },
  light: { wood: ramp("#6b3a26", "#a8643a", "#d08f55", "#f2bf80"), metal: ramp("#8a5a26", "#dca548", "#fff0b0") },
  old: { wood: ramp("#1d1519", "#3a2a2a", "#5c4238", "#84624a"), metal: ramp("#3f2a1c", "#8a6236", "#d8ac62") },
} satisfies Record<string, Look>;

/** Frame and glass without sand; one pixel of room all around for the outline. */
function body(size: GlassSize, { wood, metal }: Look): Px {
  const g = GLASS[size], n = g.rows.length, H = g.cap * 2 + n * 2, p = new Px(g.w + 2, H + 2);
  const mid = 1 + g.w / 2;
  // turned posts
  const thick = size === "large" ? 2 : 1;
  for (const x of [1 + thick, 1 + g.w - thick * 2]) p.rect(x, 1 + g.cap, thick, n * 2, (px, y) => { const knot = Math.abs(y - 1 - g.cap - n) < 2 || (y - 1 - g.cap) % (n * 2 - 3) < 2; return knot ? metal[px === x ? 2 : 1] : wood[px === x ? 3 : 1]; });
  for (const [y, top] of [[1, true], [1 + g.cap + n * 2, false]] as const) {
    p.rect(1, y, g.w, g.cap, (x, j) => { const v = 1 - Math.abs((x - 1) / g.w - 0.34) * 1.7; const k = Math.max(0, Math.min(3, Math.round(1.2 + v * 1.8 - (j - y) * 0.6))); return wood[k]; });
    p.rect(2, y + (top ? g.cap - 1 : 0), g.w - 2, 1, (x) => metal[x - 2 < g.w * 0.45 ? 2 : x - 2 < g.w * 0.75 ? 1 : 0]);
  }
  // glass: a dark inside, so that the sand stands out, and a pale edge
  const wall = (w: number, y: number) => {
    p.rect(mid - w / 2, y, w, 1, (x) => mix(hex("#2b2740"), hex("#5a6288"), Math.max(0, 0.9 - (x - mid + w / 2) / w) * 0.55));
    p.set(mid - w / 2 - 1, y, hex("#d9efff")).set(mid + w / 2, y, hex("#8fa8cc"));
  };
  g.rows.forEach((w, i) => { wall(w, 1 + g.cap + i); wall(w, 1 + g.cap + n * 2 - 1 - i); });
  return p.outline(INK);
}

function shine(size: GlassSize): Px {
  const g = GLASS[size], n = g.rows.length, p = new Px(g.w + 2, g.cap * 2 + n * 2 + 2), mid = 1 + g.w / 2;
  g.rows.forEach((w, i) => {
    if (w < 7) return;
    const x = mid - w / 2 + 1;
    if (i > 0 && i < n * 0.55) p.set(x, 1 + g.cap + i, hex("#ffffff"));
    if (i > 2 && i < n * 0.5) p.set(x, 1 + g.cap + n * 2 - 1 - i, hex("#e8f6ff"));
  });
  p.set(mid + g.rows[1] / 2 - 2, 1 + g.cap + 1, hex("#ffffff"));
  return p;
}

/** The glass with all its sand at the foot, turned by a part of half a circle. */
function turned(size: GlassSize, look: Look, a: number): Px {
  const g = GLASS[size], n = g.rows.length, flat = body(size, look), S = Math.ceil(Math.hypot(flat.w, flat.h)) + 1, p = new Px(S, S);
  heap(g.rows, grains(size)).forEach((w, i) => flat.rect(1 + g.w / 2 - w / 2, 1 + g.cap + n * 2 - 1 - i, w, 1, (x) => { const u = (x - 1 - g.w / 2 + w / 2) / w; return COLORS[u < 0.24 && u > 0 ? "h" : u > 0.84 ? "d" : "r"]; }));
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return p.each((x, y) => {
    const [dx, dy] = [x + 0.5 - S / 2, y + 0.5 - S / 2];
    const [u, v] = [Math.floor(dx * c + dy * s + flat.w / 2), Math.floor(-dx * s + dy * c + flat.h / 2)];
    if (flat.alpha(u, v)) p.set(x, y, flat.get(u, v));
  });
}

/** Everything the hourglass needs. */
export function addHourglass(art: SceneArt, size: GlassSize, look: keyof typeof LOOKS) {
  const l = LOOKS[look];
  art.add("hg", body(size, l), { trim: false }).add("hgShine", shine(size), { trim: false });
  art.add("hgTomato", tomato(GLASS[size].tomato), { trim: false });
  art.add("hgGlow", glow(40, hex("#ff7a4a"), 0.5), { trim: false });
  art.frames("hgTurn", Array.from({ length: TURNS }, (_, i) => turned(size, l, (Math.PI * (i + 0.5)) / TURNS)));
}

type Figures = { prefix?: string; outline?: RGB; /** Twice as high. */ times?: 1 | 2; /** What each figure is painted on. */ card?: (figure: Px) => Px };
/** Figures of one width, so that the time never moves sideways, a colon and "min". */
export function addFigures(art: SceneArt, fill: Fill, o: Figures = {}) {
  const pre = o.prefix ?? "d";
  const pad = o.outline ? 1 : 0;
  const card = o.card ?? ((p: Px) => p);
  const all = Array.from({ length: 10 }, (_, i) => bigText("s12", String(i), fill, { times: o.times, pad, outline: o.outline }));
  const w = Math.max(...all.map((p) => p.w)), h = Math.max(...all.map((p) => p.h));
  all.forEach((p, i) => art.add(`${pre}${i}`, card(new Px(w, h).blit(p, Math.floor((w - p.w) / 2), h - p.h)), { trim: false }));
  const s = o.times === 2 ? 6 : 3;
  const dot = new Px(s + pad * 2, h);
  for (const y of [0.3, 0.68]) dot.rect(pad, Math.round(h * y) - (s >> 1), s, s, fill);
  art.add(`${pre}colon`, o.outline ? dot.outline(o.outline) : dot, { trim: false });
  addMin(art, fill, h, pre, o.outline);
}
function addMin(art: SceneArt, fill: Fill, h: number, pre: string, outline?: RGB) {
  const p = new Px(26, h);
  text(p, "s12", "min", 4, h - 13, fill, { gap: 1 });
  art.add(`${pre}min`, outline ? p.outline(outline) : p, { trim: false });
}

/** Figures with feet, as cut with a chisel: for the scenes with large pixels. */
const CUT = [
  ".#####.|##...##|##...##|##...##|##...##|##...##|##...##|##...##|##...##|##...##|.#####.",
  "..##...|.###...|####...|..##...|..##...|..##...|..##...|..##...|..##...|..##...|######.",
  ".#####.|##...##|#....##|.....##|....##.|...##..|..##...|.##....|##....#|##...##|#######",
  ".#####.|##...##|#....##|.....##|...###.|.....##|.....##|#....##|#....##|##...##|.#####.",
  "....##.|...###.|..####.|..#.##.|.##.##.|.#..##.|##..##.|##...##|....##.|....##.|...####",
  "#######|##....#|##.....|##.....|######.|##...##|.....##|.....##|#....##|##...##|.#####.",
  "..####.|.##...#|##.....|##.....|######.|##...##|##...##|##...##|##...##|##...##|.#####.",
  "#######|##...##|#....##|....##.|....##.|...##..|...##..|..##...|..##...|..##...|.####..",
  ".#####.|##...##|##...##|##...##|.#####.|##...##|##...##|##...##|##...##|##...##|.#####.",
  ".#####.|##...##|##...##|##...##|##...##|##...##|.######|.....##|.....##|#...##.|.####..",
];
export function addCutFigures(art: SceneArt, fill: Fill, o: { prefix?: string; outline?: Fill; /** Colour of the edge at the lower right, for figures cut into stone or wood. */ edge?: RGB } = {}) {
  const pre = o.prefix ?? "d";
  const finish = (p: Px) => {
    if (o.edge) {
      const from = p.clone();
      p.each((x, y) => { if (!from.alpha(x, y) && from.alpha(x - 1, y - 1)) p.set(x, y, o.edge!); });
    }
    return o.outline ? p.outline(o.outline, true) : p;
  };
  const draw = (rows: string[], w: number) => {
    const p = new Px(w + 2, 13);
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") p.put(x + 1, y + 1, fill); }));
    return finish(p);
  };
  CUT.forEach((s, i) => art.add(`${pre}${i}`, draw(s.split("|"), 7), { trim: false }));
  art.add(`${pre}colon`, draw(["..", "..", "..", "##", "##", "..", "..", "##", "##", "..", ".."], 2), { trim: false });
  const min = new Px(18, 13);
  text(min, "s8", "min", 1, 3, fill, { gap: 0 });
  art.add(`${pre}min`, finish(min), { trim: false });
}
/**
 * A smooth panel for the figures, sunk into the stone or the wood that is already painted there. Its upper lip
 * keeps the shade and the lower one catches the light.
 */
export function sunk(p: Px, x: number, y: number, w: number, h: number, o: { corner?: number; dark?: RGB; light?: RGB; /** How dark the bottom is, 0..1 */ deep?: number; /** How much of the grain is gone, 0..1 */ smooth?: number } = {}) {
  const { corner = 3, dark = hex("#0b0c10"), light = hex("#a9a892"), deep = 0.42, smooth: even = 0.62 } = o, src = p.clone();
  const inside = (a: number, b: number) => { const i = Math.min(a - x, x + w - 1 - a), j = Math.min(b - y, y + h - 1 - b); return i >= 0 && j >= 0 && i + j >= corner; };
  let sum: RGB = [0, 0, 0], n = 0;
  for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (inside(a, b)) { const c = src.get(a, b); sum = [sum[0] + c[0], sum[1] + c[1], sum[2] + c[2]]; n++; }
  const mean = mul(sum, 1 / n);
  return p.rect(x - 1, y - 1, w + 2, h + 2, (a, b) => {
    const c = src.get(a, b);
    if (!inside(a, b)) return inside(a + 1, b) || inside(a, b + 1) ? mix(c, light, 0.42) : inside(a - 1, b) || inside(a, b - 1) ? mix(c, dark, 0.4) : null;
    const m = mul(mix(c, mean, even), 1 - deep);
    if (!inside(a, b - 1) || !inside(a - 1, b)) return mix(m, dark, 0.85);
    if (!inside(a, b - 2) || !inside(a - 2, b)) return mix(m, dark, 0.45);
    return !inside(a, b + 1) || !inside(a + 1, b) ? mix(m, light, 0.4) : m;
  });
}
/** Light behind a line of figures, in dithered steps. Its middle is the middle of the picture. */
export function haze(c: RGB, k = 0.42, w = 27, h = 7, reach = 7): Px {
  const W = Math.round((w + reach * 3) * 2), H = Math.round((h + reach * 3) * 2);
  return new Px(W, H).rect(0, 0, W, H, (x, y) => {
    const d = Math.hypot(Math.max(0, Math.abs(x + 0.5 - W / 2) - w), Math.max(0, Math.abs(y + 0.5 - H / 2) - h));
    return mul(c, (Math.floor(Math.exp(-d / reach) * 6 + bayer4(x, y) * 0.95) / 6) * k);
  });
}
