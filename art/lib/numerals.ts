/**
 * Figures drawn as strokes, for clocks that are more than a line of text: the price on a sign, a bent tube of
 * neon, a brush with ink. Each scene chooses their size, how thick they are and what they are made of.
 */
import type { SceneArt } from "./atlas";
import { type RGB } from "./color";
import { type Fill, type Pt, Px } from "./px";

/** Where a pixel lies on the stroke: `d` from 0 in its middle to 1 at its edge, `along` in pixels from its start, `side` below 0 at the upper left. */
export type OnStroke = { d: number; along: number; side: number };
export type Paint = (x: number, y: number, o: OnStroke) => RGB | null;

export type NumeralStyle = {
  /** Size of a figure without its outline, and how thick its strokes are */
  w: number; h: number; t: number;
  /** Leans to the right: pixels from its foot to its head */
  slant?: number;
  /** Radius of its corners */
  round?: number;
  /** A foot under the 1 */
  foot?: boolean;
  /** Round ends, as those of a tube */
  soft?: boolean;
  paint: Paint;
  /** What goes around it or under it, last first */
  finish?: (p: Px) => Px;
  /** Empty pixels around it, for its outline and its shadow */
  pad?: number;
  /** Width of the colon */
  colon?: number;
};

/** A line through the corners, each one rounded by its third number. */
function bend(k: readonly (readonly [x: number, y: number, r?: number])[]): Pt[] {
  const out: Pt[] = [];
  k.forEach(([x, y, r = 0], i) => {
    if (!r || !i || i === k.length - 1) return void out.push([x, y]);
    const cut = (q: readonly [number, number, number?]): Pt => { const l = Math.hypot(q[0] - x, q[1] - y), d = Math.min(r, l * (q[2] ? 0.5 : 1)) / l; return [x + (q[0] - x) * d, y + (q[1] - y) * d]; };
    const a = cut(k[i - 1]), b = cut(k[i + 1]);
    for (let n = 0; n <= 8; n++) { const u = n / 8, v = 1 - u; out.push([v * v * a[0] + 2 * u * v * x + u * u * b[0], v * v * a[1] + 2 * u * v * y + u * u * b[1]]); }
  });
  return out;
}

/** The strokes of a figure. The box is `w` × `h`, measured between the middles of the strokes; `r` rounds its corners. */
function strokes(d: number, w: number, h: number, r: number, t: number, o: { foot?: boolean }): Pt[][] {
  const m = Math.round(h * 0.47), low = Math.round(h * 0.42), lip = Math.max(r + 0.5, Math.round(h * 0.24)), short = Math.max(1.5, h * 0.14), c = Math.round(w / 2);
  switch (d) {
    case 0: return [bend([[0, h / 2], [0, 0, r], [w, 0, r], [w, h, r], [0, h, r], [0, h / 2]])];
    case 1: { const x = o.foot ? c : Math.round(w * 0.62), a = Math.max(2, Math.round(w * 0.42)); return [[[x - a, a * 0.8], [x, 0], [x, h]], ...(o.foot ? [[[0, h], [w, h]] as Pt[]] : [])]; }
    case 2: return [bend([[0, lip], [0, 0, r], [w, 0, r], [w, h * 0.42, r], [0, h * 0.92, r * 0.5], [0, h]]), [[0, h], [w, h]]];
    case 3: return [bend([[0, short], [0, 0, r], [w, 0, r], [w, m, r], [w * 0.4, m]]), bend([[w * 0.4, m], [w, m, r], [w, h, r], [0, h, r], [0, h - short]])];
    case 4: { const bar = Math.round(h * 0.68), post = Math.round(w * 0.78); return [[[w * 0.4, 0], [0, bar], [w, bar]], [[post, Math.round(h * 0.36)], [post, h]]]; }
    case 5: return [bend([[w, 0], [0, 0], [0, low]]), bend([[0, low], [w, low, r], [w, h, r], [0, h, r], [0, h - short]])];
    case 6: { const top = Math.round(h * 0.45), end = Math.max(1, Math.min(lip, top - t - 1)); return [bend([[w, end], [w, 0, Math.min(r, end + 1)], [0, 0, r], [0, h, r], [w, h, r], [w, top, r], [0, top]])]; }
    case 7: return [[[0, 0], [w, 0]], bend([[w, 0], [w, h * 0.16], [w * 0.38, h * 0.66, r], [w * 0.38, h]])];
    case 8: return [bend([[c, 0], [w, 0, r], [w, m, r], [0, m, r], [0, 0, r], [c, 0]]), bend([[c, m], [w, m, r], [w, h, r], [0, h, r], [0, m, r], [c, m]])];
    default: return strokes(6, w, h, r, t, o).map((s) => s.map(([x, y]): Pt => [w - x, h - y]));
  }
}

