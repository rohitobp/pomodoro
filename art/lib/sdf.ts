import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
import { Worker } from "node:worker_threads";
import { deflateSync, inflateSync } from "node:zlib";
import { type RGB, clamp, toLinear } from "./color";

/**
 * Sculpting for the painted scenes. A figure is a list of parts, each one a function that says how far a
 * point is from its surface. They are lit here with real shadows and reflections, and what comes out is
 * the model that oil.ts looks at while it paints. Axes: x right, y up, z towards the viewer.
 */
export type P3 = readonly [number, number, number];
export type Field = (x: number, y: number, z: number) => number;
export type Surface = {
  c: RGB | ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => RGB);
  metal?: number;
  /** 0 mirror, 1 chalk */
  rough?: number;
  /** Height of small details, in the units of the model. */
  bump?: Field;
  /** Light that goes a little way inside, for skin and wax. */
  soft?: number;
  /** Light it gives off itself, and the group of lamps it belongs to. */
  emit?: number;
  group?: string;
};
export type Part = { f: Field; at: P3; r: number; s: Surface; name: string };
export type Lamp = { group?: string; dir?: P3; at?: P3; color: RGB; power: number; reach?: number; /** Softness of its shadows */ size?: number; shadow?: boolean };
export type Camera = { eye: P3; to: P3; /** Units of the model across the height of the picture, at the point it looks at */ tall: number; /** Distance makes it flatter */ roll?: number };
export type Model = {
  parts: Part[];
  camera: Camera;
  lamps: Lamp[];
  /** Light that comes from everywhere: a colour in linear light for each direction. */
  env: (x: number, y: number, z: number) => RGB;
  /** Same, for a group of lamps that fills the air. */
  envs?: Record<string, (x: number, y: number, z: number) => RGB>;
};

// ── Shapes ──
// Math.hypot is several times slower, and this runs thousands of millions of times
const h3 = (a: number, b: number, c: number) => Math.sqrt(a * a + b * b + c * c);
const h2 = (a: number, b: number) => Math.sqrt(a * a + b * b);
export const ball = (c: P3, r: number): Field => (x, y, z) => h3(x - c[0], y - c[1], z - c[2]) - r;
export const egg = (c: P3, r: P3): Field => (x, y, z) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
  const k = h3(a, b, d);
  if (k < 1e-4) return -Math.min(...r);
  return (k * (k - 1)) / h3(a / r[0], b / r[1], d / r[2]);
};
/** Round bar with a radius at each end. */
export const bar = (a: P3, b: P3, ra: number, rb = ra): Field => {
  const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], L = vx * vx + vy * vy + vz * vz || 1;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * vx + py * vy + pz * vz) / L);
    return h3(px - vx * t, py - vy * t, pz - vz * t) - ra - (rb - ra) * t;
  };
};
/** A bar covered in overlapping plates; `step` is how far each one stands out. */
export const plates = (a: P3, b: P3, ra: number, rb: number, n: number, step: number): Field => {
  const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], L = vx * vx + vy * vy + vz * vz || 1;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * vx + py * vy + pz * vz) / L);
    const u = t * n;
    const f = u - Math.floor(u);
    const lip = f > 0.86 ? 1 - (f - 0.86) / 0.14 : f / 0.86;
    return (h3(px - vx * t, py - vy * t, pz - vz * t) - ra - (rb - ra) * t - step * lip) * 0.8;
  };
};
/** Smooth bar through several points, each with its radius. */
export const hose = (pts: readonly (readonly [number, number, number, number])[], k = 0): Field => {
  const fs = pts.slice(1).map((p, i) => bar([pts[i][0], pts[i][1], pts[i][2]], [p[0], p[1], p[2]], pts[i][3], p[3]));
  return k ? soft(k, ...fs) : any(...fs);
};
export const box = (c: P3, h: P3, r = 0): Field => (x, y, z) => {
  const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r;
  return h3(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r;
};
/** Standing cylinder. */
export const drum = (c: P3, r: number, h: number, round = 0): Field => (x, y, z) => {
  const a = h2(x - c[0], z - c[2]) - r + round, b = Math.abs(y - c[1]) - h + round;
  return Math.min(Math.max(a, b), 0) + h2(Math.max(a, 0), Math.max(b, 0)) - round;
};
export const ring = (c: P3, R: number, r: number): Field => (x, y, z) => h2(h2(x - c[0], z - c[2]) - R, y - c[1]) - r;
/** Everything on one side of a plane through a point; the normal points outwards. */
export const side = (at: P3, n: P3): Field => {
  const l = h3(...n);
  return (x, y, z) => ((x - at[0]) * n[0] + (y - at[1]) * n[1] + (z - at[2]) * n[2]) / l;
};

// ── Putting them together ──
export const any = (...f: Field[]): Field => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = Math.min(d, f[i](x, y, z));
  return d;
};
export const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Like clay pressed together. */
export const soft = (k: number, ...f: Field[]): Field => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = melt(d, f[i](x, y, z), k);
  return d;
};
export const both = (...f: Field[]): Field => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = Math.max(d, f[i](x, y, z));
  return d;
};
export const cut = (a: Field, ...b: Field[]): Field => (x, y, z) => {
  let d = a(x, y, z);
  for (const f of b) d = Math.max(d, -f(x, y, z));
  return d;
};
export const carve = (k: number, a: Field, ...b: Field[]): Field => (x, y, z) => {
  let d = a(x, y, z);
  for (const f of b) d = -melt(-d, f(x, y, z), k);
  return d;
};
export const shell = (f: Field, t: number): Field => (x, y, z) => Math.abs(f(x, y, z)) - t;
export const grow = (f: Field, r: number): Field => (x, y, z) => f(x, y, z) - r;
/** Moves the surface in and out. Keep it gentle: big changes in short distances make holes. */
/** `high` is the most that `h` ever rises; a ray would fall through anything higher. */
export const relief = (f: Field, h: Field, safe = 0.7, high = 6): Field => (x, y, z) => {
  const d = f(x, y, z);
  return d > high * 2 ? d - high : (d - h(x, y, z)) * safe;
};
export const mirror = (f: Field): Field => (x, y, z) => f(Math.abs(x), y, z);

