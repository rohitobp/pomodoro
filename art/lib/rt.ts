import { type RGB, toLinear } from "./color";
import { hash2 } from "./noise";
import { Px } from "./px";

/**
 * A small ray tracer that renders at pixel-art resolution (one ray per art pixel, so edges stay
 * hard). Scenes are built from flat painted textures; it adds real light, shadow and reflections.
 *
 * Axes: x right, y up, z away from the camera. Units are metres. The camera never tilts, so
 * vertical lines stay vertical and walls that face it keep their painted pixels undistorted.
 */
export type Vec = readonly [number, number, number];

export type Mat = {
  /** Painted texture, stretched over the whole quad. */
  img?: Px;
  /** Flat colour, or a tint when there is also an image. */
  color?: RGB;
  /** Strength of light coming from the surface itself. An image uses its alpha as strength. */
  emit?: number | Px;
  /** Multiplies the emission of an `emit` image. */
  gain?: number;
  /** Light group the emission belongs to. "static" is always on; others can flicker at runtime. */
  group?: string;
  /** Skip lighting: the painted colours are final (skies, far cut-outs). */
  flat?: boolean;
  /** 0..1, how much of the reflected world a ground surface shows. An image uses its red channel. */
  wet?: number | Px;
};

export type PrimOpts = { layer?: string; id?: number; hidden?: boolean; noShadow?: boolean; noOutline?: boolean };

type Prim = {
  kind: 0 | 1 | 2;
  o: Vec; u: Vec; v: Vec; n: Vec;
  mat: Mat; layer: string; id: number;
  hidden: boolean; noShadow: boolean; noOutline: boolean;
  lo: Vec; hi: Vec;
};

export type Light = {
  group: string; o: Vec; u: Vec; v: Vec; n: Vec | null; color: Vec; area: number;
};

