import type { Batch } from "@/engine/batch";
import { clamp01, clock, drift, flame, mixN, motes, ramp } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/cathedral.json";

/**
 * A cathedral on a pillar of rock. Monks cross the bridge while you focus and the rose window lights
 * up petal by petal. When the time is over the bells swing, the door opens and gold pours out.
 */
const C = 440;
const ROSE = { x: 440, y: 266 };
const PETALS = 12;
const MONKS = 6;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: C - 61, y: 146, w: 122, h: 45 },
  look: { x: 412, y: 238 },
  lookTall: { x: C, y: 262 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const star = 0.42 + 0.58 * ramp(0, 1, arc);
        const pulse = 0.94 + 0.06 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 5.1);

        b.layer("sky", 0.03);
        b.layer("stars", 0.04, { add: true });
        b.layer("twinkle", 0.04, { add: true, fx: Fx.Twinkle, p1: 1.5 });
        b.layer("ringed", 0.07);
        b.layer("planet", 0.09);
        // the little moon goes round the big planet
        const o = t * 0.035 + 0.6;
        b.sprite("moonlet", 158 + Math.cos(o) * 74 - 8, 158 + Math.sin(o) * 30 - 8, {}, 0.1);
        b.sprite("nova", C - 95, 108 - 95, { add: true, a: star * pulse }, 0.05);

        b.layer("needlesFar", 0.16);
        b.loop("mistFar", 330, t * 2.2, 0.22, { a: 0.62 });
        b.layer("needlesNear", 0.32);
        b.loop("mistFar", 366, -t * 3.1 + 200, 0.4, { a: 0.75 });
        b.loop("mistNear", 404, t * 4.2, 0.55, { a: 0.85 });

        // bells hang in the open belfries and only ring on a break
        for (const [i, x] of [320.5, 343.5, 536.5, 559.5].entries()) {
          const swing = Math.sin(t * 3.4 + i * 0.8) * 2 * rest;
          b.sprite(`bell${Math.round(swing) + 2}`, x - 14, 163, {}, 0.96);
        }

        b.layer("stone");
        b.layer("stone+star", 1, { add: true, a: star * pulse * 0.9 });
        const win = 0.86 + 0.14 * flame(t, 6, 0.6);
        b.layer("stone+win", 1, { add: true, a: win });
        b.layer("glow+win", 1, { add: true, a: win * 0.8 });

        // crows wheel around the towers
        for (let i = 0; i < 7; i++) {
          const a = t * (0.21 + i * 0.023) + i * 2.3;
          const x = (i % 2 ? 548 : 332) + Math.cos(a) * (58 + i * 7);
          const y = 118 + Math.sin(a) * 15 + (i % 3) * 11;
          const flap = Math.floor(t * 7 + i * 1.7) % 4;
          const w = flap === 1 ? 0 : flap === 3 ? -1 : 1;
          b.rect(x, y, 2, 1, 0.03, 0.02, 0.06);
          b.rect(x - 3, y - w, 3, 1, 0.03, 0.02, 0.06);
          b.rect(x + 2, y - w, 3, 1, 0.03, 0.02, 0.06);
        }

        // rose window
        const full = arc * PETALS;
        let on = 0;
        for (let i = 0; i < PETALS; i++) {
          const a = clamp01(full - i);
          if (!a) break;
          on += a;
          const fresh = i === Math.floor(full) && timer.state === "running" ? 0.75 + 0.25 * Math.sin(t * 3) : 1;
          b.layer(`petal${i}`, 1, { a: a * fresh * (0.93 + 0.07 * Math.sin(t * 1.3 + i * 2)) });
        }
        const k = on / PETALS;
        b.sprite("roseGlow", ROSE.x - 76, ROSE.y - 76, { add: true, a: k * (0.72 + 0.08 * Math.sin(t * 1.1)) });

        // the door
        const open = ramp(0.15, 1, rest);
        if (open > 0.01) {
          b.layer("nave", 1, { a: open });
          b.layer("stone+door", 1, { add: true, a: open * (0.9 + 0.1 * flame(t, 9)) });
          b.sprite("spill", C - 75, 358, { add: true, a: open });
          b.sprite("doorGlow", C - 64, 338 - 64, { add: true, a: open * 0.8 });
        }

        // the procession: from the far end of the bridge to the door in one session
        for (let i = MONKS - 1; i >= 0; i--) {
          const at = clamp01(arc * 1.32 - i * 0.052 - 0.005);
          const x = mixN(108 - i * 13, C - 14, at);
          const gone = 1 - ramp(0.955, 1, at);
          if (gone < 0.01) continue;
          const steps = x > 372 ? ramp(372, 420, x) * 9 : 0;
          const y = 343 + (x > 262 ? 3 : 0) - steps + (Math.sin(t * 2.6 + i * 2) > 0.6 ? 1 : 0);
          b.sprite(`monk${Math.floor(t * 2.2 + i * 1.7) % 4}`, x - 9, y, { a: gone });
          const lamp = flame(t, 20 + i, 0.3) * gone;
          b.sprite("lamp", x + 9 - 13, y + 8 - 13, { add: true, a: lamp });
        }
        // candles on the terrace, one for each session finished today
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = C + (i % 2 ? 1 : -1) * (58 + (i >> 1) * 13);
          const f = flame(t, 40 + i, 0.4);
          b.rect(x, 366, 2, 5, 0.86, 0.8, 0.7);
          b.rect(x, 363, 2, 3, 1, 0.78, 0.36, f);
          b.sprite("lamp", x - 12, 352, { add: true, a: f * 0.55 });
        }

        b.loop("mistNear", 446, -t * 6.4 + 120, 1.05, { a: 0.8 });
        // embers of the star drift down; on a break lights rise from the abyss instead
        motes(b, c, { n: Math.round(mixN(16, 42, rest)), color: [1, 0.8, 0.46], box: [120, 180, 620, 230], seed: 9, glow: "spark", rise: 5 + rest * 9, a: 0.8, speed: 0.6 });
        drift(b, c, { n: 12, colors: [[0.62, 0.3, 0.56], [0.4, 0.24, 0.5]], fall: 7, wind: 26, size: 1, seed: 52, flutter: 20, a: 0.8 });
        b.sprite("roseGlow", C - 76, 168 - 76, { add: true, a: 0.16 }, 0.6);
        clock(b, c, C, 146, { gap: 1, par: 0.6 });
      },
      grade({ t, rest }) {
        return { vignette: 0.4, flash: [0.012 * rest * (1 + Math.sin(t * 0.9)), 0.007 * rest, 0] };
      },
    };
  },
};

export default scene;
