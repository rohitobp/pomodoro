import type { Batch } from "@/engine/batch";
import { baked, clock, drift, flame, halos, mixN, motes, phaseMark, ramp } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/temple.json";

/**
 * A gate above the clouds at sunrise. The sun climbs through it while the session goes on and a
 * shrine maiden sweeps the petals away. On breaks she looks up and the wind takes the blossom.
 */
const MIKO = { x: 236, y: 310 };

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 318, y: 186, w: 164, h: 52 },
  look: { x: 400, y: 270 },
  lookTall: { x: 400, y: 280 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const day = ramp(0.3, 1, arc) * 0.85;
        const tint = [1, mixN(1, 1.02, day), mixN(1, 1.06, day)] as const;
        b.layer("dawn", 0.03);
        b.layer("day", 0.03, { a: day });
        const sy = 330 - 108 * arc;
        b.sprite("sunGlow", 400 - 190, sy - 190, { add: true, a: 0.75 + 0.05 * Math.sin(t * 0.5) }, 0.05);
        b.sprite("sun", 400 - 44, sy - 44, {}, 0.05);
        b.loop("wisps", 110, t * 1.8, 0.08, { a: 0.75 });
        b.layer("peak", 0.12);
        b.loop("seaFar", 262, t * 2.2 + 90, 0.18, { tint });
        b.sprite("isleL", 88, 226, {}, 0.26);
        b.sprite("pagoda", 156, 116, {}, 0.26);
        b.sprite("isleR", 512, 240, {}, 0.3);
        b.sprite("hall", 556, 196, {}, 0.3);
        b.loop("seaNear", 282, t * 3.6 + 300, 0.42, { tint });

        const lamp = Math.max(1 - ramp(0.2, 0.7, arc), rest) * flame(t, 6, 0.2);
        const g = { sun: 0.45 + 0.55 * ramp(0, 0.5, arc), lamp };
        baked(b, "main", g);
        halos(b, g);
        b.sprite("rays", 400 - 260, sy - 20, { add: true, a: (0.55 + 0.45 * arc) * (0.85 + 0.15 * Math.sin(t * 0.4)) });

        clock(b, c, 400, 184, { gap: -1 });
        b.sprite(phaseMark(c), 335, 240);

        // a wooden wish for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) b.sprite("ema", 594 + (i % 4) * 16, 288 + (i >> 2) * 18);

        const f = rest > 0.5 ? 4 + (Math.floor(t * 0.7) % 2) : timer.state === "running" ? [0, 1, 2, 3][Math.floor(t * 1.5) % 4] : 4;
        b.sprite(`miko${f}`, MIKO.x, MIKO.y);
        const tail = Math.floor(t * 4) % 24;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 492, 352);

        b.sprite("treeL", -10, 40, { fx: Fx.Sway, p1: 1.6, p2: 1 }, 1.1);
        b.sprite("treeR", 548, 66, { fx: Fx.Sway, p1: 1.6, p2: 1, p3: 2 }, 1.1);
        motes(b, c, { n: 18, color: [1, 0.96, 0.8], box: [250, 180, 320, 240], seed: 3, a: 0.7, speed: 0.5 });
        const wind = 60 + 40 * Math.sin(t * 0.21) + 80 * rest;
        drift(b, c, { n: Math.round(mixN(26, 90, rest)), colors: [[1, 0.76, 0.87], [1, 0.88, 0.94], [0.98, 0.66, 0.8]], fall: 17, wind, size: 2, seed: 41, flutter: 16 });
      },
      grade() {
        return { vignette: 0.2, saturation: 1.04 };
      },
    };
  },
};

export default scene;
