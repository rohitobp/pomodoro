import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { drift, fireworks, mixN, neonFlicker, passing, phaseMark, ramp } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/sunset-rooftop.json";

/** A girl and a cat watch the sun go down over the city. It sets as the session goes on; breaks bring fireworks. */
const GIRL = { x: 328, y: 350 };
const CAT = { x: 436, y: 363 };
/** Sign on the roof of the department store and the space between its bulbs; the same as in art/scenes/anime-rooftop.ts. */
const BOARD = { x: 307, y: 241, w: 106, h: 56 };
const PITCH = 5;
/** Its bulbs, from the upper left corner and with the hands of a clock. */
const BULBS: [number, number][] = [];
for (let x = 2; x < BOARD.w - 4; x += PITCH) BULBS.push([x, 2]);
for (let y = 2; y < BOARD.h - 4; y += PITCH) BULBS.push([BOARD.w - 4, y]);
for (let x = BOARD.w - 4; x > 2; x -= PITCH) BULBS.push([x, BOARD.h - 4]);
for (let y = BOARD.h - 4; y > 2; y -= PITCH) BULBS.push([2, y]);

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 306, y: 240, w: 186, h: 134 },
  look: { x: 412, y: 290 },
  lookTall: { x: 408, y: 320 },
  create(b: Batch): LiveScene {
    // on a crate on the railing, next to the cat
    const glass = hourglass(b, "large", [[496, 392]]);
    return {
      draw(c) {
        const { t, timer, rest, arc: p } = c;
        /** 0 = golden hour, 1 = night has fallen */
        const dusk = mixN(ramp(0.25, 1, p) * 0.82, 1, rest);
        const sun = 1 - dusk;
        // everything between us and the sky loses its warmth as the light goes
        const cool = (k = 1): [number, number, number] => [mixN(1, 0.42, dusk * k), mixN(1, 0.4, dusk * k), mixN(1, 0.78, dusk * k)];

        b.layer("sky");
        b.layer("dusk", { a: dusk });
        b.layer("stars", { add: true, a: ramp(0.45, 1, dusk), fx: Fx.Twinkle, p1: 1.3 });
        // it reaches the rooftops half way and is behind them at the end
        const sy = 262 + Math.max(Math.pow(p, 1.6), rest) * 132;
        b.sprite("sunGlow", 478 - 190, sy - 190, { add: true, a: mixN(1, 0.35, dusk) });
        b.sprite("sun", 478 - 48, sy - 48, { tint: [1, mixN(1, 0.72, dusk), mixN(1, 0.62, dusk)] });
        b.layer("heapL", { tint: cool(0.9) });
        b.layer("heapR", { tint: cool(0.9) });
        b.loop("streak1", 262, t * 1.1, { a: 0.9, tint: cool(0.8) });
        if (rest > 0.02) fireworks(b, c, { x: 250, y: 150, w: 330, h: 90, ground: 330, every: 4.6, a: rest, colors: [[1, 0.5, 0.35], [1, 0.82, 0.4], [0.5, 0.85, 1], [1, 0.55, 0.8], [0.7, 1, 0.65]] });

        // one bank of cloud passes in front of the numerals, thin enough to read through
        b.loop("streak2", 184, t * 2.3 + 300, { a: 0.34, tint: cool(0.8) });
        b.loop("streak3", 116, t * 1.7, { a: 0.8, tint: cool(0.8) });

        const flock = passing(t, { every: 41, speed: 21, from: 640, to: 80, seed: 12, chance: 0.8, delay: -20 });
        if (flock) for (let i = 0; i < 6; i++) b.sprite(`bird${Math.floor(t * 5 + i * 0.7) % 2}`, flock.x + i * 13 + (i % 2) * 5, 232 + Math.abs(i - 2) * 5 + Math.sin(t + i) * 2, { tint: cool(0.6) });

        b.layer("tower", { tint: cool(0.85) });
        b.layer("towerLights", { a: ramp(0.3, 0.9, dusk) });
        b.layer("far", { tint: cool(0.85) });
        b.layer("farLights", { a: ramp(0.3, 0.9, dusk) * 0.8 });
        // the sign on the department store, beside the sun; one bulb more for every part of the session that has passed
        b.layer("board", { tint: cool(0.8) });
        const mid = BOARD.x + BOARD.w / 2;
        const lamps = 0.96 + 0.04 * neonFlicker(t, 9, 17);
        if (timer.clock) b.sprite("boardGlow", mid - 70, BOARD.y + 21 - 41, { add: true, a: 0.6 + 0.4 * dusk });
        const on = timer.progress * BULBS.length;
        for (let i = 0; i < Math.ceil(on); i++) b.sprite("boardBulb", BOARD.x + BULBS[i][0] - 2, BOARD.y + BULBS[i][1] - 2, { a: Math.min(1, on - i) });
        if (!clock(b, c, mid, BOARD.y + 8, { a: lamps, gap: 0 })) b.sprite("boardName", mid - b.meta.frames.boardName[2] / 2, BOARD.y + 9, { a: lamps });
        b.sprite(phaseMark(c), BOARD.x + 6, BOARD.y + 37, { a: lamps });
        b.layer("mid", { tint: cool() });
        b.layer("midLights", { a: 0.1 + 0.9 * ramp(0.2, 0.85, dusk) });
        b.layer("haze", { tint: cool() });
        for (const [dir, every, seed] of [[1, 37, 21], [-1, 52, 28]] as const) {
          const tr = passing(t, { every, speed: 74, from: dir > 0 ? -300 : 810, to: dir > 0 ? 810 : -300, seed, chance: 0.9, delay: dir > 0 ? -30 : -8 });
          if (tr) b.sprite("train", tr.x, dir > 0 ? 353 : 351, { tint: cool(0.5) });
        }
        b.layer("masts", { tint: cool() });
        b.layer("viaduct", { tint: cool() });
        b.layer("near", { tint: cool() });
        b.layer("nearLights", { a: 0.18 + 0.82 * ramp(0.15, 0.8, dusk) });

        b.layer("roof", { tint: cool(0.8) });
        const warm = Math.pow(sun, 0.8);
        b.layer("floor+sun", { add: true, a: warm });
        b.layer("roof+sun", { add: true, a: warm });
        const lamp = ramp(0.35, 0.5, dusk) * (0.95 + 0.05 * neonFlicker(t, 4, 13));
        b.layer("roof+lamp", { add: true, a: lamp });
        b.layer("roof+cola", { add: true, a: 0.5 + 0.5 * dusk });

        b.sprite("laundry", 172, 321, { fx: Fx.Sway, p1: 2.4, p2: -1, tint: cool(0.8) });
        glass(c, { tint: cool(0.35), glow: 0.35 * dusk });
        const tail = Math.floor(t * 4.2) % 24;
        const cat = `cat${tail < 8 ? tail : 0}`;
        const f = Math.floor(t * 7) % 8;
        b.sprite(cat, CAT.x, CAT.y, { tint: cool(0.5) });
        b.sprite(`girl${f}`, GIRL.x, GIRL.y, { tint: cool(0.75) });
        b.sprite(`girl${f}+sun`, GIRL.x, GIRL.y, { add: true, a: warm });
        // sparks of light from the fireworks on her edges
        if (rest > 0.3) b.sprite(`girl${f}+sun`, GIRL.x, GIRL.y, { add: true, a: rest * 0.16 * (0.5 + 0.5 * Math.sin(t * 1.36)), tint: [0.7, 0.9, 1.6] });

        b.layer("wires", { tint: cool(0.6) });
        const bulbs = ramp(0.2, 0.55, dusk);
        b.layer("bulbs", { tint: cool(0.6) });
        b.layer("bulbsLit", { a: bulbs });
        b.layer("bulbsHalo", { add: true, a: bulbs * (0.92 + 0.08 * Math.sin(t * 1.7)) });
        b.layer("pole", { tint: cool(0.8) });
        drift(b, c, { n: 22, colors: [[1, 0.72, 0.74], [1, 0.62, 0.66], [1, 0.82, 0.8]], fall: 17, wind: 190, size: 2, seed: 44, flutter: 18, a: 0.95 });
      },
      grade({ rest, arc }) {
        return { vignette: 0.24 + 0.12 * Math.max(rest, arc) };
      },
    };
  },
};

export default scene;
