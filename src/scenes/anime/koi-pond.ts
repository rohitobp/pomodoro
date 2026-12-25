import type { Batch } from "@/engine/batch";
import { TAU, clamp01, clock, drift, flame, mixN, motes, phaseMark, ramp, rand } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/koi-pond.json";

/**
 * A pond seen from above, with the time floating on it. The lotus flowers open one after another while
 * you focus. On breaks the evening comes, the fish swim in a circle around the clock and lanterns drift by.
 */
const C = { x: 420, y: 243 };
/** Patch of lily pads and position of every flower, in the order in which they open. */
const LOTUS = [[1, 580, 372], [0, 258, 122], [3, 580, 92], [2, 280, 444], [1, 548, 398], [0, 296, 122], [3, 548, 64], [2, 246, 470]] as const;
/** Centre, radii, speed (the sign is the direction), phase, wobble. */
const KOI = [
  [402, 214, 134, 118, 0.12, 0.2, 0.2],
  [444, 300, 128, 96, -0.13, 1.9, 0.26],
  [430, 190, 96, 150, 0.105, 3.4, 0.18],
  [400, 330, 118, 104, -0.115, 4.4, 0.24],
  [452, 236, 122, 172, 0.09, 5.2, 0.14],
  [392, 260, 142, 66, 0.14, 2.6, 0.2],
  [430, 400, 122, 74, 0.13, 0.9, 0.2],
  [452, 96, 116, 72, -0.14, 3, 0.22],
  [404, 170, 122, 134, -0.1, 5.9, 0.2],
] as const;
/** The current that carries the paper lanterns around the clock. */
const STREAM = [[214, -96], [262, 20], [322, 106], [420, 150], [512, 172], [560, 226], [562, 292], [520, 356], [492, 440], [486, 580]] as const;
const LANTERNS = 9;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: 336, y: 216, w: 168, h: 54 },
  look: { x: 420, y: 246 },
  lookTall: { x: 420, y: 262 },
  create(b: Batch): LiveScene {
    let was = -1;
    // the stream as points 4 px apart
    const course: [number, number][] = [];
    for (let i = 0; i < STREAM.length - 1; i++) {
      const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => STREAM[Math.max(0, Math.min(STREAM.length - 1, i + k))]);
      const n = Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4);
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const at = (q: 0 | 1) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * u + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * u * u + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * u ** 3);
        course.push([at(0), at(1)]);
      }
    }
    const place = (i: number, t: number, rest: number): [number, number] => {
      const [cx, cy, rx, ry, w, ph, wob] = KOI[i];
      const a = t * w + ph;
      const r = 1 + wob * Math.sin(a * 2.3 + i);
      const e = ramp(0, 1, rest);
      const q = t * 0.13 + (i / KOI.length) * TAU;
      return [mixN(cx + Math.cos(a) * rx * r, C.x + Math.cos(q) * 158, e), mixN(cy + Math.sin(a) * ry * r, C.y + 6 + Math.sin(q) * 98, e)];
    };
    return {
      draw(c) {
        const { t, dt, timer, rest, arc } = c;
        const rate = dt && was >= 0 ? (rest - was) / dt : 0;
        was = rest;
        const eve = rest * 0.82;
        const cool = (k = 1): [number, number, number] => [mixN(1, 0.36, eve * k), mixN(1, 0.46, eve * k), mixN(1, 0.8, eve * k)];
        const under: [number, number, number] = [0.88 * cool(0.55)[0], 0.97 * cool(0.55)[1], cool(0.55)[2]];

        b.layer("floor", 1, { fx: Fx.Ripple, p1: 0.45, p2: -999, tint: cool() });
        const day = 1 - eve * 0.8;
        b.loop("caustA", 0, t * 5, 1, { add: true, a: 0.5 * day });
        b.loop("caustB", 0, -t * 3.4 + 90, 1, { add: true, a: 0.5 * day });

        // the fish: painted straight, bent along their way in the shader
        const step = Math.floor(t * 15) / 15;
        const swim: [string, number, number, number, number, number][] = [];
        for (let i = 0; i < KOI.length; i++) {
          const len = b.meta.frames[`koi${i}`][2];
          const [x0, y0] = place(i, step, rest);
          const [xs, ys] = place(i, step - 0.1, rest - rate * 0.1);
          const d = (len * 0.42) / Math.max(4, Math.hypot(x0 - xs, y0 - ys) * 10);
          const [x1, y1] = place(i, step - d, rest - rate * d);
          const [x2, y2] = place(i, step - d * 2, rest - rate * d * 2);
          const h0 = Math.atan2(y0 - y1, x0 - x1);
          const h1 = Math.atan2(y1 - y2, x1 - x2);
          const turn = Math.atan2(Math.sin(h0 - h1), Math.cos(h0 - h1));
          const bend = Math.max(-0.028, Math.min(0.028, turn / (len * 0.42)));
          const head = Math.round(((h1 + turn / 2) / TAU) * 72) * (TAU / 72);
          const side = (len + 8) / 2;
          swim.push([`koi${i}`, x1 - side, y1 - side, head, bend, step * (4.4 + (i % 3) * 0.5) + i * 2]);
        }
        for (const [n, x, y, p1, p2, p3] of swim) b.sprite(n, x + 9, y + 13, { fx: Fx.Swim, p1, p2, p3, tint: [0.03, 0.12, 0.15], a: 0.34 });
        for (const [n, x, y, p1, p2, p3] of swim) b.sprite(n, x, y, { fx: Fx.Swim, p1, p2, p3, tint: under });
        b.loop("caustA", 0, t * 5, 1, { add: true, a: 0.16 * day });

        const sway = [0, 1, 2, 3].map((i) => [Math.sin(t * 0.31 + i * 1.7) * 1.8, Math.cos(t * 0.24 + i * 2.3) * 1.5] as const);
        b.layer("bankShade", 1, { a: 0.42 });
        sway.forEach(([x, y], i) => b.layer(`padsShade${i}`, 1, { a: 0.36 }, x + 6, y + 9));
        b.layer("mapleShade", 1, { a: 0.26, fx: Fx.Sway, p1: 3, p2: -1 }, -34, 46);
        b.loop("sheen", 0, t * 2.1, 1, { add: true, a: 1 - eve * 0.5 });

        // rings where something touches the water
        for (let i = 0; i < 7; i++) {
          const life = 2.6 + rand(i, 5);
          const k = t / life + rand(i, 6);
          const turn = Math.floor(k);
          const p = k - turn;
          const x = 250 + rand(turn * 31 + i, 7) * 350;
          const y = 40 + rand(turn * 17 + i, 8) * 430;
          for (const lag of [0, 0.22]) {
            const q = (p - lag) / (1 - lag);
            if (q > 0) b.sprite(`ring${Math.min(5, Math.floor(q * 6))}`, x - b.meta.frames[`ring${Math.min(5, Math.floor(q * 6))}`][2] / 2, y - b.meta.frames[`ring${Math.min(5, Math.floor(q * 6))}`][3] / 2, { a: (1 - q) * 0.42, tint: cool(0.6) });
          }
        }

        // the time lies on the surface and throws a shadow on the bottom
        const wave = { fx: Fx.Ripple, p1: 0.42, p2: -999, gap: 2 } as const;
        clock(b, c, C.x + 6, 216 + 9, { ...wave, tint: [0.03, 0.15, 0.19], a: 0.42 });
        clock(b, c, C.x, 216, { ...wave, tint: [1, mixN(1, 0.93, eve), mixN(1, 0.78, eve)] });
        b.sprite(phaseMark(c), C.x - 60 + 2, 279 + 3, { tint: [0.03, 0.15, 0.19], a: 0.4 });
        b.sprite(phaseMark(c), C.x - 60, 279, { a: 0.92 });
        const n = Math.min(8, timer.done);
        for (let i = 0; i < n; i++) {
          const x = C.x + (i - (n - 1) / 2) * 20 - 8;
          const y = 305 + Math.sin(t * 0.9 + i * 1.1) * 1.4 - Math.abs(i - (n - 1) / 2) * 1.6;
          b.sprite("boat", x + 3, y + 5, { tint: [0.03, 0.12, 0.15], a: 0.36 });
          b.sprite("boat", x, y, { tint: cool(0.5) });
        }

        // leaves on their way down the pond
        for (let i = 0; i < 8; i++) {
          const y = ((t * (3 + rand(i, 31) * 2) + rand(i, 32) * 560) % 560) - 20;
          const x = 262 + rand(i, 33) * 320 + Math.sin(t * 0.3 + i * 2) * 12;
          const l = `leaf${Math.floor(rand(i, 34) * 3)}`;
          b.sprite(l, x + 3, y + 4, { tint: [0.03, 0.12, 0.15], a: 0.3 });
          b.sprite(l, x, y, { tint: cool(0.8) });
        }

        sway.forEach(([x, y], i) => b.layer(`pads${i}`, 1, { tint: cool() }, x, y));
        const open = Math.max(arc, rest) * LOTUS.length;
        LOTUS.forEach(([patch, x, y], i) => {
          const s = Math.min(4, Math.floor(clamp01((open - i + 0.35) / 1.35) * 4.99));
          const [dx, dy] = sway[patch];
          const name = `${i % 3 === 1 ? "lily" : "lotus"}${s}`;
          const f = b.meta.frames[name];
          const at = [x + dx + f[4] - 25, y + dy + f[5] - 25] as const;
          b.sprite(name, at[0] + 4, at[1] + 6, { tint: [0.02, 0.14, 0.12], a: 0.4 });
          b.sprite(name, at[0], at[1], { tint: cool(0.7) });
        });

        // paper lanterns come down the pond on breaks
        if (rest > 0.02)
          for (let i = 0; i < LANTERNS; i++) {
            const at = ((t * 1.5) / course.length + i / LANTERNS) % 1;
            const [px, py] = course[Math.floor(at * course.length)];
            const x = px + Math.sin(t * 0.23 + i * 2.1) * 6 + (i % 2) * 8;
            const y = py + Math.cos(t * 0.19 + i * 1.3) * 3;
            const f = flame(t, 70 + i, 0.25) * rest;
            b.sprite("raftGlow", x - 62, y - 62, { add: true, a: f * 0.95 });
            b.sprite("raft", x - 17 + 6, y - 17 + 8, { tint: [0.02, 0.08, 0.12], a: 0.4 * rest });
            b.sprite("raft", x - 17, y - 17, { a: rest });
            b.sprite("raftSpark", x - 20, y - 20, { add: true, a: f * 0.8 });
          }

        b.sprite(`pour${Math.floor(t * 9) % 4}`, 202, 290, { a: 0.92, tint: cool(0.6) });
        for (const lag of [0, 0.5]) {
          const p = (t * 0.7 + lag) % 1;
          const r = `ring${Math.min(3, Math.floor(p * 4))}`;
          b.sprite(r, 208 - b.meta.frames[r][2] / 2, 316 - b.meta.frames[r][3] / 2, { a: (1 - p) * 0.8 });
        }
        b.layer("bank", 1, { tint: cool() });

        const tail = Math.floor(t * 1.6) % 14;
        const cat = `cat${tail === 1 ? 0 : tail === 3 ? 2 : 1}`;
        b.sprite("catShade", 342 - 26 + 5, 366 - 24 + 6, { a: 0.34 });
        b.sprite(cat, 342 - 26 + b.meta.frames[cat][4], 366 - 24 + b.meta.frames[cat][5], { tint: cool(0.4) });

        // a dragonfly darts from flower to flower
        const hop = Math.floor(t / 5.5);
        const k = ramp(0, 0.16, t / 5.5 - hop);
        const from = LOTUS[Math.floor(rand(hop - 1, 91) * 4)];
        const to = LOTUS[Math.floor(rand(hop, 91) * 4)];
        const fx = mixN(from[1], to[1], k) + Math.sin(t * 2.3) * 3 + 18;
        const fy = mixN(from[2], to[2], k) + Math.cos(t * 1.9) * 2 - 22 - Math.sin(k * Math.PI) * 26;
        b.sprite(`fly${Math.floor(t * 18) % 2}`, fx + 12, fy + 18, { tint: [0.03, 0.12, 0.15], a: 0.26 * day });
        b.sprite(`fly${Math.floor(t * 18) % 2}`, fx, fy, { a: 1 - eve * 0.4 });

        b.layer("maple", 1.12, { fx: Fx.Sway, p1: 4, p2: -1, tint: cool(0.9) });
        drift(b, c, { n: 9, colors: [[0.91, 0.35, 0.19], [0.95, 0.6, 0.27], [0.76, 0.18, 0.17]], fall: 13, wind: -60, size: 2, seed: 61, flutter: 26 });
        if (rest > 0.02) motes(b, c, { n: 34, color: [0.86, 1, 0.5], box: [110, 40, 620, 430], seed: 14, glow: "spark", a: rest * 0.9, speed: 0.8 });
      },
      grade({ rest }) {
        return { vignette: 0.2 + 0.2 * rest };
      },
    };
  },
};

export default scene;
