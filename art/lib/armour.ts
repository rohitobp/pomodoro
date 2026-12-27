import { type RGB, clamp, mix, smooth } from "./color";
import { cells, fbm, hash2, noise3, vnoise } from "./noise";
import { type Field, type P3, type Part, type Surface, along, any, ball, bar, both, box, cut, egg, grow, mid, part, plates, put, relief, shell, side, soft } from "./sdf";

/** What armour, cloth, leather and skin look like, and the pieces of a suit of plate. */
const n3 = noise3;
/** Old steel: dents, long scratches, and darker where dirt stays. */
export const steel = (c: RGB, o: { rough?: number; rust?: number; rustC?: RGB; seed?: number } = {}): Surface => {
  const s = o.seed ?? 3, rust = o.rust ?? 0.25;
  return {
    c: (x, y, z) => {
      const d = n3(x * 0.06, y * 0.06, z * 0.06, s), f = n3(x * 0.35, y * 0.35, z * 0.35, s + 4);
      const k = smooth(0.62 - rust * 0.25, 0.86 - rust * 0.25, d * 0.85 + f * 0.15);
      return mix(mix(c, [c[0] * 0.55, c[1] * 0.55, c[2] * 0.56], smooth(0.35, 0.7, f) * 0.22), o.rustC ?? [74, 48, 34], k * Math.min(1, rust * 2.2));
    },
    metal: 0.92,
    rough: o.rough ?? 0.3,
    bump: (x, y, z) => (n3(x * 0.07, y * 0.07, z * 0.07, s + 1) - 0.5) * 1.3 + (n3(x * 0.3, y * 0.3, z * 0.3, s + 2) - 0.5) * 0.16,
  };
};
/** Rings of mail. */
export const mail = (c: RGB, size = 5): Surface => ({
  c: (x, y, z) => { const v = n3(x * 0.05, y * 0.05, z * 0.05, 8); return [c[0] * (0.6 + v), c[1] * (0.6 + v), c[2] * (0.6 + v)]; },
  metal: 0.8,
  rough: 0.45,
  bump: (x, y, z) => {
    const u = (x + z) / size, v = y / (size * 0.8), row = Math.floor(v);
    const a = u + (row & 1) * 0.5 - Math.floor(u + (row & 1) * 0.5) - 0.5, b = v - row - 0.5;
    return (1 - Math.abs(Math.hypot(a, b) - 0.34) * 5) * size * 0.16;
  },
});
export const cloth = (c: RGB, o: { seed?: number; worn?: RGB; rough?: number } = {}): Surface => ({
  c: (x, y, z) => mix(c, o.worn ?? [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5], smooth(0.45, 0.85, n3(x * 0.045, y * 0.045, z * 0.045, o.seed ?? 21)) * 0.55),
  rough: o.rough ?? 0.95,
  bump: (x, y, z) => (n3(x * 0.14, y * 0.05, z * 0.14, (o.seed ?? 21) + 3) - 0.5) * 2.4,
});
export const leather = (c: RGB): Surface => ({
  c: (x, y, z) => mix(c, [c[0] * 0.45, c[1] * 0.42, c[2] * 0.4], smooth(0.4, 0.75, n3(x * 0.12, y * 0.12, z * 0.12, 41))),
  rough: 0.55,
  bump: (x, y, z) => (n3(x * 0.4, y * 0.4, z * 0.4, 44) - 0.5) * 0.9,
});
export const wood = (c: RGB, dir: "x" | "y" | "z" = "x", seed = 5): Surface => ({
  c: (x, y, z) => {
    const [u, v] = dir === "x" ? [x, y + z] : dir === "y" ? [y, x + z] : [z, x + y];
    const g = fbm(u * 0.018, v * 0.22, 4, seed), k = smooth(0.35, 0.72, g);
    return mix([c[0] * 0.42, c[1] * 0.4, c[2] * 0.38], [c[0] * 1.25, c[1] * 1.22, c[2] * 1.15], k);
  },
  rough: 0.85,
  bump: (x, y, z) => { const [u, v] = dir === "x" ? [x, y + z] : dir === "y" ? [y, x + z] : [z, x + y]; return (fbm(u * 0.02, v * 0.25, 3, seed) - 0.5) * 3.2; },
});
export const rock = (c: RGB, seed = 9, size = 1): Surface => ({
  c: (x, y, z) => { const f = fbm((x + z * 0.6) * 0.03 / size, (y - z * 0.4) * 0.04 / size, 4, seed); return mix([c[0] * 0.5, c[1] * 0.5, c[2] * 0.52], [c[0] * 1.35, c[1] * 1.32, c[2] * 1.22], smooth(0.3, 0.75, f)); },
  rough: 0.95,
  bump: (x, y, z) => (fbm((x + z * 0.6) * 0.07 / size, (y - z * 0.4) * 0.09 / size, 4, seed + 2) - 0.5) * 7 * size,
});
export const skin = (c: RGB): Surface => ({ c: (x, y, z) => { const v = n3(x * 0.2, y * 0.2, z * 0.2, 61) - 0.5; return [c[0] * (1 + v * 0.1), c[1] * (1 + v * 0.22), c[2] * (1 + v * 0.22)]; }, rough: 0.62, soft: 0.28 });

