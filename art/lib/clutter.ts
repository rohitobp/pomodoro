import { type RGB, hex, mix, mul, ramp } from "./color";
import { text, textWidth } from "./font";
import { fbm, hash2, rng, vnoise } from "./noise";
import { type Pt, Px } from "./px";
import { type Painted, Wall, acUnit, brick, plaster } from "./street";

/** The things a Tokyo street is full of: pipes, meters, bicycles, crates, washing, flags. About 30 pixels to the metre. */

const WHITE: RGB = [255, 255, 255];
const INK = hex("#12141f");
const STEEL = hex("#9aa3b2");

// ── windows and walls ──

/** What can be seen behind a lit window. */
function indoors(p: Px, w: number, h: number, seed: number, lit: RGB) {
  const r = rng(seed * 7 + 3);
  const dark = mul(lit, 0.42);
  const mid = mul(lit, 0.68);
  const k = r.int(0, 6);
  const foot = h - 2;
  if (k === 0) { const x = r.int(3, w - 6); p.rect(x + 1, foot - 2, 3, 2, dark); for (let i = 0; i < 9; i++) p.set(x + 2 + r.int(-3, 3), foot - 3 - r.int(0, 5), mix(dark, hex("#2f5a34"), 0.5)); }
  if (k === 1) { const x = r.int(3, w - 5); p.rect(x, 1, 1, 3, dark).rect(x - 2, 4, 5, 2, mix(lit, WHITE, 0.75)).rect(x - 1, 3, 3, 1, mid); }
  if (k === 2) { const x = r.int(4, w - 5); p.ellipse(x + 0.5, foot - 6, 1.9, 2.2, dark).poly([[x - 3, foot + 1], [x - 2, foot - 4], [x + 3, foot - 4], [x + 4, foot + 1]], dark); }
  if (k === 3) for (let x = 2; x < w - 3; x += 2) p.rect(x, foot - r.int(2, 5), 1, 5, r.chance(0.5) ? dark : mid);
  if (k === 4) { p.rect(2, 4, w - 4, 1, dark); for (let x = 3; x < w - 3; x += 3) p.rect(x, 4 - r.int(1, 2), 2, 2, mid); }
  if (k === 5) { const x = r.int(2, Math.max(3, w - 8)); p.rect(x, foot - 5, 6, 4, hex("#5a86c8")).rect(x, foot - 5, 6, 1, hex("#a8d0ff")).rect(x + 2, foot - 1, 2, 1, dark); }
}

/** Sliding window: two sashes, a rail, something drawn across it and somebody's things inside. */
export function sash(w: number, h: number, seed: number, o: { lit?: RGB | null; frame?: RGB; bars?: boolean; sill?: boolean } = {}): Painted {
  const r = rng(seed);
  const img = new Px(w, h);
  const emit = new Px(w, h);
  const fr = o.frame ?? r.pick(ramp("#59627a", "#7a8094", "#4a4f62", "#8f8a86"));
  const lit = o.lit;
  const m = w >> 1;
  img.rect(0, 0, w, h, (x, y) => {
    if (lit) return mul(lit, (1.08 - 0.3 * (y / h)) * (0.95 + 0.08 * hash2(x >> 1, y >> 1, seed)));
    const sheen = (((x + y * 0.8 + seed * 3) % 23) + 23) % 23;
    return mix(hex("#111728"), hex("#3a4c74"), (1 - y / h) * 0.45 + (sheen < 3 ? 0.3 : sheen === 5 ? 0.16 : 0));
  });
  if (lit) indoors(img, w, h, seed, lit);
  const cover = r.int(0, 5);
  const cloth = lit ? mix(mul(lit, 0.78), r.pick(ramp("#d86a5a", "#6a8ac8", "#e8d8b0", "#7ab08a", "#c88ab0")), 0.32) : r.pick(ramp("#39415c", "#4a4258", "#34485a"));
  if (cover <= 1) for (const s of [0, 1]) { const cw = Math.max(2, Math.round(w * r.range(0.14, 0.34))); img.rect(s ? w - cw : 0, 0, cw, h, (x, y) => mul(cloth, 0.82 + 0.26 * Math.sin(x * 2.1 + s) - y * 0.006)); }
  if (cover === 2) { const d = r.int(Math.round(h * 0.3), h - 2); img.rect(0, 0, w, d, (_, y) => mul(cloth, y % 2 ? 0.7 : 1.1)).rect(0, d, w, 1, mul(cloth, 0.5)); }
  if (cover === 3) { const half = r.chance(0.5) ? 0 : m; img.rect(half, 0, m + 1, h, (x, y) => mul(cloth, 0.9 + 0.2 * Math.sin(x * 1.7) - y * 0.004)); }
  if (lit) emit.rect(1, 1, w - 2, h - 2, WHITE);
  const line = (x: number, y: number, a: number, b: number, k: number) => { img.rect(x, y, a, b, mul(fr, k)); for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) emit.erase(i, j); };
  line(0, 0, w, 1, 1.25); line(0, 0, 1, h, 1.05); line(w - 1, 0, 1, h, 0.7); line(0, h - 1, w, 1, 0.8); line(m, 0, 1, h, 0.75);
  if (w > 14) line(m - 1, 1, 1, h - 2, 1.2);
  if (o.bars) for (let y = 2; y < h; y += 3) line(0, y, w, 1, 0.6);
  if (o.sill) { const p = new Px(w + 2, h + 2); p.blit(img, 1, 0).rect(0, h, w + 2, 1, mul(fr, 1.55)).rect(0, h + 1, w + 2, 1, mul(fr, 0.4)); return { img: p, emit: lit ? new Px(w + 2, h + 2).blit(emit, 1, 0) : undefined }; }
  return { img, emit: lit ? emit : undefined };
}

