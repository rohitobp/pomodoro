import { type RGB, clamp, bayer4 } from "./color";

/** A fill is a flat colour or a function that decides the colour of each pixel (null = leave it). */
export type Fill = RGB | ((x: number, y: number) => RGB | null);
export type Pt = readonly [number, number];

/** A small RGBA image with hard-edged drawing tools. Nothing here is ever anti-aliased. */
export class Px {
  readonly w: number;
  readonly h: number;
  readonly d: Uint8ClampedArray;

  constructor(w: number, h: number, data?: Uint8ClampedArray) {
    this.w = Math.round(w);
    this.h = Math.round(h);
    this.d = data ?? new Uint8ClampedArray(this.w * this.h * 4);
  }

  clone() {
    return new Px(this.w, this.h, new Uint8ClampedArray(this.d));
  }

  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  alpha(x: number, y: number) {
    return this.inside(x, y) ? this.d[(y * this.w + x) * 4 + 3] : 0;
  }

  get(x: number, y: number): RGB {
    const i = (clamp(y, 0, this.h - 1) * this.w + clamp(x, 0, this.w - 1)) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2]];
  }

  set(x: number, y: number, c: RGB, a = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return this;
    const i = (y * this.w + x) * 4;
    const d = this.d;
    if (a >= 1 || d[i + 3] === 0) {
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = a >= 1 ? 255 : a * 255;
      return this;
    }
    d[i] += (c[0] - d[i]) * a;
    d[i + 1] += (c[1] - d[i + 1]) * a;
    d[i + 2] += (c[2] - d[i + 2]) * a;
    d[i + 3] = Math.max(d[i + 3], a * 255);
    return this;
  }

  erase(x: number, y: number) {
    if (this.inside(x, y)) this.d[(y * this.w + x) * 4 + 3] = 0;
  }

  /** Paint through a fill at one pixel. */
  put(x: number, y: number, f: Fill, a = 1) {
    if (!this.inside(x, y)) return this;
    const c = typeof f === "function" ? f(x, y) : f;
    return c ? this.set(x, y, c, a) : this;
  }

  /** Add light to a pixel that already has paint on it. */
  light(x: number, y: number, c: RGB, k = 1) {
    if (!this.inside(x, y)) return;
    const i = (y * this.w + x) * 4;
    if (!this.d[i + 3]) return;
    this.d[i] += c[0] * k;
    this.d[i + 1] += c[1] * k;
    this.d[i + 2] += c[2] * k;
  }

  each(fn: (x: number, y: number, i: number) => void) {
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i += 4) fn(x, y, i);
    return this;
  }

  /** Recolour every painted pixel. */
  map(fn: (c: RGB, x: number, y: number) => RGB | null) {
    return this.each((x, y, i) => {
      if (!this.d[i + 3]) return;
      const c = fn([this.d[i], this.d[i + 1], this.d[i + 2]], x, y);
      if (!c) this.d[i + 3] = 0;
      else {
        this.d[i] = c[0];
        this.d[i + 1] = c[1];
        this.d[i + 2] = c[2];
      }
    });
  }

  rect(x: number, y: number, w: number, h: number, f: Fill, a = 1) {
    x = Math.round(x);
    y = Math.round(y);
    const x0 = Math.max(0, x);
    const x1 = Math.min(this.w, x + Math.round(w));
    const y1 = Math.min(this.h, y + Math.round(h));
    const d = this.d;
    const fn = typeof f === "function" ? f : null;
    let c: RGB | null = fn ? null : (f as RGB);
    for (let j = Math.max(0, y); j < y1; j++)
      for (let i = x0, k = (j * this.w + x0) * 4; i < x1; i++, k += 4) {
        if (fn) {
          c = fn(i, j);
          if (!c) continue;
        }
        if (a < 1) this.set(i, j, c!, a);
        else {
          d[k] = c![0];
          d[k + 1] = c![1];
          d[k + 2] = c![2];
          d[k + 3] = 255;
        }
      }
    return this;
  }

  frame(x: number, y: number, w: number, h: number, f: Fill, t = 1) {
    this.rect(x, y, w, t, f).rect(x, y + h - t, w, t, f);
    return this.rect(x, y + t, t, h - 2 * t, f).rect(x + w - t, y + t, t, h - 2 * t, f);
  }

  /** Rounded rectangle with a stepped pixel corner. */
  round(x: number, y: number, w: number, h: number, r: number, f: Fill) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const dx = i < r ? r - i - 0.5 : i >= w - r ? i - (w - r) + 0.5 : 0;
        const dy = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0;
        if (dx * dx + dy * dy <= r * r) this.put(Math.round(x) + i, Math.round(y) + j, f);
      }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, f: Fill, a = 1) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.put(x, y, f, a);
      }
    return this;
  }

  /** Filled polygon, sampled at pixel centres. Several rings are combined even-odd (for holes). */
  poly(pts: readonly Pt[] | readonly (readonly Pt[])[], f: Fill, a = 1) {
    const rings = (typeof pts[0]?.[0] === "number" ? [pts] : pts) as readonly (readonly Pt[])[];
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const r of rings)
      for (const p of r) {
        y0 = Math.min(y0, p[1]);
        y1 = Math.max(y1, p[1]);
      }
    const xs: number[] = [];
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) {
      const yc = y + 0.5;
      xs.length = 0;
      for (const r of rings)
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
          const p = r[i];
          const q = r[j];
          if (p[1] > yc !== q[1] > yc) xs.push(p[0] + ((yc - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
        }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const from = Math.max(0, Math.ceil(xs[k] - 0.5));
        const to = Math.min(this.w - 1, Math.ceil(xs[k + 1] - 0.5) - 1);
        for (let x = from; x <= to; x++) this.put(x, y, f, a);
      }
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, f: Fill, t = 1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    const o = Math.floor((t - 1) / 2);
    for (;;) {
      if (t <= 1) this.put(x0, y0, f);
      else this.rect(x0 - o, y0 - o, t, t, f);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) {
        e += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        e += dx;
        y0 += sy;
      }
    }
    return this;
  }

  path(pts: readonly Pt[], f: Fill, t = 1, close = false) {
    for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], f, t);
    if (close) this.line(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], f, t);
    return this;
  }

  /** Hanging cable between two points. */
  cable(x0: number, y0: number, x1: number, y1: number, sag: number, f: Fill, t = 1) {
    const pts: Pt[] = [];
    const n = Math.max(8, Math.round(Math.abs(x1 - x0) / 5));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      pts.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)]);
    }
    return this.path(pts, f, t);
  }

  /** Tapered stroke along a path: used for branches, tails and limbs. */
  taper(pts: readonly Pt[], w0: number, w1: number, f: Fill) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let at = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const l = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.ceil(l * 1.5));
      for (let k = 0; k <= n; k++) {
        const r = (w0 + (w1 - w0) * ((at + (l * k) / n) / len)) / 2;
        const x = ax + ((bx - ax) * k) / n;
        const y = ay + ((by - ay) * k) / n;
        if (r <= 0.6) this.put(Math.floor(x), Math.floor(y), f);
        else this.ellipse(x, y, r, r, f);
      }
      at += l;
    }
    return this;
  }

  blit(src: Px, x: number, y: number, o: { flipX?: boolean; flipY?: boolean; a?: number; map?: (c: RGB, x: number, y: number) => RGB | null } = {}) {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        const si = ((o.flipY ? src.h - 1 - j : j) * src.w + (o.flipX ? src.w - 1 - i : i)) * 4;
        const al = src.d[si + 3];
        if (!al) continue;
        let c: RGB | null = [src.d[si], src.d[si + 1], src.d[si + 2]];
        if (o.map) c = o.map(c, i, j);
        if (c) this.set(x + i, y + j, c, (al / 255) * (o.a ?? 1));
      }
    return this;
  }

  /** Draw a 1px outline around everything already painted. */
  outline(c: Fill, diagonal = false) {
    const src = this.clone();
    const on = (x: number, y: number) => src.alpha(x, y) > 127;
    return this.each((x, y) => {
      if (on(x, y)) return;
      if (
        on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ||
        (diagonal && (on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1)))
      )
        this.put(x, y, c);
    });
  }

  /** Recolour painted pixels whose neighbour at (dx, dy) is empty: rim light and under-shadow. */
  rim(dx: number, dy: number, fn: (c: RGB, x: number, y: number) => RGB) {
    const src = this.clone();
    return this.each((x, y, i) => {
      if (src.d[i + 3] < 128 || src.alpha(x + dx, y + dy) > 127) return;
      const c = fn([src.d[i], src.d[i + 1], src.d[i + 2]], x, y);
      this.d[i] = c[0];
      this.d[i + 1] = c[1];
      this.d[i + 2] = c[2];
    });
  }

  crop(x: number, y: number, w: number, h: number) {
    const o = new Px(w, h);
    for (let j = 0; j < o.h; j++)
      for (let i = 0; i < o.w; i++) {
        if (!this.inside(x + i, y + j)) continue;
        const s = ((y + j) * this.w + x + i) * 4;
        o.d.set(this.d.subarray(s, s + 4), (j * o.w + i) * 4);
      }
    return o;
  }

  /** Smallest rectangle that holds every visible pixel. */
  bounds(min = 0) {
    let x0 = this.w;
    let y0 = this.h;
    let x1 = -1;
    let y1 = -1;
    this.each((x, y, i) => {
      if (this.d[i + 3] > min) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    });
    return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
}

/** Soft round glow as stepped, dithered rings. Returns an image meant to be added to the scene. */
export function glow(r: number, c: RGB, power = 1, steps = 7, falloff = 2): Px {
  const s = Math.ceil(r) * 2 + 1;
  const g = new Px(s, s);
  const m = (s - 1) / 2;
  g.each((x, y, i) => {
    const d = Math.hypot(x - m, y - m) / r;
    if (d >= 1) return;
    const v = Math.pow(1 - d, falloff) * power * steps;
    const q = (Math.floor(v) + (v % 1 > bayer4(x, y) ? 1 : 0)) / steps;
    if (q <= 0) return;
    g.d[i] = c[0] * q;
    g.d[i + 1] = c[1] * q;
    g.d[i + 2] = c[2] * q;
    g.d[i + 3] = 255;
  });
  return g;
}