/** Folds that run down from where a cloth hangs. `a` is the way round, `d` how far from the top. */
export const folds = (a: number, d: number, n: number, deep: number, seed = 0) => {
  d = Math.max(0, d);
  const w = a * n + vnoise(a * 1.7, d * 0.006, seed) * 2.6 + d * 0.0016 * Math.sin(a * 3 + seed);
  return (Math.abs(Math.sin(w)) ** 0.75 - 0.55) * deep * smooth(0, 70, d) + (vnoise(a * n * 0.8, d * 0.02, seed + 3) - 0.5) * deep * 0.5;
};

export type Suit = { plate: Surface; dark: Surface; mail: Surface; strap: Surface; trim?: Surface };

/** An arm in plate from the shoulder to the wrist. `out` points away from the body. */
export function arm(name: string, sh: P3, el: P3, wr: P3, out: P3, k: number, m: Suit): Part[] {
  const up = mid(sh, el, 0.34), low = mid(sh, el, 0.92);
  const cuff = mid(el, wr, 0.98);
  return [
    part(`${name}-mail`, bar(sh, el, 19 * k, 15 * k), mid(sh, el), m.mail),
    // three plates that follow the shoulder down
    part(`${name}-pauldron`, along(sh, el, [0, 0, 1], any(
      both(shell(egg([0, 2 * k, 0], [33 * k, 30 * k, 34 * k]), 1.6 * k), side([0, 15 * k, 0], [0, 1, 0])),
      both(shell(egg([0, 13 * k, 0], [30 * k, 29 * k, 31 * k]), 1.5 * k), side([0, 27 * k, 0], [0, 1, 0])),
      both(shell(egg([0, 25 * k, 0], [27.5 * k, 27 * k, 28.5 * k]), 1.5 * k), side([0, 39 * k, 0], [0, 1, 0])),
      both(shell(egg([0, 36 * k, 0], [25 * k, 26 * k, 26 * k]), 1.5 * k), side([0, 50 * k, 0], [0, 1, 0])),
      // the rim
      both(grow(shell(egg([0, 2 * k, 0], [33 * k, 30 * k, 34 * k]), 1.6 * k), 1.3 * k), side([0, 15 * k, 0], [0, 1, 0]), side([0, 11 * k, 0], [0, -1, 0])),
      // rivets along the plates
      ...[0, 1, 2, 3, 4].map((i) => ball([Math.sin(-1 + i * 0.5) * 31 * k, 9 * k, Math.cos(-1 + i * 0.5) * 32 * k], 1.8 * k)),
    )), up, m.plate),
    part(`${name}-rere`, plates(mid(sh, el, 0.45), el, 20 * k, 17 * k, 2, 2.4 * k), low, m.dark),
    part(`${name}-couter`, soft(5 * k, ball(el, 19 * k), along(el, [el[0] + out[0], el[1] + out[1], el[2] + out[2]], [0, 1, 0], egg([0, 12 * k, 0], [21 * k, 11 * k, 24 * k])), bar(el, [el[0] + out[0] * 26 * k, el[1] + out[1] * 26 * k, el[2] + out[2] * 26 * k], 9 * k, 1.5 * k)), el, m.plate),
    part(`${name}-vambrace`, any(bar(mid(el, wr, 0.16), wr, 18.5 * k, 13.5 * k), along(mid(el, wr, 0.2), wr, [0, 1, 0], relief(bar([0, 0, 0], [0, 30 * k, 0], 19 * k, 18 * k), () => 0.9 * k)), bar(mid(el, wr, 0.86), cuff, 15 * k, 19.5 * k)), mid(el, wr), m.plate),
  ];
}

