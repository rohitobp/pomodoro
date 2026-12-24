import { type RGB, clamp, toLinear } from "./color";
import { display, step } from "./bake";
import { hash2 } from "./noise";
import { Px } from "./px";

/**
 * Painting with form. Every pixel remembers its colour, the direction its surface faces and how
 * near it is, so the whole picture can be lit by several lamps after it is drawn. Each lamp group
 * becomes a separate image, which lets the site make a campfire flicker over everything it touches.
 *
 * Axes: x right, y down, z towards the viewer. All in art pixels.
 */
export type V3 = readonly [number, number, number];
/** Colour at a pixel; `u` runs along a tube and `v` across it (-1..1). */
export type Paint = RGB | ((x: number, y: number, u: number, v: number) => RGB | null);
export type Part = {
  c: Paint;
  /** Strength of the highlight and how tight it is. */
  spec?: number;
  gloss?: number;
  /** Height noise in pixels, to roughen the surface. Same arguments as a paint function. */
  bump?: (x: number, y: number, u: number, v: number) => number;
  /** Base distance towards the viewer. */
  z?: number;
  /** Only paint where nothing nearer has been painted. */
  test?: boolean;
  /** Parts with the same id get no dark line between them. */
  id?: number;
  /** Light given off by the surface itself, 0..1 or a colour. */
  emit?: number | RGB;
  group?: string;
};
export type Light = {
  group?: string;
  color: RGB;
  power: number;
  /** Direction towards a far light, or the position of a near one. */
  dir?: V3;
  at?: V3;
  /** Distance at which a near light has lost half its strength. */
  reach?: number;
  /** Softens the edge between light and shade, 0..1. */
  wrap?: number;
  spec?: number;
  shadow?: number;
};
type LightOpts = { sky: RGB; ground: RGB; ambient: number; exposure?: number; ao?: number; outline?: number; size?: number; line?: number };

const norm = (x: number, y: number, z: number): [number, number, number] => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

export class Relief {
  readonly alb: Float32Array;
  readonly nrm: Float32Array;
  readonly z: Float32Array;
  readonly a: Uint8Array;
  readonly id: Int32Array;
  readonly spec: Float32Array;
  readonly gloss: Float32Array;
  readonly emit: Float32Array;
  private eg = new Map<string, Float32Array>();
  private next = 1;

  constructor(readonly w: number, readonly h: number) {
    const n = w * h;
    this.alb = new Float32Array(n * 3);
    this.nrm = new Float32Array(n * 3);
    this.z = new Float32Array(n).fill(-1e6);
    this.a = new Uint8Array(n);
    this.id = new Int32Array(n);
    this.spec = new Float32Array(n);
    this.gloss = new Float32Array(n);
    this.emit = new Float32Array(n * 3);
  }

  /** A fresh id, for parts that belong together. */
  newId() {
    return this.next++;
  }

