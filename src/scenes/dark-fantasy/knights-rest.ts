import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { between, drift, flock, mixN, motes } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/knights-rest.json";

/** A knight in black sits down in a field of poppies. The day goes out behind the hills while you work, and fireflies come for the break. */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 300, y: 178, w: 108, h: 141 },
  look: { x: 330, y: 231 },
  lookTall: { x: 360, y: 268 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[416, 318], [454, 340]]);
    return {
      draw(c) {
        const { t, rest, arc: k } = c;
        between(b, "sky-day", "sky-dusk", k);
        b.loop("clouds-day", 0, t * 1.6, { a: 1 - k * k });
        b.loop("clouds-dusk", 0, t * 1.6, { a: k });
        flock(b, c, { name: "bird", n: 7, y: 128, every: 44, speed: 13, from: 20, to: 620, seed: 4, a: 0.9 });
        between(b, "land-day", "land-dusk", k);
        // cut into the stone and gilded: it holds the last light, and the line under it fills with gold
        const warm = [1, mixN(0.98, 0.9, k), mixN(0.94, 0.8, k)] as const;
        if (!clock(b, c, 376, 297, { tint: warm })) b.sprite("mark", 353, 297, { tint: warm });
        b.rect(354, 313, 44, 1, 0.03, 0.03, 0.05, 0.8);
        b.rect(354, 313, Math.round(44 * c.timer.progress), 1, 0.95, 0.74 - 0.1 * k, 0.4 - 0.1 * k);
        b.sprite("timeGlow", 376 - b.meta.frames.timeGlow[2] / 2, 304 - b.meta.frames.timeGlow[3] / 2, { add: true, a: 0.12 + 0.5 * k });
        glass(c, { tint: [mixN(0.95, 0.86, k), mixN(0.95, 0.68, k), mixN(0.95, 0.66, k)], glow: 0.3 * k });
        drift(b, c, { n: 12, colors: [[mixN(0.86, 0.62, k), 0.16, 0.13], [mixN(0.7, 0.45, k), 0.08, 0.11]], fall: 9, wind: 60, size: 2, seed: 6 });
        // the night of the break is full of small lights
        motes(b, c, { n: Math.round(mixN(k * 7, 34, rest)), color: [1, 0.86, 0.42], box: [20, 214, 600, 150], seed: 9, glow: "spark" });
        for (let i = 0; i < 2; i++) between(b, `near${i}-day`, `near${i}-dusk`, k, { fx: Fx.Sway, p1: 4 + i * 2, p2: 1, p3: i * 1.9 });
      },
      grade: ({ rest, arc }) => ({ vignette: 0.36, tint: [1 - 0.14 * rest, 1 - 0.1 * rest, 1 + 0.1 * rest], saturation: 1 + 0.05 * arc }),
    };
  },
};
export default scene;