export type Cam = { x: number; y: number; f: number; cx: number; horizon: number };

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec): Vec => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class World {
  prims: Prim[] = [];
  lights: Light[] = [];
  /** Light from the sky, by direction the surface faces. Linear values. */
  sky: Vec = [0.1, 0.12, 0.2];
  ground: Vec = [0.05, 0.05, 0.07];
  fog = { color: [20, 24, 44] as RGB, density: 0, start: 0 };
  exposure = 1;
  private nextId = 1;

  constructor(public cam: Cam, public w: number, public h: number) {}

  id() { return this.nextId++; }

  private push(kind: 0 | 1 | 2, o: Vec, u: Vec, v: Vec, n: Vec, mat: Mat, lo: Vec, hi: Vec, opt: PrimOpts) {
    this.prims.push({
      kind, o, u, v, n, mat, lo, hi,
      layer: opt.layer ?? "main", id: opt.id ?? this.id(),
      hidden: !!opt.hidden, noShadow: !!opt.noShadow, noOutline: !!opt.noOutline,
    });
  }

  /** Parallelogram: o = texture top-left, u = along the texture's width, v = down its height. */
  quad(o: Vec, u: Vec, v: Vec, mat: Mat, opt: PrimOpts = {}) {
    const n = norm(cross(v, u));
    const e = 1e-4;
    const c = [o, [o[0] + u[0], o[1] + u[1], o[2] + u[2]], [o[0] + v[0], o[1] + v[1], o[2] + v[2]], [o[0] + u[0] + v[0], o[1] + u[1] + v[1], o[2] + u[2] + v[2]]];
    const lo = [0, 1, 2].map((k) => Math.min(...c.map((p) => p[k])) - e) as unknown as Vec;
    const hi = [0, 1, 2].map((k) => Math.max(...c.map((p) => p[k])) + e) as unknown as Vec;
    this.push(0, o, u, v, n, mat, lo, hi, opt);
    return this;
  }

  /** Wall that faces the camera. (x, y) is its top-left corner. */
  front(x: number, y: number, z: number, w: number, h: number, mat: Mat, opt?: PrimOpts) {
    return this.quad([x, y, z], [w, 0, 0], [0, -h, 0], mat, opt);
  }

  /** Put an image on a camera-facing wall so each of its pixels lands on one art pixel. */
  paste(p: Px | { img: Px; emit?: Px }, sx: number, sy: number, z: number, mat: Partial<Mat> = {}, opt?: PrimOpts) {
    const t = p instanceof Px ? { img: p, emit: undefined } : p;
    const k = z / this.cam.f;
    return this.front(this.cam.x + (sx - this.cam.cx) * k, this.cam.y - (sy - this.cam.horizon) * k, z, t.img.w * k, t.img.h * k, { img: t.img, emit: t.emit, ...mat }, opt);
  }

  /** Wall that runs away from the camera and faces left (-1) or right (+1). */
  side(x: number, y: number, z0: number, z1: number, h: number, face: -1 | 1, mat: Mat, opt?: PrimOpts) {
    return face > 0
      ? this.quad([x, y, z0], [0, 0, z1 - z0], [0, -h, 0], mat, opt)
      : this.quad([x, y, z1], [0, 0, z0 - z1], [0, -h, 0], mat, opt);
  }

  /** Horizontal surface facing up. Texture top edge is the far side. */
  floor(x: number, y: number, z0: number, w: number, d: number, mat: Mat, opt?: PrimOpts) {
    return this.quad([x, y, z0 + d], [w, 0, 0], [0, 0, -d], mat, opt);
  }

  /** Horizontal surface facing down. */
  ceil(x: number, y: number, z0: number, w: number, d: number, mat: Mat, opt?: PrimOpts) {
    return this.quad([x, y, z0], [w, 0, 0], [0, 0, d], mat, opt);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, m: { front?: Mat; side?: Mat; left?: Mat; right?: Mat; top?: Mat; bottom?: Mat; back?: Mat }, opt: PrimOpts = {}) {
    const o = { ...opt, id: opt.id ?? this.id() };
    const s = m.side ?? m.front!;
    if (m.front) this.front(x, y, z, w, h, m.front, o);
    this.side(x, y, z, z + d, h, -1, m.left ?? s, o);
    this.side(x + w, y, z, z + d, h, 1, m.right ?? s, o);
    this.floor(x, y, z, w, d, m.top ?? s, o);
    if (m.bottom) this.ceil(x, y - h, z, w, d, m.bottom, o);
    if (m.back) this.quad([x + w, y, z + d], [-w, 0, 0], [0, -h, 0], m.back, o);
    return this;
  }

  /** Upright cylinder: poles, pipes, cans. */
  pole(x: number, z: number, r: number, y0: number, y1: number, mat: Mat, opt: PrimOpts = {}) {
    this.push(1, [x, y0, z], [r, 0, 0], [0, y1 - y0, 0], [0, 0, -1], mat, [x - r, y0, z - r], [x + r, y1, z + r], opt);
    return this;
  }

  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, mat: Mat, opt: PrimOpts = {}) {
    this.push(2, [x, y, z], [rx, ry, rz], [0, 0, 0], [0, 0, -1], mat, [x - rx, y - ry, z - rz], [x + rx, y + ry, z + rz], opt);
    return this;
  }

  /** Rectangular lamp. One-sided unless `both`. Colour is sRGB, power is relative brightness. */
  area(o: Vec, u: Vec, v: Vec, color: RGB, power: number, group = "static", both = false) {
    const c = cross(u, v);
    this.lights.push({ group, o, u, v, n: both ? null : norm(c), color: [toLinear(color[0]) * power, toLinear(color[1]) * power, toLinear(color[2]) * power], area: len(c) });
    return this;
  }

  /** Small round lamp that shines in every direction. */
  bulb(x: number, y: number, z: number, r: number, color: RGB, power: number, group = "static") {
    this.lights.push({ group, o: [x - r, y + r, z], u: [2 * r, 0, 0], v: [0, -2 * r, 0], n: null, color: [toLinear(color[0]) * power, toLinear(color[1]) * power, toLinear(color[2]) * power], area: 1 });
    return this;
  }

  /** World position to art pixel. */
  project(x: number, y: number, z: number): [number, number] {
    const { cam } = this;
    return [cam.cx + (cam.f * (x - cam.x)) / z, cam.horizon - (cam.f * (y - cam.y)) / z];
  }

  /** Art pixels per metre at a distance. */
  scale(z: number) { return this.cam.f / z; }
}

// ───────────────────────── tracing ─────────────────────────

class Bvh {
  private box: Float64Array;
  private kids: Int32Array;
  private order: Int32Array;
  private count = 0;
  /** Per surface: origin(3) normal(3) dual-u(3) dual-v(3) n.o kind */
  private geo: Float64Array;

