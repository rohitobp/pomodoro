import { type RGB, bayer4, clamp, mix } from "./color";
import { cells, hash2, vnoise } from "./noise";
import { type Pt, Px } from "./px";

/**
 * Pixel-art figures drawn by hand: every piece is an outline with a few flat tones inside, a dark line
 * where it covers another piece and hard highlights. There is no model behind it.
 */
/** x, y and, if it is a corner, 1. */
export type Knot = readonly [x: number, y: number, corner?: number];

/** Smooth line through the knots, sharp at the corners. */
export function curve(k: readonly Knot[], closed = false): Pt[] {
  const n = k.length, out: Pt[] = [];
  const at = (i: number) => (closed ? k[((i % n) + n) % n] : k[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const b = at(i), c = at(i + 1), a = b[2] ? b : at(i - 1), d = c[2] ? c : at(i + 2);
    const steps = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5));
    for (let s = 0; s < steps; s++) {
      const u = s / steps, u2 = u * u, u3 = u2 * u;
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push([k[n - 1][0], k[n - 1][1]]);
  return out;
}

/** What a piece is made of. Tones go from the darkest to the lightest. */
export type Stuff = {
  tones: readonly RGB[];
  /** Tone where the light neither falls nor misses, 0..1 */
  mid?: number;
  /** How much the light changes it */
  gain?: number;
  /** Hard reflections, as on polished metal */
  shine?: number;
  /** Light that comes back from the other side */
  back?: number;
  /** Speckle that breaks up big surfaces */
  grit?: number;
  /** Broken into flat faces of this size, as rock is */
  facet?: number;
  /** Colour of the line around it */
  line?: RGB;
  dither?: number;
};
export type Light = { x: number; y: number; z: number };
type Opts = {
  /** Pixels that the edge takes to turn towards the viewer. Small = flat piece with a bevel. */
  round?: number;
  /** Leans the whole piece towards one side */
  tilt?: readonly [number, number];
  mid?: number;
  /** Extra tone for each pixel, -1..1 */
  add?: (x: number, y: number) => number;
  /** No dark line where it covers other pieces */
  open?: boolean;
  only?: Uint8Array;
};

export class Ink {
  readonly p: Px;
  /** Everything drawn from now on is moved by this much. */
  dx = 0;
  dy = 0;
  /** Pixels of the last piece. Lines drawn with `on` stay inside. */
  mask: Uint8Array;
  light: Light = { x: -0.55, y: -0.7, z: 0.45 };

  constructor(readonly w: number, readonly h: number, readonly ox = 0, readonly oy = 0, readonly k = 1) {
    this.p = new Px(w, h);
    this.mask = new Uint8Array(w * h);
  }

  /** Turns the whole drawing around (0, 0), in radians. */
  turn = 0;
  to = (q: readonly number[]): Pt => {
    const x = (q[0] + this.dx) * this.k, y = (q[1] + this.dy) * this.k, c = Math.cos(this.turn), s = Math.sin(this.turn);
    return [this.ox + x * c - y * s, this.oy + x * s + y * c];
  };
  move(dx = 0, dy = 0) { this.dx = dx; this.dy = dy; return this; }

  /** A piece with an outline through the knots. */
  piece(knots: readonly Knot[], s: Stuff, o: Opts = {}) {
    return this.fill([curve(knots, true).map(this.to)], s, o);
  }
  oval(x: number, y: number, rx: number, ry: number, s: Stuff, o: Opts & { turn?: number } = {}) {
    const c = Math.cos(o.turn ?? 0), n = Math.sin(o.turn ?? 0);
    return this.fill([Array.from({ length: 40 }, (_, i): Pt => { const a = (i / 40) * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return this.to([x + u * c - v * n, y + u * n + v * c]); })], s, o);
  }
  /** A limb, a belt, a lock of hair: a line with a width at each knot. */
  band(knots: readonly (readonly [x: number, y: number, w: number])[], s: Stuff, o: Opts = {}) {
    const mid = curve(knots.map(([x, y]) => [x, y] as const)), len = [0];
    for (let i = 1; i < mid.length; i++) len.push(len[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
    const kn = [0];
    for (let i = 1; i < knots.length; i++) kn.push(kn[i - 1] + Math.hypot(knots[i][0] - knots[i - 1][0], knots[i][1] - knots[i - 1][1]));
    const total = kn[kn.length - 1] || 1, L: Pt[] = [], R: Pt[] = [];
    mid.forEach((p, i) => {
      const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const u = (len[i] / (len[len.length - 1] || 1)) * total;
      let j = 1;
      while (j < kn.length - 1 && kn[j] < u) j++;
      const f = clamp((u - kn[j - 1]) / (kn[j] - kn[j - 1] || 1)), w = (knots[j - 1][2] + (knots[j][2] - knots[j - 1][2]) * f) / 2;
      const nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w;
      L.push(this.to([p[0] + nx, p[1] + ny]));
      R.unshift(this.to([p[0] - nx, p[1] - ny]));
    });
    return this.fill([[...L, ...R]], s, o);
  }

  private fill(rings: Pt[][], s: Stuff, o: Opts) {
    const { w, h, p } = this, m = new Uint8Array(w * h);
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    const probe = new Px(w, h);
    probe.poly(rings, (x, y) => {
      if (o.only && !o.only[y * w + x]) return null;
      m[y * w + x] = 1;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      return null;
    });
    this.mask = m;
    if (x1 < x0) return this;
    // the line around it, over what was there before
    if (!o.open)
      for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1 + 1); y++)
        for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) {
          const i = y * w + x;
          if (m[i] || !p.d[i * 4 + 3]) continue;
          if ((x && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y && m[i - w]) || (y < h - 1 && m[i + w])) p.set(x, y, s.line ?? s.tones[0]);
        }
    // distance to the edge, capped
    const round = (o.round ?? 7) * this.k, bw = x1 - x0 + 3, bh = y1 - y0 + 3, d = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const X = x + x0 - 1, Y = y + y0 - 1; d[y * bw + x] = X >= 0 && Y >= 0 && X < w && Y < h && m[Y * w + X] ? 1e4 : 0; }
    const pass = (i: number, j: number, c: number) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
    for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) { const i = y * bw + x; pass(i, i - 1, 1); pass(i, i - bw, 1); pass(i, i - bw - 1, 1.414); pass(i, i - bw + 1, 1.414); }
    for (let y = bh - 2; y > 0; y--) for (let x = bw - 2; x > 0; x--) { const i = y * bw + x; pass(i, i + 1, 1); pass(i, i + bw, 1); pass(i, i + bw + 1, 1.414); pass(i, i + bw - 1, 1.414); }
    let H = new Float32Array(bw * bh);
    for (let i = 0; i < d.length; i++) { const q = clamp(1 - d[i] / round); H[i] = Math.sqrt(1 - q * q) * round; }
    for (let r = 0; r < 2; r++) {
      const N = H.slice();
      for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) { const i = y * bw + x; if (d[i]) N[i] = (H[i] * 4 + H[i - 1] + H[i + 1] + H[i - bw] + H[i + bw]) / 8; }
      H = N;
    }
    const L = this.light, ll = Math.hypot(L.x, L.y, L.z), [tx, ty] = o.tilt ?? [0, 0];
    const tones = s.tones, top = tones.length - 1;
    for (let y = 1; y < bh - 1; y++)
      for (let x = 1; x < bw - 1; x++) {
        const i = y * bw + x, X = x + x0 - 1, Y = y + y0 - 1;
        if (!d[i]) continue;
        let nx = -(H[i + 1] - H[i - 1]) / 2 + tx, ny = -(H[i + bw] - H[i - bw]) / 2 + ty, nz = 1;
        if (s.facet) {
          const z = s.facet * this.k, [a, b, id] = cells(X / z + vnoise(X / 5, Y / 5, 3) * 0.5, Y / (z * 0.8) + vnoise(X / 5, Y / 5, 9) * 0.5, 17);
          nx = nx * 0.7 + (hash2(id * 9999, 1, 3) - 0.5) * 1.1; ny = ny * 0.7 + (hash2(id * 9999, 2, 3) - 0.55) * 1.1;
          if (b - a < 0.06 && vnoise(X / 7, Y / 7, 23) > 0.56) { nz = 0.2; nx = -L.x; ny = -L.y; }
        }
        const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        const lit = (nx * L.x + ny * L.y + nz * L.z) / ll, flat = L.z / ll;
        let t = (o.mid ?? s.mid ?? 0.45) + (lit - flat) * (s.gain ?? 0.8);
        if (s.shine) {
          // half way between the light and the eye
          const hz = L.z / ll + 1, hl = Math.hypot(L.x / ll, L.y / ll, hz), g = Math.max(0, (nx * L.x / ll + ny * L.y / ll + nz * hz) / hl);
          t += s.shine * g ** 26;
        }
        if (s.back) t += s.back * Math.max(0, -(nx * L.x + ny * L.y) / ll - 0.45);
        if (s.grit) t += (vnoise(X * 0.5, Y * 0.5, 31) - 0.5) * s.grit + (hash2(X, Y, 7) - 0.5) * s.grit * 0.4;
        if (o.add) t += o.add(X, Y);
        const v = clamp(t) * top, f = Math.floor(v), e = 0.5 + (bayer4(X, Y) - 0.5) * (s.dither ?? 0.3);
        p.set(X, Y, tones[Math.min(top, v - f > e ? f + 1 : f)]);
      }
    return this;
  }

  /** A line inside the last piece, for folds, joints and seams. `w` in pixels. */
  on(knots: readonly Knot[], c: RGB, w = 1, w1 = w) {
    const keep = this.mask;
    this.stroke(knots, (x, y) => (keep[y * this.w + x] ? c : null), w, w1);
    return this;
  }
  /** A groove: a dark line with a light edge beside it. */
  seam(knots: readonly Knot[], dark: RGB, light?: RGB, dx = 0, dy = 1) {
    if (light) this.on(knots.map(([x, y, c]) => [x + dx / this.k, y + dy / this.k, c] as Knot), light);
    return this.on(knots, dark);
  }
  /** A line anywhere. */
  stroke(knots: readonly Knot[], c: RGB | ((x: number, y: number) => RGB | null), w = 1, w1 = w) {
    const pts = curve(knots).map(this.to);
    if (Math.max(w, w1) <= 1.01) this.p.path(pts.map(([x, y]): Pt => [Math.floor(x), Math.floor(y)]), c);
    else this.p.taper(pts, w, w1, c);
    return this;
  }
  dot(x: number, y: number, c: RGB, w = 1, h = 1) {
    const [a, b] = this.to([x, y]);
    this.p.rect(Math.floor(a), Math.floor(b), w, h, c);
    return this;
  }
  /** Rings of mail over the last piece. */
  mail(dark: RGB, light: RGB) {
    const { w, mask, p } = this;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const x = i % w, y = (i - x) / w, q = (x + (y >> 1) * 2) & 3;
      if (y & 1) { if (q === 0) p.set(x, y, dark); } else if (q === 1) p.set(x, y, mix(p.get(x, y), light, 0.55));
    }
    return this;
  }
  /** Marks where this picture has something. */
  shape() {
    const m = new Uint8Array(this.w * this.h);
    for (let i = 0; i < m.length; i++) m[i] = this.p.d[i * 4 + 3] ? 1 : 0;
    return m;
  }
  /** Dark line around everything, and light on the edges that look towards (dx, dy). */
  edge(line: RGB | null, rim?: { dx: number; dy: number; c: RGB; k?: number; where?: (x: number, y: number) => number }) {
    if (rim) this.p.rim(rim.dx, rim.dy, (c, x, y) => mix(c, rim.c, (rim.k ?? 1) * (rim.where?.(x, y) ?? 1)));
    if (line) this.p.outline(line);
    return this;
  }
}