/** Washing on a pole. */
export function washing(w: number, h: number, seed: number): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  p.rect(0, 0, w, 1, hex("#a8b0c0"));
  const c = ramp("#e8e4da", "#d86a5a", "#5a86b8", "#e8c45a", "#7ab08a", "#c0b4d0", "#3f4a6a", "#f0a8b0");
  for (let x = 1; x < w - 4; ) {
    const k = r.int(0, 3);
    const q = r.pick(c);
    const f = (a: number, b: number) => mul(q, (a - x) % 3 === 2 ? 0.76 : 1 - b * 0.012);
    if (k === 0) { p.rect(x + 1, 1, 5, Math.min(h - 1, 8), f).rect(x, 1, 7, 3, f); x += 8; }
    else if (k === 1) { const hh = r.int(6, Math.max(7, h - 2)); p.rect(x, 1, 4, hh, f).rect(x, hh - 1, 4, 1, mul(q, 0.7)); x += 5; }
    else if (k === 2) { p.rect(x, 1, 2, Math.min(h - 1, 9), f).rect(x + 3, 1, 2, Math.min(h - 1, 9), f).rect(x, 1, 5, 2, f); x += 6; }
    else { p.rect(x, 1, 1, 3, f).rect(x + 2, 1, 1, 3, f); x += 4; }
  }
  return p;
}

/** Pipe or conduit fixed to a wall, with joints and brackets, and the shadow it throws. */
export function pipe(p: Px, pts: readonly Pt[], c: RGB, t = 2) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const v = x0 === x1;
    const a = Math.min(v ? y0 : x0, v ? y1 : x1), b = Math.max(v ? y0 : x0, v ? y1 : x1) + t;
    const n = b - a;
    if (v) p.rect(x0 + t, a + 1, 1, n, (x, y) => mul(p.get(x, y), 0.55)).rect(x0, a, t, n, (x, y) => mul(c, (x === x0 ? 1.2 : 0.62) * ((y - a) % 24 === 9 ? 1.35 : 1)));
    else p.rect(a, y0 + t, n, 1, (x, y) => mul(p.get(x, y), 0.55)).rect(a, y0, n, t, (x, y) => mul(c, (y === y0 ? 1.25 : 0.62) * ((x - a) % 24 === 9 ? 1.35 : 1)));
    if (v) for (let y = a + 9; y < b; y += 24) p.rect(x0 - 1, y, t + 2, 1, mul(c, 1.4)).rect(x0 - 1, y + 1, t + 2, 1, mul(c, 0.4));
  }
  return p;
}

export function gasMeter(): Px {
  const p = new Px(13, 17);
  return p.rect(3, 0, 1, 5, STEEL).rect(9, 0, 1, 5, STEEL).round(1, 4, 11, 12, 2, (x, y) => mul(hex("#aeb4ba"), x < 3 ? 1.15 : x > 9 ? 0.7 : 1 - (y - 4) * 0.012)).rect(3, 6, 7, 3, INK).rect(4, 7, 5, 1, hex("#d8e0e4")).rect(3, 11, 3, 1, hex("#c8483a")).rect(3, 13, 6, 1, hex("#6a7078"));
}

export function fuseBox(w = 14, h = 18, c = hex("#8f98a0")): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => mul(c, y === 0 ? 1.3 : x === 0 ? 1.12 : x === w - 1 || y === h - 1 ? 0.55 : 0.95)).rect(2, 3, w - 4, 1, mul(c, 0.7)).rect(w - 4, h >> 1, 1, 3, INK).rect(3, 6, 5, 4, hex("#f0c83a")).rect(5, 7, 1, 2, INK);
}

export function ventHood(): Px {
  return new Px(10, 9).poly([[0, 9], [1, 3], [5, 0], [9, 3], [10, 9]], (x) => mul(STEEL, x < 3 ? 1.2 : x > 7 ? 0.6 : 0.92)).rect(1, 6, 8, 1, mul(STEEL, 0.4)).rect(1, 8, 8, 1, mul(STEEL, 0.35));
}

/**
 * The front of a building with everything people hang on it. `floor` and `col` are the size of a cell in pixels.
 * Some cells are balconies with washing, some frosted bathroom windows, some have an air conditioner with its hose.
 */
