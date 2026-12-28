import type { Batch } from "@/engine/batch";
import { mixN } from "@/engine/effects";
import { between, carried, wandering } from "@/engine/painted";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/meadow.json";

/**
 * A young knight asleep among daisies. The shade of a tree crosses the field while you work and the
 * light turns gold; on breaks the wind lifts the petals.
 */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 445, y: 126, w: 400, h: 454 },
  look: { x: 760, y: 420 },
  lookTall: { x: 670, y: 400 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c, k = Math.max(0, (arc - 0.25) / 0.75), wind = mixN(1, 2.4, rest);
        between(b, "field-day", "field-evening", k);
        // the crown of a tree that nobody sees, and a second one behind it
        const x = mixN(-1500, 900, arc) + Math.sin(t * 0.23) * 16 * wind, y = -420 + Math.sin(t * 0.31) * 10 * wind, dark = [0.03, 0.05, 0.05] as const;
        b.sprite("shade", x, y, { w: 1500, h: 1400, a: 0.46, tint: dark });
        b.sprite("shade", x + 130 + Math.sin(t * 0.37 + 1) * 12 * wind, y + 120, { w: 1240, h: 1180, flipX: true, a: 0.3, tint: dark });
        // the sun, low or high, over the grass
        b.sprite("glow", mixN(-700, 900, k), -700, { w: 1600, h: 1500, add: true, a: 0.16 + 0.12 * k, tint: [1, mixN(0.95, 0.68, k), mixN(0.78, 0.34, k)] });
        wandering(b, c, { n: mixN(16, 46, Math.max(rest, k * 0.6)), box: [20, 40, 1720, 860], color: [1, mixN(0.96, 0.8, k), mixN(0.8, 0.5, k)], a: 0.5, size: 8, rise: mixN(5, 16, rest), pace: 0.7, halo: 1.8, seed: 5 });
        carried(b, c, { name: "petal", kinds: 2, n: Math.round(mixN(7, 64, rest)), box: [-60, -40, 1880, 1080], wind: mixN(26, 74, rest), fall: mixN(9, -34, rest), size: 19, a: 0.96, tint: [1, mixN(1, 0.86, k), mixN(1, 0.66, k)], seed: 4 });
        b.layer("near", { fx: Fx.Sway, p1: mixN(7, 15, rest), p2: 1, tint: [1, mixN(1, 0.85, k), mixN(1, 0.62, k)] });
      },
      grade: ({ rest, arc }) => ({ vignette: 0.52, tint: [1 + 0.03 * arc, 1, 1 - 0.04 * arc], saturation: 1 + 0.04 * rest }),
    };
  },
};
export default scene;
