import sharp from "sharp";
import { type RGB, clamp, smooth, toLinear } from "./color";
import { hash2, rng, vnoise } from "./noise";
import { Px } from "./px";
import type { Shot } from "./sdf";

/**
 * Oil painting. A Board holds wet colour and how thick it lies. Strokes have bristles, pick up a little of
 * what is around and run dry. `copy` looks at a model (a guide) and paints it from big brushes to small
 * ones, going back only where the painting does not look like the model yet, the way people do it.
 */
export type Guide = { w: number; h: number; /** 0..255, three numbers in a pixel */ c: Float32Array; /** 0 where there is nothing to paint */ a?: Float32Array };
export type Stroke = { p: number[]; w: number; seed: number; a: number; sx: number; sy: number; blur: number; jit: number; dry: number };
type StrokeOpts = { a?: number; seed?: number; jit?: number; dry?: number; taper?: number };

export const guide = (w: number, h: number, f: (x: number, y: number) => RGB | null): Guide => {
  const c = new Float32Array(w * h * 3), a = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = f(x, y);
      if (!v) continue;
      const i = y * w + x;
      a[i] = 1;
      c[i * 3] = v[0]; c[i * 3 + 1] = v[1]; c[i * 3 + 2] = v[2];
    }
  return { w, h, c, a };
};
export const cloneGuide = (g: Guide): Guide => ({ ...g, c: g.c.slice(), a: g.a?.slice() });

/** Film curve: keeps colour in the lights and depth in the darks. */
const film = (v: number) => {
  const x = Math.max(0, v);
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
};
export const tone = (r: number, g: number, b: number, ex = 1): RGB => [255 * film(r * ex) ** (1 / 2.2), 255 * film(g * ex) ** (1 / 2.2), 255 * film(b * ex) ** (1 / 2.2)];

/** Puts a lit sculpture on top of a guide. `mix` says how much of each group of lamps is on. */
export function lay(g: Guide, s: Shot, o: { x?: number; y?: number; mix?: Record<string, number>; base?: number; exposure?: number; only?: (id: number) => boolean; air?: { c: RGB; from: number; to: number; max: number } } = {}) {
  const x0 = Math.round(o.x ?? 0), y0 = Math.round(o.y ?? 0);
  const groups = Object.entries(o.mix ?? {}).filter(([n, k]) => k && s.groups[n]);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const i = y * s.w + x, X = x + x0, Y = y + y0;
      if (!s.id[i] || X < 0 || Y < 0 || X >= g.w || Y >= g.h || (o.only && !o.only(s.id[i]))) continue;
      const v = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        v[c] = s.base[i * 3 + c] * (o.base ?? 1);
        for (const [n, k] of groups) v[c] += s.groups[n][i * 3 + c] * k;
      }
      const t = tone(v[0], v[1], v[2], o.exposure ?? 1);
      const f = o.air ? clamp((s.depth[i] - o.air.from) / (o.air.to - o.air.from)) * o.air.max : 0;
      const j = Y * g.w + X;
      if (g.a) g.a[j] = 1;
      for (let c = 0; c < 3; c++) g.c[j * 3 + c] = t[c] * (1 - f) + (o.air ? o.air.c[c] * f : 0);
    }
  return g;
}

/** Three quick passes of an average look like a real blur. Empty places do not count. */
export function blur(src: Float32Array, w: number, h: number, ch: number, r: number, a?: Float32Array) {
  r = Math.round(r);
  if (r < 1) return src;
  const n = w * h, out = new Float32Array(src.length);
  const wt = a ? a.slice() : new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) out[i * ch + c] = src[i * ch + c] * wt[i];
  const pass = (buf: Float32Array, m: number) => {
    const line = new Float32Array(Math.max(w, h));
    for (const across of [true, false]) {
      const [N, M, st, sm] = across ? [w, h, m, w * m] : [h, w, w * m, m];
      for (let q = 0; q < M; q++)
        for (let c = 0; c < m; c++) {
          const o = q * sm + c;
          let sum = 0;
          for (let k = -r; k <= r; k++) sum += k >= 0 && k < N ? buf[o + k * st] : 0;
          for (let k = 0; k < N; k++) {
            line[k] = sum;
            sum += (k + r + 1 < N ? buf[o + (k + r + 1) * st] : 0) - (k - r >= 0 ? buf[o + (k - r) * st] : 0);
          }
          for (let k = 0; k < N; k++) buf[o + k * st] = line[k] / (2 * r + 1);
        }
    }
  };
  for (let k = 0; k < 2; k++) { pass(out, ch); pass(wt, 1); }
  for (let i = 0; i < n; i++) if (wt[i] > 1e-4) for (let c = 0; c < ch; c++) out[i * ch + c] /= wt[i];
  return out;
}
export const softened = (g: Guide, r: number): Guide => ({ ...g, c: blur(g.c, g.w, g.h, 3, r, g.a) });