/** A gauntlet: the back of the hand, the knuckles and four fingers in small plates, closed by `curl` degrees. */
export function gauntlet(name: string, wr: P3, to: P3, back: P3, k: number, curl: number, m: Suit): Part[] {
  const rad = Math.PI / 180;
  const finger = (x: number, l: number, w: number, a0 = 0): Field => {
    const p: [number, number, number][] = [[x, 27, 1]];
    let a = a0 * rad;
    for (const s of [0.42, 0.33, 0.27]) { a += curl * rad; const q = p.at(-1)!; p.push([x * 1.02, q[1] + Math.cos(a) * l * s, q[2] - Math.sin(a) * l * s]); }
    return any(...p.slice(1).map((q, i) => plates(p[i], q, w - i * 0.5, w - 0.7 - i * 0.5, 2, 0.8)));
  };
  const f: Field = any(
    soft(5, egg([0, 12, 1], [14.5, 17, 8]), box([0, 17, 2], [13, 11, 5.4], 5)),
    ...[-10.2, -3.6, 3.2, 9.6].map((x) => ball([x, 28, 3.6], 4.6)),
    finger(-10.2, 27, 4.4), finger(-3.6, 32, 4.7), finger(3.2, 30, 4.6), finger(9.6, 24, 4),
    bar([-12, 8, -2], [-19, 21, -8], 5.4, 4.6), bar([-19, 21, -8], [-14, 33, -14], 4.6, 3.8),
  );
  return [part(name, along(wr, to, back, (x, y, z) => f(x / k, y / k, z / k) * k), [wr[0] + (to[0] - wr[0]) * 0.5, wr[1] + (to[1] - wr[1]) * 0.5, wr[2] + (to[2] - wr[2]) * 0.5], m.dark)];
}

/** A leg in plate from the hip to the toes. */
export function leg(name: string, hip: P3, kn: P3, an: P3, toe: P3, k: number, m: Suit): Part[] {
  const front: P3 = [(kn[0] - (hip[0] + an[0]) / 2) || 0.01, kn[1] - (hip[1] + an[1]) / 2, kn[2] - (hip[2] + an[2]) / 2];
  const l = Math.hypot(...front), f: P3 = [front[0] / l, front[1] / l, front[2] / l];
  const tip: P3 = [kn[0] + f[0] * 27 * k, kn[1] + f[1] * 27 * k, kn[2] + f[2] * 27 * k];
  return [
    part(`${name}-under`, any(bar(hip, kn, 33 * k, 24 * k), bar(kn, an, 23 * k, 15 * k)), kn, m.mail),
    part(`${name}-cuisse`, plates(mid(hip, kn, 0.3), mid(hip, kn, 0.94), 35.5 * k, 27 * k, 3, 3.2 * k), mid(hip, kn, 0.6), m.plate),
    part(`${name}-poleyn`, any(soft(9 * k, ball(kn, 25 * k), bar(kn, tip, 17 * k, 2 * k)), plates(mid(kn, hip, 0.24), mid(kn, an, 0.26), 24.5 * k, 23 * k, 4, 3 * k)), kn, m.plate),
    part(`${name}-greave`, along(mid(kn, an, 0.2), an, f, relief(bar([0, 0, 0], [0, Math.hypot(an[0] - kn[0], an[1] - kn[1], an[2] - kn[2]) * 0.8, 0], 25 * k, 17 * k), (x, _y, z) => (z > 0 ? 3.4 * k * Math.exp(-((x / (6 * k)) ** 2)) : 0))), mid(kn, an), m.plate),
    part(`${name}-sabaton`, plates(an, toe, 17 * k, 7 * k, 6, 2.4 * k), mid(an, toe), m.dark),
  ];
}

/** Hair, straw, grass seen as a mass: long and thin things that run along `y`. */
export const strands = (c: RGB, light: RGB, seed: number, f = 0.5): Surface => ({
  c: (x, y, z) => mix(c, light, smooth(0.35, 0.8, vnoise((x + z * 0.8) * f, y * 0.02, seed)) * 0.8),
  rough: 0.5,
  bump: (x, y, z) => (vnoise((x + z * 0.8) * f, y * 0.025, seed + 1) - 0.5) * 3,
});
export { cells, clamp, cut, fbm, hash2, put, n3 };
