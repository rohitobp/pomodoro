import type { Batch } from "@/engine/batch";
import { between, drift, mixN, motes, wobble } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/violet-wood.json";

/** A swordswoman keeps watch in an old wood. The blue flowers around her begin to glow while you work. */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 246, y: 126, w: 145, h: 134 },
  look: { x: 320, y: 238 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c, k = arc * (0.9 + 0.1 * wobble(t * 0.7, 3)), blue = [mixN(0.9, 0.5, arc), mixN(0.8, 0.9, arc), 1.1] as const;
        between(b, "wood-dim", "wood-glow", k);
        b.loop("mist", 268, t * 3.2, { a: 0.3, tint: blue });
        b.loop("mist", 306, -t * 2.1 + 200, { a: 0.34, tint: blue });
        drift(b, c, { n: 9, colors: [[mixN(0.4, 0.6, arc), mixN(0.5, 0.85, arc), 1], [0.3, 0.4, 0.85]], fall: 7, wind: -30, size: 2, seed: 4 });
        // pollen that takes the light of the flowers, and rises on breaks
        motes(b, c, { n: Math.round(mixN(4 + arc * 22, 52, rest)), color: [0.45, 0.8, 1], box: [10, 130, 620, 220], rise: mixN(3, 9, rest), seed: 5, glow: "spark" });
        between(b, "near-dim", "near-glow", k, { fx: Fx.Sway, p1: 4, p2: 1 });
        b.layer("above", { fx: Fx.Sway, p1: 4, p2: -1, p3: 2 });
      },
      grade: ({ rest, arc }) => ({ vignette: 0.4, tint: [1, 1 + 0.02 * arc, 1 + 0.05 * rest] }),
    };
  },
};
export default scene;
