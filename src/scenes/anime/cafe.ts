import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, clamp01, drift, halos, mixN, motes, passing, phaseMark, rand, steam } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/cafe.json";

/**
 * An old corner cafe in the morning. The time is set in amber glass in the arch over the big window; the pieces
 * around it light up one after another as the session goes on. Wisteria comes into bloom while you work and a
 * tram goes by now and then. On a break the gramophone plays and the petals fall.
 */
const H = 520;
const NOTES = [[1, 0.8, 0.4], [1, 0.6, 0.66], [0.6, 0.9, 0.7], [0.7, 0.8, 1]] as const;
/** Pieces of coloured glass around the arch, as art/scenes/anime-cafe.ts cuts them. */
const RIM = 22;
const BUNCHES = [286, 318, 492, 516, 252, 542, 116, 226, 572, 676] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 330, y: 102, w: 140, h: 68 },
  look: { x: 400, y: 252 },
  lookTall: { x: 420, y: 256 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "large", [[490, 321]]);
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.layer("town");
        const tram = passing(t, { every: 26, speed: 74, from: -130, to: 760, seed: 17, delay: 6 });
        if (tram) b.sprite("tram", tram.x, 236);
        const back = passing(t, { every: 37, speed: 66, from: 760, to: -200, seed: 27, delay: 25 });
        if (back && !tram) b.sprite("tram", back.x, 236, { flipX: true });

        for (const [k, every, dir] of [[0, 31, 1], [1, 43, -1]] as const) {
          const w = passing(t, { every, speed: 15, from: dir > 0 ? 60 : 720, to: dir > 0 ? 720 : 60, seed: 51 + k, chance: 0.9, delay: k ? 3 : -16 });
          if (w) b.sprite(`walker${k}_${Math.floor(t * 7) % 8}`, w.x - 32, 238, { flipX: dir < 0 });
        }

        const cloud = 0.92 + 0.08 * Math.sin(t * 0.19) * Math.sin(t * 0.13 + 1);
        const lights = { sun: cloud };
        baked(b, "main", lights, { wet: { p1: 0, p2: H } });

        // the sun reaches one more piece of the rim every twenty-second part of the session
        const reach = clamp01(arc) * RIM;
        for (let i = 0; i < RIM; i++) {
          const on = clamp01(reach - i);
          if (on > 0) b.layer(`rim${i}`, { add: true, a: on * (0.82 + 0.18 * Math.sin(t * 0.7 + i * 0.9)) * cloud });
        }
        if (timer.clock) b.sprite("shine", 325, 106, { add: true, a: 0.9 * cloud });
        if (clock(b, c, 400, 123, { gap: -1 })) {
          b.sprite("mini", 377, 92);
          b.sprite(phaseMark(c), 340, 156);
        } else b.sprite("cup", 352, 104);
        glass(c, { shade: 0.35 });

        // she reads; the cat watches the street from the sill
        const tail = Math.floor(t * 4) % 24;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 300, 279);
        const pose = rest > 0.5 ? `sip${Math.floor(t * 0.8) % 2}` : `read${t % 5.1 < 0.15 ? 3 : t % 14 < 0.4 ? 2 : Math.floor(t * 0.8) % 2}`;
        b.sprite(pose, HER.x, HER.y);
        steam(b, c, { x: 353, y: 306, n: 3, rise: 26, life: 4, a: 0.3, seed: 62 });

        b.sprite("beam", 110, 172, { add: true, a: (0.8 + 0.2 * Math.sin(t * 0.3)) * cloud });
        motes(b, c, { n: 24, color: [1, 0.95, 0.78], box: [180, 180, 440, 230], seed: 5, a: 0.7, speed: 0.45 });
        halos(b, lights);

        // a bunch of wisteria opens with every tenth of the session
        b.sprite("vineL", 90, 60, { fx: Fx.Sway, p1: 1.6, p2: -1 });
        b.sprite("vineR", 556, 58, { fx: Fx.Sway, p1: 1.6, p2: -1, p3: 2 });
        BUNCHES.forEach((x, i) => {
          const open = Math.min(3, Math.floor(clamp01(arc * 1.15 - i * 0.055) * 5.9));
          b.sprite(`wist${open}_${i % 2}`, x - 17, 66 + (i % 3) * 4 + (Math.abs(x - 400) > 170 ? 26 : 0), { fx: Fx.Sway, p1: 2.2, p2: -1, p3: i });
        });

        // a biscuit on her plate for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = 396 + (i % 4) * 7;
          const y = 319 - (i >> 2) * 4;
          b.rect(x, y, 6, 3, 0.86, 0.6, 0.32);
          b.rect(x, y, 6, 1, 1, 0.8, 0.5);
          b.rect(x + 1 + (i % 3), y + 1, 1, 1, 0.4, 0.22, 0.14);
        }
        if (rest > 0.05) for (let i = 0; i < 6; i++) {
          const k = (t * 0.22 + i / 6) % 1;
          b.sprite("note", 92 + k * 150 + Math.sin(k * 7 + i) * 10, 232 - k * 80 + rand(i, 3) * 14, { a: rest * Math.sin(k * Math.PI), tint: NOTES[i % 4] });
        }
        drift(b, c, { n: Math.round(mixN(4, 26, rest)), colors: [[0.75, 0.62, 0.98], [0.9, 0.82, 1], [0.6, 0.46, 0.9]], fall: 16, wind: 60, size: 2, seed: 35, flutter: 14, a: 0.95 });
      },
      grade() {
        return { vignette: 0.26, saturation: 1.05 };
      },
    };
  },
};
/** Top-left of the pictures of the reader. */
const HER = { x: 372, y: 212 };

export default scene;
