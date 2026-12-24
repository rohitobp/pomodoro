import { type RGB, bayer4, clamp, lerp, mix, mul, sample, shade, smooth } from "./color";
import { fbm, hash2, rng } from "./noise";
import { Px } from "./px";
import type { Relief, V3 } from "./relief";

export type Clump = readonly [x: number, y: number, r: number, z?: number];

/** Foliage made of thousands of small leaf dabs that follow the roundness of each clump. */
export function leaves(R: Relief, clumps: readonly Clump[], o: { colors: RGB[]; seed: number; density?: number; size?: number; z?: number; spread?: number; id?: number; gap?: number }) {
  const r = rng(o.seed);
  const id = o.id ?? R.newId();
  const dabs: { x: number; y: number; z: number; n: V3; c: RGB; a: number; s: number }[] = [];
  for (const [cx, cy, cr, cz] of clumps) {
    const n = Math.round(cr * cr * 0.55 * (o.density ?? 1));
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      const nx = Math.cos(a) * d;
      const ny = Math.sin(a) * d;
      const nz = Math.sqrt(Math.max(0, 1 - d * d));
      const out = 1 + (r() - 0.5) * (o.spread ?? 0.35);
      const x = cx + nx * cr * out;
      const y = cy + ny * cr * out * 0.86;
      if (o.gap && fbm(x / 9, y / 9, 2, o.seed + 3) < o.gap) continue;
      const tilt = 0.55;
      dabs.push({ x, y, z: (o.z ?? 0) + (cz ?? 0) + nz * cr * 0.8 + r() * 3, n: [nx + (r() - 0.5) * tilt, ny + (r() - 0.5) * tilt, nz * 0.8 + 0.2], c: r.pick(o.colors), a: r() * Math.PI, s: (o.size ?? 2) * r.range(0.7, 1.3) });
    }
  }
  dabs.sort((a, b) => a.z - b.z);
  for (const l of dabs) {
    const c = Math.cos(l.a);
    const s = Math.sin(l.a);
    const R2 = Math.ceil(l.s * 1.5);
    const ln = Math.hypot(...l.n) || 1;
    const p = { c: l.c, spec: 0.1, gloss: 6 };
    for (let dy = -R2; dy <= R2; dy++)
      for (let dx = -R2; dx <= R2; dx++) {
        const u = (dx * c + dy * s) / (l.s * 1.5);
        const v = (-dx * s + dy * c) / (l.s * 0.75);
        if (u * u + v * v > 1) continue;
        R.dot(l.x + dx, l.y + dy, l.n[0] / ln, l.n[1] / ln, l.n[2] / ln, l.z, p, id);
      }
  }
  return id;
}

/** Blades of grass over a slope, drawn from the far edge to the near one. */
export function blades(R: Relief, o: { x0: number; x1: number; top: (x: number) => number; bottom: number; z: (y: number) => number; colors: RGB[]; seed: number; density?: number; h0?: number; h1?: number; skip?: (x: number, y: number) => boolean; lean?: number; id?: number }) {
  const r = rng(o.seed);
  const id = o.id ?? R.newId();
  const min = Math.min(...Array.from({ length: 40 }, (_, i) => o.top(lerp(o.x0, o.x1, i / 39))));
  for (let y = Math.floor(min); y < o.bottom + 8; y++) {
    const near = clamp((y - min) / (o.bottom - min));
    const n = Math.round((o.x1 - o.x0) * 0.2 * (o.density ?? 1) * (1 - near * 0.45));
    for (let i = 0; i < n; i++) {
      const x = r.range(o.x0, o.x1);
      if (y < o.top(x) + 1 || o.skip?.(x, y)) continue;
      const patch = fbm(x / 34, y / 13, 3, o.seed + 1);
      const tall = lerp(o.h0 ?? 3, o.h1 ?? 9, near) * r.range(0.5, 1.15) * (0.55 + patch);
      const lean = (r() - 0.5) * 0.9 + (o.lean ?? 0);
      const c = mul(o.colors[clamp(Math.floor((patch * 1.5 - 0.25 + (r() - 0.5) * 0.35) * o.colors.length), 0, o.colors.length - 1)], r.range(0.8, 1.15));
      const nx = lean * 0.7 + (r() - 0.5) * 0.7;
      const z = o.z(y);
      for (let k = 0; k < tall; k++) {
        const t = k / tall;
        const l = Math.hypot(nx, -0.62, 0.7);
        R.dot(x + lean * t * t * tall * 0.6, y - k, nx / l, -0.62 / l, 0.7 / l, z + t * 1.5, { c: mul(c, 0.55 + t * 0.6) }, id);
      }
    }
  }
  return id;
}