export function block(w: number, h: number, base: RGB, seed: number, o: { floor?: number; col?: number; lit?: number; skin?: "tiles" | "plaster" | "brick"; tones?: RGB[]; balcony?: number; top?: number; busy?: number; wash?: number; warm?: RGB[] } = {}): Painted {
  const r = rng(seed);
  const fl = o.floor ?? 30, col = o.col ?? 28, busy = o.busy ?? 1;
  const skin = o.skin ?? r.pick(["tiles", "plaster"] as const);
  const raw = skin === "brick" ? brick(w, h, o.tones ?? ramp("#4a3440", "#584049", "#674c50"), seed) : plaster(w, h, base, seed, { stain: 0.9 });
  if (skin === "tiles") raw.map((c, x, y) => mul(c, y % 3 === 2 || (x + (Math.floor(y / 3) % 2) * 3) % 6 === 0 ? 0.82 : 0.96 + hash2(Math.floor((x + (Math.floor(y / 3) % 2) * 3) / 6), Math.floor(y / 3), seed) * 0.14));
  const wall = new Wall(raw);
  const warm = o.warm ?? ramp("#f6cf7c", "#f2b45c", "#e9dcb0", "#cfe0e8", "#f0a24a", "#ffd9a0");
  const cols = Math.max(1, Math.floor((w - 6) / col)), x0 = Math.round((w - cols * col) / 2);
  const paint = (x: number, y: number, a: number, b: number, k: number) => wall.rect(x, y, a, b, (i, j) => mul(wall.img.get(i, j), k));
  for (let y = o.top ?? 6, f = 0; y + fl * 0.6 < h; y += fl, f++) {
    // the edge of each floor, with the rain marks under it
    paint(0, y + fl - 7, w, 1, 1.4); paint(0, y + fl - 6, w, 2, 1.12); paint(0, y + fl - 4, w, 1, 0.5);
    for (let x = 0; x < w; x++) { const d = Math.floor(vnoise(x / 2.3, f * 9, seed) ** 2 * 11); if (d > 2) paint(x, y + fl - 3, 1, d, 0.86); }
    for (let c = 0; c < cols; c++) {
      const cx = x0 + c * col, on = r.chance(o.lit ?? 0.42) ? r.pick(warm) : null, id = seed * 31 + f * 17 + c * 5;
      const kind = r();
      if (kind < (o.balcony ?? 0.3) && col > 20) {
        const ww = col - 7, hh = Math.round(fl * 0.62);
        paint(cx + 2, y - 2, col - 4, hh + 3, 0.62);
        wall.add(sash(ww - 4, hh - 2, id, { lit: on }), cx + 5, y);
        if (r.chance((o.wash ?? 0.6) * busy)) wall.add(washing(ww - 2, Math.round(hh * 0.62), id), cx + 4, y + 1);
        const ry = y + hh - 5;
        const solid = r.chance(0.45);
        wall.rect(cx + 1, ry, col - 2, 1, mul(base, 1.7));
        if (solid) wall.rect(cx + 1, ry + 1, col - 2, 7, (i, j) => mul(base, (i - cx) % 7 === 0 ? 0.6 : 1.12 - (j - ry) * 0.05));
        else for (let k = cx + 1; k < cx + col - 1; k += 2) wall.rect(k, ry + 1, 1, 7, mul(STEEL, 0.62));
        wall.rect(cx + 1, ry + 8, col - 2, 1, mul(base, 0.45));
        if (r.chance(0.2 * busy)) wall.add(dish(9), cx + col - 11, ry - 3);
        else if (r.chance(0.5 * busy)) for (let k = 0; k < 3; k++) wall.add(sprig(id + k), cx + 3 + k * 6, ry - 4);
      } else if (kind > 0.86) {
        const ww = Math.round(col * 0.3);
        wall.add(sash(ww, Math.round(fl * 0.3), id, { lit: on && mix(on, hex("#dfeaf0"), 0.4), bars: r.chance(0.5), sill: true }), cx + 5, y + 1);
        wall.add(ventHood(), cx + col - 14, y);
        paint(cx + col - 12, y + 9, 6, 6, 0.78);
      } else {
        const ww = Math.round(col * 0.6), hh = Math.round(fl * 0.52), wx = cx + Math.round((col - ww) / 2);
        paint(wx - 1, y + hh + 1, ww + 2, 5, 0.82);
        wall.add(sash(ww, hh, id, { lit: on, sill: true, bars: r.chance(0.12) }), wx - 1, y);
        if (r.chance(0.2 * busy)) { const a = r.pick(ramp("#8a3a40", "#3a5a6a", "#5a6a4a")); wall.rect(wx - 2, y - 3, ww + 4, 3, (i, j) => mul(a, (i % 4 < 2 ? 1.25 : 0.85) * (j === y - 1 ? 0.6 : 1))); }
        if (r.chance(0.42 * busy) && fl > 24) {
          const ax = wx + r.int(-1, 5), ay = y + hh + 2;
          wall.add(acUnit(14, 10, r.pick(ramp("#8a93a0", "#a09c98", "#77808e"))), ax, ay, { shadow: 2 });
          pipe(wall.img, [[ax + 14, ay + 3], [ax + 14, Math.min(h - 3, ay + fl)]], mul(base, 1.25), 1);
        }
      }
    }
  }
  // drainpipes, a run of cables and their boxes
  const pipes = Math.max(1, Math.round(w / 80));
  for (let k = 0; k < pipes; k++) {
    const x = k === 0 ? (r.chance(0.5) ? 2 : w - 6) : x0 + r.int(1, cols - 1) * col - 1;
    pipe(wall.img, [[x, 0], [x, h - 3]], mul(base, r.range(0.9, 1.3)), 3);
    for (let y = 0; y < h; y++) for (let i = 0; i < 4; i++) wall.emit.erase(x + i, y);
  }
  if (busy > 0.5) for (let k = 0; k < Math.round(w / 110) + 1; k++) {
    const y = (o.top ?? 6) + r.int(1, 4) * fl - 9, a = r.int(0, w >> 1), b = a + r.int(30, 90);
    wall.img.blit(new Px(w, h).cable(a, y, Math.min(w, b), y + r.int(-2, 3), 3, mul(base, 0.34)), 0, 0);
  }
  return wall.painted;
}

