/** Colour helpers for the pixel-art studio. Colours are [r, g, b] in 0..255. */
export type RGB = readonly [number, number, number];

export function hex(h: string): RGB {
  const s = h.replace("#", "");
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

/** Dark-to-light list of colours: ramp("#101020", "#304060", ...) */
export const ramp = (...hs: string[]): RGB[] => hs.map(hex);

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
export const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const tint = (a: RGB, b: RGB): RGB => [(a[0] * b[0]) / 255, (a[1] * b[1]) / 255, (a[2] * b[2]) / 255];
export const add = (a: RGB, b: RGB, k = 1): RGB => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BAYER8 = (() => {
  const m = new Float32Array(64);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const q = BAYER4[(y % 4) * 4 + (x % 4)];
      const b = [0, 2, 3, 1][(y >> 2) * 2 + (x >> 2)];
      m[y * 8 + x] = (q * 4 + b + 0.5) / 64;
    }
  return m;
})();

/** Ordered-dither threshold in 0..1 for a pixel. */
export const bayer4 = (x: number, y: number) => (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
export const bayer8 = (x: number, y: number) => BAYER8[(y & 7) * 8 + (x & 7)];

/** Pick a colour from a ramp at t (0..1). `soft` = how much dithering is used between steps. */
export function shade(r: readonly RGB[], t: number, x: number, y: number, soft = 0.6): RGB {
  const n = r.length - 1;
  const v = clamp(t) * n;
  const i = Math.floor(v);
  if (i >= n) return r[n];
  const f = v - i;
  const edge = 0.5 + (bayer4(x, y) - 0.5) * soft;
  return f > edge ? r[i + 1] : r[i];
}

/** Continuous sample of a ramp (no dithering). */
export function sample(r: readonly RGB[], t: number): RGB {
  const n = r.length - 1;
  const v = clamp(t) * n;
  const i = Math.min(n - 1, Math.floor(v));
  return mix(r[i], r[i + 1], v - i);
}

export const toLinear = (v: number) => Math.pow(v / 255, 2.2);
export const toSrgb = (v: number) => 255 * Math.pow(v < 0 ? 0 : v, 1 / 2.2);