/** Its own axes at a place: turned by degrees around x, then y, then z. */
export const put = (at: P3, turn: P3, f: Field): Field => {
  const [a, b, c] = turn.map((v) => (v * Math.PI) / 180);
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  // the columns of Rz·Ry·Rx; the inverse is its transpose
  const m = [cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc, cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc, -sb, sa * cb, ca * cb];
  return (x, y, z) => {
    x -= at[0]; y -= at[1]; z -= at[2];
    return f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z);
  };
};
const unit = (v: P3): P3 => { const l = h3(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Axes that follow a limb: y goes from `a` to `b`, and z stays as near as it can to `front`. */
export const along = (a: P3, b: P3, front: P3, f: Field): Field => {
  const Y = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), X = unit(cross(Y, front)), Z = cross(X, Y);
  return (x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2];
    return f(X[0] * x + X[1] * y + X[2] * z, Y[0] * x + Y[1] * y + Y[2] * z, Z[0] * x + Z[1] * y + Z[2] * z);
  };
};
export const mid = (a: P3, b: P3, t = 0.5): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A part of a figure. `at` is any point inside; how far it reaches is measured from there. */
export function part(name: string, f: Field, at: P3, s: Surface, reach = 0): Part {
  let r = reach;
  if (!r) {
    // a ball around it that shrinks for as long as nothing on its skin is near the part
    r = 1600;
    for (let k = 0; k < 90; k++) {
      let m = 1e9;
      for (let i = 0; i < 320; i++) {
        const y = 1 - (2 * (i + 0.5)) / 320, q = Math.sqrt(1 - y * y), a = i * 2.39996;
        m = Math.min(m, f(at[0] + Math.cos(a) * q * r, at[1] + y * r, at[2] + Math.sin(a) * q * r));
      }
      // thin ends can hide between two of the points that were looked at
      m -= r * 0.13;
      if (m < 0.8 || r - m < 1) break;
      r -= m;
    }
    r = r * 1.05 + 2;
  }
  return { name, f, at, r, s };
}