  constructor(private prims: Prim[], private tex: Tex[]) {
    const n = prims.length;
    this.geo = new Float64Array(Math.max(1, n) * 14);
    prims.forEach((p, i) => {
      const uu = dot(p.u, p.u);
      const vv = dot(p.v, p.v);
      const uv = dot(p.u, p.v);
      const det = uu * vv - uv * uv || 1;
      const g = [...p.o, ...p.n];
      for (let k = 0; k < 3; k++) g.push((p.u[k] * vv - p.v[k] * uv) / det);
      for (let k = 0; k < 3; k++) g.push((p.v[k] * uu - p.u[k] * uv) / det);
      g.push(dot(p.n, p.o), p.kind);
      this.geo.set(g, i * 14);
    });
    this.order = Int32Array.from(prims.keys());
    this.box = new Float64Array(Math.max(1, 2 * n) * 6);
    this.kids = new Int32Array(Math.max(1, 2 * n) * 2);
    if (n) this.build(0, n);
  }

  private build(a: number, b: number): number {
    const me = this.count++;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = a; i < b; i++) {
      const p = this.prims[this.order[i]];
      for (let k = 0; k < 3; k++) {
        if (p.lo[k] < lo[k]) lo[k] = p.lo[k];
        if (p.hi[k] > hi[k]) hi[k] = p.hi[k];
      }
    }
    this.box.set([...lo, ...hi], me * 6);
    if (b - a <= 2) {
      this.kids[me * 2] = -1 - a;
      this.kids[me * 2 + 1] = b - a;
      return me;
    }
    const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const ax = ext[0] > ext[1] ? (ext[0] > ext[2] ? 0 : 2) : ext[1] > ext[2] ? 1 : 2;
    const part = Array.from(this.order.subarray(a, b)).sort((m, n) => this.prims[m].lo[ax] + this.prims[m].hi[ax] - this.prims[n].lo[ax] - this.prims[n].hi[ax]);
    this.order.set(part, a);
    const mid = (a + b) >> 1;
    const l = this.build(a, mid);
    const r = this.build(mid, b);
    this.kids[me * 2] = l;
    this.kids[me * 2 + 1] = r;
    return me;
  }

  // results of the last closest-hit query
  t = 0; p = -1; a = 0; b = 0; nx = 0; ny = 0; nz = 0;
  private stack = new Int32Array(64);

  /** Closest hit, or any hit when `any` is set. Returns true when something was hit. */
  hit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmin: number, tmax: number, any: boolean, skip = -1): boolean {
    if (!this.count) return false;
    const { box, kids, order, stack, prims, geo } = this;
    const ix = 1 / (dx || 1e-12);
    const iy = 1 / (dy || 1e-12);
    const iz = 1 / (dz || 1e-12);
    let sp = 0;
    stack[sp++] = 0;
    let found = false;
    while (sp) {
      const nd = stack[--sp];
      const q = nd * 6;
      let t0 = (box[q] - ox) * ix;
      let t1 = (box[q + 3] - ox) * ix;
      if (t0 > t1) { const s = t0; t0 = t1; t1 = s; }
      let y0 = (box[q + 1] - oy) * iy;
      let y1 = (box[q + 4] - oy) * iy;
      if (y0 > y1) { const s = y0; y0 = y1; y1 = s; }
      if (y0 > t0) t0 = y0;
      if (y1 < t1) t1 = y1;
      let z0 = (box[q + 2] - oz) * iz;
      let z1 = (box[q + 5] - oz) * iz;
      if (z0 > z1) { const s = z0; z0 = z1; z1 = s; }
      if (z0 > t0) t0 = z0;
      if (z1 < t1) t1 = z1;
      if (t0 > t1 || t1 < tmin || t0 > tmax) continue;
      const k = kids[nd * 2];
      if (k >= 0) {
        stack[sp++] = kids[nd * 2 + 1];
        stack[sp++] = k;
        continue;
      }
      const from = -1 - k;
      const to = from + kids[nd * 2 + 1];
      for (let i = from; i < to; i++) {
        const id = order[i];
        if (id === skip) continue;
        const G = id * 14;
        const kind = geo[G + 13];
        let t: number;
        let a: number;
        let b: number;
        let nx = geo[G + 3];
        let ny = geo[G + 4];
        let nz = geo[G + 5];
        if (kind === 0) {
          const den = nx * dx + ny * dy + nz * dz;
          if (den > -1e-9 && den < 1e-9) continue;
          t = (geo[G + 12] - nx * ox - ny * oy - nz * oz) / den;
          if (t <= tmin || t >= tmax) continue;
          const px = ox + t * dx - geo[G];
          const py = oy + t * dy - geo[G + 1];
          const pz = oz + t * dz - geo[G + 2];
          a = px * geo[G + 6] + py * geo[G + 7] + pz * geo[G + 8];
          if (a < 0 || a > 1) continue;
          b = px * geo[G + 9] + py * geo[G + 10] + pz * geo[G + 11];
          if (b < 0 || b > 1) continue;
          if (den > 0) { nx = -nx; ny = -ny; nz = -nz; }
        } else if (kind === 1) {
          const pr = prims[id];
          const r = pr.u[0];
          const ex = ox - pr.o[0];
          const ez = oz - pr.o[2];
          const A = dx * dx + dz * dz;
          if (A < 1e-12) continue;
          const B = ex * dx + ez * dz;
          const C = ex * ex + ez * ez - r * r;
          const D = B * B - A * C;
          if (D <= 0) continue;
          const s = Math.sqrt(D);
          t = (-B - s) / A;
          if (t <= tmin) t = (-B + s) / A;
          if (t <= tmin || t >= tmax) continue;
          const y = oy + t * dy;
          b = 1 - (y - pr.o[1]) / pr.v[1];
          if (b < 0 || b > 1) continue;
          nx = (ex + t * dx) / r;
          ny = 0;
          nz = (ez + t * dz) / r;
          a = 0.5 + Math.asin(Math.max(-1, Math.min(1, nx))) / Math.PI;
        } else {
          const pr = prims[id];
          const rx = pr.u[0];
          const ry = pr.u[1];
          const rz = pr.u[2];
          const ex = (ox - pr.o[0]) / rx;
          const ey = (oy - pr.o[1]) / ry;
          const ez = (oz - pr.o[2]) / rz;
          const fx = dx / rx;
          const fy = dy / ry;
          const fz = dz / rz;
          const A = fx * fx + fy * fy + fz * fz;
          const B = ex * fx + ey * fy + ez * fz;
          const C = ex * ex + ey * ey + ez * ez - 1;
          const D = B * B - A * C;
          if (D <= 0) continue;
          const s = Math.sqrt(D);
          t = (-B - s) / A;
          if (t <= tmin) t = (-B + s) / A;
          if (t <= tmin || t >= tmax) continue;
          const qx = ex + t * fx;
          const qy = ey + t * fy;
          const qz = ez + t * fz;
          a = 0.5 + Math.asin(Math.max(-1, Math.min(1, qx))) / Math.PI;
          b = 0.5 - qy / 2;
          nx = qx / rx;
          ny = qy / ry;
          nz = qz / rz;
          const l = Math.hypot(nx, ny, nz);
          nx /= l; ny /= l; nz /= l;
        }
        const tx = this.tex[id];
        if (tx.cut && !tx.solid(a, b)) continue;
        if (any) return true;
        found = true;
        tmax = t;
        this.t = t; this.p = id; this.a = a; this.b = b;
        this.nx = nx; this.ny = ny; this.nz = nz;
      }
    }
    return found;
  }
}

