import type { Batch } from "@/engine/batch";
import { flame, mixN, rand } from "@/engine/effects";
import { between, carried, mist, vapour, wandering } from "@/engine/painted";
import { Fx, type LiveScene, type SceneCtx, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/tavern.json";

/** An elf and a black knight share something hot outside an inn. The clouds open while you work. */
const CUP = { x: 660, y: 436 }, MUG = { x: 902, y: 522 }, LAMP = { x: 1076, y: 480 };

/** A dragon crosses the valley now and then, always far away. */
function dragon(b: Batch, { t }: SceneCtx, rest: number) {
  const lap = 74, u = t / lap + 0.72, n = Math.floor(u), k = (u - n) * lap / 26;
  if (k > 1) return;
  const x = mixN(-240, 760, k), y = 150 + 90 * rand(n, 3) - Math.sin(k * Math.PI) * 60 + Math.sin(t * 0.8) * 6, w = 150 + 50 * rest + 40 * k;
  const glide = Math.sin(t * 0.55) > 0.45, f = glide ? 1 : [0, 1, 2, 3, 4, 1][Math.floor(t * 5.5) % 6];
  b.sprite(`dragon${f}`, x, y, { w, h: w * 0.76, flipX: true, a: 0.86 });
}

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 345, y: 270, w: 400, h: 330 },
  look: { x: 800, y: 420 },
  lookTall: { x: 560, y: 430 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, rest, arc } = c, k = Math.max(arc, rest * 0.9), dx = Math.sin(t * 0.012) * 58;
        between(b, "sky-grey", "sky-open", k, {}, dx, 0);
        mist(b, c, { box: [-80, 40, 700, 260], n: 5, size: 560, a: 0.2 * (1 - 0.6 * k), speed: 7, tint: [0.8, 0.82, 0.78], seed: 2, flat: 0.42 });
        dragon(b, c, rest);
        between(b, "place-grey", "place-open", k);
        // sun between the clouds, over the valley and through the leaves
        b.sprite("glow", -420, -260, { w: 1500, h: 1050, add: true, a: 0.26 * k * (0.9 + 0.1 * Math.sin(t * 0.3)), tint: [1, 0.8, 0.5] });
        mist(b, c, { box: [-60, 520, 1100, 130], n: 6, size: 520, a: 0.1, speed: 8, tint: [mixN(0.78, 1, k), mixN(0.8, 0.9, k), 0.74], seed: 5, flat: 0.3 });
        const f = flame(t, 3, 0.3);
        b.sprite("glow", LAMP.x - 150, LAMP.y - 130, { w: 300, h: 260, add: true, a: 0.42 * f, tint: [1, 0.62, 0.26] });
        b.sprite("glow", 1560, 120, { w: 420, h: 440, add: true, a: 0.16 * (0.9 + 0.1 * flame(t, 8, 0.2)), tint: [1, 0.6, 0.24] });
        vapour(b, c, { ...CUP, n: 6, rise: 150, life: 6.5, a: 0.72, from: 24, to: 92, drift: 16, tint: [0.95, 0.96, 0.92], seed: 4 });
        vapour(b, c, { ...MUG, n: 6, rise: 170, life: 7, a: 0.68, from: 24, to: 98, drift: 20, tint: [0.95, 0.96, 0.92], seed: 9 });
        wandering(b, c, { n: 8 + 26 * k, box: [120, 260, 1300, 560], color: [1, 0.86, 0.56], a: 0.16 + 0.44 * k, size: 7, rise: 4, pace: 0.6, seed: 7 });
        carried(b, c, { name: "leaf", kinds: 3, n: Math.round(mixN(9, 26, rest)), box: [-40, -20, 1840, 1040], wind: mixN(34, 80, rest), fall: 30, size: 17, a: 0.95, tint: [mixN(0.82, 1.08, k), mixN(0.84, 1, k), 0.86], seed: 4 });
        b.layer("branch", { fx: Fx.Sway, p1: mixN(5, 10, rest), p2: -1, p3: 2 }, 0, Math.sin(t * 0.5) * 3);
      },
      grade: ({ rest, arc }) => { const k = Math.max(arc, rest * 0.9); return { vignette: 0.5, tint: [1 + 0.03 * k, 1, 1 - 0.03 * k], saturation: 0.94 + 0.08 * k }; },
    };
  },
};
export default scene;
