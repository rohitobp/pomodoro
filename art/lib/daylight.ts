import { type RGB, clamp, hex, mul, ramp, smooth } from "./color";
import { cells, fbm, hash2, rng } from "./noise";
import { Px } from "./px";
import type { World } from "./rt";

/** The sun for the ray tracer: a lamp so far away that its rays are almost parallel. `dir` points at it. */
export function sunlight(w: World, dir: readonly [number, number, number], color: RGB, power: number, o: { group?: string; soft?: number } = {}) {
  const l = Math.hypot(...dir);
  const d = dir.map((v) => v / l);
  const far = 400;
  const s = far * (o.soft ?? 0.03);
  // two directions across the disc whose cross product looks back at the scene
  const a = Math.hypot(d[0], d[2]) || 1;
  const u = [(d[2] / a) * s, 0, (-d[0] / a) * s] as const;
  const v = [d[1] * u[2], d[2] * u[0] - d[0] * u[2], -d[1] * u[0]] as const;
  const o0 = [d[0] * far - (u[0] + v[0]) / 2, d[1] * far - (u[1] + v[1]) / 2, d[2] * far - (u[2] + v[2]) / 2] as const;
  w.area(o0, v, u, color, (power * far * far) / (s * s), o.group);
}

/** Dry stone wall: rounded blocks with dark joints. */
export function stonework(w: number, h: number, tones: RGB[], seed: number, size = 12): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const [a, b, id] = cells(x / size, y / (size * 0.72), seed);
    const c = tones[Math.floor(id * tones.length * 0.999)];
    return b - a < 0.1 ? mul(c, 0.5) : mul(c, 0.84 + (b - a) * 0.3 + (fbm(x / 7, y / 7, 2, seed) - 0.5) * 0.3 - (y / h) * 0.1);
  });
}

/** Rows of curved roof tiles seen from below the ridge. */
export function rooftiles(w: number, h: number, base: RGB, seed: number, tw = 7, th = 5): Px {
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const row = Math.floor(y / th);
    const u = (x % tw) / tw;
    const k = 0.74 + 0.42 * Math.sin(u * Math.PI) - (y % th === th - 1 ? 0.3 : 0) + (hash2(Math.floor(x / tw), row, seed) - 0.5) * 0.14;
    return mul(base, u < 0.14 ? k * 0.72 : k);
  });
}

/** Numerals made of cloud: soft lumps placed along the strokes of flat ones. */
export function cloudDigits(flat: Px[], tones: RGB[], o: { seed: number; pad?: number; lx?: number; ly?: number }): Px[] {
  const pad = o.pad ?? 5;
  const l = Math.hypot(o.lx ?? 0.5, o.ly ?? -0.75, 0.5);
  const L = [(o.lx ?? 0.5) / l, (o.ly ?? -0.75) / l, 0.5 / l];
  return flat.map((src, n) => {
    const w = src.w + pad * 2;
    const h = src.h + pad * 2;
    const solid = (x: number, y: number) => src.alpha(x - pad, y - pad) > 0;
    // distance to the edge of the stroke
    const deep = (x: number, y: number) => {
      for (let r = 1; r < 12; r++) for (let k = 0; k < 16; k++) if (!solid(Math.round(x + Math.cos((k / 8) * Math.PI) * r), Math.round(y + Math.sin((k / 8) * Math.PI) * r))) return r - 1;
      return 11;
    };
    const r = rng(o.seed + n * 17);
    const lumps: [number, number, number, number][] = [];
    for (let i = 0; i < 900 && lumps.length < 150; i++) {
      const x = r.range(pad, w - pad);
      const y = r.range(pad, h - pad);
      if (!solid(Math.round(x), Math.round(y))) continue;
      const d = deep(Math.round(x), Math.round(y));
      const big = lumps.length < 60;
      lumps.push(big ? [x, y, d + r.range(1.6, 3.4), r() * 3] : [x, y, Math.min(d + 1.6, r.range(2.4, 4.6)), 3 + r() * 4]);
    }
    const p = new Px(w, h);
    return p.each((x, y) => {
      const wx = x + (fbm(x / 6, y / 6, 2, o.seed + n) - 0.5) * 4;
      const wy = y + (fbm(x / 6 + 30, y / 6, 2, o.seed + n) - 0.5) * 4;
      let best = -1;
      let a = [0, 0, 1];
      for (const [cx, cy, rad, z] of lumps) {
        const dx = (wx - cx) / rad;
        const dy = (wy - cy) / rad;
        const d = dx * dx + dy * dy;
        if (d >= 1) continue;
        const nz = Math.sqrt(1 - d);
        if (z + nz * rad > best) { best = z + nz * rad; a = [dx, dy, nz]; }
      }
      if (best < 0) return;
      const lum = a[0] * L[0] + a[1] * L[1] + a[2] * L[2];
      const t = clamp(0.66 + lum * 0.4 - smooth(0.35, 1, y / h) * 0.24 + (hash2(x, y, 3) - 0.5) * 0.06);
      p.set(x, y, tones[Math.min(tones.length - 1, Math.floor(t * tones.length))]);
    });
  });
}

/** Loaves, buns and baguettes on wooden trays behind glass. */
export function breadShelves(w: number, h: number, seed: number): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  const crust = ramp("#b86a2c", "#cf8138", "#e09a48", "#efb564");
  p.rect(0, 0, w, h, (x, y) => mul(hex("#8a5a34"), 0.62 + 0.3 * (y / h) + (x % 23 === 0 ? -0.1 : 0)));
  const rowH = 17;
  for (let y = h - 3; y > 8; y -= rowH) {
    p.rect(0, y, w, 3, (_, b) => mul(hex("#c98f56"), b === y ? 1.2 : 0.8));
    for (let x = 2; x < w - 6; ) {
      const kind = r.int(0, 4);
      const c = r.pick(crust);
      const n = r.int(2, 4);
      const bw = [9, 13, 8, 11, 5][kind];
      for (let k = 0; k < n && x < w - bw; k++, x += bw + 1) {
        if (kind === 0) p.ellipse(x + 4.5, y - 3, 4.4, 3.6, (_, b) => mul(c, b < y - 4 ? 1.2 : 0.86)).rect(x + 3, y - 6, 2, 1, hex("#ffe2a0"));
        else if (kind === 1) p.round(x, y - 9, 13, 9, 3, (_, b) => mul(c, b < y - 6 ? 1.18 : 0.84)).rect(x + 2, y - 8, 9, 1, hex("#f7cf8a"));
        else if (kind === 2) p.ellipse(x + 4, y - 3, 3.8, 3, mul(c, 0.9)).ellipse(x + 4, y - 4, 2, 1.4, r.chance(0.5) ? hex("#d8344a") : hex("#fff2d6"));
        else if (kind === 3) { p.ellipse(x + 5.5, y - 3, 5.4, 3.4, c); for (let q = 0; q < 4; q++) p.line(x + 2 + q * 2.4, y - 5, x + 3 + q * 2.4, y - 1, mul(c, 0.68)); }
        else p.rect(x, y - 13, 4, 13, (a) => mul(c, a === x ? 1.2 : 0.85)).rect(x, y - 13, 4, 1, hex("#ffdf9e"));
      }
      x += r.int(2, 5);
    }
  }
  return p;
}