/** Strip of tall grass for the front of the picture. The engine bends it in the wind. */
export function grassStrip(w: number, h: number, tones: RGB[], o: { seed: number; density?: number; flowers?: RGB[]; tall?: number }): Px {
  const p = new Px(w, h);
  const r = rng(o.seed);
  const n = Math.round(w * (o.density ?? 1.1));
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < n; i++) {
      const x = r.range(-4, w + 4);
      const patch = 0.45 + 0.75 * fbm(x / 38, pass * 7.3, 3, o.seed);
      const tall = h * (o.tall ?? 0.9) * patch * r.range(0.45, 1) * (1 - pass * 0.16);
      const lean = (r() - 0.5) * 0.7;
      const base = tones[Math.min(tones.length - 1, pass + (r.chance(0.3) ? 1 : 0))];
      for (let k = 0; k < tall; k++) {
        const t = k / tall;
        const xx = x + lean * t * t * tall * 0.5;
        p.set(xx, h - 1 - k, mul(base, 0.75 + t * 0.45));
        if (t < 0.45) p.set(xx + 1, h - 1 - k, mul(base, 0.62 + t * 0.4));
      }
      if (o.flowers && r.chance(0.045) && tall > h * 0.35) {
        const c = r.pick(o.flowers);
        const fx = Math.round(x + lean * tall * 0.5);
        const fy = Math.round(h - tall);
        p.rect(fx - 1, fy, 3, 1, c).rect(fx, fy - 1, 1, 3, c).set(fx, fy, mix(c, [255, 255, 235], 0.65));
      }
    }
  return p;
}

/** Range of mountains with facets lit from (lx) and mist gathering at the foot. */
export function mountains(w: number, h: number, o: { seed: number; tones: RGB[]; mist?: RGB; mistAt?: number; peak?: number; rough?: number; scale?: number; light?: number; profile?: (x: number) => number }): Px {
  const p = new Px(w, h);
  const s = o.scale ?? 120;
  const ridge = (x: number) => {
    let v = 0;
    let amp = 1;
    let f = 1 / s;
    for (let k = 0; k < 5; k++) {
      v += (1 - Math.abs(fbm(x * f, k * 9.1, 1, o.seed + k) * 2 - 1)) * amp;
      amp *= o.rough ?? 0.46;
      f *= 2.1;
    }
    return v / 1.85;
  };
  const tops = Array.from({ length: w }, (_, x) => h * (1 - clamp((o.profile ? o.profile(x) : 1) * (o.peak ?? 0.9) * ridge(x))));
  const lx = o.light ?? -1;
  for (let x = 0; x < w; x++)
    for (let y = Math.max(0, Math.floor(tops[x])); y < h; y++) {
      const d = (y - tops[x]) / h;
      // gullies run down from the ridge line
      const g = fbm(x / 11 + (y / 26) * Math.sin(x / 40), y / 34, 4, o.seed + 20);
      const g2 = fbm((x + lx * 2.5) / 11 + (y / 26) * Math.sin(x / 40), (y - 1) / 34, 4, o.seed + 20);
      const slope = (tops[clamp(x + 3, 0, w - 1)] - tops[clamp(x - 3, 0, w - 1)]) / 6;
      const lit = clamp(0.46 + (g - g2) * 4.2 + slope * -lx * 0.32 - d * 0.5);
      let c = shade(o.tones, lit, x, y, 0.8);
      if (o.mist) c = mix(c, o.mist, Math.round(clamp(smooth(o.mistAt ?? 0.45, 1, y / h) + (bayer4(x, y) - 0.5) * 0.1) * 10) / 10);
      p.set(x, y, c);
    }
  return p;
}

/** Row of conifers or round trees seen far away. */
export function treeline(w: number, h: number, o: { seed: number; tones: RGB[]; kind?: "fir" | "round" | "mix"; min?: number; max?: number; step?: number; ground?: (x: number) => number }): Px {
  const p = new Px(w, h);
  const r = rng(o.seed);
  const gy = o.ground ?? (() => h);
  for (let layer = 0; layer < o.tones.length; layer++) {
    const c = o.tones[layer];
    for (let x = -8; x < w + 8; x += r.range(0.5, 1.4) * (o.step ?? 7)) {
      const size = r.range(o.min ?? h * 0.3, o.max ?? h * 0.8) * (1 - layer * 0.17);
      const base = gy(x);
      const fir = o.kind === "fir" || (o.kind !== "round" && r.chance(0.6));
      if (fir) {
        for (let k = 0; k < size; k++) {
          const t = k / size;
          const wd = (0.6 + ((k % 5) / 5) * 0.75) * t * size * 0.2 + 0.4;
          for (let i = -Math.floor(wd); i <= wd; i++) if (hash2(x + i, k, o.seed) > 0.12 || Math.abs(i) < wd - 1) p.set(x + i, base - size + k, c);
        }
      } else {
        for (let k = 0; k < 7; k++) p.ellipse(x + r.range(-0.3, 0.3) * size, base - size * r.range(0.35, 0.75), size * r.range(0.14, 0.26), size * r.range(0.13, 0.22), (a, b) => (hash2(a, b, o.seed) > 0.1 ? c : null));
        p.rect(x, base - size * 0.5, 2, size * 0.5, c);
      }
    }
    p.rect(0, h - 2, w, 2, c);
  }
  return p;
}