/** Texture lookups for one surface, in linear light. */
class Tex {
  cut = false;
  r = 0; g = 0; b = 0; e = 0;
  private d?: Uint8ClampedArray;
  private lin?: Float32Array;
  private w = 1; private h = 1;
  private cr = 1; private cg = 1; private cb = 1;
  private em?: Px;
  private en = 0;
  private gain = 1;

  constructor(readonly mat: Mat) {
    const c = mat.color;
    if (c) { this.cr = toLinear(c[0]); this.cg = toLinear(c[1]); this.cb = toLinear(c[2]); }
    if (mat.img) {
      const im = mat.img;
      this.d = im.d; this.w = im.w; this.h = im.h;
      this.lin = linearOf(im);
      for (let i = 3; i < im.d.length; i += 4) if (im.d[i] < 128) { this.cut = true; break; }
    }
    this.gain = mat.gain ?? 1;
    if (typeof mat.emit === "number") this.en = mat.emit;
    else if (mat.emit) this.em = mat.emit;
  }

  solid(a: number, b: number) {
    const x = Math.min(this.w - 1, (a * this.w) | 0);
    const y = Math.min(this.h - 1, (b * this.h) | 0);
    return this.d![(y * this.w + x) * 4 + 3] > 127;
  }

  look(a: number, b: number) {
    if (this.lin) {
      const x = Math.min(this.w - 1, (a * this.w) | 0);
      const y = Math.min(this.h - 1, (b * this.h) | 0);
      const i = (y * this.w + x) * 3;
      this.r = this.lin[i] * this.cr; this.g = this.lin[i + 1] * this.cg; this.b = this.lin[i + 2] * this.cb;
    } else { this.r = this.cr; this.g = this.cg; this.b = this.cb; }
    if (this.em) {
      const x = Math.min(this.em.w - 1, (a * this.em.w) | 0);
      const y = Math.min(this.em.h - 1, (b * this.em.h) | 0);
      this.e = (this.em.d[(y * this.em.w + x) * 4 + 3] / 255) * this.gain;
    } else this.e = this.en;
  }
}

