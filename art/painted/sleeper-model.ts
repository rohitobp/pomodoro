import { type RGB, mix, smooth } from "../lib/color";
import { type Suit, arm, cloth, folds, hand, leather, leg, mail, skin, steel, strands } from "../lib/armour";
import { face, head, local } from "../lib/head";
import { noise3, rng, vnoise } from "../lib/noise";
import { type Field, type Model, type P3, type Part, type Surface, along, any, ball, bar, both, box, cut, egg, hose, part, plates, put, relief, ring, shell, side, soft } from "../lib/sdf";
import { sword } from "./knight-model";

/** A young knight asleep on his back. He lies in the plane of the picture: y goes to his head and z to us. */
const BRIGHT = steel([176, 178, 178], { rough: 0.22, rust: 0.16, rustC: [104, 76, 52] }), DIM = steel([70, 70, 72], { rough: 0.3, rust: 0.22, seed: 13, rustC: [74, 52, 38] });
const M: Suit = { plate: BRIGHT, dark: steel([146, 148, 150], { rough: 0.26, rust: 0.2, seed: 19, rustC: [96, 70, 50] }), mail: mail([104, 102, 98], 5.4), strap: leather([112, 66, 40]) };
const HEAD: P3 = [3, 163, 20], TURN: P3 = [-16, 20, -10], K = 1.1;
const SKIN: RGB = [172, 118, 90];