// ── Light ──
export type Shot = {
  w: number; h: number;
  /** Linear light, three numbers in a pixel. */
  base: Float32Array;
  groups: Record<string, Float32Array>;
  /** Which part is seen, counting from 1; 0 is nothing. */
  id: Uint16Array;
  /** Distance from the eye, and the way the surface faces as the eye sees it. */
  depth: Float32Array;
  nrm: Float32Array;
};
const NEAR = 0.02;

export class Sculptor {
  readonly names: string[];
  private n: number;
  private live: Int32Array;
  private count = 0;
  constructor(readonly m: Model) {
    this.n = m.parts.length;
    this.live = new Int32Array(this.n);
    this.names = [...new Set([...m.lamps.map((l) => l.group), ...m.parts.map((p) => p.s.group), ...Object.keys(m.envs ?? {})].filter((g): g is string => !!g))];
  }

  /** Keeps only the parts that a ray can touch. */
  private pick(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, pad: number) {
    const { parts } = this.m;
    let c = 0, from = far;
    for (let i = 0; i < this.n; i++) {
      const p = parts[i], r = p.r + pad;
      const x = p.at[0] - ox, y = p.at[1] - oy, z = p.at[2] - oz;
      const t = x * dx + y * dy + z * dz, q = x * x + y * y + z * z - t * t;
      if (q > r * r) continue;
      const s = Math.sqrt(r * r - q);
      if (t + s < 0 || t - s > far) continue;
      from = Math.min(from, t - s);
      this.live[c++] = i;
    }
    this.count = c;
    return Math.max(0, from);
  }
  private who = 0;
  private near(x: number, y: number, z: number) {
    const { parts } = this.m;
    let d = 1e9;
    for (let k = 0; k < this.count; k++) {
      const p = parts[this.live[k]];
      const q = h3(x - p.at[0], y - p.at[1], z - p.at[2]) - p.r;
      if (q >= d) continue;
      const v = q > 1 ? q : p.f(x, y, z);
      if (v < d) { d = v; this.who = this.live[k]; }
    }
    return d;
  }
  /** Distance to what a ray meets, or -1. */
  private cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, steps: number, eps: number) {
    let t = this.pick(ox, oy, oz, dx, dy, dz, far, 0);
    if (!this.count) return -1;
    for (let i = 0; i < steps && t < far; i++) {
      const d = this.near(ox + dx * t, oy + dy * t, oz + dz * t);
      if (d < eps * (1 + t * 0.0004)) return t;
      t += d * 0.92;
    }
    return -1;
  }
  private shade(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, wide: number) {
    let t = Math.max(0.6, this.pick(ox, oy, oz, dx, dy, dz, far, far * wide * 0.5));
    let lit = 1;
    if (!this.count) return 1;
    for (let i = 0; i < 48 && t < far; i++) {
      const d = this.near(ox + dx * t, oy + dy * t, oz + dz * t);
      lit = Math.min(lit, 0.5 + (0.5 * d) / (wide * t));
      if (lit <= 0) return 0;
      t += clamp(d * 0.9, 0.5, 60);
    }
    return lit * lit * (3 - 2 * lit);
  }

  /** Draws some rows of the picture. */
  rows(w: number, h: number, y0: number, y1: number): Shot {
    const n = w * (y1 - y0), { m } = this, cam = m.camera;
    const out: Shot = { w, h: y1 - y0, base: new Float32Array(n * 3), groups: Object.fromEntries(this.names.map((g) => [g, new Float32Array(n * 3)])), id: new Uint16Array(n), depth: new Float32Array(n), nrm: new Float32Array(n * 3) };
    const F = unit([cam.to[0] - cam.eye[0], cam.to[1] - cam.eye[1], cam.to[2] - cam.eye[2]]);
    const roll = ((cam.roll ?? 0) * Math.PI) / 180;
    const R0 = unit(cross(F, Math.abs(F[1]) > 0.98 ? [0, 0, -1] : [0, 1, 0])), U0 = cross(R0, F);
    const R: P3 = [0, 1, 2].map((i) => R0[i] * Math.cos(roll) + U0[i] * Math.sin(roll)) as never, U = cross(R, F);
    const away = h3(cam.to[0] - cam.eye[0], cam.to[1] - cam.eye[1], cam.to[2] - cam.eye[2]);
    const px = cam.tall / h;
    const add = (to: Float32Array, j: number, r: number, g: number, b: number) => { to[j] += r; to[j + 1] += g; to[j + 2] += b; };

    for (let y = y0; y < y1; y++)
      for (let x = 0; x < w; x++) {
        const a = (x + 0.5 - w / 2) * px, b = (h / 2 - y - 0.5) * px;
        let dx = F[0] * away + R[0] * a + U[0] * b, dy = F[1] * away + R[1] * a + U[1] * b, dz = F[2] * away + R[2] * a + U[2] * b;
        const l = h3(dx, dy, dz);
        dx /= l; dy /= l; dz /= l;
        const [ex, ey, ez] = cam.eye;
        const t = this.cast(ex, ey, ez, dx, dy, dz, away * 4, 220, NEAR);
        if (t < 0) continue;
        const who = this.who, P = m.parts[who], s = P.s;
        const X = ex + dx * t, Y = ey + dy * t, Z = ez + dz * t;
        // which way it faces, with its small details
        const e = 0.12;
        const f = s.bump ? (p: number, q: number, r: number) => P.f(p, q, r) - s.bump!(p, q, r) : P.f;
        const n1 = f(X + e, Y - e, Z - e), n2 = f(X - e, Y - e, Z + e), n3 = f(X - e, Y + e, Z - e), n4 = f(X + e, Y + e, Z + e);
        let nx = n1 - n2 - n3 + n4, ny = -n1 - n2 + n3 + n4, nz = -n1 + n2 - n3 + n4;
        const nl = h3(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        const facing = nx * dx + ny * dy + nz * dz;
        if (facing > 0) { nx -= dx * facing * 1.02; ny -= dy * facing * 1.02; nz -= dz * facing * 1.02; }
        const i = (y - y0) * w + x, j = i * 3;
        out.id[i] = who + 1;
        out.depth[i] = t;
        out.nrm[j] = nx * R[0] + ny * R[1] + nz * R[2];
        out.nrm[j + 1] = nx * U[0] + ny * U[1] + nz * U[2];
        out.nrm[j + 2] = -(nx * F[0] + ny * F[1] + nz * F[2]);

        const col = typeof s.c === "function" ? s.c(X, Y, Z, nx, ny, nz) : s.c;
        const [cr, cg, cb] = [toLinear(col[0]), toLinear(col[1]), toLinear(col[2])];
        const metal = s.metal ?? 0, rough = s.rough ?? 0.8;
        if (s.emit) add(s.group ? out.groups[s.group] : out.base, j, cr * s.emit, cg * s.emit, cb * s.emit);

        // corners get less of the light of the sky
        this.pick(X, Y, Z, nx, ny, nz, 0.001, 40);
        let ao = 1;
        for (const q of [1.2, 3, 7, 16, 34]) ao -= ((q - Math.min(q, Math.max(0, this.near(X + nx * q, Y + ny * q, Z + nz * q)))) / q) * 0.19;
        ao = clamp(ao, 0.04);

        const ff = dx * nx + dy * ny + dz * nz;
        const rx = dx - 2 * ff * nx, ry = dy - 2 * ff * ny, rz = dz - 2 * ff * nz;
        const fres = (0.04 + 0.96 * (1 - Math.min(1, -ff)) ** 5) * (1 - rough * 0.8);
        // what a mirror would show: something of the figure itself, or the world around
        let seen = 1;
        if (metal > 0.2 || fres > 0.1) {
          const hit = this.cast(X + nx * 0.6, Y + ny * 0.6, Z + nz * 0.6, rx, ry, rz, 90, 26, 0.3);
          if (hit >= 0) seen = 0.14 + 0.3 * Math.min(1, hit / 90);
        }
        const sky = (env: Model["env"], to: Float32Array) => {
          const d = env(nx, ny, nz);
          const k = ao * (1 - metal);
          add(to, j, cr * d[0] * k, cg * d[1] * k, cb * d[2] * k);
          // a rough surface mixes what is around
          const g = env(rx, ry, rz);
          const v = seen * (0.35 + 0.65 * ao);
          for (let c = 0; c < 3; c++) {
            const mixed = g[c] * (1 - rough) + d[c] * rough;
            to[j + c] += mixed * v * (metal * [cr, cg, cb][c] + (1 - metal) * fres);
          }
        };
        sky(m.env, out.base);
        for (const [g, env] of Object.entries(m.envs ?? {})) sky(env, out.groups[g]);

        for (const lamp of m.lamps) {
          let lx: number, ly: number, lz: number, far = 900, k = lamp.power;
          if (lamp.dir) [lx, ly, lz] = unit(lamp.dir);
          else {
            lx = lamp.at![0] - X; ly = lamp.at![1] - Y; lz = lamp.at![2] - Z;
            far = h3(lx, ly, lz) || 1;
            lx /= far; ly /= far; lz /= far;
            k /= 1 + (far / (lamp.reach ?? 80)) ** 2;
          }
          if (k < 0.004) continue;
          const nl2 = nx * lx + ny * ly + nz * lz;
          const wrap = s.soft ?? 0;
          let d = Math.max(0, (nl2 + wrap) / (1 + wrap));
          if (d <= 0) continue;
          if (lamp.shadow !== false) d *= this.shade(X + nx * 0.5, Y + ny * 0.5, Z + nz * 0.5, lx, ly, lz, Math.min(far, 420), lamp.size ?? 0.09);
          if (d <= 0) continue;
          const hx = lx - dx, hy = ly - dy, hz = lz - dz, hl = h3(hx, hy, hz) || 1;
          const nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
          const a2 = Math.max(0.0025, rough ** 4);
          const D = a2 / (Math.PI * (nh * nh * (a2 - 1) + 1) ** 2);
          const shine = Math.min(6, D * 0.25);
          const to = lamp.group ? out.groups[lamp.group] : out.base;
          const L = [toLinear(lamp.color[0]) * k * d, toLinear(lamp.color[1]) * k * d, toLinear(lamp.color[2]) * k * d];
          const A = [cr, cg, cb];
          for (let c = 0; c < 3; c++) to[j + c] += L[c] * (A[c] * (1 - metal) * (wrap && c ? 1 - wrap * 0.35 * (1 - Math.max(0, nl2)) * (c === 2 ? 1.4 : 1) : 1) + shine * (metal * A[c] + (1 - metal) * (0.03 + fres * 0.3)));
        }
      }
    // a single impossible number would spread over the whole painting
    for (const b of [out.base, out.nrm, ...Object.values(out.groups)]) for (let i = 0; i < b.length; i++) if (!Number.isFinite(b[i])) b[i] = 0;
    return out;
  }
}

