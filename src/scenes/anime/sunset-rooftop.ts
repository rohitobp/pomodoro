import type { Batch } from "@/engine/batch";
import { clock, drift, fireworks, mixN, neonFlicker, passing, phaseMark, ramp } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/sunset-rooftop.json";

/** A girl and a cat watch the sun go down over the city. It sets as the session goes on; breaks bring fireworks. */
const GIRL = { x: 328, y: 350 };
const CAT = { x: 436, y: 363 };

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 306, y: 144, w: 188, h: 62 },
  look: { x: 412, y: 290 },
  lookTall: { x: 408, y: 268 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest } = c;
        const p = timer.state === "idle" ? 0.12 : timer.progress;
        /** 0 = golden hour, 1 = night has fallen */
        const dusk = mixN(ramp(0.25, 1, p) * 0.82, 1, rest);
        const sun = 1 - dusk;
        // everything between us and the sky loses its warmth as the light goes
        const cool = (k = 1): [number, number, number] => [mixN(1, 0.42, dusk * k), mixN(1, 0.4, dusk * k), mixN(1, 0.78, dusk * k)];

        b.layer("sky", 0.03);
        b.layer("dusk", 0.03, { a: dusk });
        b.layer("stars", 0.04, { add: true, a: ramp(0.45, 1, dusk), fx: Fx.Twinkle, p1: 1.3 });
        const sy = 262 + ramp(0, 1, p) * 74 + rest * 60;
        b.sprite("sunGlow", 478 - 190, sy - 190, { add: true, a: mixN(1, 0.35, dusk) }, 0.05);
        b.sprite("sun", 478 - 48, sy - 48, { tint: [1, mixN(1, 0.72, dusk), mixN(1, 0.62, dusk)] }, 0.05);
        b.layer("heapL", 0.07, { tint: cool(0.9) });
        b.layer("heapR", 0.07, { tint: cool(0.9) });
        b.loop("streak1", 262, t * 1.1, 0.08, { a: 0.9, tint: cool(0.8) });
        if (rest > 0.02) fireworks(b, c, { x: 250, y: 150, w: 330, h: 90, ground: 330, every: 4.6, a: rest, colors: [[1, 0.5, 0.35], [1, 0.82, 0.4], [0.5, 0.85, 1], [1, 0.55, 0.8], [0.7, 1, 0.65]], par: 0.12 });

        clock(b, c, 400, 143, { gap: 1, par: 0.08 });
        b.sprite(phaseMark(c), 340, 210, {}, 0.08);
        // one bank of cloud passes in front of the numerals, thin enough to read through
        b.loop("streak2", 184, t * 2.3 + 300, 0.1, { a: 0.34, tint: cool(0.8) });
        b.loop("streak3", 116, t * 1.7, 0.1, { a: 0.8, tint: cool(0.8) });

        const flock = passing(t, { every: 41, speed: 21, from: 640, to: 80, seed: 12, chance: 0.8, delay: -20 });
        if (flock) for (let i = 0; i < 6; i++) b.sprite(`bird${Math.floor(t * 5 + i * 0.7) % 2}`, flock.x + i * 13 + (i % 2) * 5, 232 + Math.abs(i - 2) * 5 + Math.sin(t + i) * 2, { tint: cool(0.6) }, 0.15);

        b.layer("far", 0.16, { tint: cool(0.85) });
        b.layer("farLights", 0.16, { a: ramp(0.3, 0.9, dusk) * 0.8 });
        b.layer("mid", 0.28, { tint: cool() });
        b.layer("midLights", 0.28, { a: 0.1 + 0.9 * ramp(0.2, 0.85, dusk) });
        b.layer("haze", 0.36, { tint: cool() });
        for (const [dir, every, seed] of [[1, 37, 21], [-1, 52, 28]] as const) {
          const tr = passing(t, { every, speed: 74, from: dir > 0 ? -300 : 810, to: dir > 0 ? 810 : -300, seed, chance: 0.9, delay: dir > 0 ? -30 : -8 });
          if (tr) b.sprite("train", tr.x, dir > 0 ? 353 : 351, { tint: cool(0.5) }, 0.38);
        }
        b.layer("masts", 0.38, { tint: cool() });
        b.layer("viaduct", 0.38, { tint: cool() });
        b.layer("near", 0.6, { tint: cool() });
        b.layer("nearLights", 0.6, { a: 0.18 + 0.82 * ramp(0.15, 0.8, dusk) });

        b.layer("roof", 1, { tint: cool(0.8) });
        const warm = Math.pow(sun, 0.8);
        b.layer("floor+sun", 1, { add: true, a: warm });
        b.layer("roof+sun", 1, { add: true, a: warm });
        const lamp = ramp(0.35, 0.5, dusk) * (0.95 + 0.05 * neonFlicker(t, 4, 13));
        b.layer("roof+lamp", 1, { add: true, a: lamp });
        b.layer("roof+cola", 1, { add: true, a: 0.5 + 0.5 * dusk });

        const tail = Math.floor(t * 4.2) % 24;
        const cat = `cat${tail < 8 ? tail : 0}`;
        const f = Math.floor(t * 7) % 8;
        b.sprite(cat, CAT.x, CAT.y, { tint: cool(0.5) });
        b.sprite(`girl${f}`, GIRL.x, GIRL.y, { tint: cool(0.75) });
        b.sprite(`girl${f}+sun`, GIRL.x, GIRL.y, { add: true, a: warm });
        // sparks of light from the fireworks on her edges
        if (rest > 0.3) b.sprite(`girl${f}+sun`, GIRL.x, GIRL.y, { add: true, a: rest * 0.16 * (0.5 + 0.5 * Math.sin(t * 1.36)), tint: [0.7, 0.9, 1.6] });

        b.layer("wires", 1.15, { tint: cool(0.6) });
        b.layer("pole", 1.15, { tint: cool(0.8) });
        drift(b, c, { n: 22, colors: [[1, 0.72, 0.74], [1, 0.62, 0.66], [1, 0.82, 0.8]], fall: 17, wind: 190, size: 2, seed: 44, flutter: 18, a: 0.95 });
      },
      grade({ rest, timer }) {
        const p = timer.state === "idle" ? 0.12 : timer.progress;
        return { vignette: 0.24 + 0.12 * Math.max(rest, p) };
      },
    };
  },
};

export default scene;
