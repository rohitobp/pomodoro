import { type RGB, clamp } from "./color";
import { rng, vnoise } from "./noise";
import type { Board, Guide } from "./oil";
import type { Shot } from "./sdf";

/**
 * Hair painted strand by strand over a sculpture: each one takes the colour of where it starts and follows
 * the way it falls. A few leave the head and stay in the air.
 */
export function tresses(b: Board, s: Shot, g: Guide, o: { ids: readonly number[]; n: number; len: readonly [number, number]; w: readonly [number, number]; way: (x: number, y: number) => number; light: RGB; dark: RGB; loose?: number; seed?: number }) {
  const { w, h } = s, r = rng(o.seed ?? 5), spots: number[] = [], own = new Uint8Array(Math.max(...o.ids) + 1);
  for (const i of o.ids) own[i] = 1;
  for (let i = 0; i < s.id.length; i++) if (own[s.id[i]]) spots.push(i);
  if (!spots.length) return;
  for (let i = 0; i < o.n; i++) {
    const at = spots[Math.floor(r() * spots.length)], x = at % w, y = Math.floor(at / w), j = at * 3;
    const L = r.range(...o.len), free = r() < (o.loose ?? 0.05), seg = 7, p = [x, y];
    let px = x, py = y, turn = 0;
    for (let q = 0; q < L; q += seg) {
      turn += (vnoise(px * 0.02 + i, py * 0.02, 31) - 0.5) * 0.12 * (free ? 2.4 : 1);
      const a = o.way(px, py) + turn;
      px += Math.cos(a) * seg; py += Math.sin(a) * seg;
      if (px < 0 || py < 0 || px >= w || py >= h) break;
      if (!free && !own[s.id[Math.floor(py) * w + Math.floor(px)]]) break;
      p.push(px, py);
    }
    if (p.length < 8) continue;
    const l = (g.c[j] * 0.3 + g.c[j + 1] * 0.6 + g.c[j + 2] * 0.1) / 255, k = clamp(l * 1.25 + (r() - 0.5) * 0.5), m = free ? 0.6 : 0.62;
    const c = [0, 1, 2].map((q) => (o.dark[q] + (o.light[q] - o.dark[q]) * k) * m + g.c[j + q] * (1 - m)) as unknown as RGB;
    b.stroke(p, r.range(...o.w) * (free ? 0.6 : 1), c, { a: free ? 0.75 : 0.85, dry: 0.5, taper: 0.4, jit: 9, seed: (r() * 1e9) | 0 });
  }
}