const CACHE = fileURLToPath(new URL("../tmp/cache", import.meta.url));
/** Renders `name` (a function that returns a Model) of a file, with every core of the computer. What has not changed is not made again. */
export async function sculpt(file: string, name: string, w: number, h: number, scale = 1): Promise<Shot> {
  const key = createHash("sha1").update(JSON.stringify([name, w, h, scale]));
  const seen = new Set<string>();
  const read = (url: string) => {
    if (seen.has(url)) return;
    seen.add(url);
    const text = readFileSync(new URL(url), "utf8");
    key.update(text);
    for (const m of text.matchAll(/from "(\.[^"]+)"/g)) read(new URL(`${m[1]}.ts`, url).href);
  };
  read(file);
  read(new URL("./sdf.ts", import.meta.url).href);
  const kept = `${CACHE}/sdf-${key.digest("hex").slice(0, 20)}`;
  if (existsSync(kept)) return deserialize(inflateSync(readFileSync(kept))) as Shot;
  const s = await render(file, name, w, h, scale);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(kept, deflateSync(serialize(s), { level: 1 }));
  return s;
}
/** A shot made at twice the size, brought down to soften its edges. */
export function finer(s: Shot): Shot {
  const w = s.w >> 1, h = s.h >> 1, n = w * h, names = Object.keys(s.groups);
  const out: Shot = { w, h, base: new Float32Array(n * 3), groups: Object.fromEntries(names.map((g) => [g, new Float32Array(n * 3)])), id: new Uint16Array(n), depth: new Float32Array(n), nrm: new Float32Array(n * 3) };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x, four = [0, 1, s.w, s.w + 1].map((o) => y * 2 * s.w + x * 2 + o).filter((q) => s.id[q]);
      if (four.length < 2) continue;
      out.id[i] = s.id[four[0]];
      for (const q of four) {
        out.depth[i] += s.depth[q] / four.length;
        for (let c = 0; c < 3; c++) {
          // one very bright point must not win over the other three
          out.base[i * 3 + c] += Math.min(3, s.base[q * 3 + c]) / four.length;
          out.nrm[i * 3 + c] += s.nrm[q * 3 + c] / four.length;
          for (const g of names) out.groups[g][i * 3 + c] += Math.min(3, s.groups[g][q * 3 + c]) / four.length;
        }
      }
    }
  return out;
}
async function render(file: string, name: string, w: number, h: number, scale = 1): Promise<Shot> {
  const W = Math.round(w * scale), H = Math.round(h * scale), step = 12;
  const jobs = Array.from({ length: Math.ceil(H / step) }, (_, i) => i * step);
  const all: { y: number; s: Shot }[] = [];
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, () => new Promise<void>((done, fail) => {
    const t = new Worker(new URL("./sdf-worker.ts", import.meta.url), { workerData: { file, name } });
    const next = () => { const y = jobs.shift(); if (y === undefined) { void t.terminate(); done(); } else t.postMessage({ W, H, y, y1: Math.min(H, y + step) }); };
    t.on("error", fail);
    t.on("message", (r: { y: number; s?: Shot }) => { if (r.s) all.push({ y: r.y, s: r.s }); next(); });
  })));
  const n = W * H, names = Object.keys(all[0].s.groups);
  const out: Shot = { w: W, h: H, base: new Float32Array(n * 3), groups: Object.fromEntries(names.map((g) => [g, new Float32Array(n * 3)])), id: new Uint16Array(n), depth: new Float32Array(n), nrm: new Float32Array(n * 3) };
  for (const { y, s } of all) {
    out.base.set(s.base, y * W * 3);
    out.nrm.set(s.nrm, y * W * 3);
    out.id.set(s.id, y * W);
    out.depth.set(s.depth, y * W);
    for (const g of names) out.groups[g].set(s.groups[g], y * W * 3);
  }
  return out;
}

/** What a scene asks for: a sculpture with soft edges, or a quick one while trying things (FAST=1). */
export const shot = async (file: string, w: number, h: number, name = "model") => (process.env.FAST ? sculpt(file, name, w, h) : finer(await sculpt(file, name, w, h, 2)));

/** Where a point of the model falls in the picture, and how many pixels a unit is there. */
export function project(cam: Camera, p: P3, w: number, h: number): [number, number, number] {
  const F = unit([cam.to[0] - cam.eye[0], cam.to[1] - cam.eye[1], cam.to[2] - cam.eye[2]]), R = unit(cross(F, [0, 1, 0])), U = cross(R, F);
  const v: P3 = [p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]], dot = (a: P3) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
  const k = ((h / cam.tall) * h3(cam.to[0] - cam.eye[0], cam.to[1] - cam.eye[1], cam.to[2] - cam.eye[2])) / dot(F);
  return [w / 2 + dot(R) * k, h / 2 - dot(U) * k, k];
}