/** The way things run in a picture: along edges, folds and limbs. Gives an angle for each pixel, and how sure it is. */
function flow(g: Guide, r: number) {
  const { w, h } = g, n = w * h, L = new Float32Array(n), t = new Float32Array(n * 3);
  const c = blur(g.c, w, h, 3, 1, g.a);
  for (let i = 0; i < n; i++) L[i] = g.a && g.a[i] < 0.5 ? -40 : c[i * 3] * 0.3 + c[i * 3 + 1] * 0.59 + c[i * 3 + 2] * 0.11;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = L[i + 1 - w] + 2 * L[i + 1] + L[i + 1 + w] - L[i - 1 - w] - 2 * L[i - 1] - L[i - 1 + w];
      const gy = L[i + w - 1] + 2 * L[i + w] + L[i + w + 1] - L[i - w - 1] - 2 * L[i - w] - L[i - w + 1];
      t[i * 3] = gx * gx; t[i * 3 + 1] = gy * gy; t[i * 3 + 2] = gx * gy;
    }
  const s = blur(t, w, h, 3, r), ang = new Float32Array(n), sure = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const E = s[i * 3], G = s[i * 3 + 1], F = s[i * 3 + 2];
    ang[i] = 0.5 * Math.atan2(2 * F, E - G) + Math.PI / 2;
    const q = Math.hypot(E - G, 2 * F);
    sure[i] = (q / (E + G + 60)) * smooth(20, 400, E + G);
  }
  return { ang, sure };
}

export type Pass = { size: number; /** Length in brush widths */ len?: number; /** How different it has to be to paint again there, 0..255 */ fix?: number; a?: number; jit?: number; dry?: number; gap?: number; curve?: number };
export type CopyOpts = { seed?: number; passes: Pass[]; /** Direction where the picture does not say: an angle for each place */ way?: (x: number, y: number) => number; /** 0..1: insist on that direction */ insist?: (x: number, y: number) => number; /** Extra care for a place: below 1 it looks closer */ care?: (x: number, y: number) => number; jit?: number };