/** A tuft of something green in a pot, for sills and balconies. */
function sprig(seed: number): Px {
  const p = new Px(6, 7), r = rng(seed), t = ramp("#2a4a34", "#3f6a3c", "#6a9448");
  for (let i = 0; i < 12; i++) p.set(r.int(0, 5), r.int(0, 4), r.pick(t));
  return p.rect(1, 4, 4, 3, r.pick(ramp("#a85a3c", "#8a8a94", "#5a6a8a")));
}

export function dish(s = 12): Px {
  const p = new Px(s, s), c = hex("#b8bfcf");
  return p.ellipse(s * 0.42, s * 0.45, s * 0.42, s * 0.45, (x, y) => mul(c, 1.12 - (x + y) * 0.025)).ellipse(s * 0.47, s * 0.5, s * 0.28, s * 0.32, (x, y) => mul(c, 0.55 + (x + y) * 0.02)).line(s * 0.45, s * 0.5, s * 0.8, s * 0.2, hex("#e8ecf6")).rect(s * 0.75, s * 0.12, 2, 2, hex("#e8ecf6")).rect(s * 0.4, s * 0.86, 2, s * 0.14, mul(STEEL, 0.6));
}

/** Television aerial. */
export function aerial(h: number, c = hex("#8d95ac")): Px {
  const p = new Px(21, h);
  p.rect(10, 0, 1, h, c);
  for (const [y, n] of [[1, 10], [5, 8], [9, 6], [17, 7]] as const) if (y < h) { p.rect(10 - n, y, n * 2 + 1, 1, mul(c, 0.86)); for (let x = 10 - n; x <= 10 + n; x += 3) p.rect(x, y - 1, 1, 3, mul(c, 1.1)); }
  return p;
}

/** Water tank on legs, with its ladder. */
export function tank(w = 34, h = 38, c = hex("#a9adb8")): Px {
  const p = new Px(w, h), top = 3, b = h - 11;
  p.rect(2, top, w - 4, b - top, (x, y) => mul(c, (0.62 + 0.52 * Math.sin(Math.min(1, (x - 2) / (w - 4) + 0.06) * Math.PI)) * ((y - top) % 8 === 0 ? 0.72 : (y - top) % 8 === 1 ? 1.12 : 1))).ellipse(w / 2, top, w / 2 - 2, 3, mul(c, 1.12));
  for (const x of [4, w >> 1, w - 6]) p.rect(x, b, 2, h - b, mul(STEEL, 0.6));
  p.line(5, b + 1, w - 5, h - 1, mul(STEEL, 0.45)).line(w - 5, b + 1, 5, h - 1, mul(STEEL, 0.45)).rect(1, b, w - 2, 1, mul(STEEL, 0.9));
  for (const x of [w - 12, w - 8]) p.rect(x, 4, 1, h - 4, mul(STEEL, 1.25));
  for (let y = 6; y < h; y += 3) p.rect(w - 11, y, 3, 1, mul(STEEL, 1.1));
  return p;
}

/** Low railing or fence on the edge of a roof. */
export function parapet(w: number, c: RGB): Px {
  const p = new Px(w, 12);
  for (let x = 0; x < w; x += 4) p.rect(x, 1, 1, 8, mul(c, x % 16 ? 0.7 : 1));
  return p.rect(0, 0, w, 1, mul(c, 1.3)).rect(0, 4, w, 1, mul(c, 0.8)).rect(0, 9, w, 3, (_, y) => mul(c, y === 9 ? 1.2 : 0.7));
}

// ── on the pavement ──

/** City bicycle with a basket, on its stand. Faces right. */
export function bicycle(c: RGB, o: { seat?: RGB; basket?: boolean } = {}): Px {
  const p = new Px(52, 34), dark = hex("#1a1c28"), rim = hex("#a8b0be");
  for (const x of [11, 40]) {
    for (let a = 0; a < 6; a++) p.line(x, 23, x + Math.cos((a * Math.PI) / 6) * 8, 23 + Math.sin((a * Math.PI) / 6) * 8, mul(rim, 0.6)).line(x, 23, x - Math.cos((a * Math.PI) / 6) * 8, 23 - Math.sin((a * Math.PI) / 6) * 8, mul(rim, 0.6));
    for (let a = 0; a < 80; a++) { const t = (a / 80) * Math.PI * 2; p.set(Math.round(x + Math.cos(t) * 9.6), Math.round(23 + Math.sin(t) * 9.6), dark).set(Math.round(x + Math.cos(t) * 8.6), Math.round(23 + Math.sin(t) * 8.6), rim); }
    p.rect(x - 1, 22, 3, 3, mul(rim, 0.9));
  }
  const tube = (pts: Pt[], k = 1, t = 2) => p.path(pts, mul(c, k), t);
  tube([[21, 24], [36, 14]]); tube([[21, 24], [17, 11]], 1.15); tube([[11, 23], [21, 24]], 0.8, 1); tube([[11, 23], [18, 14]], 0.8, 1); tube([[40, 23], [36, 10]], 1.1);
  p.poly([[3, 17], [6, 13], [15, 12], [20, 16], [18, 17], [13, 14], [7, 15]], mul(c, 0.9));
  p.rect(13, 9, 9, 2, o.seat ?? hex("#3a2a24")).rect(12, 9, 3, 3, o.seat ?? hex("#3a2a24")).path([[36, 10], [34, 7], [29, 7]], rim, 1).rect(27, 7, 4, 2, dark).rect(37, 11, 2, 3, hex("#fff0c0"));
  p.ellipse(21, 24, 3, 3, mul(rim, 0.7)).rect(20, 27, 5, 1, dark).line(11, 24, 8, 33, mul(rim, 0.7)).rect(3, 16, 2, 2, hex("#f04a3a"));
  if (o.basket !== false) { p.poly([[36, 5], [48, 5], [46, 13], [38, 13]], (x, y) => ((x + y) % 3 === 0 ? mul(rim, 1.05) : (x - y + 60) % 3 === 0 ? mul(rim, 0.65) : null)).rect(36, 4, 13, 1, rim).rect(38, 13, 9, 1, mul(rim, 0.7)); }
  return p;
}

