import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { TAU, between, flame, mixN, motes, rand, steam, wobble } from "@/engine/effects";
import type { LiveScene, SceneCtx, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/seer.json";

/**
 * An old wizard looks into a ball of glass. Its light grows while you work and the candles bow to it; on
 * breaks it fills the room with a slow map of stars.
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
  keep: { x: 250, y: 118, w: 145, h: 134 },
  look: { x: 320, y: 233 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[494, 323], [298, 318]]);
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
        between(b, "stand-dim", "stand-lit", ball);
        between(b, "orb-dim", "orb-lit", ball);
        // what turns inside the glass
        b.sprite(`swirl${Math.floor(t * 4) % 8}`, BALL.x - 33.5, BALL.y - 33.5, { add: true, a: 0.16 + 0.26 * (1 - ball) + 0.12 * rest });
        clock(b, c, BALL.x, BALL.y - 7);
        glass(c, { tint: [mixN(1, 0.8, ball), mixN(0.84, 0.96, ball), mixN(0.76, 1, ball)], glow: 0.3 });
        motes(b, c, { n: Math.round(4 + 20 * ball), color: [0.5, 1, 1], box: [220, 130, 260, 160], rise: 6, a: 0.8, seed: 9, glow: "spark" });
        motes(b, c, { n: 16, color: [mixN(1, 0.6, ball), 0.86, mixN(0.6, 1, ball)], box: [20, 40, 600, 240], rise: 1.5, a: 0.24, seed: 12, speed: 0.5 });
      },
      grade: () => ({ vignette: 0.42 }),
    };
  },
};
export default scene;