const linCache = new WeakMap<Px, Float32Array>();
function linearOf(p: Px) {
  let l = linCache.get(p);
  if (l) return l;
  l = new Float32Array(p.w * p.h * 3);
  for (let i = 0, j = 0; j < l.length; i += 4, j += 3) {
    l[j] = toLinear(p.d[i]); l[j + 1] = toLinear(p.d[i + 1]); l[j + 2] = toLinear(p.d[i + 2]);
  }
  linCache.set(p, l);
  return l;
}

export type Quality = { ao: number; light: number; reflect: number; sub: number };
export const DRAFT: Quality = { ao: 6, light: 4, reflect: 2, sub: 1 };
export const FINAL: Quality = { ao: 28, light: 20, reflect: 8, sub: 3 };

/** Raw buffers of a rendered strip. Colours are linear, `groups` hold one RGB plane per light group. */
export type Strip = {
  y0: number; y1: number;
  rgb: Float32Array; a: Uint8Array; id: Int32Array; depth: Float32Array; nrm: Int8Array;
  groups: Float32Array[]; emit: Float32Array; emitGroups: Float32Array[];
  refl: Float32Array; reflGroups: Float32Array[]; wet: Float32Array;
};

export class Tracer {
  private all: Bvh;
  private byLayer = new Map<string, { bvh: Bvh; idx: number[] }>();
  private tex: Tex[];
  private shadowTex: Tex[];
  private shadowIdx: number[];
  readonly groups: string[];
  private gi: number[];
  // shading results
  private s = new Float64Array(3);
  private g: Float64Array;

  constructor(readonly world: World, readonly q: Quality) {
    const cache = new Map<Mat, Tex>();
    const texOf = (m: Mat) => { let t = cache.get(m); if (!t) cache.set(m, (t = new Tex(m))); return t; };
    this.tex = world.prims.map((p) => texOf(p.mat));
    this.shadowIdx = world.prims.map((_, i) => i).filter((i) => !world.prims[i].noShadow);
    this.shadowTex = this.shadowIdx.map((i) => this.tex[i]);
    this.all = new Bvh(this.shadowIdx.map((i) => world.prims[i]), this.shadowTex);
    const set = new Set<string>();
    for (const l of world.lights) set.add(l.group);
    for (const p of world.prims) if (p.mat.group) set.add(p.mat.group);
    set.delete("static");
    this.groups = [...set].sort();
    this.gi = world.lights.map((l) => this.groups.indexOf(l.group));
    this.g = new Float64Array(this.groups.length * 3);
  }

  private layer(name: string) {
    let l = this.byLayer.get(name);
    if (!l) {
      const idx = this.world.prims.map((_, i) => i).filter((i) => this.world.prims[i].layer === name && !this.world.prims[i].hidden);
      l = { idx, bvh: new Bvh(idx.map((i) => this.world.prims[i]), idx.map((i) => this.tex[i])) };
      this.byLayer.set(name, l);
    }
    return l;
  }