/** Little delivery scooter with a box on the back. Faces right. */
export function scooter(c: RGB, box: RGB): Px {
  const p = new Px(54, 40), dark = hex("#171924");
  for (const x of [11, 43]) p.ellipse(x, 32, 7, 7, dark).ellipse(x, 32, 4.4, 4.4, hex("#8f97a6")).ellipse(x, 32, 2, 2, hex("#3a4050"));
  p.poly([[4, 27], [8, 21], [22, 20], [26, 29], [36, 29], [38, 16], [42, 16], [42, 24], [50, 27], [48, 29], [38, 32], [18, 33], [16, 27], [6, 28]], (x, y) => mul(c, y < 22 ? 1.2 : y > 29 ? 0.7 : 1));
  p.rect(10, 18, 14, 3, hex("#2a2028")).rect(11, 18, 12, 1, hex("#5a4a50")).line(40, 16, 38, 8, hex("#9aa3b2"), 2).line(33, 9, 40, 7, dark, 2).ellipse(42, 14, 2.6, 3, hex("#fff2c8")).rect(3, 23, 3, 3, hex("#f04a3a")).rect(36, 2, 5, 4, hex("#6a7890")).rect(37, 3, 3, 2, hex("#a8c0e0"));
  p.rect(1, 5, 17, 13, (x, y) => mul(box, y === 5 ? 1.35 : x < 3 ? 1.12 : x > 15 ? 0.66 : 1)).rect(1, 9, 17, 1, mul(box, 0.6)).rect(5, 11, 9, 5, hex("#f4ead0")).rect(7, 12, 5, 3, box);
  return p.line(24, 32, 20, 39, dark);
}

/** Stack of beer crates with the odd bottle left on top. */
export function crates(n: number, c: RGB, seed: number): Px {
  const p = new Px(24, n * 13 + 10), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = p.h - (i + 1) * 13, x = 1 + r.int(0, 1), k = mul(i % 2 ? mix(c, hex("#d8a030"), 0.7) : c, r.range(0.9, 1.1));
    p.rect(x, y, 21, 13, (a, b) => mul(k, b === y ? 1.35 : b === y + 12 ? 0.5 : a === x ? 1.15 : a > x + 18 ? 0.65 : 1)).rect(x + 2, y + 2, 17, 3, mul(k, 0.42));
    for (let a = x + 3; a < x + 18; a += 4) p.rect(a, y + 2, 2, 3, hex("#5a3a22"));
    p.rect(x + 4, y + 7, 13, 4, hex("#f4ead0")).rect(x + 6, y + 8, 9, 2, mul(k, 0.8));
  }
  for (let k = 0; k < 4; k++) if (r.chance(0.7)) { const x = 4 + k * 4, y = p.h - n * 13; p.rect(x, y - 6, 3, 6, hex("#6a4224")).rect(x, y - 6, 1, 6, hex("#a87840")).rect(x + 1, y - 9, 1, 3, hex("#7a5030")).rect(x, y - 4, 3, 2, hex("#e8dcc0")); }
  return p;
}

export function trash(n: number, seed: number): Px {
  const p = new Px(14 * n + 6, 18), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const c = r.pick(ramp("#c8d4e0", "#7a8ab0", "#d8dce0")), x = 9 + i * 13, y = 12 + r.int(-1, 1);
    p.ellipse(x, y, 8, 7, (a, b) => mul(c, 0.62 + 0.4 * vnoise(a / 2, b / 2, seed + i) + (b < y - 2 ? 0.22 : 0))).poly([[x - 2, y - 6], [x + 2, y - 6], [x + 3, y - 10], [x - 3, y - 10]], mul(c, 0.9));
  }
  return p.rect(0, 17, p.w, 1, mul(hex("#3a4050"), 0.6));
}

export function cone(): Px {
  const p = new Px(13, 18), c = hex("#e8582c");
  return p.poly([[5, 0], [8, 0], [11, 16], [2, 16]], (x, y) => ((y > 4 && y < 8) || (y > 10 && y < 13) ? mul(hex("#f4f0e8"), x > 7 ? 0.7 : 1) : mul(c, x < 6 ? 1.2 : x > 7 ? 0.7 : 1))).rect(0, 16, 13, 2, mul(c, 0.55));
}

