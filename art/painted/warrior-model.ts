import { type RGB, clamp, mix, smooth } from "../lib/color";
import { type Suit, arm, cloth, folds, gauntlet, leather, leg, mail, rock, steel, strands } from "../lib/armour";
import { face, head, local } from "../lib/head";
import { vnoise } from "../lib/noise";
import { type Field, type Model, type P3, type Part, any, ball, bar, both, box, egg, hose, part, plates, put, relief, shell, side, soft } from "../lib/sdf";
import { sword } from "./knight-model";

/** A swordswoman in blue-black plate keeps watch, both hands on a sword that stands on the rock. */
const M: Suit = {
  plate: steel([74, 84, 112], { rough: 0.27, rust: 0.08, rustC: [52, 46, 60] }),
  dark: steel([50, 56, 78], { rough: 0.34, rust: 0.1, seed: 13, rustC: [46, 40, 52] }),
  mail: mail([70, 76, 92], 6),
  strap: leather([62, 44, 40]),
  trim: steel([150, 126, 84], { rough: 0.3, rust: 0.3, seed: 17, rustC: [70, 52, 40] }),
};
const HAIR = strands([13, 12, 19], [34, 30, 50], 81, 0.3);
const HEAD: P3 = [0, 556, 24], BOW: P3 = [13, 0, 0], K = 1.04;