  /** Light arriving at a point, split into always-on light (s) and per-group light (g). */
  private gather(px: number, py: number, pz: number, nx: number, ny: number, nz: number, seed: number, aoN: number, lN: number) {
    const { world: W, all, s, g } = this;
    s.fill(0);
    g.fill(0);
    const up = 0.5 + 0.5 * ny;
    // ambient occlusion with cosine-weighted rays
    let open = 0;
    const h0 = hash2(seed, 17);
    const h1 = hash2(seed, 91);
    // tangent frame
    const sx = Math.abs(nx) > 0.9 ? 0 : 1;
    const sy = 1 - sx;
    let tx = sy * nz - 0 * ny;
    let ty = 0 * nx - sx * nz;
    let tz = sx * ny - sy * nx;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty;
    const by = nz * tx - nx * tz;
    const bz = nx * ty - ny * tx;
    for (let i = 0; i < aoN; i++) {
      const u1 = (i + h0) / aoN;
      const u2 = (i * 0.61803398875 + h1) % 1;
      const r = Math.sqrt(u1);
      const ph = 6.283185307 * u2;
      const a = r * Math.cos(ph);
      const b = r * Math.sin(ph);
      const c = Math.sqrt(1 - u1);
      if (all.hit(px, py, pz, a * tx + b * bx + c * nx, a * ty + b * by + c * ny, a * tz + b * bz + c * nz, 1e-3, 5, false)) open += Math.min(1, all.t / 5) * 0.55;
      else open += 1;
    }
    const ao = aoN ? open / aoN : 1;
    s[0] = (W.ground[0] + (W.sky[0] - W.ground[0]) * up) * ao;
    s[1] = (W.ground[1] + (W.sky[1] - W.ground[1]) * up) * ao;
    s[2] = (W.ground[2] + (W.sky[2] - W.ground[2]) * up) * ao;

    for (let li = 0; li < W.lights.length; li++) {
      const L = W.lights[li];
      const cx = L.o[0] + (L.u[0] + L.v[0]) / 2 - px;
      const cy = L.o[1] + (L.u[1] + L.v[1]) / 2 - py;
      const cz = L.o[2] + (L.u[2] + L.v[2]) / 2 - pz;
      const d2 = cx * cx + cy * cy + cz * cz;
      const peak = Math.max(L.color[0], L.color[1], L.color[2]) * L.area;
      const reach = peak / (d2 + 0.05);
      if (reach < 0.0016) continue;
      // behind the lamp, or the lamp is entirely behind this surface
      if (L.n && -(cx * L.n[0] + cy * L.n[1] + cz * L.n[2]) <= 0) continue;
      const half = (Math.abs(L.u[0] * nx + L.u[1] * ny + L.u[2] * nz) + Math.abs(L.v[0] * nx + L.v[1] * ny + L.v[2] * nz)) / 2;
      if (cx * nx + cy * ny + cz * nz + half <= 0) continue;
      let sum = 0;
      const n = Math.max(1, Math.min(lN, Math.ceil(lN * Math.min(1, 0.12 + reach * 5))));
      for (let i = 0; i < n; i++) {
        const a = (i + hash2(seed, li * 3 + 5)) / n;
        const b = (i * 0.61803398875 + hash2(seed, li * 3 + 6)) % 1;
        const lx = L.o[0] + L.u[0] * a + L.v[0] * b - px;
        const ly = L.o[1] + L.u[1] * a + L.v[1] * b - py;
        const lz = L.o[2] + L.u[2] * a + L.v[2] * b - pz;
        const dd = lx * lx + ly * ly + lz * lz;
        const d = Math.sqrt(dd);
        const cs = (lx * nx + ly * ny + lz * nz) / d;
        if (cs <= 0) continue;
        let cl = 1;
        if (L.n) { cl = -(lx * L.n[0] + ly * L.n[1] + lz * L.n[2]) / d; if (cl <= 0) continue; }
        if (all.hit(px, py, pz, lx / d, ly / d, lz / d, 1e-3, d - 0.02, true)) continue;
        sum += (cs * cl) / (dd + 0.05);
      }
      if (!sum) continue;
      const k = (sum * L.area) / n;
      const gi = this.gi[li];
      if (gi < 0) { s[0] += L.color[0] * k; s[1] += L.color[1] * k; s[2] += L.color[2] * k; }
      else { g[gi * 3] += L.color[0] * k; g[gi * 3 + 1] += L.color[1] * k; g[gi * 3 + 2] += L.color[2] * k; }
    }
  }