/** One figure. Its picture is always as big as those of the others. */
export function numeral(d: number, s: NumeralStyle): Px {
  const { w, h, t } = s, pad = s.pad ?? 1, slant = s.slant ?? 0, p = new Px(w + pad * 2 + Math.ceil(slant), h + pad * 2);
  const lines = strokes(d, w - t, h - t, s.round ?? (w - t) * 0.44, t, s).map((l) => l.map(([x, y]): Pt => [x + t / 2 + pad + slant * (1 - y / (h - t)), y + t / 2 + pad]));
  return p.rect(0, pad, p.w, h, (x, y) => {
    let best = Infinity, along = 0, side = 0;
    for (const l of lines) {
      let at = 0;
      const ring = l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1];
      for (let i = 1; i < l.length; i++) {
        const [ax, ay] = l[i - 1], [bx, by] = l[i], len = Math.hypot(bx - ax, by - ay);
        if (!len) continue;
        const ux = (bx - ax) / len, uy = (by - ay) / len, px = x + 0.5 - ax, py = y + 0.5 - ay, go = px * ux + py * uy, over = Math.max(-go, go - len, 0);
        // the ends of a stroke are square, unless it is a tube or a brush
        const end = !ring && !s.soft && ((go < 0 && i === 1) || (go > len && i === l.length - 1)), across = Math.abs(px * uy - py * ux), q = over ? (end ? Math.max(across, over) : Math.hypot(across, over)) : across;
        if (q < best - 1e-6) { const k = Math.max(0, Math.min(len, go)); best = q; along = at + k; side = (px - ux * k + (py - uy * k)) / (t * 0.7); }
        at += len;
      }
    }
    const e = best / (t / 2);
    return e > 1.001 ? null : s.paint(x - pad, y - pad, { d: Math.min(1, e), along, side });
  });
}

/** The ten figures, a colon and "min", as clock() in src/engine/brand.ts looks for them. `min` is a picture of the word. */
export function addNumerals(art: SceneArt, s: NumeralStyle, min: Px, prefix = "d") {
  const pad = s.pad ?? 1, done = s.finish ?? ((p: Px) => p), { h, t } = s, wide = s.colon ?? t;
  for (let d = 0; d < 10; d++) art.add(`${prefix}${d}`, done(numeral(d, s)), { trim: false });
  const dots = new Px(wide + pad * 2, h + pad * 2);
  for (const v of [0.3, 0.72]) dots.rect(pad + (wide - t) / 2, pad + Math.round(h * v - t / 2), t, t, (x, y) => s.paint(x - pad, y - pad, { d: 0.2, along: 0, side: 0 }));
  art.add(`${prefix}colon`, done(dots), { trim: false });
  art.add(`${prefix}min`, done(new Px(min.w + pad * 2 + 2, h + pad * 2).blit(min, pad + 2, pad + h - min.h)), { trim: false });
}

/** The word "min" for them, in a fill of its own. */
export function smallWord(draw: (p: Px) => void, w: number, h: number): Px {
  const p = new Px(w, h);
  draw(p);
  const b = p.bounds();
  return p.crop(b.x, b.y, b.w, b.h);
}
export const flat = (f: Fill): Paint => (x, y) => (typeof f === "function" ? f(x, y) : f);
