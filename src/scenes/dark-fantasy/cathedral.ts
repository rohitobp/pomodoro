import type { Batch } from "@/engine/batch";
import { baked, clamp01, clock, drift, flame, halos, mixN, motes, phaseMark, ramp, spline } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/cathedral.json";

/**
 * A cathedral over a dark valley, seen from the river. Monks walk to it while you focus and its rose
 * window lights up petal by petal. When the time is over the door opens and gold pours down the stairs.
 */
const CLOCK = { x: 305, y: 142 };
const ROSE = { x: 456, y: 266 };
const DOOR = { x: 460, y: 340 };
const PETALS = 12;
const MONKS = 6;
/** Way of the monks: x, y of the feet and height there, as printed by art/scenes/fantasy-cathedral.ts. */
const PATH = [[135, 496, 61.9], [227, 474, 47.4], [248, 456, 35], [262, 444, 26.8], [325, 436, 21.8], [350, 425, 14.2], [434, 351, 11], [460, 356, 10.1]] as const;
const SIZES = [62, 50, 40, 31, 24, 18, 13, 9] as const;
/** Steps of equal effort: far away the same step covers fewer pixels. */
const steps: number[][] = [];
for (let i = 0, left = 0, way = spline(PATH, 1); i < way.length; i++) if ((left -= 1) <= 0) { steps.push(way[i]); left = way[i][2] / 16; }

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: CLOCK.x - 76, y: CLOCK.y, w: 152, h: 60 },
  look: { x: 400, y: 262 },
  lookTall: { x: 420, y: 278 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const star = 0.42 + 0.58 * arc;
        const pulse = 0.94 + 0.06 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 5.1);
        b.layer("sky", 0.03);
        b.layer("stars", 0.04, { add: true });
        b.layer("twinkle", 0.04, { add: true, fx: Fx.Twinkle, p1: 1.5 });
        b.layer("ringed", 0.07);
        b.layer("planet", 0.09);
        const o = t * 0.035 + 0.6;
        b.sprite("moonlet", 158 + Math.cos(o) * 74 - 8, 158 + Math.sin(o) * 30 - 8, {}, 0.1);
        b.sprite("nova", CLOCK.x - 95, CLOCK.y - 62, { add: true, a: star * pulse * 0.9 }, 0.05);

        b.layer("needlesFar", 0.16);
        b.loop("mistFar", 330, t * 2.2, 0.22, { a: 0.62 });
        b.layer("needlesNear", 0.32);
        b.loop("mistFar", 366, -t * 3.1 + 200, 0.4, { a: 0.7 });

        const g: Record<string, number> = { win: 0.86 + 0.14 * flame(t, 6, 0.6), star: star * pulse, lamp: flame(t, 12, 0.25), door: ramp(0.15, 1, rest) * (0.9 + 0.1 * flame(t, 9)) };
        const full = arc * PETALS;
        for (let i = 0; i < PETALS; i++) {
          const fresh = i === Math.floor(full) && timer.state === "running" ? 0.75 + 0.25 * Math.sin(t * 3) : 1;
          g[`petal${i}`] = clamp01(full - i) * fresh;
        }
        baked(b, "main", g, { wet: { p1: 1.3, p2: 404 } });
        halos(b, g);
        b.sprite("roseGlow", ROSE.x - 76, ROSE.y - 76, { add: true, a: arc * (0.62 + 0.08 * Math.sin(t * 1.1)) });
        b.sprite("doorGlow", DOOR.x - 64, DOOR.y - 64, { add: true, a: g.door * 0.9 });
        b.loop("mistFar", 372, t * 3.4 + 420, 0.9, { a: 0.4 });

        // crows wheel around the towers
        for (let i = 0; i < 9; i++) {
          const a = t * (0.21 + i * 0.023) + i * 2.3;
          const x = (i % 2 ? 500 : 420) + Math.cos(a) * (62 + i * 8);
          const y = 132 + Math.sin(a) * 18 + (i % 3) * 14;
          const flap = Math.floor(t * 7 + i * 1.7) % 4;
          const w = flap === 1 ? 0 : flap === 3 ? -1 : 1;
          b.rect(x, y, 2, 1, 0.03, 0.02, 0.06);
          b.rect(x - 3, y - w, 3, 1, 0.03, 0.02, 0.06);
          b.rect(x + 2, y - w, 3, 1, 0.03, 0.02, 0.06);
        }

        // candles float on the river, one for each session finished today
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = 392 + i * 34 - (i % 2) * 9 + Math.sin(t * 0.4 + i) * 3;
          const y = 432 - (i % 3) * 9;
          const f = flame(t, 40 + i, 0.4);
          b.rect(x - 2, y, 5, 1, 0.9, 0.5, 0.5);
          b.rect(x, y - 3, 1, 3, 1, 0.82, 0.42, f);
          b.sprite("lamp", x - 13, y - 14, { add: true, a: f * 0.8 });
        }

        b.layer("cliffs", 1.1);
        // the procession, from the river bank to the door in one session
        const last = steps.length - 1;
        for (let i = MONKS - 1; i >= 0; i--) {
          const at = clamp01(arc * 1.3 + 0.1 - i * 0.055) * last;
          const gone = 1 - ramp(last * 0.985, last, at);
          if (gone < 0.01 || at <= 0) continue;
          const [x, y, h] = steps[Math.floor(at)];
          const next = steps[Math.min(last, Math.floor(at) + 4)];
          const k = SIZES.reduce((best, v, j) => (Math.abs(v - h) < Math.abs(SIZES[best] - h) ? j : best), 0);
          const s = SIZES[k] / 60;
          const flip = next[0] < x - 0.5;
          const f = timer.state === "running" && !rest ? Math.floor(t * 2.2 + i * 1.7) % 4 : 0;
          b.sprite(`monk${k}_${f}`, x - 20 * s, y - 66 * s, { flipX: flip, a: gone });
          const lx = x + (flip ? -1 : 1) * 17 * s;
          b.sprite("lamp", lx - 13, y - 52 * s - 13, { add: true, a: gone * flame(t, 20 + i, 0.3) * (0.45 + 0.55 * s) });
        }

        const mist = "mistNear";
        b.loop(mist, 456, -t * 6.4 + 120, 1.2, { a: 0.55 });
        motes(b, c, { n: Math.round(mixN(16, 46, rest)), color: [1, 0.8, 0.46], box: [120, 180, 560, 250], seed: 9, glow: "spark", rise: 5 + rest * 9, a: 0.8, speed: 0.6 });
        drift(b, c, { n: 12, colors: [[0.62, 0.3, 0.56], [0.4, 0.24, 0.5]], fall: 7, wind: 26, size: 1, seed: 52, flutter: 20, a: 0.8 });
        clock(b, c, CLOCK.x, CLOCK.y, { gap: 0, par: 0.5 });
        b.sprite(phaseMark(c), CLOCK.x - 50, CLOCK.y + 66, {}, 0.5);
      },
      grade({ t, rest }) {
        return { vignette: 0.4, flash: [0.012 * rest * (1 + Math.sin(t * 0.9)), 0.007 * rest, 0] };
      },
    };
  },
};

export default scene;
