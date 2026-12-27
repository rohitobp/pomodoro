import type { Batch } from "@/engine/batch";
import { TAU, clock, drift, mixN, motes, passing, phaseMark, rand, ramp } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/meadow.json";

/**
 * A knight lies in a meadow full of flowers. The day fades into night while you work and fireflies
 * write the time in the sky. On breaks the wind rises and more of them come out.
 */
const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 306, y: 146, w: 188, h: 70 },
  look: { x: 400, y: 288 },
  lookTall: { x: 420, y: 300 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const night = ramp(0.05, 1, arc) * 0.9;
        const cool = (k: number) => [mixN(1, 0.58, night * k), mixN(1, 0.56, night * k), mixN(1, 0.86, night * k)] as const;
        b.layer("dusk", 0.03);
        b.layer("night", 0.03, { a: night });
        b.layer("stars", 0.04, { add: true, a: 0.2 + 0.8 * night, fx: Fx.Twinkle, p1: 1.3 });
        b.sprite("sunGlow", 700 - 210, 300 - 210 + 40 * arc, { add: true, a: 0.85 * (1 - 0.7 * night) }, 0.05);
        const my = 210 - 80 * arc;
        b.sprite("moonGlow", 190 - 60, my - 60, { add: true, a: 0.3 + 0.7 * night }, 0.05);
        b.sprite("moon", 190 - 17, my - 17, { a: 0.6 + 0.4 * night }, 0.05);
        b.loop("clouds", 150, t * 2.2 + 120, 0.09, { a: 0.85, tint: cool(0.9) });
        const star = passing(t, { every: 29, speed: 300, from: 640, to: 80, seed: 9, chance: 0.6 });
        if (star) for (let i = 0; i < 16; i++) b.rect(star.x + i * 3, 110 + (star.slot % 5) * 14 + (640 - star.x) * 0.2 - i * 0.6, 3, 1, 1, 0.92, 0.8, (1 - i / 16) * night, true, 0.05);
        b.layer("far", 0.14, { tint: cool(0.85) });
        b.layer("hill", 0.24, { tint: cool(0.9) });
        b.layer("castle", 0.24, { tint: cool(0.75) });
        b.loop("mist", 296, t * 2.6, 0.3, { a: 0.5, tint: cool(0.7) });
        b.layer("woods", 0.4, { tint: cool(0.8) });

        // birds go home early in the session
        const flock = passing(t, { every: 31, speed: 26, from: 90, to: 760, seed: 4, delay: 3 });
        if (flock && night < 0.75) for (let i = 0; i < 7; i++) {
          const x = flock.x - Math.abs(i - 3) * 9;
          const y = 236 + (i - 3) * 5 + Math.sin(t * 0.7 + i) * 2;
          const up = Math.floor(t * 5 + i) % 3 === 0 ? 1 : 0;
          b.rect(x - 2, y - up, 2, 1, 0.18, 0.1, 0.26, 1, false, 0.2);
          b.rect(x, y, 1, 1, 0.18, 0.1, 0.26, 1, false, 0.2);
          b.rect(x + 1, y - up, 2, 1, 0.18, 0.1, 0.26, 1, false, 0.2);
        }

        const a = timer.state === "paused" ? 0.55 : 1;
        const beat = 0.85 + 0.15 * Math.sin(t * 1.4);
        const y = 141 + Math.sin(t * 0.5) * 1.6;
        clock(b, c, 400, y, { prefix: "g", gap: -9, add: true, a: a * beat });
        clock(b, c, 400, y, { gap: -9, a: 0.35 + 0.65 * a });
        b.sprite(phaseMark(c), 345, 222);
        // some of them leave their place in the numerals and come back
        for (let i = 0; i < 26; i++) {
          const p = rand(i, 3) * TAU;
          const k = 0.5 + 0.5 * Math.sin(t * 0.5 + p);
          const x = 314 + rand(i, 4) * 172 + Math.cos(t * 0.6 + p) * 34 * k;
          const fy = 152 + rand(i, 5) * 60 + Math.sin(t * 0.8 + p * 2) * 26 * k;
          b.sprite("spark", x - 7, fy - 7, { add: true, a: 0.6 * k * a, tint: [1.4, 1, 0.45] });
          b.rect(x, fy, 1, 1, 1, 0.94, 0.66, 0.4 + 0.6 * k);
        }

        const tint = cool(0.85);
        const f = (t * 0.09) % 1;
        b.sprite(`horse${f < 0.7 ? Math.floor(t * 0.9) % 2 : 2 + (Math.floor(t * 1.4) % 2)}`, 150, 287, { tint });
        const chest = (t * 0.22) % 1 > 0.55 ? "chest1" : "chest0";
        b.layer("fore", 1, { tint });
        b.layer(chest, 1, { tint });

        // a flower of light for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = 150 + ((i * 71) % 500);
          const fy = 404 + ((i * 37) % 56);
          const g = 0.75 + 0.25 * Math.sin(t * 1.7 + i);
          b.sprite("spark", x - 7, fy - 7, { add: true, a: g, tint: [0.8, 1.2, 1.5] });
          b.rect(x - 1, fy, 3, 1, 0.86, 0.97, 1, g);
          b.rect(x, fy - 1, 1, 3, 0.86, 0.97, 1, g);
        }
        for (let i = 0; i < 3; i++) {
          const k = t * (0.16 + i * 0.03) + i * 2.1;
          b.sprite(`fly${Math.floor(t * 7 + i) % 2}`, 300 + Math.cos(k) * 150 + i * 60, 372 + Math.sin(k * 2.3) * 28, { tint: i === 1 ? [0.7, 0.8, 1.2] : [1.1, 0.8, 0.5], a: 1 - 0.7 * night });
        }
        const wind = mixN(1.8, 3.4, rest);
        b.layer("grassA", 1.1, { fx: Fx.Sway, p1: wind, p2: 1, tint });
        b.layer("grassB", 1.25, { fx: Fx.Sway, p1: wind * 1.4, p2: 1, p3: 2, tint });
        motes(b, c, { n: Math.round(mixN(16 + 26 * arc, 64, rest)), color: [1, 0.8, 0.36], box: [80, 270, 640, 210], seed: 22, glow: "spark", a: 0.9, speed: 0.8 });
        drift(b, c, { n: Math.round(mixN(10, 40, rest)), colors: [[1, 0.9, 0.86], [1, 0.72, 0.6], [0.8, 0.76, 1]], fall: 9, wind: mixN(90, 240, rest), seed: 35, flutter: 18, a: 0.9 });
      },
      grade() {
        return { vignette: 0.32, saturation: 1.04 };
      },
    };
  },
};

export default scene;