/** Tall advertising flag on a pole. */
export function flag(s: string, c: RGB, fg: RGB, lean = 0): Px {
  const w = 16, n = [...s].length, h = Math.max(48, n * 11 + 10), p = new Px(w + 5, h + 12);
  p.rect(1, 0, 1, h + 9, hex("#d8dce4")).rect(1, 1, w + 2, 1, hex("#d8dce4")).ellipse(2, h + 10, 4, 2, hex("#4a5060"));
  p.rect(2, 2, w, h, (x, y) => mul(c, 1.05 + 0.16 * Math.sin((x + y * 0.22 + lean) * 0.7) - (y / h) * 0.12)).rect(2, 2, w, 3, mul(c, 0.72)).rect(2, h - 2, w, 3, mul(c, 0.72));
  return text(p, "s10", s, 5, 8, fg, { vertical: true, gap: 1, bold: true });
}

/** Folding board with the dishes of the day in chalk. */
export function menuBoard(title: string, seed: number, w = 22, h = 34): Px {
  const p = new Px(w, h), r = rng(seed), wood = hex("#9a6238");
  p.rect(0, 0, w, h - 5, (x, y) => mul(wood, y === 0 || x === 0 ? 1.3 : 0.9)).rect(2, 2, w - 4, h - 9, hex("#1f3a34"));
  text(p, "s8", title, w >> 1, 3, hex("#ffe08a"), { align: "center" });
  for (let y = 13; y < h - 9; y += 3) p.rect(4, y, r.int(6, w - 11), 1, r.pick(ramp("#e8efe8", "#ffb8a0", "#a8dcff"))).rect(w - 6, y, 2, 1, hex("#e8efe8"));
  return p.rect(1, h - 5, 2, 5, mul(wood, 0.7)).rect(w - 3, h - 5, 2, 5, mul(wood, 0.7));
}

/** Umbrellas somebody will come back for. */
export function umbrellas(seed: number): Px {
  const p = new Px(20, 31), r = rng(seed), c = ramp("#d8dfe8", "#c8323c", "#3a5a9a", "#d8dfe8", "#e0b040", "#2f3a4a");
  for (let i = 0; i < 6; i++) { const x = 3 + i * 3, q = c[i], y = 2 + r.int(0, 4); p.rect(x, y, 1, 5, hex("#b8bfca")).set(x + 1, y, hex("#8a5a34")).poly([[x - 0.6, y + 5], [x + 1.6, y + 5], [x + 2.4, 24], [x - 1, 24]], (a) => mul(q, a === x ? 1.15 : 0.75)); }
  return p.rect(1, 15, 18, 1, STEEL).rect(1, 21, 18, 1, STEEL).rect(1, 28, 18, 3, mul(STEEL, 0.6)).rect(1, 15, 1, 14, STEEL).rect(18, 15, 1, 14, mul(STEEL, 0.7)).rect(9, 15, 1, 14, mul(STEEL, 0.85));
}

/** Long planter with clipped bushes. */
export function planter(w: number, seed: number, bloom?: RGB): Px {
  const h = 22, p = new Px(w, h), r = rng(seed), t = ramp("#1f3f30", "#2f5a38", "#4a7a40", "#7aa04c");
  for (let i = 0; i < w * 7; i++) { const x = r.int(0, w - 2), y = Math.round(1 + r() * 13 - Math.sin((x / w) * Math.PI) * 1 + Math.sin(x * 0.6) * 1.5); p.rect(x, Math.max(0, y), 2, 1, t[Math.min(3, Math.floor((1 - y / 15) * 3 + r()))]); }
  if (bloom) for (let i = 0; i < w / 4; i++) p.rect(r.int(0, w - 2), r.int(1, 10), 2, 2, mul(bloom, r.range(0.8, 1.15)));
  return p.rect(0, 13, w, 9, (x, y) => mul(hex("#8a8690"), (y === 13 ? 1.25 : y === 21 ? 0.5 : 0.95) * (x % 20 === 0 ? 0.7 : 1) * (0.92 + hash2(x, y, seed) * 0.12)));
}

/** Red letter box. */
export function postbox(): Px {
  const p = new Px(18, 36), c = hex("#d23a2e");
  return p.rect(5, 28, 8, 6, mul(c, 0.5)).rect(2, 34, 14, 2, hex("#5a5a66")).round(0, 2, 18, 27, 2, (x) => mul(c, x < 2 ? 1.25 : x > 14 ? 0.66 : 1)).rect(0, 0, 18, 4, mul(c, 1.15)).rect(3, 8, 12, 2, INK).rect(5, 13, 8, 1, hex("#f4ead8")).rect(8, 13, 2, 6, hex("#f4ead8")).rect(5, 16, 8, 1, hex("#f4ead8")).rect(4, 22, 10, 4, hex("#f4ead8")).rect(5, 23, 7, 1, hex("#8a4a40"));
}

/** Orange mirror for blind corners. */
export function mirror(): Px {
  const p = new Px(26, 26), c = hex("#f07a2a");
  return p.ellipse(13, 13, 13, 12, c).ellipse(13, 13, 10.5, 9.8, (x, y) => mix(hex("#4a5a8a"), hex("#c8a8d0"), Math.max(0, Math.min(1, (y - 3) / 18 + (Math.abs(x - 13) > 6 ? -0.2 : 0))))).rect(8, 14, 4, 5, hex("#ffd890")).rect(14, 12, 3, 7, hex("#2a3050")).rect(5, 19, 16, 1, hex("#6a6a88")).line(6, 7, 10, 4, hex("#f0f4ff"));
}

