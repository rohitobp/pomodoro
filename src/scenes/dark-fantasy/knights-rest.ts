import type { Batch } from "@/engine/batch";
import { mixN } from "@/engine/effects";
import { between, carried, flock, vapour, wandering } from "@/engine/painted";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/knights-rest.json";

/** A knight in black sits down in a field of poppies. The day goes out behind the mountains while you work, and fireflies come for the break. */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 806, y: 280, w: 380, h: 330 },
  look: { x: 880, y: 500 },
  lookTall: { x: 1000, y: 520 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c;
        const k = arc, dark: readonly [number, number, number] = [mixN(1, 0.5, k), mixN(1, 0.36, k), mixN(1, 0.46, k)];
        between(b, "sky-day", "sky-dusk", k, { fx: Fx.Flow, p1: 3.5, p2: 0.22, p3: 150 }, -70 + 58 * Math.sin(t / 70));
        flock(b, c, { name: "bird", n: 9, y: 190, every: 46, speed: 34, from: 40, to: 1760, seed: 4, size: 24, a: 0.9, tint: [mixN(1, 0.25, k), mixN(1, 0.2, k), mixN(1, 0.28, k)] });
        between(b, "land-day", "land-dusk", k);
        // the last sun behind the hills
        b.sprite("glow", 60, 60, { w: 780, h: 620, add: true, a: k * (0.3 + 0.03 * Math.sin(t * 0.5)), tint: [1, 0.48, 0.2] });
        flock(b, c, { name: "gull", n: 5, y: 420, every: 61, speed: 44, from: 0, to: 1760, way: -1, seed: 21, size: 34, a: 0.9, tint: dark });
        // the breath of someone inside a helmet
        vapour(b, c, { x: 836, y: 420, n: 3, rise: 14, life: 5.2, a: 0.17, from: 14, to: 54, drift: -26 });
        carried(b, c, { name: "petal", kinds: 3, n: 12, box: [-40, 420, 1840, 520], wind: 46, fall: 10, size: 15, tint: dark, seed: 6 });
        // the night of the break is full of small lights
        wandering(b, c, { n: mixN(k * 9, 46, rest), box: [40, 560, 1680, 360], color: [1, 0.86, 0.42], a: 0.95, size: 13, halo: 2.6, seed: 9 });
        for (let i = 0; i < 3; i++) b.layer(`near${i}`, { fx: Fx.Sway, p1: 9 + i * 4, p2: 1, p3: i * 1.9, tint: dark });
      },
      grade: ({ rest, arc }) => ({ vignette: 0.42, tint: [1 - 0.16 * rest, 1 - 0.1 * rest, 1 + 0.1 * rest], saturation: 1 + 0.06 * arc }),
    };
  },
};
export default scene;