/** Tongues of flame that loop after `frames` steps. Brightness steps through `tones`. */
export function flames(w: number, h: number, frames: number, tones: RGB[]): Px[] {
  const TAU = Math.PI * 2;
  // [foot, height, width, sway, phase]
  const tongues = [[0, 0.96, 0.3, 0.11, 0], [-0.34, 0.66, 0.2, 0.1, 0.35], [0.33, 0.72, 0.21, 0.11, 0.7], [-0.6, 0.38, 0.14, 0.06, 0.55], [0.6, 0.42, 0.14, 0.07, 0.15]] as const;
  return Array.from({ length: frames }, (_, f) => {
    const p = new Px(w, h);
    const t = f / frames;
    return p.each((x, y) => {
      const u = (x + 0.5 - w / 2) / (w / 2);
      const v = 1 - (y + 0.5) / h;
      let heat = 0;
      for (const [foot, tall, wide, sway, ph] of tongues) {
        const top = tall * (0.86 + 0.14 * Math.sin(TAU * (t * 2 + ph)));
        const k = v / top;
        if (k > 1) continue;
        const axis = foot * (1 - k * 0.55) + Math.sin(TAU * (t + ph) - v * 7) * sway * k * 1.5 + Math.sin(TAU * (t * 2 + ph * 3) - v * 15) * sway * 0.5 * k;
        // drop shape: narrow foot, belly near the bottom, long tip
        const belly = wide * Math.pow(1 - k, 0.85) * (0.62 + 0.85 * Math.sqrt(Math.min(1, k * 5)));
        heat = Math.max(heat, (1 - Math.abs(u - axis) / Math.max(0.015, belly)) * (1.2 - k * 0.72));
      }
      // sparks of flame that tear off and rise
      for (const [ph, side] of [[0.1, 0.14], [0.6, -0.2]] as const) {
        const q = (t + ph) % 1;
        const cy = 0.62 + q * 0.36;
        const d = Math.hypot((u - side - Math.sin(q * 6) * 0.08) * 1.1, (v - cy) * 1.7);
        heat = Math.max(heat, (0.085 * (1 - q) - d) * 9);
      }
      if (heat <= 0.04) return;
      p.set(x, y, tones[clamp(Math.floor(heat * 1.02 * tones.length + (bayer4(x, y) - 0.5) * 0.5), 0, tones.length - 1)]);
    });
  });
}

/** Jagged round stone. */
export function rock(R: Relief, cx: number, cy: number, rx: number, ry: number, z: number, tones: RGB[], seed: number, moss?: RGB) {
  const f = (x: number, y: number) => {
    const a = Math.atan2(y - cy, x - cx);
    const e = 1 + (fbm(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + 5, 3, seed) - 0.5) * 0.6;
    const d = ((x - cx) / (rx * e)) ** 2 + ((y - cy) / (ry * e)) ** 2;
    if (d > 1 || y > cy + ry * 0.72) return undefined;
    const facet = Math.floor(fbm(x / (rx * 0.7), y / (ry * 0.8), 2, seed + 3) * 5) * ry * 0.13;
    return Math.sqrt(1 - d) * ry * 1.1 + facet + fbm(x / 3, y / 3, 2, seed + 7) * 1.6;
  };
  return R.field(Math.floor(cx - rx * 1.4), Math.floor(cy - ry * 1.4), Math.ceil(rx * 2.8), Math.ceil(ry * 2.4), f, {
    c: (x, y) => {
      const m = moss && y < cy - ry * 0.12 && fbm(x / 6, y / 5, 3, seed + 11) > 0.47;
      return m ? mul(moss, 0.75 + hash2(x, y, seed) * 0.45) : mul(tones[Math.floor(fbm(x / 7, y / 7, 3, seed + 5) * tones.length * 0.999)], 0.88 + hash2(x, y, seed + 1) * 0.22);
    },
    z,
    spec: 0.12,
    gloss: 6,
  });
}
