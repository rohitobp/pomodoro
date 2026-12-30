import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, clamp01, drift, mixN, motes, passing, phaseMark, ramp, rand, word } from "@/engine/effects";
import type { LiveScene, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/classroom.json";

/**
 * After the last lesson. Somebody has written the time on the blackboard with great care: in yellow while
 * there is work, in blue and pink on breaks. The line under it grows with the session, chalk drawings appear
 * one by one and the sun goes down. On a break she stretches and a paper plane sails across the room.
 */
const BOARD = 500;
/** Each kind of session has a chalk of its own. */
const CHALK = { phaseFocus: "d", phaseShort: "e", phaseLong: "f" } as const;
const H = 520;
const DOODLE_AT = [[592, 186], [628, 190], [664, 184], [590, 220], [628, 224], [662, 220], [604, 250], [640, 250]] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 414, y: 178, w: 170, h: 82 },
  look: { x: 424, y: 262 },
  lookTall: { x: 442, y: 270 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "large", [[519, 324]]);
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        // white afternoon light turns to gold
        const gold = ramp(0.25, 1, arc);
        const cloud = 0.93 + 0.07 * Math.sin(t * 0.23) * Math.sin(t * 0.11 + 2);
        b.layer("viewDay");
        b.layer("viewGold", { a: gold });
        const sun = { day: (1 - gold) * cloud, gold: gold * cloud };
        baked(b, "main", sun, { wet: { p1: 0, p2: H } });

        // blackboard
        b.sprite("duty", 388, 186, { a: 0.8 });
        const now = phaseMark(c);
        const ticking = clock(b, c, BOARD, 205, { prefix: CHALK[now as keyof typeof CHALK], gap: -2 });
        word(b, c, BOARD, ticking ? 178 : 184, { a: 0.96 });
        word(b, c, ticking ? 434 : BOARD + 2, ticking ? 201 : 208, { prefix: "chum" });
        b.sprite(now, BOARD - 62, 243, { a: 0.95 });
        if (ticking) {
          b.sprite("lineOff", BOARD - 44, 236);
          b.part(now.replace("phase", "line"), BOARD - 44, 236, 0, 0, Math.round(88 * clamp01(arc)), 6);
        }
        const full = clamp01(arc) * DOODLE_AT.length;
        DOODLE_AT.forEach(([x, y], i) => b.sprite(`doodle${i}`, x, y, { a: 0.92 * clamp01((full - i) * 3) }));
        for (let i = 0; i < Math.min(10, timer.done); i++) b.sprite(`tally${i % 5}`, 562 + Math.floor(i / 5) * 18, 238, { a: 0.9 });

        // the cat on the teacher's desk
        const tail = Math.floor(t * 4) % 30;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 692, 238);

        // she writes, looks out of the window now and then, and stretches on a break
        const turn = Math.floor(t / 11);
        const away = rand(turn, 3) > 0.66 || timer.state === "idle";
        const pose = rest > 0.5 ? (t % 9 < 3.2 ? "stretch" : "dream") : away ? "dream" : "write";
        const beat = pose === "write" ? Math.floor(t * (rand(Math.floor(t * 0.7), 8) > 0.35 ? 5 : 1)) % 2 : Math.floor(t * 0.9) % 4;
        b.sprite(`${pose}${beat}`, GIRL.x, GIRL.y);
        baked(b, "chair", sun);
        glass(c, { tint: [1, mixN(0.98, 0.86, gold), mixN(0.94, 0.72, gold)], shade: 0.4 });

        b.sprite("beam", 60, 96, { add: true, a: (0.75 + 0.2 * Math.sin(t * 0.4)) * cloud, tint: [1, mixN(1, 0.72, gold), mixN(1, 0.4, gold)] });
        motes(b, c, { n: 26, color: [1, mixN(0.96, 0.8, gold), mixN(0.8, 0.45, gold)], box: [120, 130, 420, 260], seed: 21, a: 0.7, speed: 0.5 });

        // paper planes, only on breaks
        if (rest > 0.4) {
          const p = passing(t, { every: 7, speed: 150, from: 60, to: 860, seed: 70, delay: 1 });
          if (p) b.sprite(`plane${Math.floor(p.local * 5) % 4}`, p.x, 276 + Math.sin(p.local * 1.5) * 12 + p.local * 3 + (p.slot % 3) * 8, { a: rest });
        }
        const shade: [number, number, number] = [1, mixN(1, 0.86, gold), mixN(1, 0.7, gold)];
        b.sprite(`curtain${Math.floor(t * 5) % 8}`, 92, 92, { tint: shade });
        b.sprite(`curtain${Math.floor(t * 5 + 3) % 8}`, -20, 60, { tint: shade });
        drift(b, c, { n: Math.round(mixN(9, 20, rest)), colors: [[1, 0.78, 0.87], [1, 0.88, 0.93], [0.98, 0.66, 0.78]], fall: 20, wind: 150, size: 2, seed: 33, flutter: 16, a: 0.95 });
      },
      grade({ arc }) {
        const g = ramp(0.25, 1, arc);
        return { vignette: 0.26, saturation: 1.06, tint: [1, mixN(1, 0.96, g), mixN(1, 0.9, g)] };
      },
    };
  },
};
/** Top-left of the pictures of the girl; her seat is where art/scenes/anime-classroom.ts puts it. */
const GIRL = { x: 316, y: 230 };

export default scene;
