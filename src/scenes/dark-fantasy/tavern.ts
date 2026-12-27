import type { Batch } from "@/engine/batch";
import { baked, clock, flame, halos, mixN, motes, phaseMark, rand, ramp, steam } from "@/engine/effects";
import type { LiveScene, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/tavern.json";

/**
 * A tavern on a winter night. The time glows in the sign over the hall. While you work the guests eat
 * quietly; on breaks the bard plays and everyone raises a mug.
 */
const SIGN = { x: 288, y: 92, w: 224 };
const NOTES = [[1, 0.8, 0.4], [1, 0.6, 0.5], [0.8, 0.9, 0.6], [0.8, 0.7, 1]] as const;
const FIRE = { x: 131, y: 353 };

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 330, y: 100, w: 140, h: 54 },
  look: { x: 400, y: 262 },
  lookTall: { x: 400, y: 268 },
  create(b: Batch): LiveScene {
    const pose = (t: number, i: number, rest: number) => {
      const k = (t / 6 + i * 0.31) % 1;
      if (rest > 0.5) return k < 0.3 ? 2 : k < 0.8 ? 3 : Math.floor(t * 2 + i) % 2;
      return k < 0.12 && rand(Math.floor(t / 6 + i * 0.31), 50 + i) > 0.5 ? 2 : Math.floor(t * 0.8 + i * 0.6) % 2;
    };
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.layer("night", 0.8);
        for (let i = 0; i < 26; i++) {
          const v = 9 + rand(i, 3) * 12;
          b.rect(476 + ((rand(i, 4) * 76 + Math.sin(t * 0.7 + i) * 5 + 76) % 76), 182 + ((t * v + rand(i, 5) * 84) % 84), 1, 1, 0.9, 0.95, 1, 0.9, false, 0.8);
        }
        const blaze = flame(t, 3, 0.4) * mixN(mixN(1, 0.8, arc), 1.1, rest);
        const g = { fire: blaze, candle: flame(t, 9, 0.18), sign: (timer.state === "paused" ? 0.45 : 1) * flame(t, 14, 0.2) };
        // the flames are inside the hearth, so they are drawn right after the wall
        baked(b, "main", g);
        const f = Math.floor(t * 11) % 12;
        b.sprite("fireGlow", FIRE.x - 120, FIRE.y - 160, { add: true, a: blaze * 0.6 });
        b.sprite(`fire${f}`, FIRE.x - 46, FIRE.y - 74);
        motes(b, c, { n: 12, color: [1, 0.6, 0.24], box: [FIRE.x - 40, FIRE.y - 92, 80, 90], rise: 26, seed: 71, speed: 1.4 });

        b.sprite(`keeper${Math.floor(t * 2.2) % 4}`, 626, 214);
        baked(b, "bar", g);
        // a mug on the bar for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) b.sprite("mug", 690 + (i % 4) * 14 - (i >> 2) * 6, 278 - (i >> 2) * 4 + 0);

        const tail = Math.floor(t * 4) % 24;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 150, 366);

        // behind the table: an elf, the bard and a hooded stranger
        b.sprite(`elf${pose(t, 2, rest)}`, 268, 252);
        b.sprite(`hood${pose(t, 3, rest)}`, 440, 256, { flipX: true });
        b.sprite(`bard${rest > 0.4 ? Math.floor(t * 5) % 4 : [0, 1, 0, 2][Math.floor(t * 1.7) % 4]}`, 356, 250);
        b.sprite(`dwarf${pose(t, 1, rest)}`, DWARF.x, DWARF.y, { flipX: true });
        b.sprite(`knight${pose(t, 0, rest)}`, KNIGHT.x, KNIGHT.y);
        baked(b, "table", g);
        steam(b, c, { x: 400, y: 320, n: 5, rise: 36, life: 5, a: 0.24, seed: 62 });

        const live = timer.state === "paused" ? 0.55 : 1;
        const heat = (0.86 + 0.14 * flame(t, 22, 0.7)) * live;
        const cx = SIGN.x + SIGN.w / 2;
        clock(b, c, cx, 98, { gap: -3, a: 0.5 + 0.5 * live });
        clock(b, c, cx, 98, { prefix: "g", gap: -3, add: true, a: heat });
        b.sprite(phaseMark(c), cx - 50, 156);
        // the lower edge of the sign burns along with the session
        const len = (SIGN.w - 72) * timer.progress;
        b.rect(SIGN.x + 36, 173, SIGN.w - 72, 2, 0.16, 0.07, 0.05, 0.9);
        if (len > 1) {
          b.rect(SIGN.x + 36, 173, len, 2, 1, 0.5, 0.14, heat);
          b.sprite("warm", SIGN.x + 36 + len - 34, 174 - 34, { add: true, a: heat * 0.6 });
          b.rect(SIGN.x + 35 + len, 172, 3, 4, 1, 0.92, 0.6, heat);
        }
        halos(b, g);

        const song = ramp(0.2, 0.8, rest);
        if (song > 0.02) for (let i = 0; i < 8; i++) {
          const k = (t * 0.24 + i / 8) % 1;
          b.sprite("note", 410 + Math.sin(k * 6 + i) * 26, 262 - k * 74 + rand(i, 3) * 14, { a: song * Math.sin(k * Math.PI), tint: NOTES[i % 4] });
        }
        motes(b, c, { n: 20, color: [1, 0.76, 0.44], box: [120, 120, 560, 280], seed: 15, a: 0.5, speed: 0.4 });
      },
      grade() {
        return { vignette: 0.42 };
      },
    };
  },
};
const KNIGHT = { x: 200, y: 266 };
const DWARF = { x: 488, y: 266 };

export default scene;
