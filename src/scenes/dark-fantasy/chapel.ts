import type { Batch } from "@/engine/batch";
import { clamp01, clock, drift, flame, mixN, motes, phaseMark, ramp, spline } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/chapel.json";

/**
 * A ruined chapel in the snow. The time glows on a standing stone and twelve runes light up around it
 * while a pilgrim climbs the hill. On breaks the door opens, the bell rings and the sky fills with light.
 */
const STONE = 446;
const DOOR = 393;
/** Way up to the door: x, y and size of the walker. The same points as in art/scenes/fantasy-chapel.ts. */
const PATH = [[206, 404, 1], [262, 392, 0.96], [318, 374, 0.88], [334, 350, 0.8], [300, 330, 0.72], [256, 314, 0.66], [262, 296, 0.6], [310, 282, 0.55], [356, 270, 0.5], [388, 256, 0.45], [393, 246, 0.42]] as const;
const SIZES = [1, 0.82, 0.66, 0.5] as const;
const SIGNS = [[388, 367], [383, 344], [381, 320], [383, 296], [396, 276], [421, 265], [471, 265], [496, 276], [509, 296], [511, 320], [509, 344], [504, 367]] as const;

/** Steps of equal effort: far away the same step covers fewer pixels. */
const steps: number[][] = [];
for (let i = 0, left = 0, way = spline(PATH, 1); i < way.length; i++) if ((left -= 1) <= 0) { steps.push(way[i]); left = way[i][2] * 2.4; }

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: STONE - 53, y: 296, w: 106, h: 46 },
  look: { x: 404, y: 258 },
  lookTall: { x: 430, y: 268 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.layer("sky", 0.03);
        b.layer("stars", 0.04, { add: true, fx: Fx.Twinkle, p1: 1.3 });
        if (rest > 0.02) {
          b.loop("auroraA", 40, t * 5, 0.04, { add: true, a: rest * (0.86 + 0.14 * Math.sin(t * 0.5)) });
          b.loop("auroraB", 58, -t * 3.6 + 400, 0.05, { add: true, a: rest * (0.7 + 0.2 * Math.sin(t * 0.37 + 2)) });
        }
        b.sprite("moonGlow", 404 - 170, 162 - 170, { add: true, a: 0.92 + 0.08 * Math.sin(t * 0.6) }, 0.07);
        b.layer("moon", 0.07);
        b.loop("wisps", 166, t * 2.2, 0.1, { a: 0.55 });
        b.layer("peaks", 0.14);
        b.layer("woodsFar", 0.3);
        b.loop("mist", 262, t * 2.8, 0.4, { a: 0.6 });

        const swing = Math.round(Math.sin(t * 3.2) * 2 * rest);
        b.sprite(`bell${swing + 2}`, 351 - 7, 149, {}, 0.7);
        b.layer("hill", 0.7);
        const win = mixN(0.4 + 0.35 * arc, 1, rest) * (0.9 + 0.1 * flame(t, 4, 0.6));
        b.layer("hill+win", 0.7, { add: true, a: win });
        const open = ramp(0.2, 1, rest);
        if (open > 0.01) {
          b.layer("nave", 0.7, { a: open });
          b.layer("hill+door", 0.7, { add: true, a: open * (0.88 + 0.12 * flame(t, 8)) });
          b.sprite("lamp", DOOR - 24, 230 - 24, { add: true, a: open }, 0.7);
        }

        // the pilgrim leaves a trail of footprints
        const way = clamp01(arc) * (steps.length - 1);
        for (let i = 0; i < way - 1; i += 2) {
          const [x, y, s] = steps[i];
          b.rect(x + (i % 4 ? 1.6 : -1.6) * s, y - (i % 4 ? 1 : 0), s > 0.6 ? 2 : 1, 1, 0.12, 0.17, 0.32, 0.8, false, 0.7);
        }
        const [px, py, size] = steps[Math.floor(way)];
        const next = steps[Math.min(steps.length - 1, Math.floor(way) + 5)];
        const k = SIZES.reduce((best, v, i) => (Math.abs(v - size) < Math.abs(SIZES[best] - size) ? i : best), 0);
        const gone = 1 - ramp(0.985, 1, arc);
        if (gone > 0.01) {
          const left = next[0] < px;
          const walking = timer.state === "running" && !rest;
          const f = walking ? Math.floor(t * 2.4) % 4 : 0;
          const w = Math.round(24 * SIZES[k]);
          b.sprite(`pilgrim${k}_${f}`, px - w / 2, py - 31 * SIZES[k], { flipX: left, a: gone }, 0.7);
          const lx = px + (left ? -9 : 9) * SIZES[k];
          b.sprite("lamp", lx - 24, py - 23 * SIZES[k] - 24, { add: true, a: gone * flame(t, 21, 0.25) * (0.5 + 0.4 * size) }, 0.7);
        }
        b.loop("mist", 330, -t * 4 + 260, 0.85, { a: 0.34 });

        // the standing stone
        const pulse = 0.9 + 0.1 * Math.sin(t * 1.3);
        const live = timer.state === "paused" ? 0.55 : 1;
        b.layer("fore");
        b.layer("fore+rune", 1, { add: true, a: pulse * live * (0.72 + 0.28 * arc) });
        const full = arc * SIGNS.length;
        SIGNS.forEach(([x, y], i) => {
          const on = clamp01(full - i);
          b.sprite(`signOff${i}`, x - 10, y - 12, { a: 1 - on });
          if (!on) return;
          const beat = on * (0.86 + 0.14 * Math.sin(t * 1.7 + i));
          b.sprite(`signGlow${i}`, x - 10, y - 12, { add: true, a: beat });
          b.sprite(`sign${i}`, x - 10, y - 12, { a: on });
        });
        clock(b, c, STONE, 296 - 9, { prefix: "g", gap: -13, add: true, a: pulse * live });
        clock(b, c, STONE, 296 - 9, { gap: -13, a: 0.4 + 0.6 * live });
        b.sprite(phaseMark(c), STONE - 30, 353, { a: 0.85 * live });

        b.sprite(`raven${Math.sin(t * 0.45) + 0.4 * Math.sin(t * 1.3) > 0.2 ? 1 : 0}`, 394, 241);
        const tail = Math.floor(t * 4) % 26;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 522, 349);

        // a candle in the snow for every session finished today
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = STONE + (i % 2 ? 1 : -1) * (9 + (i >> 1) * 15);
          const y = 393 + ((i * 5) % 7) - (i >> 1);
          const f = flame(t, 50 + i, 0.4);
          b.sprite("lamp", x - 23, y - 31, { add: true, a: f * 0.8 });
          b.rect(x - 1, y - 7, 4, 8, 0.96, 0.88, 0.74);
          b.rect(x + 2, y - 7, 1, 8, 0.72, 0.6, 0.56);
          b.rect(x, y - 11, 2, 4, 1, 0.74, 0.3, f);
          b.rect(x, y - 9, 1, 2, 1, 0.96, 0.8, f);
        }

        b.layer("bough", 1.25, { fx: Fx.Sway, p1: 2.4, p2: -1 });
        if (rest > 0.02) motes(b, c, { n: Math.round(rest * 16), color: [0.6, 1, 0.86], box: [300, 180, 260, 200], seed: 12, glow: "spark", rise: 6, a: 0.6, speed: 0.6 });
        const calm = mixN(1, 0.5, rest);
        const wind = 26 + 18 * Math.sin(t * 0.17);
        drift(b, c, { n: Math.round(150 * calm), colors: [[0.82, 0.89, 0.98], [0.7, 0.8, 0.94]], fall: 19, wind, seed: 81, flutter: 12, a: 0.85 });
        drift(b, c, { n: Math.round(46 * calm), colors: [[0.95, 0.98, 1], [0.86, 0.92, 1]], fall: 34, wind: wind * 1.6, size: 2, seed: 82, flutter: 16, a: 0.95 });
      },
      grade({ t, rest }) {
        const k = rest * 0.012 * (1 + Math.sin(t * 0.5));
        return { vignette: 0.34, flash: [0, k, k * 0.7] };
      },
    };
  },
};

export default scene;
