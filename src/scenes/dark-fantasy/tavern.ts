import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { between, clamp01, drift, flame, mixN, motes, rand, steam } from "@/engine/effects";
import { Fx, type LiveScene, type SceneCtx, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/tavern.json";

/**
 * An elf and a black knight share something hot outside an inn. The clouds open while you work, and the
 * leaves on the vine of its sign turn gold one by one.
 */

/** The sign: its middle and the top of the board, as in art/scenes/fantasy-inn.ts. */
const SIGN = { x: 312, y: 140 };

/** A dragon crosses the valley now and then, always far away. */
function dragon(b: Batch, { t }: SceneCtx) {
  const lap = 74, u = t / lap + 0.72, n = Math.floor(u), k = ((u - n) * lap) / 30;
  if (k > 1) return;
  const f = Math.sin(t * 0.55) > 0.45 ? 1 : [0, 1, 2, 3, 4, 1][Math.floor(t * 5) % 6];
  b.sprite(`dragon${f}`, mixN(-70, 330, k), 92 + 22 * rand(n, 3) - Math.sin(k * Math.PI) * 18 + Math.sin(t * 0.8) * 2, { a: 0.9 });
}

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 199, y: 122, w: 147, h: 142 },
  look: { x: 344, y: 234 },
  lookTall: { x: 272, y: 234 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[284, 256]]);
    return {
      draw(c) {
        const { t, timer, rest, arc } = c, k = Math.max(arc, rest * 0.9);
        between(b, "sky-grey", "sky-open", k);
        b.loop("clouds-grey", 0, t * 1.4, { a: 1 - k * k });
        b.loop("clouds-open", 0, t * 1.4, { a: k });
        dragon(b, c);
        between(b, "place-grey", "place-open", k);
        const f = flame(t, 3, 0.3);
        b.sprite("lamp", 392 - 57, 239 - 57, { add: true, a: 0.6 * f });
        b.sprite("lamp", 594 - 57, 162 - 57, { add: true, a: 0.34 + 0.08 * flame(t, 8, 0.3) });
        const swing = Math.round(Math.sin(t * 0.6) * (0.7 + 0.5 * rest));
        b.layer("board-grey", { a: k < 1 ? 1 : 0 }, swing);
        b.layer("board-open", { a: k }, swing);
        const warm = [mixN(0.94, 1.06, k), mixN(0.92, 1, k), mixN(0.88, 0.94, k)] as const;
        for (let i = 0; i < 10; i++) b.sprite(`leaf${i % 2}`, SIGN.x - 22 + Math.round(i * 4.3) + swing, SIGN.y + 21 + (i % 2 ? 1 : -1), { a: clamp01(timer.progress * 10 - i), tint: warm });
        if (!clock(b, c, SIGN.x + swing, SIGN.y + 7, { tint: warm })) b.sprite("mark", SIGN.x - 23 + swing, SIGN.y + 7, { tint: warm });
        glass(c, { tint: [mixN(0.8, 0.96, k), mixN(0.8, 0.9, k), mixN(0.76, 0.8, k)] });
        steam(b, c, { x: 278, y: 196, n: 5, rise: 38, life: 6, a: 0.5, drift: 6, seed: 4 });
        steam(b, c, { x: 364, y: 222, n: 5, rise: 50, life: 6.5, a: 0.46, drift: 7, seed: 9 });
        motes(b, c, { n: Math.round(6 + 22 * k), color: [1, 0.88, 0.58], box: [40, 110, 440, 230], rise: 1.5, a: 0.3 + 0.5 * k, seed: 7, speed: 0.6 });
        const l = [mixN(0.72, 1.1, k), mixN(0.86, 1, k)];
        drift(b, c, { n: Math.round(mixN(9, 22, rest)), colors: [[0.55 * l[0], 0.42 * l[1], 0.16], [0.7 * l[0], 0.5 * l[1], 0.18], [0.36 * l[0], 0.42 * l[1], 0.18]], fall: 13, wind: mixN(40, 110, rest), size: 2, seed: 4 });
        between(b, "branch-grey", "branch-open", k, { fx: Fx.Sway, p1: mixN(3, 6, rest), p2: -1, p3: 2 });
      },
      grade: ({ rest, arc }) => { const k = Math.max(arc, rest * 0.9); return { vignette: 0.4, saturation: 0.94 + 0.08 * k }; },
    };
  },
};
export default scene;
