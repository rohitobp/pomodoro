import type { Batch } from "@/engine/batch";
import { TAU, clock, drift, flame, mixN, motes, passing, rand, ramp, steam } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/knights-rest.json";

/** A knight rests by the fire. The moon is the clock and a ring of stars around it fills as the session goes on. */
const MOON = { x: 384, y: 192, r: 74 };
const FIRE = { x: 318, y: 446 };
const RING = 36;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: MOON.x - 60, y: MOON.y - 26, w: 120, h: 52 },
  look: { x: 412, y: 302 },
  lookTall: { x: 428, y: 330 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest } = c;
        // the fire burns high while you work and settles to embers on a break
        const strength = mixN(1, 0.55, rest) * (timer.state === "idle" ? 0.85 : 1);
        const fire = flame(t, 3, 0.34) * strength;

        b.layer("sky", 0.04);
        b.layer("stars", 0.06, { add: true });
        b.layer("twinkle", 0.06, { add: true, fx: Fx.Twinkle, p1: 1.6 });
        const star = passing(t, { every: 23, speed: 330, from: 620, to: 60, seed: 9, chance: 0.55 });
        if (star) for (let i = 0; i < 16; i++) b.rect(star.x + i * 3, 60 + star.slot % 5 * 18 + (620 - star.x) * 0.34 - i * 1.02, 3, 1, 1, 0.9, 0.7, (1 - i / 16) * ramp(0, 0.25, star.local), true, 0.06);

        b.layer("moonGlow", 0.09, { add: true, a: 0.9 + 0.1 * Math.sin(t * 0.7) });
        b.layer("moon", 0.09);
        clock(b, c, MOON.x, MOON.y - 19, { gap: 3, par: 0.09 });
        const lit = timer.progress * RING;
        for (let i = 0; i < RING; i++) {
          const a = (i / RING) * TAU - TAU / 4;
          const on = Math.min(1, Math.max(0, lit - i));
          const x = MOON.x + Math.cos(a) * (MOON.r + 15);
          const y = MOON.y + Math.sin(a) * (MOON.r + 15);
          b.rect(x, y, 1, 1, 0.62, 0.68, 0.86, 0.55, false, 0.09);
          if (!on) continue;
          const beat = 0.75 + 0.25 * Math.sin(t * 1.8 + i);
          b.sprite("spark", x - 7, y - 7, { add: true, a: on * beat * 0.75, tint: [1.5, 1.05, 0.5] }, 0.09);
          b.rect(x - 1, y, 3, 1, 1, 0.86, 0.5, on, false, 0.09);
          b.rect(x, y - 1, 1, 3, 1, 0.86, 0.5, on, false, 0.09);
        }

        b.loop("clouds", 232, t * 2.1, 0.12, { a: 0.85 });
        b.layer("far", 0.18);
        b.loop("mistFar", 330, -t * 2.6, 0.24, { a: 0.6 });
        b.layer("castle", 0.24);
        b.loop("mistFar", 344, t * 3.4 + 300, 0.3, { a: 0.7 });
        b.layer("near", 0.36);
        // bats circle the towers
        for (let i = 0; i < 5; i++) {
          const a = t * (0.32 + i * 0.05) + i * 1.9;
          const x = 262 + Math.cos(a) * (56 + i * 9);
          const y = 246 + Math.sin(a * 1.7) * 13 + i * 5;
          const up = Math.floor(t * 9 + i * 2) % 2;
          b.rect(x, y, 1, 1, 0.03, 0.05, 0.12, 1, false, 0.24);
          b.rect(x - 2, y - up, 2, 1, 0.03, 0.05, 0.12, 1, false, 0.24);
          b.rect(x + 1, y - up, 2, 1, 0.03, 0.05, 0.12, 1, false, 0.24);
        }
        b.layer("woods", 0.6);
        b.loop("mistNear", 362, t * 5.2, 0.7, { a: 0.55 });

        // breathing: the chest lifts for a moment every few seconds
        const pose = (t * 0.23) % 1 > 0.56 ? "chest1" : "chest0";
        b.layer("fore");
        b.layer(pose);
        b.layer("fore+fire", 1, { add: true, a: fire });
        b.layer(`${pose}+fire`, 1, { add: true, a: fire });
        const rune = 0.55 + 0.45 * Math.sin(t * 1.4);
        b.layer("fore+rune", 1, { add: true, a: rune });
        b.layer("glow+rune", 1, { add: true, a: rune });

        const f = Math.floor(t * 11) % 12;
        const h = 0.62 + 0.38 * strength;
        b.sprite("fireGlow", FIRE.x - 110, FIRE.y - 132, { add: true, a: fire * 0.75 });
        b.sprite(`fire${f}`, FIRE.x - 23, FIRE.y - 58 * h, { h: Math.round(62 * h) });
        steam(b, c, { x: FIRE.x + 2, y: FIRE.y - 58 * h, n: 9, rise: 120, life: 7, a: 0.16, drift: 34 });
        motes(b, c, { n: Math.round(16 * strength), color: [1, 0.62, 0.24], box: [FIRE.x - 34, FIRE.y - 170, 84, 150], rise: 30, seed: 71, speed: 1.5 });

        // wisps: one for each session finished today
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const a = t * 0.22 + (i / 8) * TAU;
          const x = 200 + (i * 53) % 420 + Math.cos(a) * 18;
          const y = 396 + ((i * 29) % 44) + Math.sin(a * 2) * 7;
          b.sprite("wisp", x - 15, y - 15, { add: true, a: 0.5 + 0.2 * Math.sin(t * 2 + i) });
          b.rect(x - 1, y - 1, 2, 2, 0.8, 0.96, 1, 0.95);
        }
        // fireflies come out when the fire dies down
        motes(b, c, { n: Math.round(mixN(12, 34, rest)), color: [0.85, 1, 0.42], box: [90, 350, 620, 130], seed: 5, glow: "spark", a: 0.85, speed: 0.8 });
        b.layer("grass", 1.3, { fx: Fx.Sway, p1: 3.2, p2: 1 });
        drift(b, c, { n: 9, colors: [[0.24, 0.4, 0.34], [0.19, 0.32, 0.3], [0.42, 0.36, 0.22]], fall: 13, wind: -70, size: 2, seed: 33, flutter: 16 });
      },
      grade({ t, rest }) {
        const breeze = 0.004 * Math.sin(t * 0.4);
        return { vignette: 0.42, tint: [1 + breeze, 1, 1 + 0.03 * rest], flash: [0, 0, 0.006 * rand(Math.floor(t), 2)] };
      },
    };
  },
};

export default scene;