export function parts(): Part[] {
  const out: Part[] = [], c: P3 = [0, 50, 0];
  // the breastplate is half polished and half dark, as if two had been joined
  const both2: Surface = { ...BRIGHT, c: (...a) => { const q = (a[0] < 1.5 ? BRIGHT : DIM).c; return typeof q === "function" ? q(...a) : q; } };
  const chest = soft(22, egg([0, 52, 0], [62, 62, 42]), egg([0, 62, 12], [50, 40, 38]), egg([0, 6, 2], [48, 40, 36]));
  out.push(part("mail", soft(16, egg([0, 40, -4], [60, 64, 36]), egg([0, -52, -4], [58, 52, 38]), bar([-52, 96, -6], [52, 96, -6], 22)), [0, 10, 0], M.mail));
  out.push(part("breast", both(relief(chest, (x) => 4.4 * Math.exp(-(((x - 1.5) / 9) ** 2)) - 1.4 * smooth(1.6, 0.5, Math.abs(x - 1.5))), side([0, 112, 0], [0, 1, -0.1]), side([0, -24, 0], [0, -1, 0]), (x, y) => 26 - Math.hypot(Math.abs(x) - 74, y - 92)), c, both2));
  out.push(part("rim", any(both(shell(soft(22, egg([0, 52, 0], [63, 63, 43]), egg([0, 62, 12], [51, 41, 39])), 2.6), side([0, 113, 0], [0, 1, -0.1]), side([0, 106, 0], [0, -1, 0.1]), side([0, 0, 0], [0, 0, -1])), ...[[-40, 6], [40, 6], [-46, 78], [46, 78], [-24, -12], [24, -12]].map(([x, y]) => ball([x, y, 38 - Math.abs(x) * 0.16], 3))), c, M.dark));
  out.push(part("gorget", any(plates([0, 100, 2], [0, 131, 9], 39, 29, 2, 3)), [0, 120, 6], BRIGHT));
  // a cross of ribbon, tied and a little crumpled
  const lift = (x: number, y: number) => { let z = 60; for (let i = 0; i < 5; i++) z -= chest(x, y, z); return z + 4.6; };
  const strip = (a: P3, b: P3, w: number, seed: number): Field => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    return (x, y, z) => {
      const u = ((x - a[0]) * dx + (y - a[1]) * dy) / l, v = (-(x - a[0]) * dy + (y - a[1]) * dx) / l;
      const wide = w * (0.86 + 0.28 * vnoise(u * 0.12, seed, 3)), h = lift(x, y) + 1.8 * Math.sin(u * 0.3 + v * 0.35 + seed) + 1.2 * vnoise(u * 0.2, v * 0.3, seed);
      return Math.max(Math.abs(v + 1.4 * Math.sin(u * 0.12 + seed)) - wide, -u, u - l + 2 * Math.sin(v * 0.9 + seed), Math.abs(z - h) - 1.5) * 0.6;
    };
  };
  out.push(part("ribbon", any(strip([-36, 62, 0], [40, 54, 0], 5.2, 1), strip([-2, 88, 0], [4, 26, 0], 5, 5), strip([-36, 74, 0], [-32, 50, 0], 4, 9), strip([37, 68, 0], [42, 40, 0], 4, 13), strip([-12, 90, 0], [10, 84, 0], 3.6, 17), egg([1, 58, 56], [8, 6.4, 5])), [0, 58, 48], cloth([188, 172, 138], { worn: [222, 208, 176], seed: 23 })));
  // a strap across, with its buckle
  const strap = (n: P3, d: number): Field => both(shell(soft(22, egg([0, 52, 0], [64, 64, 44]), egg([0, 6, 2], [51, 43, 39])), 2.4), side([n[0] * (d + 6), n[1] * (d + 6), 0], n), side([n[0] * (d - 6), n[1] * (d - 6), 0], [-n[0], -n[1], 0]));
  out.push(part("strap", any(strap([0.42, 0.907, 0], -4), put([-22, 6.5, 41], [8, -20, -25], box([0, 0, 0], [5, 8, 2.4], 1))), [0, 0, 0], M.strap));
  out.push(part("buckle", put([-10, 1, 44], [6, -10, -25], cut(box([0, 0, 0], [8.4, 9.4, 1.6], 1), box([0, 0, 0], [5.4, 6.4, 6], 0.6))), [-10, 1, 44], steel([170, 150, 104], { rough: 0.28, rust: 0.4 })));

  // both bare hands on his belly
  const bare = skin([166, 112, 84]);
  const R: [P3, P3, P3] = [[-70, 92, -8], [-104, 6, 0], [-50, -30, 46]], L: [P3, P3, P3] = [[70, 92, -8], [106, 8, -2], [56, -4, 46]];
  for (const [n, [a, b, w], to, thumb] of [["r", R, [2, -44, 74], 1], ["l", L, [6, -10, 76], -1]] as const) {
    out.push(...arm(`arm-${n}`, a, b, w, [n === "r" ? -1 : 1, -0.2, 0.1], 1.1, M));
    out.push(hand(`hand-${n}`, w, to as unknown as P3, [0.05, 0.1, 1], 0.98, 11, 5, bare, thumb, 1.5));
    out.push(part(`cuff-${n}`, relief(bar([w[0] + (b[0] - w[0]) * 0.1, w[1] + (b[1] - w[1]) * 0.1, w[2] + (b[2] - w[2]) * 0.1], w, 15, 14), (x, y, z) => 1.4 * Math.sin(x * 0.5 + y * 0.4 + z * 0.3)), w, M.strap));
  }
  out.push(part("elbow-strap", along([104, 30, 0], [100, 44, 0], [0, 0, 1], both(shell(egg([0, 0, 0], [25, 40, 25]), 2.6), side([0, 7, 0], [0, 1, 0]), side([0, -7, 0], [0, -1, 0]))), [102, 36, 0], M.strap));

  // cloth over the hips, and legs in plate
  out.push(part("skirt", relief(any(bar([-38, -112, -6], [-44, -190, 2], 34, 32), bar([38, -112, -6], [48, -190, 2], 34, 32)), (x, y, z) => 2.4 * Math.sin(y * 0.16 + x * 0.05 + z * 0.1), 0.6), [0, -150, 0], cloth([48, 40, 36], { worn: [86, 74, 62], seed: 41 })));
  out.push(part("coat", both(relief(shell(egg([0, -70, -2], [80, 84, 52]), 3), (x, y) => 3 * Math.sin(x * 0.17 + 0.6 * Math.sin(y * 0.05)), 0.7), side([0, -30, 0], [0, 1, 0]), (x, y) => -134 - y + 7 * Math.sin(x * 0.12)), [0, -60, 0], M.mail));
  for (const s of [-1, 1]) out.push(...leg(`leg${s}`, [s * 32, -86, 6], [s * 46 + 4, -226, 26], [s * 46 + 10, -372, 2], [s * 62 + 10, -404, 40], 1.12, M));

  // his head has fallen a little to one side
  const at = local(HEAD, TURN, K), on = (f: Field): Field => put(HEAD, TURN, (x, y, z) => f(x / K, y / K, z / K) * K);
  out.push(part("neck", bar([0, 116, 4], [1, 158, 10], 18, 17), [0, 136, 8], skin(SKIN)));
  out.push(part("face", on(head({ jaw: 0.9, nose: 1.1 })), HEAD, face(at, { skin: SKIN, lips: [150, 74, 66], brow: [58, 38, 28], lash: [40, 26, 22], blush: 0.8, brows: 1 })));
  // short brown curls
  const r = rng(77), curls: Field[][] = [[], [], [], [], []];
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.283, up = r.range(-0.25, 1), q = Math.sqrt(1 - Math.min(1, up * up)), x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (z > 0.35 && up < 0.6 + 0.12 * Math.sin(x * 9)) continue;
    if (Math.abs(x) > 0.74 && up < 0.24 && z > -0.3) continue;
    const p: P3 = [x * 26, 6 + up * 27, -4 + z * 30], t = r() * 6.283, l = r.range(5, 9.5), n: [number, number, number, number][] = [];
    for (let j = 0; j < 5; j++) { const w = t + j * 0.85, o = 1 + 0.03 * j; n.push([p[0] * o + Math.cos(w) * l * 0.7, p[1] * o + Math.sin(w) * l * 0.7 - j * 0.6, p[2] * o + Math.cos(w * 0.7) * l * 0.4 + (z > 0.3 ? 2.5 : 0), 4.2 - j * 0.66]); }
    curls[i % 5].push(on(hose(n, 2)));
  }
  const brown = strands([48, 30, 22], [112, 74, 48], 81, 0.5, 0.6);
  curls.forEach((l, i) => out.push(part(`curls${i}`, any(...l), HEAD, brown)));
  out.push(part("scalp", on((x, y, z) => Math.max(egg([0, 6, -5], [26.5, 27.5, 31])(x, y, z), z - 12 - Math.max(0, y - 14) * 1.2, -y - 14 + Math.max(0, z) * 1.4)), HEAD, strands([40, 25, 19], [74, 48, 32], 83, 0.6, 0.5)));

  // the sword lies in the grass at his side
  const from: P3 = [150, -250, -26], hilt = sword(330, 1.05, [150, 122, 78], 0.8);
  for (const [n, f, s] of hilt) out.push(part(`sword-${n}`, put(from, [0, 14, 5], f), put2(from, [0, n === "blade" ? 130 : 280, 0], 5), s));
  out.push(part("knot", put([128, 24, -20], [0, 0, 5], ring([0, 0, 0], 6, 2)), [128, 24, -20], M.strap));
  return out;
}
const put2 = (at: P3, p: P3, deg: number): P3 => { const a = (deg * Math.PI) / 180; return [at[0] + p[0] * Math.cos(a) - p[1] * Math.sin(a), at[1] + p[0] * Math.sin(a) + p[1] * Math.cos(a), at[2] + p[2]]; };

