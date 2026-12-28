import { cloth } from "../lib/armour";
import { vnoise } from "../lib/noise";
import { type Field, type Model, type Part, bar, egg, hose, part, relief, soft } from "../lib/sdf";

/** Somebody in a hooded robe who walks away from us with a lamp on a pole; four moments of the step. */
const walk = (n: number): Model => {
  const s = Math.sin((n / 4) * Math.PI * 2), c = Math.cos((n / 4) * Math.PI * 2), parts: Part[] = [];
  const robe: Field = relief(soft(12, hose([[s * 3, 6, s * 5, 34], [s * 2, 60, 0, 29], [0, 120, 0, 24], [0, 158, -2, 26], [0, 182, -4, 13]], 14), bar([-22, 160, 0], [-28, 118, -16], 13, 10), bar([22, 160, 0], [30, 128, -20], 13, 10)), (x, y, z) => { const a = Math.atan2(x - s * 2, z); return 3.4 * Math.sin(a * 7 + 1.6 * vnoise(a * 2, y * 0.01, 4) + s * 0.5) * Math.min(1, (190 - y) / 90); }, 0.6, 5);
  parts.push(part("robe", robe, [0, 90, 0], cloth([54, 50, 60], { worn: [104, 96, 104], seed: 21 })));
  parts.push(part("hood", relief(soft(7, egg([s * 1.2, 199, -4], [18, 22, 20]), bar([s * 1.2, 206, 6], [s * 2, 196, 22], 11, 3), egg([0, 176, 0], [27, 11, 20])), (x, y, z) => 1.8 * Math.sin(x * 0.3 + y * 0.12 + z * 0.1)), [0, 195, 0], cloth([48, 45, 56], { worn: [96, 90, 100], seed: 23 })));
  parts.push(part("pole", bar([31, 60, -24], [36 + c * 1.5, 252, -20], 1.8, 1.6), [33, 160, -22], { c: [70, 54, 40], rough: 0.9 }));
  parts.push(part("lamp", egg([42 + c * 2, 238, -20], [6, 8, 6]), [42, 238, -20], { c: [255, 196, 110], emit: 4, rough: 1 }));
  return {
    parts, camera: { eye: [0, 150, 2400], to: [0, 128, 0], tall: 280 },
    lamps: [{ dir: [-0.6, 0.7, 0.35], color: [176, 204, 236], power: 1.5, size: 0.12 }, { at: [44, 236, 0], color: [255, 176, 92], power: 1.5, reach: 60, size: 0.3 }, { dir: [0.05, 0.35, -0.94], color: [255, 176, 96], power: 1.6, size: 0.2 }],
    env: (_x, y) => { const k = 0.05 + 0.08 * Math.max(0, y); return [k * 0.8, k * 0.95, k * 1.2]; },
  };
};
export const step0 = () => walk(0);
export const step1 = () => walk(1);
export const step2 = () => walk(2);
export const step3 = () => walk(3);
