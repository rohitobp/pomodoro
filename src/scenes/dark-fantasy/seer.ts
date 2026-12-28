import type { Batch } from "@/engine/batch";
import { TAU, mixN, rand, wobble } from "@/engine/effects";
import { between, mist, vapour, wandering } from "@/engine/painted";
import type { LiveScene, SceneCtx, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/seer.json";

/**
 * An old wizard looks into a ball of glass. Its light grows while you work, and on breaks it fills the
 * room with a slow map of stars.
 */
const BALL = { x: 1007, y: 607, r: 116 };
const TEAL = [0.42, 0.95, 1] as const;

/** Stars on a great globe around the ball. The ones that pass behind are fainter. */
function stars(b: Batch, { t }: SceneCtx, k: number) {
  if (k < 0.01) return;
  for (let i = 0; i < 110; i++) {
    const up = rand(i, 4) * 1.7 - 0.55, ring = Math.sqrt(Math.max(0.05, 1 - Math.min(1, up * up))), a = rand(i, 5) * TAU + t * 0.035, R = 560 + 330 * rand(i, 6);
    const x = BALL.x - 60 + Math.cos(a) * ring * R * 1.25, y = BALL.y - 60 - up * R * 0.72, near = 0.5 + 0.5 * Math.sin(a);
    const z = (9 + 17 * rand(i, 7) ** 3) * (0.7 + 0.5 * near), l = k * (0.3 + 0.7 * near) * (0.65 + 0.35 * Math.sin(t * (0.8 + rand(i, 8)) + i));
    b.sprite("glow", x - z * 1.6, y - z * 1.6, { w: z * 3.2, h: z * 3.2, add: true, a: l * 0.35, tint: TEAL });
    b.sprite("spark", x - z / 2, y - z / 2, { w: z, h: z, add: true, a: l, tint: [0.8, 1, 1] });
  }
}

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 772, y: 130, w: 356, h: 495 },
  look: { x: 900, y: 440 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c, breath = 0.94 + 0.06 * wobble(t * 0.7, 3);
        const ball = Math.max(arc, rest) * breath, room = Math.max(arc * 0.82, rest) * breath;
        between(b, "room-dim", "room-lit", room);
        mist(b, c, { box: [-40, 40, 1840, 420], n: 6, size: 640, a: 0.07, speed: 6, tint: [mixN(0.8, 0.5, room), mixN(0.62, 0.86, room), 0.92], seed: 6, flat: 0.45 });
        stars(b, c, rest);
        vapour(b, c, { x: -296 * 1.875 + 872, y: 570, n: 5, rise: 210, life: 9, a: 0.2, from: 16, to: 84, drift: 26, tint: [0.86, 0.8, 0.86], seed: 4 });

        const { x, y, r } = BALL, halo = r * (2.6 + 1.3 * ball);
        b.sprite("glow", x - halo, y - halo, { w: halo * 2, h: halo * 2, add: true, a: 0.1 + 0.42 * ball, tint: [0.2, 0.72, 0.8] });
        between(b, "orb-dim", "orb-lit", ball);
        // what turns inside the glass never leaves it
        for (let i = 0; i < 7; i++) {
          const a = t * (0.16 + 0.05 * (i % 3)) * (i % 2 ? 1 : -1) + i * 0.9, d = r * (0.16 + 0.26 * rand(i, 2)), z = r * (0.75 + 0.4 * rand(i, 3));
          b.sprite(`puff${i % 3}`, x + Math.cos(a) * d - z / 2, y + Math.sin(a) * d * 0.8 - z / 2, { w: z, h: z, add: true, a: 0.16 + 0.3 * ball, tint: [0.36, 0.86, 0.92] });
        }
        const core = r * (0.9 + 0.12 * Math.sin(t * 0.9));
        b.sprite("glow", x - core, y - core, { w: core * 2, h: core * 2, add: true, a: 0.08 + 0.5 * ball, tint: [0.7, 1, 1] });
        wandering(b, c, { n: 5 + 26 * ball, box: [560, 330, 900, 420], color: TEAL, a: 0.75, size: 9, rise: 16, pace: 0.8, halo: 2, seed: 9 });
        wandering(b, c, { n: 22, box: [0, 60, 1760, 620], color: [0.9, 0.78, 0.76], a: 0.22, size: 7, rise: 3, pace: 0.5, seed: 12 });
      },
      grade: ({ rest, arc }) => ({ vignette: 0.55, tint: [1, 1 + 0.02 * Math.max(arc, rest), 1 + 0.03 * Math.max(arc, rest)] }),
    };
  },
};
export default scene;
