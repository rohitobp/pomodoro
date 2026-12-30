import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { between, clamp01, drift, mixN, motes, rand, wobble } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/violet-wood.json";

/**
 * A swordswoman keeps watch in an old wood. The blue flowers around her begin to glow while you work, and the runes
 * of the stone beside her wake up one after another under the time left.
 */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 298, y: 146, w: 147, h: 138 },
  look: { x: 320, y: 225 },
  lookTall: { x: 319, y: 268 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[421, 240]]);
    return {
      draw(c) {
        const { t, rest, arc } = c, k = arc * (0.9 + 0.1 * wobble(t * 0.7, 3)), blue = [mixN(0.9, 0.5, arc), mixN(0.8, 0.9, arc), 1.1] as const;
        between(b, "wood-dim", "wood-glow", k);
        b.loop("mist", 268, t * 3.2, { a: 0.3, tint: blue });
        b.loop("mist", 306, -t * 2.1 + 200, { a: 0.34, tint: blue });
        const [x, y, beat] = [416, 254, 0.9 + 0.1 * Math.sin(t * 1.3)];
        if (!clock(b, c, x, y)) b.sprite("mark", x - 23, y);
        b.sprite("timeGlow", x - b.meta.frames.timeGlow[2] / 2, y + 6 - b.meta.frames.timeGlow[3] / 2, { add: true, a: (0.6 + 0.4 * k) * beat });
        for (let i = 0; i < 8; i++) b.sprite(`rune${i}`, x - 24 + i * 6, y + 20, { a: clamp01(c.timer.progress * 8 - i) * beat });
        // the owl shuts its eyes now and then
        if (rand(Math.floor(t * 3), 12) > 0.06) b.sprite("eyes", 117, 205);
        glass(c, { tint: [0.84, 0.78, 1], glow: 0.45 });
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