export function parts(): Part[] {
  const out: Part[] = [], c: P3 = [0, 440, 4];
  out.push(part("body", soft(16, egg([0, 446, 0], [50, 52, 34]), egg([0, 384, 2], [38, 42, 28]), egg([0, 330, 0], [50, 40, 36]), bar([0, 480, 0], [0, 520, 10], 20, 16)), [0, 410, 0], M.mail));
  // a breastplate that closes at the neck, with a ridge and a trim
  const chest = soft(20, egg([0, 446, 3], [54, 50, 38]), egg([0, 452, 12], [44, 30, 36]));
  out.push(part("breast", any(
    both(relief(chest, (x, y, z) => (z > 0 ? 5 * Math.exp(-((x / 7) ** 2)) : 0) + (Math.abs(Math.abs(x) - 24 - (y - 440) * 0.2) < 1.1 && z > 0 ? 1.3 : 0)), side([0, 494, 0], [0, 1, 0]), side([0, 402, 0], [0, -1, 0])),
    plates([0, 408, 4], [0, 372, 4], 42, 39, 3, 2.4),
  ), c, M.plate));
  out.push(part("trim", any(both(shell(soft(20, egg([0, 446, 3], [55.5, 51.5, 39.5]), egg([0, 452, 12], [45.5, 31.5, 37.5])), 2), side([0, 495, 0], [0, 1, 0]), side([0, 490, 0], [0, -1, 0])), ball([0, 470, 48], 5), bar([0, 470, 48], [22, 484, 40], 2.6, 1.6), bar([0, 470, 48], [-22, 484, 40], 2.6, 1.6)), c, M.trim!));
  out.push(part("gorget", any(plates([0, 484, 3], [0, 522, 12], 30, 21, 3, 2.6)), [0, 500, 8], M.dark));
  out.push(part("belt", any(both(shell(egg([0, 362, 3], [46, 60, 36]), 3), side([0, 369, 0], [0, 1, 0]), side([0, 358, 0], [0, -1, 0])), box([0, 363, 40], [10, 8, 4], 2)), [0, 363, 3], M.strap));
  // skirt of plates over the hips, down to the thighs
  for (const s of [-1, 1]) {
    out.push(part(`tasset${s}`, put([s * 27, 356, 10], [-6, s * 14, s * 8], any(...[0, 1, 2, 3, 4].map((i) => both(shell(egg([0, -14 - i * 15, -14], [31 + i * 1.6, 40, 36 + i * 1.4]), 1.7), side([0, -14 - i * 15 + 9, 0], [0, 1, 0]), side([0, -14 - i * 15 - 11 - (i === 4 ? 6 : 0), 0], [-0.0, -1, 0]), side([0, 0, -8], [0, 0, -1]))))), [s * 30, 310, 10], M.plate));
    out.push(part(`hip${s}`, both(shell(egg([s * 6, 318, -4], [56, 46, 44]), 1.8), side([s * 20, 0, 0], [-s, 0, 0]), side([0, 346, 0], [0, 1, 0]), side([0, 300, 0], [0, -1, 0])), [s * 40, 322, 0], M.dark));
  }

  // arms come together on the sword
  const HANDS: P3 = [0, 398, 92];
  for (const s of [1, -1] as const) {
    const sh: P3 = [62 * s, 484, 0], el: P3 = [88 * s, 402, 30], wr: P3 = [25 * s, 398, 82];
    out.push(...arm(`arm${s}`, sh, el, wr, [s * 0.9, -0.1, -0.35], 0.86, M));
    out.push(...gauntlet(`hand${s}`, wr, [HANDS[0] - s * 12, HANDS[1] + (s > 0 ? 8 : -7), HANDS[2] + 8], [s * 0.1, 0.35, 1], 0.82, 46, M));
    // big shoulders in layers, each with a point that turns up
    for (let i = 0; i < 3; i++) {
      const k = 1 - i * 0.13;
      out.push(part(`wing${s}${i}`, put([s * (62 + i * 11), 500 - i * 17, 0], [0, 0, s * (-16 - i * 15)], any(
        both(shell(egg([0, 0, 0], [38 * k, 21 * k, 37 * k]), 1.9), side([0, -3 - i, 0], [0, -1, 0])),
        soft(5, bar([s * 24 * k, 8 * k, 0], [s * 47 * k, 13 * k, -2], 7 * k, 1), bar([s * 18 * k, 8 * k, 18 * k], [s * 36 * k, 13 * k, 27 * k], 5 * k, 0.8)),
        both(shell(egg([0, 0, 0], [39.5 * k, 22.5 * k, 38.5 * k]), 2.2), side([0, 1 - i, 0], [0, 1, 0]), side([0, -4 - i, 0], [0, -1, 0])),
      )), [s * (66 + i * 11), 500 - i * 17, 0], i ? M.dark : M.plate));
    }
    out.push(...leg(`leg${s}`, [s * 25, 324, 0], [s * 32, 178, 10], [s * 36, 34, -4], [s * 48, 10, 46], 0.92, M));
  }

  // the sword, point down on the stone
  const len = 432, tip: P3 = [0, -6, 92];
  for (const [n, f, s] of sword(len, 1.12, [168, 142, 92], 0.83)) if (n !== "pommel") out.push(part(`sword-${n}`, (x, y, z) => f(x - tip[0], y - tip[1], z - tip[2]), [0, n === "blade" ? 170 : tip[1] + len * 0.84, 92], s));
  out.push(part("pommel", any(egg([0, 426, 92], [9.5, 9.5, 8]), ball([0, 437, 92], 3.6)), [0, 428, 92], M.trim!));
  out.push(part("wings", any(...[-1, 1].map((s) => hose([[s * 6, 354, 93, 8], [s * 26, 362, 94, 6.5], [s * 44, 352, 95, 5], [s * 56, 336, 96, 1.6]], 6)), ball([0, 354, 98], 9)), [0, 352, 94], M.trim!));

  // head, and long black hair with a fringe
  const at = local(HEAD, BOW, K);
  out.push(part("face", put(HEAD, BOW, (x, y, z) => head({ jaw: 0.9, ears: false })(x / K, y / K, z / K) * K), HEAD, face(at, { skin: [176, 122, 96], lips: [128, 62, 60], brow: [22, 18, 26], lash: [14, 10, 18], blush: 0.45, brows: 0.8 })));
  out.push(part("neck", bar([0, 500, 6], [0, 540, 16], 15, 14), [0, 520, 10], face(at, { skin: [190, 130, 100], lips: [0, 0, 0], brow: [0, 0, 0], lash: [0, 0, 0] })));
  const comb = (f: Field, deep: number, seed: number) => relief(f, (x, y, z) => (vnoise((x + z * 0.12) * 0.2 + Math.sin(y * 0.02) * 0.25, y * 0.004 + 2, seed) - 0.5) * deep + (vnoise((x + z * 0.12) * 0.6 + Math.sin(y * 0.03) * 0.3, y * 0.008, seed + 2) - 0.5) * deep * 0.45, 0.62);
  const cap = put(HEAD, BOW, (x, y, z) => Math.max(egg([0, 6.5, -5], [29.5, 29.5, 33.5])(x, y, z), -Math.max(Math.abs(x) - 18.5 - Math.max(0, -y) * 0.12, y - 9 - 2.6 * vnoise(x * 0.35, 3, 7) - Math.abs(x) * 0.1, 8 - z)));
  out.push(part("hair", comb(cap, 5, 82), HEAD, HAIR));
  out.push(part("mane", comb(soft(16, egg([0, 520, -14], [41, 58, 30]), egg([0, 456, -34], [58, 76, 24])), 11, 84), [0, 490, -20], HAIR));
  for (const s of [-1, 1]) out.push(part(`lock${s}`, comb(any(
    hose([[s * 20, 580, 34, 6], [s * 30, 556, 36, 9], [s * 35, 520, 36, 11.5], [s * 38, 478, 42, 11], [s * 34, 440, 48, 8], [s * 28, 408, 50, 2]], 12),
    hose([[s * 31, 566, 12, 9], [s * 38, 524, 18, 11], [s * 47, 480, 28, 12], [s * 47, 436, 38, 8], [s * 44, 396, 40, 2]], 12),
  ), 5.5, 86 + s), [s * 36, 490, 34], HAIR));

  // the cloak falls from the shoulders and opens over the stone
  const cape: Field = (x, y, z) => {
    const h = 500 - y, k = smooth(330, 520, h);
    const rx = 74 + h * 0.13 + k * 60, rz = 34 + h * 0.1 + k * 34, cz = -14 - h * 0.03;
    const a = Math.atan2(x / rx, -(z - cz) / rz), q = Math.hypot(x / rx, (z - cz) / rz);
    const d = (q - 1) * Math.min(rx, rz) - folds(a, h, 8.5, 8 + h * 0.022, 5);
    const open = Math.max(Math.abs(a) - 1.92 - 0.1 * Math.sin(h * 0.012), 0) * 60;
    return Math.max(Math.abs(d) - 2.8, open, y - 503, -4 + 7 * vnoise(a * 4, 1, 6) - y) * 0.5;
  };
  out.push(part("cloak", cape, [0, 250, -30], cloth([30, 25, 40], { worn: [66, 52, 78], seed: 31 })));
  out.push(part("collar", relief(soft(12, bar([-66, 494, 6], [-26, 512, -16], 13, 17), bar([-26, 512, -16], [26, 512, -16], 17, 17), bar([26, 512, -16], [66, 494, 6], 17, 13)), (x, y, z) => 3.4 * Math.sin(x * 0.2 + y * 0.3 + z * 0.2)), [0, 505, -10], cloth([32, 27, 44], { worn: [70, 56, 84], seed: 35 })));

  // the rock under her feet
  out.push(part("rock", relief(soft(26, put([4, -42, 40], [0, 8, 2], box([0, 0, 0], [196, 38, 108], 26)), put([-120, -76, 66], [0, -14, 6], box([0, 0, 0], [136, 34, 96], 24)), put([140, -84, 60], [0, 20, -5], box([0, 0, 0], [150, 32, 90], 24))), (x, y, z) => (vnoise(x * 0.022 + z * 0.012, y * 0.03 + z * 0.02, 71) - 0.5) * 20 + (vnoise(x * 0.07, z * 0.06 + y * 0.05, 73) - 0.5) * 7), [0, -60, 50], rock([126, 116, 104], 15)));
  return out;
}

