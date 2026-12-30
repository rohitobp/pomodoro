import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { TAU, between, clamp01, flame, mixN, motes, rand, steam, wobble } from "@/engine/effects";
import type { LiveScene, SceneCtx, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/seer.json";

/**
 * An old wizard looks into a ball of glass, where the time left floats. Its light grows while you work, the marks of
 * its brass ring wake up one after another and the candles bow to it; on breaks it fills the room with a slow map of stars.
 */
const BALL = { x: 346, y: 274 };
const CANDLES = [[125, 288], [147, 294], [136, 277], [205, 139], [212, 134], [219, 139], [421, 139], [428, 134], [435, 139]] as const;

/** Stars on a great globe around the ball. The ones that pass behind are fainter. */
function stars(b: Batch, { t }: SceneCtx, k: number) {
  if (k < 0.01) return;
  for (let i = 0; i < 90; i++) {
    const up = rand(i, 4) * 1.7 - 0.55, ring = Math.sqrt(Math.max(0.05, 1 - Math.min(1, up * up))), a = rand(i, 5) * TAU + t * 0.035, R = 200 + 120 * rand(i, 6);
    const x = BALL.x - 26 + Math.cos(a) * ring * R * 1.25, y = BALL.y - 34 - up * R * 0.72, near = 0.5 + 0.5 * Math.sin(a), l = k * (0.3 + 0.7 * near) * (0.65 + 0.35 * Math.sin(t * (0.8 + rand(i, 8)) + i));
    if (rand(i, 7) > 0.55) b.sprite("spark", x - 7, y - 7, { add: true, a: l, tint: [0.5, 1.2, 1.3] });
    b.rect(x, y, 1, 1, 0.8, 1, 1, l);
    if (rand(i, 7) > 0.85) { b.rect(x - 1, y, 3, 1, 0.6, 1, 1, l * 0.7); b.rect(x, y - 1, 1, 3, 0.6, 1, 1, l * 0.7); }
  }
}

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 274, y: 142, w: 114, h: 141 },
  look: { x: 320, y: 226 },
  lookTall: { x: 332, y: 256 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[500, 300], [520, 309], [298, 318]]);
    return {
      draw(c) {
        const { t, rest, arc } = c, breath = 0.93 + 0.07 * wobble(t * 0.7, 3), ball = Math.max(arc, rest) * breath, fire = 1 - 0.72 * ball;
        between(b, "room-dim", "room-lit", ball);
        for (const [i, [x, y]] of CANDLES.entries()) {
          const f = flame(t, i + 2, 0.3) * fire, near = i < 3;
          b.sprite("fire", x - 46, y - 52, { add: true, a: f * (near ? 0.42 : 0.2) });
          b.sprite(`flame${Math.floor(t * 7 + i * 1.7) % 4}`, x - 3, y - 11, { a: 0.35 + 0.65 * fire });
        }
        steam(b, c, { x: 137, y: 264, n: 4, rise: 74, life: 8, a: 0.16, drift: 9 });
        stars(b, c, rest);
        b.sprite("halo", BALL.x - 89, BALL.y - 89, { add: true, a: 0.06 + 0.4 * ball });
        between(b, "ring-dim", "ring-lit", ball);
        for (let i = 0; i < 12; i++) {
          const on = clamp01(c.timer.progress * 12 - i), a = (i / 12) * TAU - TAU / 4;
          if (on) b.sprite("spark", Math.floor(BALL.x + Math.cos(a) * 34.6) - 7, Math.floor(BALL.y + Math.sin(a) * 34.6) - 7, { add: true, a: on * (0.8 + 0.2 * Math.sin(t * 1.1 + i)), tint: [0.6, 1.3, 1.3] });
        }
        between(b, "stand-dim", "stand-lit", ball);
        between(b, "orb-dim", "orb-lit", ball);
        // what turns inside the glass
        b.sprite(`swirl${Math.floor(t * 4) % 8}`, BALL.x - 33.5, BALL.y - 33.5, { add: true, a: 0.16 + 0.26 * (1 - ball) + 0.12 * rest });
        // the figures are inside: light around them, and mist that also passes in front
        if (c.timer.clock) b.sprite("timeShade", BALL.x - 30, BALL.y - 15, { a: 0.9 * ball });
        if (clock(b, c, BALL.x, BALL.y - 7)) b.sprite("timeGlow", BALL.x - b.meta.frames.timeGlow[2] / 2, BALL.y - b.meta.frames.timeGlow[3] / 2, { add: true, a: 0.5 * (1 - 0.8 * ball) });
        b.sprite(`swirl${(Math.floor(t * 3) + 3) % 8}`, BALL.x - 33.5, BALL.y - 33.5, { add: true, a: 0.1, flipX: true });
        glass(c, { tint: [mixN(1, 0.8, ball), mixN(0.84, 0.96, ball), mixN(0.76, 1, ball)], glow: 0.3 });
        motes(b, c, { n: Math.round(4 + 20 * ball), color: [0.5, 1, 1], box: [220, 130, 260, 160], rise: 6, a: 0.8, seed: 9, glow: "spark" });
        motes(b, c, { n: 16, color: [mixN(1, 0.6, ball), 0.86, mixN(0.6, 1, ball)], box: [20, 40, 600, 240], rise: 1.5, a: 0.24, seed: 12, speed: 0.5 });
      },
      grade: () => ({ vignette: 0.42 }),
    };
  },
};
export default scene;