  strip(layerName: string, y0: number, y1: number): Strip {
    const { world: W, q, groups } = this;
    const { cam } = W;
    const L = this.layer(layerName);
    const w = W.w;
    const n = w * (y1 - y0);
    const G = groups.length;
    const out: Strip = {
      y0, y1, rgb: new Float32Array(n * 3), a: new Uint8Array(n), id: new Int32Array(n), depth: new Float32Array(n), nrm: new Int8Array(n * 3),
      groups: groups.map(() => new Float32Array(n * 3)), emit: new Float32Array(n * 3), emitGroups: groups.map(() => new Float32Array(n * 3)),
      refl: new Float32Array(n * 3), reflGroups: groups.map(() => new Float32Array(n * 3)), wet: new Float32Array(n),
    };
    const fr = toLinear(W.fog.color[0]);
    const fg = toLinear(W.fog.color[1]);
    const fb = toLinear(W.fog.color[2]);
    const fogAt = (z: number) => (W.fog.density ? 1 - Math.exp(-Math.max(0, z - W.fog.start) * W.fog.density) : 0);

    for (let y = y0; y < y1; y++)
      for (let x = 0; x < w; x++) {
        const i = (y - y0) * w + x;
        const dx = (x + 0.5 - cam.cx) / cam.f;
        const dy = -(y + 0.5 - cam.horizon) / cam.f;
        if (!L.bvh.hit(cam.x, cam.y, 0, dx, dy, 1, 0.05, 1e9, false)) continue;
        const { t, p, nx, ny, nz } = L.bvh;
        const ti = L.idx[p];
        const prim = W.prims[ti];
        const tex = this.tex[ti];
        tex.look(L.bvh.a, L.bvh.b);
        let r = tex.r;
        let gg = tex.g;
        let b = tex.b;
        const e = tex.e;
        // smooth out texture shimmer on slanted walls by averaging a few rays on the same surface
        if (q.sub > 1 && prim.kind === 0 && Math.abs(nz) < 0.99) {
          let c = 1;
          for (let k = 0; k < q.sub * q.sub; k++) {
            const jx = ((k % q.sub) + 0.5) / q.sub - 0.5;
            const jy = (((k / q.sub) | 0) + 0.5) / q.sub - 0.5;
            if (L.bvh.hit(cam.x, cam.y, 0, dx + jx / cam.f, dy - jy / cam.f, 1, 0.05, 1e9, false) && L.bvh.p === p) {
              tex.look(L.bvh.a, L.bvh.b);
              r += tex.r; gg += tex.g; b += tex.b; c++;
            }
          }
          r /= c; gg /= c; b /= c;
        }
        out.a[i] = 255;
        out.id[i] = prim.noOutline ? 0 : prim.id;
        out.depth[i] = t;
        out.nrm[i * 3] = nx * 127; out.nrm[i * 3 + 1] = ny * 127; out.nrm[i * 3 + 2] = nz * 127;
        const f = fogAt(t);
        const j = i * 3;
        const gix = e > 0 && prim.mat.group ? groups.indexOf(prim.mat.group) : -1;
        const px = cam.x + dx * t + nx * 2e-3;
        const py = cam.y + dy * t + ny * 2e-3;
        const pz = t + nz * 2e-3;
        if (prim.mat.flat) {
          out.rgb[j] = r; out.rgb[j + 1] = gg; out.rgb[j + 2] = b;
        } else {
          this.gather(px, py, pz, nx, ny, nz, y * 4099 + x, q.ao, q.light);
          const s = this.s;
          const own = 1 - Math.min(1, e);
          for (let k = 0; k < 3; k++) s[k] *= own;
          for (let k = 0; k < G * 3; k++) this.g[k] *= own;
          out.rgb[j] = r * s[0] * (1 - f) + fr * f;
          out.rgb[j + 1] = gg * s[1] * (1 - f) + fg * f;
          out.rgb[j + 2] = b * s[2] * (1 - f) + fb * f;
          for (let k = 0; k < G; k++) {
            const o = out.groups[k];
            o[j] = r * this.g[k * 3] * (1 - f); o[j + 1] = gg * this.g[k * 3 + 1] * (1 - f); o[j + 2] = b * this.g[k * 3 + 2] * (1 - f);
          }
        }
        if (e > 0) {
          const k = e * (1 - f * 0.6);
          if (gix < 0) {
            out.rgb[j] += r * k; out.rgb[j + 1] += gg * k; out.rgb[j + 2] += b * k;
            out.emit[j] = r * k; out.emit[j + 1] = gg * k; out.emit[j + 2] = b * k;
          } else {
            const o = out.groups[gix];
            o[j] += r * k; o[j + 1] += gg * k; o[j + 2] += b * k;
            const m = out.emitGroups[gix];
            m[j] = r * k; m[j + 1] = gg * k; m[j + 2] = b * k;
          }
        }
        // mirror of the world on wet ground
        const wm = prim.mat.wet;
        if (wm && ny > 0.9) {
          let wet: number;
          if (typeof wm === "number") wet = wm;
          else {
            const ix = Math.min(wm.w - 1, (L.bvh.a * wm.w) | 0);
            const iy = Math.min(wm.h - 1, (L.bvh.b * wm.h) | 0);
            wet = wm.d[(iy * wm.w + ix) * 4] / 255;
          }
          if (wet > 0.01) this.mirror(out, i, px, py, pz, dx, dy, wet, y * 4099 + x);
        }
      }
    return out;
  }

