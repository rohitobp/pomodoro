/** Seeded randomness and noise, so every build of the art gives the same picture. */
export type Rng = {
  (): number;
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  pick<T>(list: readonly T[]): T;
  chance(p: number): boolean;
  sign(): number;
};

export function rng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const f = next as Rng;
  f.range = (a, b) => a + (b - a) * next();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * next());
  f.pick = (list) => list[Math.floor(next() * list.length)];
  f.chance = (p) => next() < p;
  f.sign = () => (next() < 0.5 ? -1 : 1);
  return f;
}

/** Hash of integer coordinates in 0..1 */
export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in 0..1. `period` makes it tile horizontally. */
export function vnoise(x: number, y: number, seed = 0, period = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  // kept free of inner functions: this runs millions of times
  let x0 = xi;
  let x1 = xi + 1;
  if (period) {
    x0 = ((x0 % period) + period) % period;
    x1 = ((x1 % period) + period) % period;
  }
  const a = hash2(x0, yi, seed);
  const b = hash2(x1, yi, seed);
  const c = hash2(x0, yi + 1, seed);
  const d = hash2(x1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** Fractal noise in 0..1 */
export function fbm(x: number, y: number, oct = 4, seed = 0, period = 0): number {
  let sum = 0;
  let amp = 0.5;
  let tot = 0;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(x * f, y * f, seed + i * 101, period ? period * f : 0);
    tot += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / tot;
}

/** Cellular noise: returns [distance to nearest point, distance to second, cell id 0..1] */
export function cells(x: number, y: number, seed = 0, jitter = 0.9): [number, number, number] {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let d1 = 9;
  let d2 = 9;
  let id = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i;
      const cy = yi + j;
      const px = cx + 0.5 + (hash2(cx, cy, seed) - 0.5) * jitter;
      const py = cy + 0.5 + (hash2(cx, cy, seed + 7) - 0.5) * jitter;
      const d = Math.hypot(px - x, py - y);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = hash2(cx, cy, seed + 13);
      } else if (d < d2) d2 = d;
    }
  return [d1, d2, id];
}

/** Smooth noise in space, 0..1. */
export function noise3(x: number, y: number, z: number, seed = 0): number {
  const zi = Math.floor(z), f = z - zi, t = f * f * (3 - 2 * f);
  return vnoise(x, y, seed + zi * 1619) * (1 - t) + vnoise(x, y, seed + (zi + 1) * 1619) * t;
}