/** Somebody behind a counter, from the waist up. */
export function clerk(top: RGB, stripe: RGB, hair: RGB, o: { cap?: RGB; skin?: RGB; long?: boolean } = {}): Px {
  const p = new Px(26, 32), skin = o.skin ?? hex("#e8b894");
  p.poly([[4, 32], [5, 18], [9, 15], [17, 15], [21, 18], [22, 32]], (x) => mul(top, x < 8 ? 1.1 : x > 18 ? 0.72 : 0.98));
  p.rect(9, 15, 2, 17, stripe).rect(15, 15, 2, 17, stripe).poly([[11, 14], [15, 14], [13, 19]], mul(skin, 0.86)).rect(17, 20, 3, 2, hex("#fff6e0"));
  if (o.long) p.rect(7, 6, 12, 12, mul(hair, 0.8));
  p.ellipse(13, 9, 5, 5.6, skin).ellipse(13, 4.6, 5.8, 3.8, hair).rect(7, 5, 2, 6, hair).rect(17, 5, 2, 6, hair).rect(10, 9, 1, 2, INK).rect(15, 9, 1, 2, INK).rect(9, 11, 2, 1, hex("#e89a84")).rect(15, 11, 2, 1, hex("#e89a84")).rect(12, 13, 2, 1, hex("#a85a4a"));
  if (o.cap) p.poly([[7, 6], [8, 2], [18, 2], [19, 6]], o.cap).rect(6, 6, 14, 1, mul(o.cap, 0.6));
  return p;
}

/** Glass case of fried chicken and buns, lit from above. */
export function hotCase(w = 38, h = 22): Painted {
  const img = new Px(w, h), emit = new Px(w, h), r = rng(5);
  img.rect(0, 0, w, h, hex("#c8483a")).rect(2, 3, w - 4, h - 6, (_, y) => mix(hex("#ffe8b0"), hex("#f0a850"), (y - 3) / h));
  for (const y of [9, 16]) { img.rect(2, y, w - 4, 1, hex("#a8a8b0")); for (let x = 4; x < w - 6; x += 5) img.ellipse(x + 1.5, y - 2, 2.4, 2, r.pick(ramp("#c87a30", "#a85a24", "#f0e0c0", "#d89a40"))); }
  emit.rect(2, 3, w - 4, h - 6, WHITE);
  return { img, emit };
}

/** Chest freezer with ices, seen from the front. */
export function iceChest(w = 40): Px {
  const p = new Px(w, 24);
  p.rect(0, 4, w, 20, (x, y) => mul(hex("#e8eef4"), x === 0 ? 1.05 : x > w - 3 ? 0.66 : y > 21 ? 0.5 : 0.96)).rect(1, 0, w - 2, 5, (x) => mix(hex("#4a90c8"), hex("#c8ecff"), hash2(x >> 2, 1, 4))).rect(0, 4, w, 1, hex("#9aa8b8"));
  for (let k = 0; k < 4; k++) { const x = 3 + k * 9, c = ramp("#e85a7a", "#4aa8d8", "#f0b83a", "#6ab86a")[k]; p.rect(x, 8, 7, 9, c).rect(x + 2, 10, 3, 4, hex("#fff6e8")).rect(x + 3, 14, 1, 2, hex("#c89a60")); }
  return p;
}

/** Stickers and torn notices, the way they gather on poles and metal boxes. */
export function stickers(p: Px, x: number, y: number, w: number, h: number, n: number, seed: number) {
  const r = rng(seed), c = ramp("#f0d040", "#e85a4a", "#5ab0e0", "#f4f0e4", "#7ac07a", "#f08ab0", "#2a3050");
  for (let i = 0; i < n; i++) { const a = r.int(3, 6), b = r.int(3, 6), sx = x + r.int(0, Math.max(1, w - a)), sy = y + r.int(0, Math.max(1, h - b)), q = r.pick(c); p.rect(sx, sy, a, b, q).rect(sx + 1, sy + (b >> 1), a - 2, 1, mix(q, INK, 0.6)); }
  return p;
}

/** Iron cover in the road, with the flower most cities cast on them. */
export function manhole(p: Px, cx: number, cy: number, r: number) {
  const c = hex("#4a4e5c");
  p.ellipse(cx, cy, r + 1.5, r + 1.5, mul(c, 0.55)).ellipse(cx, cy, r, r, (x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy) / r, a = Math.atan2(dy, dx);
    if (d > 0.88) return mul(c, 1.35);
    const petal = 0.42 + 0.2 * Math.abs(Math.cos(a * 2.5));
    return mul(c, d < 0.14 ? 1.4 : d < petal ? (d > petal - 0.12 ? 1.5 : 0.95) : (Math.floor(d * 9) + Math.floor((a / Math.PI) * 12)) % 2 ? 1.2 : 0.7);
  });
  return p;
}

/** Slotted drain along a kerb. */
export function grate(p: Px, x: number, y: number, w: number, h: number) {
  return p.rect(x, y, w, h, (a, b) => mul(hex("#5a6070"), a === x || b === y || a === x + w - 1 || b === y + h - 1 ? 1.2 : (a - x) % 3 === 0 ? 0.95 : 0.24));
}