/** Violet dusk between the trees: pale light from the upper left, and nothing below. */
const wood: Model["env"] = (x, y, z) => {
  const gap = Math.max(0, x * -0.6 + y * 0.6 + z * 0.53) ** 16 * 3.2 + Math.max(0, x * 0.84 + y * 0.42 + z * 0.34) ** 24 * 1.4;
  const c = mix([0.035, 0.03, 0.05], [0.32, 0.28, 0.46], smooth(-0.3, 0.75, y));
  return [c[0] + gap * 0.72, c[1] + gap * 0.76, c[2] + gap];
};
/** The flowers at both sides, seen from the rock. */
const flowers: Model["env"] = (x, y, z) => {
  const low = Math.exp(-((y + 0.28) ** 2) / 0.1) * (0.35 + 0.65 * Math.abs(x)) * clamp(0.75 + z * 0.4);
  return [low * 0.1, low * 0.5, low * 0.95];
};
const lampBlue: RGB = [70, 160, 255];
export const model = (): Model => ({
  parts: parts(),
  camera: { eye: [0, 330, 2200], to: [0, 268, 0], tall: 740 },
  lamps: [
    { dir: [-0.6, 0.72, 0.52], color: [255, 226, 210], power: 2.2, size: 0.14 },
    { dir: [0.9, 0.35, -0.35], color: [156, 132, 255], power: 2.4, size: 0.2 },
    { group: "glow", at: [-190, 60, 150], color: lampBlue, power: 3.4, reach: 130, size: 0.3 },
    { group: "glow", at: [210, 90, 140], color: lampBlue, power: 3.6, reach: 140, size: 0.3 },
  ],
  env: wood,
  envs: { glow: flowers },
});
