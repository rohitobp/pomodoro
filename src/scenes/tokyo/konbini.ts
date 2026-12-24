import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import type { Batch } from "@/engine/batch";
import { baked, clock, flame, halos, neonFlicker, passing, phaseMark, rain, rand, ramp, splashes, steam } from "@/engine/effects";
import meta from "@/scenes/data/tokyo/konbini.json";

/** Rainy night outside Yoru Mart. The rooftop sign is the timer; the street light follows the phase. */
const SIGN = { x: 218, y: 168, w: 160, h: 74 };

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: SIGN,
  look: { x: 398, y: 292 },
  lookTall: { x: 318, y: 262 },
  create(b: Batch): LiveScene {
    return {
      draw(c) {
        const { t, timer, rest } = c;
        // a downpour that eases off as the session goes on
        const heavy = timer.state === "idle" ? 0.7 : 1 - 0.55 * ramp(0.1, 1, timer.progress);

        b.layer("sky", 0.05);
        b.loop("cloudsFar", 10, t * 1.6, 0.08);
        b.loop("cloudsNear", 44, t * 3.4, 0.12);
        b.layer("city", 0.35);
        b.layer("beacons", 0.35, { a: 0.25 + 0.75 * ramp(0.2, 0.9, Math.sin(t * 1.5) * 0.5 + 0.5), add: true });
        rain(b, c, { n: 190, heavy, color: [0.5, 0.6, 0.85], a: 0.2, len: 7, speed: 190, seed: 3 });

        const go = timer.phase === "focus" ? 0 : 1;
        const paused = timer.state === "paused";
        const g = {
          sign: 0.97 + 0.03 * Math.sin(t * 31),
          neonA: neonFlicker(t, 5, 11),
          neonB: neonFlicker(t, 23, 17),
          lantern: flame(t, 8, 0.22),
          stop: paused ? 0 : 1 - go,
          go: paused ? 0 : go,
          wait: paused ? 1 : 0,
        };
        baked(b, "ground", g, { wet: { p1: 1.1, p2: 372 } });

        // far side of the road first: people on the pavement are behind the traffic
        baked(b, "main", g);
        clock(b, c, SIGN.x + SIGN.w / 2, SIGN.y + 13, { gap: 3 });
        b.sprite(phaseMark(c), SIGN.x + 4, SIGN.y + SIGN.h - 20);

        steam(b, c, { x: 760, y: 288, n: 7, rise: 46, life: 5, a: 0.24, drift: 10 });

        for (let i = 0; i < 4; i++) {
          const dir = i % 2 ? -1 : 1;
          const p = passing(t, { every: 34 + i * 9, speed: 17 + i * 1.6, from: dir > 0 ? 30 : 780, to: dir > 0 ? 780 : 30, seed: 100 + i * 7, chance: 0.8, delay: i * 5 - 12 });
          if (!p) continue;
          const f = Math.floor(p.local * (6.5 + i * 0.4)) % 8;
          const y = 300 + (i % 2) * 2;
          b.sprite(`walker${i}_${f}`, p.x - 32, y + 72, { flipX: dir < 0, flipY: true, a: 0.3, fx: Fx.Ripple, p1: 1.4, p2: 372 });
          b.sprite(`walker${i}_${f}`, p.x - 32, y, { flipX: dir < 0 });
        }

        halos(b, g);

        // taxis pass more often while you focus; on a break the road is quiet
        for (let i = 0; i < 2; i++) {
          const dir = i ? -1 : 1;
          const p = passing(t, { every: (i ? 47 : 29) * (1 + rest), speed: i ? 118 : 96, from: dir > 0 ? -220 : 1010, to: dir > 0 ? 1010 : -220, seed: 300 + i, chance: 0.85, delay: i * 16 - 20 });
          if (!p) continue;
          const y = 372 + i * 10;
          const f = `taxi${i}_${Math.floor(p.local * 18) % 3}`;
          const flip = dir < 0;
          b.sprite(f, p.x, y + 66, { flipY: true, a: 0.32, fx: Fx.Ripple, p1: 1.6, p2: 400 });
          b.sprite("beam", flip ? p.x - 146 : p.x + 202, y + 34, { add: true, a: 0.85, flipX: flip });
          b.sprite(f, p.x, y);
          b.sprite("lampWarm", (flip ? p.x + 8 : p.x + 198) - 20, y + 18, { add: true, a: 0.9 });
          b.sprite("lampRed", (flip ? p.x + 201 : p.x + 5) - 17, y + 20, { add: true, a: 0.85 });
          b.sprite("lampRed", (flip ? p.x + 201 : p.x + 5) - 17, y + 76, { add: true, a: 0.4, fx: Fx.Ripple, p1: 2, p2: 400 });
        }

        b.layer("wires", 1.25);
        splashes(b, c, { n: 70, top: 374, bottom: 512, a: 0.5, heavy });
        rain(b, c, { n: 130, heavy, color: [0.66, 0.76, 0.98], a: 0.32, len: 15, speed: 330, seed: 9 });
        rain(b, c, { n: 34, heavy, color: [0.8, 0.88, 1], a: 0.4, len: 30, speed: 520, seed: 14 });
      },
      grade({ t, timer }) {
        // distant lightning, only early in a session when the storm is strongest
        const slot = Math.floor(t / 21);
        const d = t - slot * 21 - 6 - rand(slot, 91) * 10;
        const strike = timer.progress < 0.5 && rand(slot, 92) < 0.5 && d > 0 && d < 0.5 ? Math.max(0, 1 - d * 2.4) * (rand(Math.floor(d * 18), slot) > 0.35 ? 1 : 0.3) : 0;
        return { vignette: 0.36, flash: [strike * 0.14, strike * 0.17, strike * 0.28] };
      },
    };
  },
};

export default scene;