/** Column of small plates by a stairway: one business on each floor. */
export function directory(names: readonly string[], seed: number, w = 30): Painted {
  const rowH = 12, h = names.length * rowH + 3, img = new Px(w, h), emit = new Px(w, h), r = rng(seed);
  img.rect(0, 0, w, h, hex("#23242f"));
  const c = ramp("#e8584a", "#3a7ac8", "#f0b83a", "#4aa87a", "#a85ac8", "#f4f0e4", "#e87aa8");
  names.forEach((s, i) => {
    const b = r.pick(c), y = 2 + i * rowH, light = b[0] + b[1] + b[2] > 480;
    img.rect(1, y, w - 2, rowH - 1, (_, v) => mul(b, 1.1 - (v - y) * 0.03)); emit.rect(1, y, w - 2, rowH - 1, WHITE);
    text(img, "s8", s, w >> 1, y + 1, light ? hex("#2a1c30") : hex("#fff6e4"), { align: "center" });
  });
  return { img, emit };
}

/** Wooden or enamel plate with a word on it. */
export function plate(s: string, bg: RGB, fg: RGB, o: { vertical?: boolean; font?: "s8" | "s10" | "s12"; pad?: number } = {}): Px {
  const f = o.font ?? "s8", size = Number(f.slice(1)), pad = o.pad ?? 2, n = [...s].length;
  const w = (o.vertical ? size : textWidth(f, s)) + pad * 2, h = (o.vertical ? n * (size + 1) - 1 : size) + pad * 2;
  const p = new Px(w, h).rect(0, 0, w, h, (x, y) => mul(bg, (0.95 + (fbm(x / 7, y / 2, 2, 3) - 0.5) * 0.2) * (y === 0 ? 1.25 : y === h - 1 ? 0.6 : 1)));
  return text(p, f, s, pad, pad, fg, { vertical: o.vertical, gap: o.vertical ? 1 : 0 });
}

/** Transformer drum of a power pole, with its insulators and brackets. */
export function transformer(): Px {
  const p = new Px(26, 38), c = hex("#9398a8");
  p.rect(3, 7, 20, 27, (x, y) => mul(c, (0.55 + 0.6 * Math.sin(Math.min(1, (x - 3) / 20 + 0.08) * Math.PI)) * (y % 9 === 0 ? 0.7 : 1))).ellipse(13, 7, 10, 3, mul(c, 1.2)).ellipse(13, 34, 10, 3, mul(c, 0.5));
  for (const x of [6, 12, 18]) p.rect(x, 1, 3, 6, hex("#e0dcd0")).rect(x, 3, 3, 1, hex("#9a9690")).rect(x + 1, 0, 1, 1, INK);
  return p.rect(8, 16, 10, 7, hex("#e8dc9a")).rect(10, 18, 6, 1, INK).rect(10, 20, 4, 1, INK);
}

/** Puddle of light or paint needs no outline: soft edged stain for floors and walls. */
export function grime(p: Px, seed: number, k = 0.2, s = 18) {
  return p.map((c, x, y) => mul(c, 1 - k * Math.max(0, fbm(x / s, y / s, 3, seed) - 0.45) * 2.4));
}

export function bottleRow(w: number, h: number, seed: number): Px {
  const p = new Px(w, h), r = rng(seed), c = ramp("#5a3a22", "#2f5a3a", "#c8d4d8", "#8a3a2a", "#3a4a7a", "#d8b060");
  for (let x = 0; x < w - 4; x += 5) { const q = r.pick(c), t = r.int(Math.round(h * 0.6), h - 2); p.rect(x, h - t, 4, t, (a) => mul(q, a === x ? 1.5 : a === x + 3 ? 0.65 : 1)).rect(x + 1, h - t - 2, 2, 3, mul(q, 0.9)).rect(x, h - Math.round(t * 0.6), 4, Math.round(t * 0.3), hex("#efe6d0")).rect(x + 1, h - Math.round(t * 0.5), 2, 1, hex("#b83a30")); }
  return p;
}

// quick sheets to look at while drawing: npx tsx art/tmp/fig.ts art/lib/clutter.ts out.png 4 "#2a3050" sheetA sheetB
const lay = (list: (Px | Painted)[], w: number, h: number) => { const o = new Px(w, h); let x = 2, y = 2, t = 0; for (const q of list) { const i = q instanceof Px ? q : q.img; if (x + i.w > w) { x = 2; y += t + 3; t = 0; } o.blit(i, x, y); x += i.w + 4; t = Math.max(t, i.h); } return o; };
export const sheetA = () => lay([bicycle(hex("#c8483a")), scooter(hex("#d8d4c8"), hex("#d23a2e")), crates(3, hex("#c8382e"), 4), trash(2, 3), cone(), flag("おにぎり", hex("#d8382e"), WHITE), menuBoard("本日", 3), umbrellas(2), planter(60, 4, hex("#f08ab0")), postbox(), mirror(), clerk(hex("#e8e4da"), hex("#d8433a"), hex("#2a1c24")), hotCase(), iceChest(), gasMeter(), fuseBox(), transformer(), tank(), aerial(30), dish(16), washing(40, 14, 5), directory(["3F占い", "2Fバー", "1F麺"], 5, 34), plate("居酒屋", hex("#8a5a34"), hex("#fff0d0"), { vertical: true }), bottleRow(40, 16, 3)], 300, 170);
export const sheetB = () => lay([block(150, 160, hex("#6a7190"), 5), block(120, 160, hex("#7d6472"), 17, { balcony: 0.7 })], 290, 170);