/** Open sky over him, trees around the field. z is up here. */
const day: Model["env"] = (x, y, z) => {
  const sun = Math.max(0, x * -0.62 + y * 0.42 + z * 0.66) ** 16 * 2.6, k = smooth(-0.1, 0.9, z + 0.25 * noise3(x * 2, y * 2, z * 2, 3));
  const c = mix([0.035, 0.05, 0.022], [0.2, 0.245, 0.28], k);
  return [c[0] + sun, c[1] + sun * 0.95, c[2] + sun * 0.84];
};
const evening: Model["env"] = (x, y, z) => {
  const sun = Math.max(0, x * 0.72 + y * 0.36 + z * 0.6) ** 14 * 3, k = smooth(-0.1, 0.9, z + 0.25 * noise3(x * 2, y * 2, z * 2, 3));
  const c = mix([0.04, 0.034, 0.018], [0.2, 0.165, 0.18], k);
  return [c[0] + sun, c[1] + sun * 0.68, c[2] + sun * 0.34];
};
export const model = (): Model => ({
  parts: parts(),
  camera: { eye: [10, -240, 1500], to: [14, 40, 0], tall: 326, roll: -46 },
  lamps: [
    { group: "day", dir: [-0.62, 0.44, 0.65], color: [255, 246, 226], power: 2.5, size: 0.07 },
    { group: "evening", dir: [0.72, 0.4, 0.5], color: [255, 178, 104], power: 2.8, size: 0.09 },
    { dir: [0.1, 0.1, 1], color: [190, 214, 226], power: 0.25, size: 0.4 },
  ],
  env: () => [0.012, 0.014, 0.012],
  envs: { day, evening },
});
void [folds, plates, vnoise];
