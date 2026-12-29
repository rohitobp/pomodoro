import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { between, drift, mixN, motes } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/meadow.json";

/**
 * A young knight asleep among daisies. The shade of a tree crosses the field while you work and the
 * light turns gold; on breaks the wind takes the petals.
 */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 202, y: 112, w: 145, h: 136 },
  look: { x: 326, y: 227 },
  lookTall: { x: 280, y: 215 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[222, 272]]);
    return {
      draw(c) {
        const { t, rest, arc } = c, k = Math.max(0, (arc - 0.25) / 0.75), wind = mixN(1, 2.4, rest);
        between(b, "field-day", "field-evening", k);
        // the crown of a tree that nobody sees
        b.sprite("shade", mixN(-440, 390, arc) + Math.sin(t * 0.23) * 5 * wind, -70 + Math.sin(t * 0.31) * 3 * wind, { a: 0.8 });
        clock(b, c, 316, 115);
        glass(c, { tint: [0.92, mixN(0.94, 0.82, k), mixN(0.9, 0.64, k)] });
        const l = [1, mixN(1, 0.86, k), mixN(0.94, 0.6, k)] as const, d = [0.8, mixN(0.84, 0.66, k), mixN(0.8, 0.5, k)] as const;
        drift(b, c, { n: Math.round(mixN(6, 46, rest)), colors: [l, d], fall: mixN(6, 20, rest), wind: mixN(30, 150, rest), size: 2, seed: 4 });
        motes(b, c, { n: Math.round(mixN(10, 34, Math.max(rest, k * 0.6))), color: [1, mixN(0.96, 0.82, k), mixN(0.8, 0.5, k)], box: [10, 20, 620, 340], rise: mixN(2, 6, rest), a: 0.75, seed: 5, glow: "spark" });
        between(b, "near-day", "near-evening", k, { fx: Fx.Sway, p1: mixN(3, 7, rest), p2: 1 });
      },
      grade: ({ rest }) => ({ vignette: 0.42, saturation: 1 + 0.04 * rest }),
    };
  },
};
export default scene;
