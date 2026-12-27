import { type RGB, mul } from "./color";
import { type Fill, type Pt, Px } from "./px";

/**
 * Figures built from overlapping flat shapes, the way animation cels are painted. Where a shape
 * covers another one, the one below gets a thin darker line. (0, 0) is a point of the figure, such
 * as the hips, and sits at (ox, oy) of the picture.
 */
export class Cel {
  readonly p: Px;
  /** Everything drawn from now on is moved by this much, for breathing and swaying. */
  dx = 0;
  dy = 0;
  /** Turn around a point, in radians. */
  private spin?: { x: number; y: number; c: number; s: number };

  /** `k` enlarges the figure around its point (ox, oy). */
  constructor(readonly w: number, readonly h: number, readonly ox: number, readonly oy: number, readonly k = 1) {
    this.p = new Px(w, h);
  }

  turn(a: number, x = 0, y = 0) {
    this.spin = a ? { x, y, c: Math.cos(a), s: Math.sin(a) } : undefined;
    return this;
  }

  at([x, y]: Pt): Pt {
    const r = this.spin;
    if (r) [x, y] = [r.x + (x - r.x) * r.c - (y - r.y) * r.s, r.y + (x - r.x) * r.s + (y - r.y) * r.c];
    return [this.ox + (x + this.dx) * this.k, this.oy + (y + this.dy) * this.k];
  }

  pts(list: readonly Pt[]): Pt[] {
    return list.map((p) => this.at(p));
  }

  /** Paint one shape on its own sheet and lay it over the figure. `line` is how dark the seam gets. */
  part(draw: (q: Px) => void, line = 0.6) {
    const q = new Px(this.w, this.h);
    draw(q);
    if (line < 1)
      q.each((x, y, i) => {
        if (q.d[i + 3] || !this.p.alpha(x, y)) return;
        if (q.alpha(x - 1, y) || q.alpha(x + 1, y) || q.alpha(x, y - 1) || q.alpha(x, y + 1)) this.p.set(x, y, mul(this.p.get(x, y), line));
      });
    this.p.blit(q, 0, 0);
    return this;
  }

  poly(list: readonly Pt[], f: Fill, line?: number) {
    return this.part((q) => q.poly(this.pts(list), f), line);
  }

  oval(x: number, y: number, rx: number, ry: number, f: Fill, line?: number) {
    const n = 28;
    return this.poly(Array.from({ length: n }, (_, i): Pt => [x + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry]), f, line);
  }

  /** Limb through a list of points, from width w0 to w1. */
  limb(list: readonly Pt[], w0: number, w1: number, f: Fill, line?: number) {
    return this.part((q) => q.taper(this.pts(list), w0 * this.k, w1 * this.k, f), line);
  }

  stroke(list: readonly Pt[], f: Fill) {
    this.p.path(this.pts(list), f);
    return this;
  }

  dot(x: number, y: number, c: RGB, w = 1, h = 1) {
    const [a, b] = this.at([x, y]);
    this.p.rect(Math.round(a), Math.round(b), w, h, c);
    return this;
  }
}