  dot(x: number, y: number, nx: number, ny: number, nz: number, z: number, p: Part, id: number, u = 0, v = 0) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (p.test && this.z[i] > z) return;
    const c = typeof p.c === "function" ? p.c(x, y, u, v) : p.c;
    if (!c) return;
    if (p.bump) {
      const h0 = p.bump(x, y, u, v);
      nx -= p.bump(x + 1, y, u, v + 0.08) - h0;
      ny -= p.bump(x, y + 1, u + 1, v) - h0;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
    }
    const j = i * 3;
    for (let k = 0; k < 3; k++) this.alb[j + k] = c[k];
    this.nrm[j] = nx;
    this.nrm[j + 1] = ny;
    this.nrm[j + 2] = nz;
    this.z[i] = z;
    this.a[i] = 1;
    this.id[i] = id;
    this.spec[i] = p.spec ?? 0;
    this.gloss[i] = p.gloss ?? 12;
    this.emit[j] = this.emit[j + 1] = this.emit[j + 2] = 0;
    for (const g of this.eg.values()) g[j] = g[j + 1] = g[j + 2] = 0;
    if (p.emit !== undefined) {
      let e = this.emit;
      if (p.group) {
        if (!this.eg.has(p.group)) this.eg.set(p.group, new Float32Array(this.emit.length));
        e = this.eg.get(p.group)!;
      }
      const m = typeof p.emit === "number" ? p.emit : 1;
      const col = typeof p.emit === "number" ? c : p.emit;
      for (let k = 0; k < 3; k++) e[j + k] = toLinear(col[k]) * m;
    }
  }

  ellipsoid(cx: number, cy: number, rx: number, ry: number, p: Part & { rz?: number; rot?: number }) {
    const id = p.id ?? this.newId();
    const rz = p.rz ?? Math.min(rx, ry);
    const c = Math.cos(p.rot ?? 0);
    const s = Math.sin(p.rot ?? 0);
    const R = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - R); y <= cy + R; y++)
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const a = (dx * c + dy * s) / rx;
        const b = (-dx * s + dy * c) / ry;
        const q = 1 - a * a - b * b;
        if (q < 0) continue;
        const t = Math.sqrt(q);
        const na = a / rx;
        const nb = b / ry;
        const n = norm(na * c - nb * s, na * s + nb * c, t / rz);
        this.dot(x, y, n[0], n[1], n[2], (p.z ?? 0) + t * rz, p, id, b * ry, a);
      }
    return id;
  }

  /** Round bar through a list of [x, y, radius]. `flat` < 1 flattens it towards the viewer. */
  tube(pts: readonly V3[], p: Part & { flat?: number; dz?: readonly number[] }) {
    const id = p.id ?? this.newId();
    const flat = p.flat ?? 1;
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y, r] of pts) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, y1); y++)
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.w - 1, x1); x++) {
        let best = -1e9, bx = 0, by = 0, br = 1, bu = 0, bz = 0, side = 1;
        for (let i = 1; i < pts.length; i++) {
          const A = pts[i - 1];
          const B = pts[i];
          const vx = B[0] - A[0];
          const vy = B[1] - A[1];
          const L = vx * vx + vy * vy || 1;
          const t = clamp(((x + 0.5 - A[0]) * vx + (y + 0.5 - A[1]) * vy) / L, 0, 1);
          const r = A[2] + (B[2] - A[2]) * t;
          const dx = x + 0.5 - A[0] - vx * t;
          const dy = y + 0.5 - A[1] - vy * t;
          const d = Math.hypot(dx, dy);
          if (d > r) continue;
          const dz = p.dz ? p.dz[i - 1] + (p.dz[i] - p.dz[i - 1]) * t : 0;
          const hh = Math.sqrt(1 - (d / r) ** 2) * r * flat + dz;
          if (hh > best) { best = hh; bx = dx / r; by = dy / r; br = r; bu = len[i - 1] + (len[i] - len[i - 1]) * t; bz = Math.sqrt(1 - (d / r) ** 2); side = Math.sign(dx * vy - dy * vx) || 1; }
        }
        if (best < -1e8) continue;
        const n = norm(bx, by, bz / Math.max(0.2, flat));
        this.dot(x, y, n[0], n[1], n[2], (p.z ?? 0) + best, p, id, bu, side * Math.min(1, Math.hypot(bx, by)));
        void br;
      }
    return id;
  }

  /** Flat shape with one surface direction. */
  poly(pts: readonly (readonly [number, number])[], p: Part & { n?: V3; round?: number }) {
    const id = p.id ?? this.newId();
    const m = new Px(this.w, this.h).poly(pts, [255, 255, 255]);
    const b = m.bounds();
    const n = norm(...(p.n ?? [0, 0, 1]));
    for (let y = b.y; y < b.y + b.h; y++)
      for (let x = b.x; x < b.x + b.w; x++) if (m.alpha(x, y)) this.dot(x, y, n[0], n[1], n[2], p.z ?? 0, p, id, y - b.y, ((x - b.x) / Math.max(1, b.w - 1)) * 2 - 1);
    return id;
  }

  /** Surface given by its height at each pixel (undefined = nothing there). */
  field(x0: number, y0: number, w: number, h: number, height: (x: number, y: number) => number | undefined, p: Part) {
    const id = p.id ?? this.newId();
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        const c = height(x, y);
        if (c === undefined) continue;
        const r = height(x + 1, y) ?? c;
        const l = height(x - 1, y) ?? c;
        const d = height(x, y + 1) ?? c;
        const u = height(x, y - 1) ?? c;
        const n = norm((l - r) / 2, (u - d) / 2, 1);
        this.dot(x, y, n[0], n[1], n[2], (p.z ?? 0) + c, p, id);
      }
    return id;
  }

  /** Paste a drawing onto a surface that faces `n` (a direction or one per pixel). */
  stamp(img: Px, x0: number, y0: number, p: Omit<Part, "c"> & { n?: V3 | ((x: number, y: number) => V3) }) {
    const id = p.id ?? this.newId();
    const q: Part = { ...p, c: [0, 0, 0] };
    img.each((x, y, i) => {
      if (!img.d[i + 3]) return;
      const n = typeof p.n === "function" ? p.n(x, y) : (p.n ?? [0, 0, 1]);
      q.c = [img.d[i], img.d[i + 1], img.d[i + 2]];
      const l = Math.hypot(...n) || 1;
      this.dot(x0 + x, y0 + y, n[0] / l, n[1] / l, n[2] / l, p.z ?? 0, q, id);
    });
    return id;
  }

  /** Light the picture. Returns the always-on image and one extra image per switchable group. */
  light(lights: Light[], o: LightOpts): { base: Px; groups: Record<string, Px>; glow: Record<string, Float32Array> } {
    const { w, h } = this;
    const n = w * h;
    const exp = o.exposure ?? 1;
    const names = [...new Set([...lights.map((l) => l.group).filter((g): g is string => !!g), ...this.eg.keys()])];
    const acc = new Float32Array(n * 3);
    const gs = names.map(() => new Float32Array(n * 3));
    const ao = this.occlusion(o.ao ?? 1);
    const sky = o.sky.map(toLinear);
    const gnd = o.ground.map(toLinear);

    for (let i = 0; i < n; i++) {
      if (!this.a[i]) continue;
      const j = i * 3;
      const up = 0.5 - this.nrm[j + 1] * 0.5;
      for (let c = 0; c < 3; c++) acc[j + c] += toLinear(this.alb[j + c]) * (gnd[c] + (sky[c] - gnd[c]) * up) * o.ambient * ao[i] + this.emit[j + c];
    }
    names.forEach((g, k) => { const e = this.eg.get(g); if (e) for (let i = 0; i < e.length; i++) gs[k][i] += e[i]; });

    for (const l of lights) {
      const out = l.group ? gs[names.indexOf(l.group)] : acc;
      const col = l.color.map(toLinear);
      const wrap = l.wrap ?? 0;
      const far = l.dir ? norm(...l.dir) : null;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!this.a[i]) continue;
          const j = i * 3;
          let lx: number, ly: number, lz: number;
          let k = l.power;
          let dist = 60;
          if (far) [lx, ly, lz] = far;
          else {
            lx = l.at![0] - x;
            ly = l.at![1] - y;
            lz = l.at![2] - this.z[i];
            dist = Math.hypot(lx, ly, lz) || 1;
            lx /= dist;
            ly /= dist;
            lz /= dist;
            k /= 1 + (dist / (l.reach ?? 60)) ** 2;
          }
          if (k < 0.002) continue;
          const nx = this.nrm[j];
          const ny = this.nrm[j + 1];
          const nz = this.nrm[j + 2];
          let d = (nx * lx + ny * ly + nz * lz + wrap) / (1 + wrap);
          if (d <= 0) continue;
          if (l.shadow) d *= 1 - l.shadow * this.blocked(x, y, i, lx, ly, lz, Math.min(dist, 46));
          if (d <= 0) continue;
          let s = 0;
          if (this.spec[i] && (l.spec ?? 1)) {
            const hl = Math.hypot(lx, ly, lz + 1) || 1;
            const nh = Math.max(0, (nx * lx + ny * ly + nz * (lz + 1)) / hl);
            s = Math.pow(nh, this.gloss[i]) * this.spec[i] * (l.spec ?? 1);
          }
          for (let c = 0; c < 3; c++) out[j + c] += col[c] * k * (toLinear(this.alb[j + c]) * d * (0.45 + 0.55 * ao[i]) + s * d);
        }
    }

    // thin dark line where a nearer part covers another one
    const line = new Float32Array(n).fill(1);
    const cut = o.outline ?? 0.45;
    if (cut)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!this.a[i]) continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const q = yy * w + xx;
            if (this.a[q] && this.id[q] !== this.id[i] && this.z[q] - this.z[i] > (o.line ?? 1.5)) line[i] = 1 - cut;
          }
        }

    const size = o.size ?? 7;
    const make = (val: (i: number, c: number) => number, sz: number, drop: boolean) => {
      const p = new Px(w, h);
      for (let i = 0; i < n; i++) {
        if (!this.a[i]) continue;
        let any = 0;
        for (let c = 0; c < 3; c++) any = Math.max(any, (p.d[i * 4 + c] = clamp(step(val(i, c), i % w, (i / w) | 0, sz), 0, 255)));
        p.d[i * 4 + 3] = drop && !any ? 0 : 255;
      }
      return p;
    };
    const lin = (i: number, c: number) => acc[i * 3 + c] * exp * line[i];
    return {
      base: make((i, c) => display(lin(i, c)), size, false),
      groups: Object.fromEntries(names.map((g, k) => [g, make((i, c) => display(lin(i, c) + gs[k][i * 3 + c] * exp * line[i]) - display(lin(i, c)), size + 1, true)])),
      glow: { static: this.emit, ...Object.fromEntries(this.eg) },
    };
  }

  /** How boxed-in each pixel is, from the difference between its height and the average around it. */
  private occlusion(k: number): Float32Array {
    const { w, h } = this;
    const out = new Float32Array(w * h).fill(1);
    if (!k) return out;
    const ring: [number, number][] = [];
    for (const r of [2, 5, 9]) for (let a = 0; a < 8; a++) ring.push([Math.round(Math.cos((a * Math.PI) / 4 + r) * r), Math.round(Math.sin((a * Math.PI) / 4 + r) * r)]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!this.a[i]) continue;
        let s = 0;
        for (const [dx, dy] of ring) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (!this.a[j]) continue;
          const d = this.z[j] - this.z[i];
          const reach = Math.hypot(dx, dy);
          if (d > 0.6) s += Math.min(1, d / reach) * (d > 40 ? 40 / d : 1);
        }
        out[i] = clamp(1 - (s / ring.length) * 1.5 * k, 0.18, 1);
      }
    return out;
  }

  /** 1 when something stands between the pixel and the light. */
  private blocked(x: number, y: number, i: number, lx: number, ly: number, lz: number, far: number): number {
    const flat = Math.hypot(lx, ly);
    if (flat < 0.05) return 0;
    const jitter = hash2(x, y, 5);
    let hit = 0;
    for (let s = 1.5 + jitter; s < far; s += 1.6 + s * 0.08) {
      const xx = Math.round(x + (lx / flat) * s);
      const yy = Math.round(y + (ly / flat) * s);
      if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h) break;
      const j = yy * this.w + xx;
      if (!this.a[j]) continue;
      const ray = this.z[i] + (lz / flat) * s;
      const over = this.z[j] - ray;
      if (over > 0.8 && over < 60) { hit = Math.max(hit, 1 - s / (far * 1.3)); break; }
    }
    return hit;
  }
}
