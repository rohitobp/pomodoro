import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, drift, flame, halos, mixN, motes, passing, phaseMark, ramp } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/temple.json";

/**
 * A gate above the clouds at sunrise. The time is on the name board of the gate, where one blossom opens for every
 * twelfth of the session. The sun climbs behind it and a shrine maiden sweeps the petals away. On breaks she looks
 * up and the wind takes the blossom.
 */
const MIKO = { x: 236, y: 303 };
const CAT = { x: 470, y: 342 };
const BUDS = 12;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 336, y: 110, w: 128, h: 126 },
  look: { x: 400, y: 260 },
  lookTall: { x: 400, y: 272 },
  create(b: Batch): LiveScene {
    // on a stand for offerings at the top of the stairs
    const glass = hourglass(b, "large", [[450, 322]]);
    /** Shadow of somebody who stands on a step. */
    const under = (x: number, y: number, w: number) => { for (const [i, d, a] of [[0, 4, 0.16], [1, 0, 0.3], [2, 2, 0.24], [3, 7, 0.14]] as const) b.rect(x + d, y + i, w - d * 2, 1, 0.16, 0.08, 0.2, a); };
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const day = ramp(0.3, 1, arc) * 0.85;
        const tint = [1, mixN(1, 1.02, day), mixN(1, 1.06, day)] as const;
        b.layer("dawn");
        b.layer("day", { a: day });
        const sy = 330 - 108 * arc;
        b.sprite("sunGlow", 400 - 190, sy - 190, { add: true, a: 0.75 + 0.05 * Math.sin(t * 0.5) });
        b.sprite("sun", 400 - 44, sy - 44);
        b.loop("wisps", 110, t * 1.8, { a: 0.75 });
        b.layer("peak");
        b.loop("seaFar", 262, t * 2.2 + 90, { tint });
        b.sprite("isleS", 318, 262);
        b.sprite("isleL", 88, 226);
        b.sprite("pagoda", 156, 116);
        b.sprite("isleR", 512, 240);
        b.sprite("hall", 556, 196);
        b.loop("seaNear", 282, t * 3.6 + 300, { tint });

        const lamp = Math.max(1 - ramp(0.2, 0.7, arc), rest) * flame(t, 6, 0.2);
        const g = { sun: 0.45 + 0.55 * ramp(0, 0.5, arc), lamp };
        for (const k of [0, 1, 2]) {
          const f = passing(t - k * 1.3, { every: 41, speed: 21, from: -60, to: 860, seed: 63, delay: -12 });
          if (f) b.sprite(`crane${Math.floor(t * 4 + k * 1.7) % 4}`, f.x - k * 3, 206 + k * 13 + Math.sin(f.local * 0.5) * 8, { tint });
        }
        baked(b, "main", g);
        halos(b, g);
        const open = timer.progress * BUDS;
        for (let i = 0; i < BUDS; i++) if (open >= i + 0.5) b.layer((open >= i + 1 ? "open" : "half") + i);
        if (clock(b, c, 400, 126, { gap: -1 })) b.sprite(phaseMark(c), 360, 153);
        else b.sprite("name", 400 - b.meta.frames.name[2] / 2, 147 - b.meta.frames.name[3] / 2);
        b.sprite("rays", 400 - 260, sy - 20, { add: true, a: (0.55 + 0.45 * arc) * (0.85 + 0.15 * Math.sin(t * 0.4)) });

        // a wooden wish for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) b.sprite("ema", 594 + (i % 4) * 16, 288 + (i >> 2) * 18);

        const f = rest > 0.5 ? 4 + (Math.floor(t * 0.7) % 2) : timer.state !== "idle" ? [0, 1, 2, 3][Math.floor(t * 1.5) % 4] : 4;
        under(MIKO.x + 20, MIKO.y + 100, 46);
        b.sprite(`miko${f}`, MIKO.x, MIKO.y);
        glass(c, { tint: [1, 0.95, 0.98], shade: 0.4 });
        const tail = Math.floor(t * 4) % 24;
        under(CAT.x + 6, CAT.y + 40, 34);
        b.sprite(`cat${tail < 8 ? tail : 0}`, CAT.x, CAT.y);

        b.sprite("treeL", -10, 40, { fx: Fx.Sway, p1: 1.6, p2: 1 });
        b.sprite("treeR", 548, 66, { fx: Fx.Sway, p1: 1.6, p2: 1, p3: 2 });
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
