import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, clamp01, flame, halos, mixN, motes, phaseMark, ramp, rand, steam, word } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/tokyo/temple.json";

/**
 * The gate of a temple at night, after the rain. The great paper lantern tells the time and thirty-two
 * small ones light up as the session goes on. On breaks the hall opens and people come to visit.
 */
const L = { x: 296, y: 106, w: 208, h: 182 };
const SMALL = Array.from({ length: 32 }, (_, i) => { const side = i % 2; const k = i >> 1; return [side ? 543 + (k % 4) * 20 : 257 - (k % 4) * 20, 122 + (3 - (k >> 2)) * 33] as const; });
const FEET = 408;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 330, y: 132, w: 140, h: 104 },
  look: { x: 400, y: 252 },
  lookTall: { x: 400, y: 262 },
  create(b: Batch): LiveScene {
    // on the stone post beside the way
    const glass = hourglass(b, "large", [[312, 340]]);
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.layer("sky");
        b.layer("stars", { add: true, fx: Fx.Twinkle, p1: 1.3 });
        b.sprite("moonGlow", 652 - 64, 152 - 64, { add: true });
        b.sprite("moon", 652 - 19, 152 - 19);
        b.loop("clouds", 170, t * 2.2 + 200, { a: 0.8 });
        b.layer("mast");
        b.layer("mast+", { a: 0.7 + 0.3 * Math.sin(t * 0.8) });
        b.layer("city");
        b.layer("city+", { a: 0.8 });
        b.layer("pagoda");
        b.layer("pagodaLit", { a: 0.35 + 0.65 * Math.max(arc, rest) });
        b.layer("trees");

        const great = (timer.state === "paused" ? 0.55 : 0.94) + 0.06 * Math.sin(t * 1.1) * Math.sin(t * 0.37);
        const lit = arc * SMALL.length;
        const row = (r: number) => clamp01((lit - (3 - r) * 8) / 8);
        const g = { great, hall: mixN(0.55, 1.15, rest), way: 0.85 + 0.15 * flame(t, 5, 0.3), row0: row(0), row1: row(1), row2: row(2), row3: row(3) };
        baked(b, "main", g, { wet: { p1: 1.1, p2: 356, a: 0.7 } });
        halos(b, g);

        SMALL.forEach(([x, y], i) => {
          const on = clamp01(lit - i);
          b.sprite(`off${i % 16}`, x - 9, y, { a: 1 - on });
          if (!on) return;
          b.sprite(`on${i % 16}`, x - 9, y, { a: on });
          b.sprite("lampGlow", x - 20, y - 6, { add: true, a: on * (0.4 + 0.12 * Math.sin(t * 1.4 + i * 1.7)) });
        });

        steam(b, c, { x: 400, y: 340, n: 9, rise: 60 + 40 * rest, life: 8, a: 0.2 + 0.18 * rest, drift: 34, tint: [1, 0.86, 0.86] });

        // the lantern was baked with its light; one character is written on the paper
        const a = timer.state === "paused" ? 0.8 : 1;
        const mid = L.x + L.w / 2;
        if (clock(b, c, mid, L.y + 73, { gap: 1, a })) word(b, c, mid, L.y + 25, { a, prefix: "seal" });
        else word(b, c, mid, L.y + 53, { a });
        b.sprite(phaseMark(c), mid - 60, L.y + 112, { a: 0.85 * a });
        // a stroke of the brush for every session of the day
        const done = Math.min(8, timer.done);
        for (let i = 0; i < done; i++) b.rect(mid - done * 5 + 2 + i * 10, L.y + 132, 6, 3, 0.11, 0.04, 0.06);
        glass(c, { tint: [1, 0.86, 0.88], glow: 0.4 });

        // visitors: one now and then while you work, a small crowd on breaks
        for (let i = 0; i < 6; i++) {
          const busy = i === 0 ? 1 : ramp(0.1 + i * 0.12, 0.4 + i * 0.12, rest);
          if (busy < 0.02) continue;
          const speed = 17 + rand(i, 4) * 9;
          const span = 1000 + rand(i, 7) * 500;
          const go = (t * speed + rand(i, 5) * span + i * 170) % span;
          const left = i % 2 === 1;
          const x = left ? 860 - go : go - 60;
          const y = FEET + (i % 3) * 7;
          const f = Math.floor(go / 2.7) % 8;
          b.sprite(`walker${i % 4}_${f}`, x - 32, y - 2, { flipX: left, flipY: true, a: 0.26 * busy, fx: Fx.Ripple, p1: 1.4, p2: y });
          b.sprite(`walker${i % 4}_${f}`, x - 32, y - 75, { flipX: left, a: busy });
        }
        const tail = Math.floor(t * 4) % 24;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 168, 353);
        b.sprite(`girl${Math.floor(t * 0.8) % 2}`, GIRL.x, GIRL.y);
        motes(b, c, { n: Math.round(mixN(10, 34, rest)), color: [1, 0.72, 0.36], box: [170, 150, 460, 260], seed: 9, rise: 9, a: 0.8, speed: 0.7 });
      },
      grade() {
        return { vignette: 0.36 };
      },
    };
  },
};
const GIRL = { x: 470, y: 322 };

export default scene;
