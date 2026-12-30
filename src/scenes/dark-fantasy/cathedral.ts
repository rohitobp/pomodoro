import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { between, clamp01, flame, flock, mixN, motes, rand, ramp, wobble } from "@/engine/effects";
import { Fx, type LiveScene, type SceneCtx, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/dark-fantasy/cathedral.json";

/**
 * A cathedral over an abyss. Its rose window lights up petal by petal while you work, under the time left, and people
 * with lamps climb to the door. On breaks the whole window shines and the crows leave the towers.
 */
const X = 352, FOOT = 278;
/** Heights of the hooded people in the atlas, hood0 to hood5. */
const SIZES = [40, 28, 19, 13, 9, 6];

/** A row of people in hoods, always on the way up. `many` of the nine are there; the rest fade in later. */
function climb(b: Batch, { t }: SceneCtx, many: number) {
  const n = 9, lap = 200, first = Math.floor((1 - ((t / lap) % 1)) * n);
  // whoever is further up is drawn first
  for (let m = 0; m < n; m++) {
    const i = (first - 1 - m + n * 2) % n, u = (t / lap + i / n) % 1, a = ramp(0, 0.05, u) * ramp(1, 0.93, u) * clamp01(many - ((i * 4) % n));
    if (a < 0.01) continue;
    const y = FOOT + 1 + 118 * (1 - u) ** 2, h = (y - FOOT + 14) * 0.38;
    let f = 0;
    while (f < 5 && Math.abs(SIZES[f + 1] - h) < Math.abs(SIZES[f] - h)) f++;
    const z = SIZES[f], w = Math.ceil(z * 0.72), half = 13 + (y - FOOT) * 0.92, x = X + ((i % 3) - 0.75 + 0.3 * rand(i, 3)) * half * 0.42, up = Math.floor(t * 2.4 + i * 0.6) % 2 && z > 8 ? 1 : 0;
    b.sprite(`hood${f}`, x - w / 2, y - z - up, { a });
    const lx = x - w / 2 + w * 0.88, ly = y - z * 0.88 - up, g = a * flame(t, i, 0.3);
    b.sprite(z > 15 ? "lamp" : "little", lx - (z > 15 ? 27 : 10), ly - (z > 15 ? 27 : 10), { add: true, a: g * 0.8 });
    b.rect(lx, ly, z > 24 ? 2 : 1, z > 24 ? 3 : z > 12 ? 2 : 1, 1, 0.86, 0.5, a);
  }
}

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 229, y: 100, w: 146, h: 134 },
  look: { x: 320, y: 217 },
  lookTall: { x: 302, y: 252 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "small", [[160, 269], [302, 338]]);
    return {
      draw(c) {
        const { t, rest, arc } = c, k = Math.max(arc, rest), breath = 0.94 + 0.06 * wobble(t * 0.9, 4);
        b.layer("sky");
        b.layer("stars", { fx: Fx.Twinkle, p1: 1.4 });
        b.layer("halo", { add: true, a: 0.5 });
        b.layer("moon");
        b.loop("clouds", 74, t * 2.2, { a: 0.8 });
        b.layer("far");
        b.loop("mist", 226, t * 2.4, { a: 0.5 });
        flock(b, c, { name: "crow", n: 5, y: 130, every: 34, speed: 13, from: 20, to: 640, seed: 3 });
        if (rest > 0.02) flock(b, c, { name: "crow", n: 14, y: 112, high: 70, every: 1, speed: 17, a: rest, from: 120, to: 640, seed: 9 });
        b.layer("church");
        b.layer("glass", { a: k * breath });
        // the time shines in the long window over the rose, brighter as the church fills with light
        b.layer("pane", { a: (0.55 + 0.45 * k) * breath });
        const warm = 0.86 + 0.14 * k * breath;
        if (!clock(b, c, X, 147, { tint: [warm, warm, warm] })) b.layer("pane", { add: true, a: 0.8 });
        b.sprite("timeGlow", X - b.meta.frames.timeGlow[2] / 2, 153 - b.meta.frames.timeGlow[3] / 2, { add: true, a: 0.3 + 0.5 * k * breath });
        b.layer("door", { a: 0.3 + 0.7 * k * breath });
        // the petals, one after another from the top, and the heart at the end
        const on = k * 13;
        for (let i = 0; i < 13; i++) b.layer(`petal${i}`, { a: clamp01(on - i) * (0.92 + 0.08 * Math.sin(t * 0.8 + i * 1.3)) });
        b.sprite("rose", X - 77, 186 - 77, { add: true, a: 0.42 * k * breath });
        b.sprite("rose", X - 77, 262 - 77, { add: true, a: 0.3 * k * breath });
        b.loop("mist", 282, -t * 3 + 170, { a: 0.6 });
        between(b, "bridge-dark", "bridge-lit", k * breath);
        climb(b, c, mixN(4, 9, k));
        b.loop("mist2", 318, t * 5, { a: 0.34 });
        motes(b, c, { n: Math.round(3 + 22 * k), color: [1, 0.7, 0.34], box: [230, 110, 260, 210], rise: mixN(4, 9, rest), a: 0.9, seed: 6 });
        b.layer("knight");
        glass(c, { tint: [0.74, 0.8, 1], glow: 0.5 });
        b.sprite("lamp", 279 - 27, 296 - 27, { add: true, a: 0.75 * flame(t, 5, 0.3) });
      },
      grade: () => ({ vignette: 0.36 }),
    };
  },
};
export default scene;
