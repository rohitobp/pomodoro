import type { Batch } from "@/engine/batch";
import { mixN, wobble } from "@/engine/effects";
import { between, carried, mist, wandering } from "@/engine/painted";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/violet-wood.json";

/** A swordswoman keeps watch in an old wood. The blue flowers around her begin to glow while you work. */
const BEDS = [[300, 800, 150], [470, 902, 120], [150, 560, 90], [1290, 760, 130], [1440, 880, 170], [1385, 560, 105], [1620, 690, 120], [1130, 945, 90]] as const;
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 720, y: 126, w: 330, h: 458 },
  look: { x: 884, y: 480 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c, k = arc * (0.93 + 0.07 * wobble(t * 0.8, 3));
        between(b, "wood-dim", "wood-glow", k);
        // each patch breathes at its own pace
        BEDS.forEach(([x, y, s], i) => b.sprite("glow", x - s * 1.7, y - s * 1.35, { w: s * 3.4, h: s * 2.7, add: true, a: k * (0.2 + 0.1 * Math.sin(t * 0.7 + i * 1.9)), tint: [0.22, 0.55, 1] }));
        mist(b, c, { box: [-60, 700, 1880, 170], n: 9, size: 620, a: 0.13, speed: 9, tint: [mixN(0.62, 0.42, arc), mixN(0.5, 0.6, arc), 0.95], seed: 3, flat: 0.34 });
        mist(b, c, { box: [420, 90, 900, 330], n: 5, size: 520, a: 0.09, speed: -6, tint: [0.72, 0.56, 0.95], seed: 8, flat: 0.4 });
        // pollen that takes the light of the flowers, and rises on breaks
        wandering(b, c, { n: mixN(6 + arc * 26, 74, rest), box: [40, 330, 1680, 600], color: [0.42, 0.78, 1], a: 0.9, size: 12, rise: mixN(7, 24, rest), halo: 2.4, seed: 5 });
        carried(b, c, { name: "petal", kinds: 2, n: 9, box: [-40, 300, 1840, 640], wind: -20, fall: 17, size: 13, a: 0.9, tint: [mixN(0.75, 1, arc), mixN(0.75, 1.1, arc), 1], seed: 4 });
        b.layer("near", { fx: Fx.Sway, p1: 10, p2: 1 });
        b.layer("branches", { fx: Fx.Sway, p1: 9, p2: -1, p3: 2 }, 0, Math.sin(t * 0.4) * 2);
      },
      grade: ({ rest, arc }) => ({ vignette: 0.5, tint: [1, 1 + 0.02 * arc, 1 + 0.05 * rest], saturation: 1.02 }),
    };
  },
};
export default scene;
