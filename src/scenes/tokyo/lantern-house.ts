import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, clamp01, drift, flame, halos, mixN, neonFlicker, passing, phaseMark, ramp, steam } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/tokyo/lantern-house.json";

/**
 * A ramen house as night falls. Twelve lanterns under the eaves light up one by one while someone studies
 * on the terrace; on breaks friends come to eat and the wind brings cherry petals.
 */
const SIGN = { x: 314, y: 207, mid: 84, h: 59 };
const LAMPS = 12;
const STOOLS = [312, 346, 448] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 326, y: 212, w: 148, h: 54 },
  look: { x: 412, y: 254 },
  lookTall: { x: 400, y: 268 },
  create(b: Batch): LiveScene {
    // on the terrace, against the sky
    const glass = hourglass(b, "large", [[468, 201]]);
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const night = ramp(0.04, 0.9, arc);
        const cool = (k: number): [number, number, number] => [mixN(1, 0.46, night * k), mixN(1, 0.46, night * k), mixN(1, 0.78, night * k)];
        b.layer("sky");
        b.layer("night", { a: night });
        b.layer("stars", { add: true, a: 0.25 + 0.75 * night, fx: Fx.Twinkle, p1: 1.3 });
        b.sprite("moonGlow", 604 - 70, 128 - 70, { add: true, a: 0.6 + 0.4 * night });
        b.sprite("moon", 604 - 19, 128 - 19);
        b.loop("cloudsA", 108, t * 1.5 + 300, { a: 0.9, tint: cool(0.9) });
        b.loop("cloudsB", 170, t * 2.4, { a: 0.85, tint: cool(0.8) });

        const homes = 0.3 + 0.7 * ramp(0, 0.7, arc);
        b.layer("cityFar", { tint: cool(0.8) });
        b.layer("cityFar+", { a: homes * 0.85 });
        b.layer("mast", { tint: cool(0.7) });
        b.layer("mast+", { a: night });
        const tr = passing(t, { every: 34, speed: 52, from: -160, to: 810, seed: 5, chance: 0.9, delay: -14 });
        if (tr) b.sprite("train", tr.x, 262, { tint: cool(0.5) });
        b.layer("cityMid", { tint: cool(0.8) });
        b.layer("cityMid+", { a: homes });
        b.layer("cityLow", { tint: cool(0.75) });
        b.layer("cityLow+", { a: homes });

        const lit = arc * LAMPS;
        const third = (i: number) => clamp01((lit - i * 4) / 4) * (0.94 + 0.06 * Math.sin(t * 0.9 + i));
        const paused = timer.state === "paused";
        const sign = paused ? 0.28 : 0.7 + 0.3 * neonFlicker(t, 5, 23);
        const g = { dusk: 1 - night, sign, eave0: third(0), eave1: third(1), eave2: third(2), akari: flame(t, 8, 0.2), yu: neonFlicker(t, 31, 17) };
        steam(b, c, { x: 684, y: 82, n: 8, rise: 58, life: 9, a: 0.3, drift: 46, tint: cool(0.5) });
        baked(b, "main", g);

        // the sign
        const cx = SIGN.x + SIGN.mid;
        b.sprite(phaseMark(c), cx - 36, SIGN.y + SIGN.h - 11, { a: 0.55 + 0.45 * sign });
        const tube = 0.5 + 0.5 * sign;
        if (timer.clock) {
          b.sprite("timeGlow", cx - 59, SIGN.y + 27 - 31, { add: true, a: sign });
          b.sprite("leftGlow", SIGN.x + 28 - 26, SIGN.y + 32 - 19, { add: true, a: sign });
          b.sprite("left", SIGN.x + 15, SIGN.y + 25, { a: tube });
        }
        if (!clock(b, c, cx, SIGN.y + 13, { gap: -1, a: tube })) {
          // the name of the house, for those who hide the time
          const nx = Math.round(SIGN.x + 66 - b.meta.frames.name[2] / 2);
          b.sprite("nameGlow", nx, SIGN.y + 5, { add: true, a: sign });
          b.sprite("name", nx, SIGN.y + 5, { a: 0.42 + 0.58 * sign });
        }

        b.sprite(`chime${1 + Math.round(Math.sin(t * 1.3) * (0.5 + 0.5 * Math.sin(t * 0.37)) * mixN(0.8, 1.2, rest))}`, 418, 126);

        // people: one at the books all session, company when it is time to eat
        const eat = Math.floor(t * 1.6);
        steam(b, c, { x: 434, y: 306, n: 5, rise: 26, life: 3.4, a: 0.34, drift: 5 });
        b.sprite(`cook${timer.state !== "idle" || rest ? Math.floor(t * 3.2) % 4 : 0}`, 385, 295);
        for (let i = 0; i < Math.min(8, timer.done); i++) b.sprite("bowlBlue", 476, 320 - i * 3);
        b.sprite(rest > 0.5 ? `eatA${[0, 1, 2, 3, 0, 0, 0][eat % 7]}` : `read${Math.floor(t * 1.4) % 5 ? 0 : 1}`, 350, 157);
        const guests = ramp(0.15, 0.9, rest);
        if (guests > 0.01) {
          b.sprite(`eatB${[0, 0, 1, 2, 3, 0, 0, 0][(eat + 3) % 8]}`, 398, 157, { flipX: true, a: guests });
          STOOLS.forEach((x, i) => b.sprite(`guest${i}_${Math.floor(t * 1.3 + i * 0.7) % 3 ? 0 : 1}`, x - 13, 308, { a: ramp(0.2 + i * 0.2, 0.6 + i * 0.2, rest) }));
        }
        b.sprite("table", 378, 180);
        b.sprite("book", 381, 177, { a: 1 - guests });
        if (guests > 0.01) {
          b.sprite("bowl", 379, 175, { a: guests });
          b.sprite("bowl", 402, 175, { a: guests });
          for (const x of [385, 407]) steam(b, c, { x, y: 174, n: 3, rise: 18, life: 2.6, a: 0.3 * guests, drift: 3, seed: x });
        }
        b.sprite(`cat${[0, 1, 2, 3, 2, 1][Math.floor(t * 3) % 24] ?? 0}`, 366, 75);

        glass(c, { tint: [0.9, 0.84, 0.94], glow: 0.45, shade: 0 });
        baked(b, "near", g);
        for (let i = 0; i < LAMPS; i++) {
          const x = 304 + i * 16.4 + Math.round(Math.sin(t * 0.8 + i * 0.6) * 0.8);
          const on = clamp01(lit - i);
          b.rect(x + 6, 102, 1, 3, 0.1, 0.08, 0.14);
          b.sprite("lampOff", x, 104);
          if (on <= 0) continue;
          b.sprite("lampOn", x, 104, { a: on });
          b.sprite("lampGlow", x + 6 - 22, 112 - 22, { add: true, a: on * 0.42 * flame(t, 60 + i, 0.16) });
        }
        halos(b, g);

        b.layer("wires");
        b.layer("tree", { fx: Fx.Sway, p1: 1.6, p2: -1, tint: cool(0.35) });
        b.layer("tree+", { fx: Fx.Sway, p1: 1.6, p2: -1, add: true, a: 0.55 + 0.45 * arc });
        b.layer("bough", { fx: Fx.Sway, p1: 2.2, p2: 1, tint: cool(0.35) });
        b.layer("bough+", { fx: Fx.Sway, p1: 2.2, p2: 1, add: true, a: 0.3 + 0.5 * arc });
        const wind = mixN(18, 70, rest) + 14 * Math.sin(t * 0.23);
        drift(b, c, { n: Math.round(mixN(16, 70, rest)), colors: [[1, 0.72, 0.86], [1, 0.84, 0.92], [0.94, 0.56, 0.76]], fall: 20, wind, size: 2, seed: 71, flutter: 18 });
      },
      grade: () => ({ vignette: 0.32, flash: [0, 0, 0] }),
    };
  },
};

export default scene;