  private mirror(out: Strip, i: number, px: number, py: number, pz: number, dx: number, dy: number, wet: number, seed: number) {
    const { world: W, q, all, groups } = this;
    const l = Math.hypot(dx, dy, 1);
    const cos = Math.min(1, Math.abs(dy) / l);
    const fresnel = 0.12 + 0.88 * Math.pow(1 - cos, 3);
    out.wet[i] = wet * fresnel;
    const N = q.reflect;
    const j = i * 3;
    const fr = toLinear(W.fog.color[0]);
    const fg = toLinear(W.fog.color[1]);
    const fb = toLinear(W.fog.color[2]);
    for (let k = 0; k < N; k++) {
      // wet asphalt smears reflections up and down much more than sideways
      const a = ((k + hash2(seed, 41)) / N - 0.5) * 0.16;
      const b = (((k * 0.618 + hash2(seed, 43)) % 1) - 0.5) * 0.018;
      let rx = dx / l + b;
      let ry = -dy / l + a * (0.35 + 0.65 * (1 - wet));
      const rz = 1 / l;
      if (ry < 0.004) ry = 0.004;
      const m = Math.hypot(rx, ry, rz);
      rx /= m; ry /= m;
      if (!all.hit(px, py, pz, rx, ry, rz / m, 1e-3, 1e9, false)) {
        const s = W.sky;
        out.refl[j] += (s[0] * 0.5) / N; out.refl[j + 1] += (s[1] * 0.5) / N; out.refl[j + 2] += (s[2] * 0.5) / N;
        continue;
      }
      const { t, p, nx, ny, nz, a: ta, b: tb } = all;
      const gi = this.shadowIdx[p];
      const tex = this.tex[gi];
      const prim = W.prims[gi];
      tex.look(ta, tb);
      const { r, g, b: bl, e } = tex;
      const z = pz + (rz / m) * t;
      const f = W.fog.density ? 1 - Math.exp(-Math.max(0, z - W.fog.start) * W.fog.density) : 0;
      if (prim.mat.flat) { out.refl[j] += r / N; out.refl[j + 1] += g / N; out.refl[j + 2] += bl / N; continue; }
      const hx = px + rx * t + nx * 2e-3;
      const hy = py + ry * t + ny * 2e-3;
      const hz = z + nz * 2e-3;
      this.gather(hx, hy, hz, nx, ny, nz, seed + k * 977, 2, 2);
      out.refl[j] += (r * this.s[0] * (1 - f) + fr * f) / N;
      out.refl[j + 1] += (g * this.s[1] * (1 - f) + fg * f) / N;
      out.refl[j + 2] += (bl * this.s[2] * (1 - f) + fb * f) / N;
      for (let q2 = 0; q2 < groups.length; q2++) {
        const o = out.reflGroups[q2];
        o[j] += (r * this.g[q2 * 3] * (1 - f)) / N; o[j + 1] += (g * this.g[q2 * 3 + 1] * (1 - f)) / N; o[j + 2] += (bl * this.g[q2 * 3 + 2] * (1 - f)) / N;
      }
      if (e > 0) {
        const o = prim.mat.group && prim.mat.group !== "static" ? out.reflGroups[groups.indexOf(prim.mat.group)] : out.refl;
        const v = (e * (1 - f * 0.6)) / N;
        o[j] += r * v; o[j + 1] += g * v; o[j + 2] += bl * v;
      }
    }
  }
}

export { sub, cross, dot, norm };
