import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, clamp01, halos, mixN, neonFlicker, passing, phaseMark, ramp, rand, wobble, word } from "@/engine/effects";
import type { LiveScene, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/tokyo/classroom.json";

/**
 * A classroom over the city after dark. Dusk turns to night and the windows of the city come on while
 * you work; the big screen across the street has the time. On a break a whole tower dances with its lights.
 */
const H = 520;
const SCREEN = { x: 222, y: 150, w: 172, h: 84 };
const SHOW = { x: 470, y: 158, cols: 9, rows: 17, dx: 7, dy: 8 };
const PHASE = { focus: [1, 0.42, 0.44], short: [0.24, 0.9, 0.86], long: [0.56, 0.46, 1] } as const;
const BARS = [[1, 0.35, 0.62], [1, 0.66, 0.3], [1, 0.9, 0.4], [0.4, 0.95, 0.7], [0.35, 0.8, 1], [0.66, 0.5, 1]] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: SCREEN.x, y: SCREEN.y, w: SCREEN.w, h: SCREEN.h },
  look: { x: 428, y: 268 },
  lookTall: { x: 350, y: 270 },
  create(b: Batch): LiveScene {
    // on the sill under the screen, beside the cat; else on a desk
    const glass = hourglass(b, "large", [[351, 304], [338, 357]]);
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        const night = ramp(0, 0.7, arc);
        const tone = PHASE[timer.phase];
        b.layer("dusk");
        b.layer("night", { a: night });
        b.sprite("moonGlow", 632 - 46, 150 - 46, { add: true, a: night });
        b.sprite("moon", 632 - 12, 150 - 12, { a: 0.35 + 0.65 * night });
        b.loop("clouds", 142, t * 1.6, { a: 0.75 - 0.35 * night });
        b.layer("city");
        for (let i = 0; i < 4; i++) b.layer(`lit${i}`, { a: ramp(i * 0.2 - 0.12, i * 0.2 + 0.12, arc) * (0.94 + 0.06 * wobble(t * 2, i)) });
        b.layer("signs", { a: 0.9 + 0.1 * neonFlicker(t, 5, 13) });
        // a red lamp blinks on the towers
        if (t % 2.2 < 1.1) for (const [x, y] of [[154, 158], [648, 174], [774, 150], [587, 134]] as const) b.rect(x, y - 1, 2, 2, 1, 0.3, 0.26);
        const tr = passing(t, { every: 23, speed: 90, from: -230, to: 820, seed: 12, delay: 4 });
        if (tr) b.sprite("train", tr.x, 300);
        const plane = passing(t, { every: 41, speed: 17, from: 820, to: -20, seed: 15, delay: 20 });
        if (plane && t % 1.4 < 0.8) b.rect(plane.x, 124 + (plane.slot % 4) * 5, 2, 1, 1, 0.6, 0.5);

        // break: the tower turns into an equaliser
        if (rest > 0.02) for (let i = 0; i < SHOW.cols; i++) {
          const level = Math.round(SHOW.rows * (0.18 + 0.75 * wobble(t * 2.6 + i * 0.35, 30 + i) * (0.7 + 0.3 * Math.sin(t * 5.2 + i))));
          for (let j = 0; j < SHOW.rows; j++) {
            const on = SHOW.rows - j <= level;
            const k = on ? 1 : 0.12;
            const q = BARS[Math.floor((j / SHOW.rows) * BARS.length)];
            b.rect(SHOW.x + i * SHOW.dx, SHOW.y + j * SHOW.dy, 5, 5, q[0] * k, q[1] * k, q[2] * k, rest);
          }
        }

        // the screen
        const live = timer.state === "paused" ? 0.72 : 1;
        b.sprite(phaseMark(c), SCREEN.x, SCREEN.y, { a: live });
        const mid = SCREEN.x + SCREEN.w / 2;
        if (clock(b, c, mid, SCREEN.y + 19, { gap: 0 })) word(b, c, mid, SCREEN.y + 4, { prefix: "cap" });
        else word(b, c, mid, SCREEN.y + 18);
        // a tomato runs along the line to the end of the session
        const len = SCREEN.w - 20;
        const run = Math.round(len * clamp01(timer.progress));
        for (let i = 0; i <= 10; i++) b.rect(SCREEN.x + 10 + Math.round((len * i) / 10), SCREEN.y + 56, 1, 3, 1, 1, 1, 0.5);
        b.rect(SCREEN.x + 10, SCREEN.y + 57, len, 1, 1, 1, 1, 0.42);
        b.rect(SCREEN.x + 10, SCREEN.y + 56, run, 3, 1, 1, 1, 0.95);
        b.sprite("runner", SCREEN.x + 10 + run - 7, SCREEN.y + 51 - (timer.state === "running" && t % 1 < 0.5 ? 1 : 0));
        // the picture is renewed from top to bottom
        b.rect(SCREEN.x, SCREEN.y + Math.floor((t * 20) % 260), SCREEN.w, (t * 20) % 260 < SCREEN.h - 3 ? 3 : 0, 0.12, 0.12, 0.12, 1, true);
        b.sprite("bloom", SCREEN.x + SCREEN.w / 2 - 120, SCREEN.y + SCREEN.h / 2 - 120, { add: true, a: 0.6 * live, tint: tone });
        b.layer("glass", { add: true });

        const lights = { screen: (0.9 + 0.1 * wobble(t * 6, 3)) * live, neon: neonFlicker(t, 7, 11), desk: 1, tank: 0.92 + 0.08 * Math.sin(t * 1.3) };
        const tint = { screen: tone };
        baked(b, "main", lights, { tint, wet: { p1: 0, p2: H } });

        // fish
        for (let i = 0; i < 5; i++) {
          const w = 0.32 + rand(i, 4) * 0.25;
          const u = t * w + i * 1.7;
          const x = 722 + Math.sin(u) * 34;
          b.sprite(`fish${i % 3}_${Math.floor(t * 5 + i) % 2}`, x - 6, 254 + (i * 7) % 26 + Math.sin(t * 0.9 + i * 2) * 2.4, { flipX: Math.cos(u) > 0 });
        }
        for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; b.rect(750 + Math.sin(t * 3 + i) * 1.4, 290 - k * 42, 1, 1, 0.8, 0.96, 1, 0.8); }

        const tail = Math.floor(t * 4) % 28;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 364, 258);

        const pose = rest > 0.5 ? "rest" : timer.state === "idle" || rand(Math.floor(t / 9), 6) > 0.74 ? "up" : "write";
        const f = pose === "write" ? Math.floor(t * (rand(Math.floor(t * 0.7), 8) > 0.35 ? 5 : 1)) % 2 : Math.floor(t * 0.8) % 4;
        b.sprite(`${pose}${f}`, BOY.x, BOY.y);
        baked(b, "chair", lights, { tint });
        glass(c, { tint: [0.84, 0.76, 0.92], glow: 0.4 });
        // the desks nearer to us
        baked(b, "near", lights, { tint });
        halos(b, lights, { tint, a: 0.8 });

        // a paper star on the sill for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = 226 + i * 15;
          const q = BARS[i % BARS.length];
          const g = mixN(0.8, 1, wobble(t, i));
          b.rect(x - 1, 297, 5, 2, q[0] * g, q[1] * g, q[2] * g);
          b.rect(x + 1, 295, 1, 6, q[0] * g, q[1] * g, q[2] * g);
          b.rect(x, 296, 3, 4, q[0], q[1], q[2]);
        }
      },
      grade() {
        return { vignette: 0.42 };
      },
    };
  },
};
/** Top-left of the pictures of the boy at his desk. */
const BOY = { x: 451, y: 247 };

export default scene;
