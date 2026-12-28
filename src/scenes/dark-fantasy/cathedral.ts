import type { Batch } from "@/engine/batch";
import { clamp01, mixN, rand, ramp, wobble } from "@/engine/effects";
import { between, flock, mist, wandering } from "@/engine/painted";
import type { LiveScene, SceneCtx, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/cathedral.json";

/**
 * A cathedral over an abyss. Its rose window lights up petal by petal while you work and people with lamps
 * climb to the door. On breaks the whole window shines and the crows leave the towers.
 */
const ROSE = { x: 880, y: 328, r: 62 };
/** The middle of the bridge from near to far: where it is in the painting and how big things are there. */
const PATH = [[814.7, 805.1, 8.12], [843.2, 701.3, 4.95], [855.7, 653.8, 3.55], [862.7, 627.2, 2.77], [867.2, 611.3, 2.28], [870.3, 602.4, 1.93], [872.6, 593.2, 1.67], [874.3, 586.1, 1.48], [875.7, 580.5, 1.32], [876.8, 577.5, 1.2], [877.8, 574.3, 1.09], [878.6, 571.2, 1.01], [879.2, 569, 0.93], [879.8, 568, 0.87]] as const;
const LAMPS = [[1017.2, 583.4, 4.05], [955.9, 563.9, 2.14], [935.1, 554.3, 1.48], [924.6, 552, 1.16], [918.7, 549.9, 0.97]] as const;
const GOLD = [1, 0.68, 0.32] as const;

/** A row of people in hoods, always on the way up. `many` of the eleven are there; the rest fade in later. */
function climb(b: Batch, { t }: SceneCtx, many: number, k: number) {
  const n = 11, lap = 210, first = Math.floor((1 - ((t / lap) % 1)) * n);
  // whoever is further up is painted first
  for (let m = 0; m < n; m++) {
    const i = (first - 1 - m + n * 2) % n, u = (t / lap + i / n) % 1;
    const f = Math.min(PATH.length - 1.001, u * (PATH.length - 1)), j = Math.floor(f), q = f - j, p = PATH[j], e = PATH[j + 1];
    // sizes shrink as one over the distance
    const s = 1 / mixN(1 / p[2], 1 / e[2], q), w = clamp01((p[2] - s) / (p[2] - e[2] || 1));
    const lane = (i % 2 ? 1 : 0.1) * 13 + 3 * rand(i, 3), x = mixN(p[0], e[0], w) + lane * s, y = mixN(p[1], e[1], w);
    const h = 25 * s, step = t * 1.5 + i * 1.7, frame = Math.floor(step * 2) % 4, a = ramp(0, 0.06, u) * ramp(1, 0.94, u) * clamp01(many - ((i * 4) % n)), up = Math.abs(Math.sin(step * Math.PI)) * 0.35 * s;
    if (a < 0.01) continue;
    const lit = mixN(0.72, 1, k), far = clamp01(u * 1.3);
    b.sprite(`monk${frame}`, x - h * 0.375, y - h * 0.955 - up, { w: h * 0.75, h, a, tint: [lit * mixN(1, 0.86, far), lit * mixN(1, 0.88, far), lit] });
    const lx = x + h * 0.15, ly = y - h * 0.85 - up, g = h * 0.62 * (0.94 + 0.06 * wobble(t * 3, i));
    b.sprite("glow", lx - g, ly - g, { w: g * 2, h: g * 2, add: true, a: a * 0.5, tint: GOLD });
  }
}

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 690, y: 126, w: 380, h: 442 },
  look: { x: 860, y: 430 },
  lookTall: { x: 800, y: 430 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c, k = Math.max(arc, rest), breath = 0.95 + 0.05 * wobble(t * 0.9, 4);
        between(b, "place-dark", "place-lit", k * breath);
        // the petals, one after another from the top
        const on = Math.max(arc * 12, rest * 12);
        for (let i = 0; i < 12; i++) {
          const a = clamp01(on - i);
          if (a > 0.01) b.layer(`petal${i}`, { a: a * (0.9 + 0.1 * Math.sin(t * 0.8 + i * 1.3) * (0.4 + 0.6 * rest)) });
        }
        const r = ROSE.r * (2.4 + 1.2 * k);
        b.sprite("glow", ROSE.x - r, ROSE.y - r, { w: r * 2, h: r * 2, add: true, a: 0.5 * k * breath, tint: GOLD });
        b.sprite("glow", ROSE.x - 620, ROSE.y - 420, { w: 1240, h: 940, add: true, a: 0.16 * k + 0.08 * rest, tint: GOLD });
        b.sprite("glow", 392 - 330, 196 - 330, { w: 660, h: 660, add: true, a: 0.13 * (0.9 + 0.1 * Math.sin(t * 0.2)), tint: [0.7, 0.9, 1] });

        flock(b, c, { name: "crow", n: 7, y: 190, every: 34, speed: 34, size: 20, a: 0.75, seed: 3, from: -40, to: 1820 });
        if (rest > 0.02) flock(b, c, { name: "crow", n: 16, y: 150, every: 1, speed: 46, size: 24, a: 0.9 * rest, seed: 9, from: 300, to: 1840 });

        // mist in the abyss, behind the bridge
        const tint = [mixN(0.62, 0.9, k), mixN(0.76, 0.8, k), mixN(0.86, 0.72, k)] as const;
        mist(b, c, { box: [-80, 560, 1920, 380], n: 11, size: 760, a: 0.4, speed: 9, tint, seed: 3, flat: 0.42 });
        mist(b, c, { box: [200, 520, 1360, 130], n: 6, size: 520, a: 0.24, speed: -6, tint, seed: 8, flat: 0.34 });
        between(b, "bridge-dark", "bridge-lit", k * breath);
        for (const [x, y, s] of LAMPS) for (const m of [0, 1]) {
          const lx = x - m * 83.2 * s, g = 9 * s * (0.94 + 0.06 * wobble(t * 4, s + m));
          b.sprite("glow", lx - g, y - g, { w: g * 2, h: g * 2, add: true, a: 0.75, tint: GOLD });
        }
        climb(b, c, mixN(5, 11, k), k);
        mist(b, c, { box: [-80, 860, 1920, 90], n: 6, size: 700, a: 0.2, speed: 13, tint, seed: 14, flat: 0.3 });
        wandering(b, c, { n: 4 + 30 * k, box: [500, 260, 820, 460], color: GOLD, a: 0.7, size: 7, rise: mixN(8, 22, rest), pace: 0.8, halo: 1.8, seed: 6 });
      },
      grade: ({ rest, arc }) => { const k = Math.max(arc, rest); return { vignette: 0.55, tint: [1 + 0.03 * k, 1, 1 - 0.02 * k], saturation: 1.02 }; },
    };
  },
};
export default scene;
