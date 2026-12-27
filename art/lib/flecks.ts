import type { SceneArt } from "./atlas";
import { type RGB, clamp } from "./color";
import { fbm, rng } from "./noise";
import { Board } from "./oil";
import { Px } from "./px";

/** Small painted things that move over a painting. */
const dot = (n: number, f: (d: number, x: number, y: number) => number) => {
  const p = new Px(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2); p.d.set([255, 255, 255, 255 * clamp(f(d, x, y))], (y * n + x) * 4); }
  return p;
};
/** A soft round light, big and small, and a puff of mist or steam. */
export function lights(art: SceneArt) {
  art.add("glow", dot(128, (d) => Math.max(0, 1 - d) ** 2.4), { trim: false });
  art.add("spark", dot(22, (d) => Math.max(0, 1 - d) ** 1.7 * 0.9 + (d < 0.2 ? 1 : 0)), { trim: false });
  for (let i = 0; i < 3; i++) art.add(`puff${i}`, dot(150, (d, x, y) => Math.max(0, 1 - d * 1.02) ** 1.3 * clamp(fbm(x * 0.035, y * 0.035, 4, 90 + i) * 2.6 - 0.75)), { trim: false });
}
/** Petals and leaves: `n` positions of each colour as it turns in the air. */
export function petals(art: SceneArt, name: string, colors: RGB[], s = 9, n = 6) {
  const r = rng(name.length * 31 + colors.length);
  colors.forEach((c, k) => {
    for (let i = 0; i < n; i++) {
      const b = new Board(s * 2 + 4, s * 2 + 4), m = s + 2, a = (i / n) * Math.PI + k, open = 0.35 + 0.65 * Math.abs(Math.cos((i / n) * Math.PI));
      const dx = Math.cos(a) * s * 0.8, dy = Math.sin(a) * s * 0.8;
      b.stroke([m - dx, m - dy, m + dy * 0.12, m - dx * 0.12, m + dx, m + dy], s * open, c, { seed: r.int(1, 1e6), dry: 0, taper: 0.5, a: 0.97 });
      b.stroke([m - dx * 0.5, m - dy * 0.5, m + dx * 0.4, m + dy * 0.4], s * open * 0.35, [Math.min(255, c[0] * 1.2 + 14), c[1] * 1.25 + 14, c[2] * 1.2 + 14], { seed: r.int(1, 1e6), dry: 0.2, taper: 0.5, a: 0.75 });
      art.add(`${name}${k * n + i}`, b.finish({ ridge: 0, weave: 0, grain: 0 }), { trim: false });
    }
  });
}
/** A bird far away in five positions of the wings. */
export function birds(art: SceneArt, name: string, c: RGB, s = 15) {
  [-0.75, -0.3, 0.12, 0.45, 0.1].forEach((up, i) => {
    const b = new Board(s * 2 + 6, s * 2 + 6), m = s + 3;
    for (const q of [-1, 1]) b.stroke([m, m, m + q * s * 0.42, m + up * s * 0.75 - s * 0.12, m + q * s * 0.96, m + up * s * 0.55 + s * 0.12], s * 0.24, c, { dry: 0, taper: 0.7, a: 0.96, jit: 4, seed: 3 + i });
    b.stroke([m - s * 0.2, m + 1, m + s * 0.24, m - 1], s * 0.2, c, { dry: 0, taper: 0.4, a: 1, jit: 2 });
    art.add(`${name}${i}`, b.finish({ ridge: 0, weave: 0, grain: 0 }), { trim: false });
  });
}