export class Board {
  readonly c: Float32Array;
  readonly a: Float32Array;
  /** Thickness of the paint. */
  readonly t: Float32Array;
  constructor(readonly w: number, readonly h: number, ground?: RGB | ((x: number, y: number) => RGB)) {
    this.c = new Float32Array(w * h * 3);
    this.a = new Float32Array(w * h);
    this.t = new Float32Array(w * h);
    if (!ground) return;
    this.a.fill(1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.c.set(typeof ground === "function" ? ground(x, y) : ground, (y * w + x) * 3);
  }

  /** One stroke along points [x, y, x, y…]. */
  stroke(p: readonly number[], width: number, col: RGB, o: StrokeOpts = {}) {
    const { w, h } = this, R = width / 2, A = o.a ?? 0.92, seed = (o.seed ?? 1) | 0, jit = o.jit ?? 10, dry = o.dry ?? 0.45, taper = o.taper ?? 0.25;
    const n = p.length / 2;
    const len = [0];
    let x0 = p[0], x1 = p[0], y0 = p[1], y1 = p[1];
    for (let i = 1; i < n; i++) {
      len.push(len[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]));
      x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); y0 = Math.min(y0, p[i * 2 + 1]); y1 = Math.max(y1, p[i * 2 + 1]);
    }
    const total = len[n - 1] + 0.001;
    const hair = Math.max(1, Math.min(9, width / 1.8));
    const X1 = Math.min(w - 1, Math.ceil(x1 + R)), Y1 = Math.min(h - 1, Math.ceil(y1 + R));
    for (let y = Math.max(0, Math.floor(y0 - R)); y <= Y1; y++)
      for (let x = Math.max(0, Math.floor(x0 - R)); x <= X1; x++) {
        let best = (R + 1) ** 2, u = 0, v = 0;
        for (let i = 1; i < n; i++) {
          const ax = p[i * 2 - 2], ay = p[i * 2 - 1], bx = p[i * 2] - ax, by = p[i * 2 + 1] - ay;
          const q = bx * bx + by * by || 1e-6;
          const t = clamp(((x - ax) * bx + (y - ay) * by) / q);
          const ex = x - ax - bx * t, ey = y - ay - by * t, d = ex * ex + ey * ey;
          if (d < best) { best = d; u = len[i - 1] + Math.sqrt(q) * t; v = Math.sqrt(d) * (bx * ey - by * ex < 0 ? -1 : 1); }
        }
        const f = u / total;
        const r = R * (taper ? Math.min(1, 0.45 + f / taper, 0.2 + (1 - f) / taper) : 1);
        const e = r + 0.5 - Math.sqrt(best);
        if (e <= 0) continue;
        const b = width < 2.5 ? 0.8 : vnoise((v / width + 0.5) * hair * 2 + 9, u * 0.03 + 3, seed);
        const s = A * Math.min(1, e) * (width < 2.5 ? 1 : smooth(dry * f * 1.15 - 0.12, dry * f * 1.15 + 0.16, b));
        if (s < 0.01) continue;
        const i = y * w + x, j = i * 3, a0 = this.a[i], a1 = s + a0 * (1 - s), k = s / a1;
        const lift = (b - 0.5) * jit * 2;
        this.c[j] += (col[0] + lift - this.c[j]) * k;
        this.c[j + 1] += (col[1] + lift - this.c[j + 1]) * k;
        this.c[j + 2] += (col[2] + lift * 0.9 - this.c[j + 2]) * k;
        this.a[i] = a1;
        // ridges between the bristles, and paint pushed out to the edges
        const thick = Math.min(1.6, 0.35 + width * 0.05) * (0.45 + b * 0.8 + (e < 2 ? 0.35 : 0));
        this.t[i] += (thick - this.t[i]) * s;
      }
    return this;
  }

  /** Paints what a guide shows. Returns the strokes, to paint the same picture again in another light. */
  copy(g: Guide, o: CopyOpts): Stroke[] {
    const { w, h } = this, r = rng(o.seed ?? 7), done: Stroke[] = [];
    for (const [pi, ps] of o.passes.entries()) {
      const size = ps.size, soft = softened(g, size * 0.32), { ang, sure } = flow(g, Math.max(2, size * 0.5));
      const gap = Math.max(1.5, size * (ps.gap ?? 0.62)), fix = ps.fix ?? 0;
      const spots: [number, number][] = [];
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) spots.push([x + (r() - 0.5) * gap, y + (r() - 0.5) * gap]);
      for (let i = spots.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [spots[i], spots[k]] = [spots[k], spots[i]]; }
      for (const [X, Y] of spots) {
        const x = clamp(Math.floor(X), 0, w - 1), y = clamp(Math.floor(Y), 0, h - 1), i = y * w + x, j = i * 3;
        if (g.a && g.a[i] < 0.5) continue;
        const col = soft.c;
        if (fix && this.a[i] > 0.5) {
          const d = Math.abs(col[j] - this.c[j]) + Math.abs(col[j + 1] - this.c[j + 1]) + Math.abs(col[j + 2] - this.c[j + 2]);
          if (d < fix * 3 * (o.care?.(x, y) ?? 1)) continue;
        }
        const pts = [X, Y];
        const L = size * (ps.len ?? 4) * r.range(0.6, 1.25), seg = Math.max(2, Math.min(size * 1.1, L / 3));
        let px = X, py = Y, dir = 0;
        for (let s = 0; s * seg < L && s < 12; s++) {
          const q = clamp(Math.floor(py), 0, h - 1) * w + clamp(Math.floor(px), 0, w - 1);
          if (s) {
            if (g.a && g.a[q] < 0.5) break;
            const e = Math.abs(col[q * 3] - col[j]) + Math.abs(col[q * 3 + 1] - col[j + 1]) + Math.abs(col[q * 3 + 2] - col[j + 2]);
            if (e > 46) break;
          }
          let a = ang[q];
          if (o.way) {
            const k = clamp((1 - sure[q]) * 1.3 - 0.15 + (o.insist?.(px, py) ?? 0)), v = o.way(px, py);
            // halfway between two directions that have no sign
            a = 0.5 * Math.atan2(Math.sin(2 * a) * (1 - k) + Math.sin(2 * v) * k, Math.cos(2 * a) * (1 - k) + Math.cos(2 * v) * k);
          }
          if (!s) dir = a + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.24;
          else {
            if (Math.cos(a - dir) < 0) a += Math.PI;
            dir += Math.atan2(Math.sin(a - dir), Math.cos(a - dir)) * (ps.curve ?? 0.8);
          }
          px += Math.cos(dir) * seg; py += Math.sin(dir) * seg;
          pts.push(px, py);
        }
        if (pts.length < 4) pts.push(X + Math.cos(dir) * size * 0.5, Y + Math.sin(dir) * size * 0.5);
        const st: Stroke = { p: pts, w: size * r.range(0.75, 1.15), seed: (r() * 1e9) | 0, a: ps.a ?? 0.9, sx: x, sy: y, blur: pi, jit: (ps.jit ?? 1) * (o.jit ?? 9), dry: ps.dry ?? 0.5 };
        done.push(st);
        this.stroke(pts, st.w, [col[j], col[j + 1], col[j + 2]], st);
      }
    }
    return done;
  }

  /** Draws the small things of the model back over the strokes, as with a thin brush. `where` says how much, 0..1. */
  draw(g: Guide, r: number, k: number, where?: (x: number, y: number) => number) {
    const s = blur(g.c, g.w, g.h, 3, r, g.a);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x, q = k * (where ? where(x, y) : 1);
        if (q <= 0 || (g.a && g.a[i] < 0.5)) continue;
        for (let j = i * 3; j < i * 3 + 3; j++) this.c[j] = clamp(this.c[j] + clamp(g.c[j] - s[j], -90, 110) * q, 0, 255);
      }
    return this;
  }
  /** Takes away what went too far over the edge of the model. */
  trim(g: Guide, reach = 2) {
    const m = blur(g.a!, g.w, g.h, 1, reach);
    for (let i = 0; i < m.length; i++) if (g.a![i] < 0.5) this.a[i] *= smooth(0.12, 0.4, m[i]);
    return this;
  }

  /** Lays another board on top of this one. */
  put(o: Board, x0 = 0, y0 = 0) {
    for (let y = 0; y < o.h; y++)
      for (let x = 0; x < o.w; x++) {
        const X = x + x0, Y = y + y0, k = y * o.w + x, s = o.a[k];
        if (s < 0.004 || X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        const i = Y * this.w + X, a = s + this.a[i] * (1 - s), q = s / a;
        for (let c = 0; c < 3; c++) this.c[i * 3 + c] += (o.c[k * 3 + c] - this.c[i * 3 + c]) * q;
        this.a[i] = a;
        this.t[i] += (o.t[k] - this.t[i]) * s;
      }
    return this;
  }

  /** The same strokes, looking at another guide of the same picture. */
  again(strokes: Stroke[], g: Guide, passes: Pass[]) {
    const soft = passes.map((p) => softened(g, p.size * 0.32).c);
    for (const s of strokes) {
      const j = (s.sy * this.w + s.sx) * 3, c = soft[s.blur];
      this.stroke(s.p, s.w, [c[j], c[j + 1], c[j + 2]], s);
    }
    return this;
  }

  /** Light over the ridges of the paint, the weave of the cloth and a little grain. */
  finish(o: { ridge?: number; weave?: number; grain?: number; seed?: number } = {}) {
    const { w, h } = this, p = new Px(w, h), t = blur(this.t, w, h, 1, 0), k = o.ridge ?? 13, wv = o.weave ?? 2.2, gr = o.grain ?? 5;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, a = this.a[i];
        if (a < 0.004) continue;
        const r = x + 1 < w ? t[i + 1] : t[i], d = y + 1 < h ? t[i + w] : t[i];
        const l = this.a[i] > 0.98 ? clamp((t[i] - r) * 0.7 + (t[i] - d), -1.2, 1.2) * -k : 0;
        const weave = (((x + (y >> 1)) & 3) < 2 ? 1 : -1) * ((y & 3) < 2 ? 1 : -1) * wv * 0.5;
        const g = (hash2(x, y, o.seed ?? 5) + hash2(x >> 1, y >> 1, 77) * 0.7 - 0.85) * gr;
        const j = i * 3, lum = (this.c[j] + this.c[j + 1] + this.c[j + 2]) / 765;
        const m = (l + weave) * (0.35 + lum) + g * (0.6 + 0.5 * (1 - lum));
        const q = i * 4;
        p.d[q] = this.c[j] + m; p.d[q + 1] = this.c[j + 1] + m; p.d[q + 2] = this.c[j + 2] + m * 0.95; p.d[q + 3] = a * 255;
      }
    return p;
  }
  guide(): Guide {
    return { w: this.w, h: this.h, c: this.c.slice(), a: this.a.slice() };
  }
}

export async function look(p: Px | Guide, file: string, width?: number) {
  let img: Px;
  if ("d" in p) img = p;
  else {
    img = new Px(p.w, p.h);
    for (let i = 0; i < p.w * p.h; i++) { img.d.set([p.c[i * 3], p.c[i * 3 + 1], p.c[i * 3 + 2], 255], i * 4); }
  }
  let s = sharp(Buffer.from(img.d.buffer, img.d.byteOffset, img.d.byteLength), { raw: { width: img.w, height: img.h, channels: 4 } }).flatten({ background: "#303540" });
  if (width) s = s.resize({ width });
  await s.png().toFile(file);
}
void toLinear;
