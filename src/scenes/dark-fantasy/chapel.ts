import type { Batch } from "@/engine/batch";
import { baked, clamp01, clock, drift, flame, halos, mixN, motes, phaseMark } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/chapel.json";

/**
 * Inside a ruined chapel in the snow. The time glows in the great window, candles light up along the
 * nave and a pilgrim walks to the altar. On breaks they kneel and the sky fills with light.
 */
const HZ = 338;
const EYE = 1.7;
const F = 460;
const CANDLES = Array.from({ length: 12 }, (_, i) => { const row = i >> 1; const z = 8.2 + row * 1.04; return { x: 400 + ((i % 2 ? 1 : -1) * 1.18 * F) / z, y: HZ + (EYE * F) / z, row }; });
const TALL = [14, 12, 11, 10, 9, 8] as const;
const SIZES = [124, 106, 90, 77, 66, 57] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 330, y: 168, w: 140, h: 58 },
  look: { x: 400, y: 256 },
  lookTall: { x: 400, y: 266 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.layer("sky", 0.03);
        b.layer("stars", 0.04, { add: true, fx: Fx.Twinkle, p1: 1.3 });
        const sky = Math.max(rest, 0.22);
        b.loop("auroraA", 58, t * 5, 0.04, { add: true, a: sky * (0.86 + 0.14 * Math.sin(t * 0.5)) });
        b.loop("auroraB", 92, -t * 3.6 + 400, 0.05, { add: true, a: sky * (0.7 + 0.2 * Math.sin(t * 0.37 + 2)) });
        const mx = mixN(374, 426, arc);
        b.sprite("moonGlow", mx - 120, 122 - 120, { add: true, a: 0.92 + 0.08 * Math.sin(t * 0.6) }, 0.06);
        b.sprite("moon", mx - 34, 122 - 34, {}, 0.06);
        b.loop("wisps", 186, t * 2.2, 0.1, { a: 0.5 });
        b.layer("peaks", 0.14);
        b.layer("woods", 0.3);

        const lit = arc * CANDLES.length;
        const third = (i: number) => clamp01((lit - i * 4) / 4) * flame(t, 30 + i, 0.18);
        const g = { moon: 0.8 + 0.2 * rest, altar: flame(t, 5, 0.2), c0: third(0), c1: third(1), c2: third(2) };
        baked(b, "main", g);
        b.sprite("beam", 190, 150, { add: true, a: 0.7 + 0.3 * rest });

        // the time, written in the window
        const pulse = 0.92 + 0.08 * Math.sin(t * 1.3);
        const live = timer.state === "paused" ? 0.55 : 1;
        clock(b, c, 400, 160, { prefix: "g", gap: -14, add: true, a: pulse * live });
        clock(b, c, 400, 160, { gap: -14, a: 0.4 + 0.6 * live });
        b.sprite(phaseMark(c), 360, 240, { a: live });

        // two candles on the altar, one more for every session of the day
        for (let i = 0; i < 2 + Math.min(8, timer.done); i++) {
          const x = i < 2 ? (i ? 422 : 378) : 400 + (i % 2 ? 1 : -1) * (3 + ((i - 2) >> 1) * 5);
          const f = flame(t, 60 + i, 0.4);
          b.sprite("candle5", x - 4, 336);
          b.rect(x, 333, 1, 3, 1, 0.8, 0.4, f);
          b.sprite("lamp", x - 24, 334 - 24, { add: true, a: f * (i < 2 ? 0.7 : 0.35) });
        }

        b.sprite(`raven${Math.sin(t * 0.45) + 0.4 * Math.sin(t * 1.3) > 0.2 ? 1 : 0}`, 500, 353);

        // the pilgrim walks up the nave and passes the candles
        const z = mixN(5.6, 12.6, clamp01(arc));
        const h = (1.62 * F) / z;
        const k = SIZES.reduce((best, v, j) => (Math.abs(v - h) < Math.abs(SIZES[best] - h) ? j : best), 0);
        const s = SIZES[k] / 70;
        const foot = HZ + (EYE * F) / z;
        const px = 400 - (0.25 * F) / z;
        const light = (row: number) => {
          for (const [i, q] of CANDLES.entries()) {
            if (q.row !== row) continue;
            const on = clamp01(lit - i);
            b.sprite(`candle${row}`, q.x - 4, q.y - TALL[row]);
            if (!on) continue;
            const f = flame(t, 80 + i, 0.4) * on;
            const size = row < 1 ? 2 : 1;
            b.rect(q.x, q.y - TALL[row] - 2 - size, size, 2 + size, 1, 0.76, 0.34, f);
            b.rect(q.x, q.y - TALL[row] - 1 - size, 1, 2, 1, 0.97, 0.8, f);
            const r = row < 1 ? "big" : "lamp";
            const o = row < 1 ? 70 : 24;
            b.sprite(r, q.x - o, q.y - TALL[row] - 3 - o, { add: true, a: f * 0.55 });
          }
        };
        const mine = (z - 8.2) / 1.04;
        for (let row = 5; row >= 0; row--) if (row >= mine) light(row);
        const kneels = rest > 0.5 || arc > 0.995;
        const f = kneels ? 4 : timer.state === "running" ? Math.floor(t * 1.8) % 4 : 0;
        b.sprite(`pilgrim${k}_${f}`, px - 23 * s, foot - 75 * s);
        if (!kneels) b.sprite("lamp", px + 27 * s - 24, foot - 59 * s - 24, { add: true, a: 0.9 * flame(t, 21, 0.25) });
        for (let row = 5; row >= 0; row--) if (row < mine) light(row);
        const tail = Math.floor(t * 4) % 26;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 538, 392);

        halos(b, g);
        if (rest > 0.02) motes(b, c, { n: Math.round(rest * 26), color: [0.6, 1, 0.86], box: [260, 180, 280, 230], seed: 12, glow: "spark", rise: 7, a: 0.7, speed: 0.6 });
        const calm = mixN(1, 0.6, rest);
        const wind = 14 + 12 * Math.sin(t * 0.17);
        drift(b, c, { n: Math.round(120 * calm), colors: [[0.82, 0.89, 0.98], [0.7, 0.8, 0.94]], fall: 15, wind, seed: 81, flutter: 12, a: 0.85 });
        drift(b, c, { n: Math.round(34 * calm), colors: [[0.95, 0.98, 1], [0.86, 0.92, 1]], fall: 26, wind: wind * 1.6, size: 2, seed: 82, flutter: 16, a: 0.95 });
      },
      grade({ t, rest }) {
        const k = rest * 0.012 * (1 + Math.sin(t * 0.5));
        return { vignette: 0.36, flash: [0, k, k * 0.7] };
      },
    };
  },
};

export default scene;
