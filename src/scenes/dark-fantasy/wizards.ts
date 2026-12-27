import type { Batch } from "@/engine/batch";
import { baked, clamp01, clock, flame, halos, mixN, motes, phaseMark, rand, steam } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/wizards.json";

/**
 * Three wizards smoke in the library of their tower. The smoke gathers in the window and becomes the
 * time; twelve potions wake up as the session goes on. On breaks they laugh and the smoke takes shapes.
 */
const POTIONS = [118, 144, 170, 196, 222, 248, 552, 578, 604, 630, 656, 682] as const;
const POTION_Y = 206;
const CANDLES = [-3.7, -3.4, -3.1, 3.1, 3.4, 3.7].map((x) => [400 + (x * 460) / 4.3, 262 - (0.9 * 460) / 4.3] as const);
const BLUE = { x: 146, y: 194 };
const RED = { x: 510, y: 194 };
const OLD = { x: 331, y: 166 };
const ORB = { x: 380, y: 288 };
const HUE = 6;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 318, y: 108, w: 164, h: 58 },
  look: { x: 400, y: 262 },
  lookTall: { x: 400, y: 268 },
  create(b: Batch): LiveScene {
    /** 0,1 breathe, 2 draws, 3 blows, 4,5 laugh. */
    const pose = (t: number, i: number, rest: number) => {
      const k = (t / 7.5 + i * 0.37) % 1;
      if (rest > 0.5 && rand(Math.floor(t / 5), 40 + i) > 0.35) return 4 + (Math.floor(t * 5) % 2);
      return k < 0.16 ? 2 : k < 0.32 ? 3 : Math.floor(t * 0.7 + i) % 2;
    };
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.layer("sky", 0.04);
        b.layer("stars", 0.05, { add: true, fx: Fx.Twinkle, p1: 1.4 });
        const mx = mixN(312, 488, arc);
        const my = 236 - Math.sin(arc * Math.PI) * 14;
        b.sprite("moonGlow", mx - 80, my - 80, { add: true }, 0.06);
        b.sprite("moon", mx - 26, my - 26, {}, 0.06);
        b.loop("clouds", 178, t * 2, 0.08, { a: 0.7 });
        b.layer("hills", 0.12);

        const n = POTIONS.length;
        const awake = arc * n;
        const g = { fire: 0.75 + 0.25 * flame(t, 3, 0.5), moon: 0.9, orb: mixN(0.35, 1, Math.max(arc, rest)) * (0.88 + 0.12 * Math.sin(t * 1.3)), potA: clamp01(awake / 6), potB: clamp01(awake / 6 - 1), candle: flame(t, 9, 0.22) };
        baked(b, "main", g);

        POTIONS.forEach((x, i) => {
          const on = clamp01(awake - i);
          b.sprite(`dim${i}`, x - 11, POTION_Y - 36, { a: 1 - on });
          if (!on) return;
          b.sprite(`pot${i}`, x - 11, POTION_Y - 36, { a: on });
          b.sprite(`hue${i % HUE}`, x - 22, POTION_Y - 32, { add: true, a: on * (0.5 + 0.15 * Math.sin(t * 1.6 + i * 2)) });
        });
        CANDLES.forEach(([x, y], i) => {
          const f = flame(t, 30 + i, 0.35);
          b.sprite("warm", x - 34, y - 37, { add: true, a: f * 0.55 });
          b.rect(x - 1, y - 8, 3, 7, 1, 0.66, 0.24, f);
          b.rect(x, y - 6, 1, 4, 1, 0.96, 0.76, f);
        });
        // a candle on the window sill for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = (i % 2 ? 474 : 326) + (i % 2 ? 1 : -1) * (i >> 1) * 11;
          const f = flame(t, 60 + i, 0.4);
          b.rect(x - 2, 321, 5, 10, 0.93, 0.86, 0.74);
          b.rect(x + 1, 321, 2, 10, 0.7, 0.6, 0.58);
          b.rect(x - 1, 315, 2, 5, 1, 0.72, 0.28, f);
          b.sprite("warm", x - 34, 317 - 34, { add: true, a: f * 0.4 });
        }

        if (rest > 0.02) {
          const k = (t / 16) % 1;
          const what = Math.floor(t / 16) % 2 ? "ship" : "dragon";
          b.sprite(what, mixN(180, 500, k), 186 + Math.sin(k * 9) * 8, { a: rest * 0.72 * Math.sin(Math.PI * k) });
        }
        const p = [pose(t, 0, rest), pose(t, 1, rest), pose(t, 2, rest)];
        b.sprite(`old${p[2]}`, OLD.x, OLD.y);
        baked(b, "table", g);
        b.sprite("orbGlow", ORB.x + 20 - 60, ORB.y + 20 - 60, { add: true, a: g.orb * 0.8 });
        b.sprite("orb", ORB.x, ORB.y);
        b.sprite(`blue${p[0]}`, BLUE.x, BLUE.y);
        b.sprite(`red${p[1]}`, RED.x, RED.y, { flipX: true });
        b.sprite(`owl${t % 6.3 < 0.18 ? 1 : (t * 0.21) % 1 > 0.7 ? 2 : 0}`, 152, 56 + 14);
        halos(b, g);

        // smoke from both pipes climbs to the window
        const bowlL = [BLUE.x + 111, BLUE.y + 110] as const;
        const bowlR = [RED.x + 33, RED.y + 110] as const;
        const live = timer.state === "paused" ? 0.5 : 1;
        for (const [s, [x, y]] of [[0, bowlL], [1, bowlR]] as const) {
          if (p[s] > 3) continue;
          if (p[s] === 2) b.sprite("warm", x - 34, y - 34, { add: true, a: 0.6 });
          for (let i = 0; i < 16; i++) {
            const k = (t / 9 + i / 16) % 1;
            const side = s ? -1 : 1;
            const tx = 400 - side * 60;
            const e = k * k * (3 - 2 * k);
            const sx = mixN(x, tx, e) + Math.sin(k * 9 + i + t * 0.4) * 7 * k;
            const sy = mixN(y, 158, 1 - (1 - k) ** 1.5);
            b.sprite(`puff${k < 0.25 ? 0 : k < 0.6 ? 1 : 2}`, sx - 8, sy - 8, { a: 0.34 * live * Math.sin(Math.PI * Math.min(1, k * 1.02)) });
          }
          // a ring now and then
          const slot = Math.floor(t / 11 + s * 0.5);
          const q = (t / 11 + s * 0.5) % 1;
          if (q < 0.55 && rand(slot, 70 + s) > 0.3) {
            const u = q / 0.55;
            const f = Math.min(3, Math.floor(u * 4));
            b.sprite(`ring${f}`, x + (s ? -1 : 1) * (12 + u * 46) - 9 - f * 4, y - 26 - u * 92, { a: 0.8 * (1 - u) });
          }
        }
        steam(b, c, { x: 400, y: 172, n: 7, rise: 30, life: 9, a: 0.2, drift: 16, seed: 91 });

        // the time
        const a = timer.state === "paused" ? 0.7 : 0.97;
        clock(b, c, 400, 105 + Math.sin(t * 0.6) * 1.2, { gap: -3, a });
        b.sprite(phaseMark(c), 350, 172, { a: 0.95 });

        motes(b, c, { n: Math.round(mixN(14, 30, rest)), color: [1, 0.78, 0.46], box: [130, 120, 540, 300], seed: 15, a: 0.6, speed: 0.4 });
        motes(b, c, { n: Math.round(8 + 14 * arc), color: [0.8, 0.62, 1], box: [340, 230, 120, 90], seed: 16, a: 0.7 * g.orb, rise: 8, speed: 0.6 });
      },
      grade() {
        return { vignette: 0.4 };
      },
    };
  },
};

export default scene;
