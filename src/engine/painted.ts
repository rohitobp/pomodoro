import type { Batch } from "./batch";
import { TAU, rand, ramp, wobble } from "./effects";
import { type DrawOpts, Fx, type SceneCtx } from "./types";

/** Movement for the painted scenes. Everything glides, and nothing asks for attention. */
type Rgb = readonly [number, number, number];
type Box = readonly [x: number, y: number, w: number, h: number];

/** Petals or leaves carried by the wind, turning as they go. The atlas has `name`0 to `name`(frames × kinds - 1). */
export function carried(b: Batch, c: SceneCtx, o: { name: string; kinds: number; frames?: number; n: number; box: Box; wind: number; fall: number; size?: number; a?: number; tint?: Rgb; seed?: number }) {
  const [x0, y0, w, h] = o.box, f = o.frames ?? 6, s = o.seed ?? 1;
  for (let i = 0; i < o.n; i++) {
    const near = 0.55 + rand(i, s) * 0.75, v = near * (0.75 + 0.5 * rand(i, s + 1));
    const go = rand(i, s + 2) * 40 + c.t;
    const down = rand(i, s + 3) * h + go * o.fall * v + Math.sin(go * 0.9 + i) * 16;
    const pass = Math.floor(down / h);
    const across = rand(i * 7 + pass, s + 4) * w + go * o.wind * v + Math.sin(go * 0.7 + i * 2) * 26 * near;
    const x = x0 + (((across % w) + w) % w), y = y0 + down - pass * h, u = (down - pass * h) / h;
    const turn = Math.floor(go * (2.2 + 2.4 * rand(i, s + 5)) + i * 3) % (f * 2);
    const k = (o.size ?? 22) * near;
    b.sprite(`${o.name}${(i % o.kinds) * f + (turn % f)}`, x, y, { w: k, h: k, flipX: turn >= f, a: (o.a ?? 1) * ramp(0, 0.12, u) * ramp(1, 0.85, u), tint: o.tint });
  }
}

/** Fireflies, embers, dust in the light: small lights that wander and come and go. */
export function wandering(b: Batch, c: SceneCtx, o: { n: number; box: Box; color: Rgb; a: number; size?: number; rise?: number; pace?: number; seed?: number; halo?: number }) {
  const [x0, y0, w, h] = o.box, s = o.seed ?? 1, p = o.pace ?? 1;
  const whole = Math.ceil(o.n);
  for (let i = 0; i < whole; i++) {
    const share = Math.min(1, o.n - i);
    const life = 5 + rand(i, s) * 7, u = (c.t * p) / life + rand(i, s + 1) * 9, turn = Math.floor(u), k = u - turn, id = i * 37 + turn;
    const x = x0 + rand(id, s + 2) * w + Math.sin(c.t * 0.5 * p + id) * 22 + (wobble(c.t * 0.6 * p, id) - 0.5) * 30;
    const y = y0 + rand(id, s + 3) * h + Math.cos(c.t * 0.42 * p + id * 2) * 14 - (o.rise ?? 0) * k * life;
    const beat = Math.sin(k * Math.PI) ** 1.4 * (0.62 + 0.38 * Math.sin(c.t * 2.6 * p + id));
    const z = (o.size ?? 14) * (0.6 + 0.8 * rand(id, s + 4)), a = o.a * beat * share;
    if (a < 0.01) continue;
    if (o.halo) b.sprite("glow", x - z * o.halo, y - z * o.halo, { w: z * 2 * o.halo, h: z * 2 * o.halo, add: true, a: a * 0.3, tint: o.color });
    b.sprite("spark", x - z / 2, y - z / 2, { w: z, h: z, add: true, a, tint: o.color });
  }
}

/** A few birds that cross far away, beating their wings and gliding. Needs `name`0..4. */
export function flock(b: Batch, c: SceneCtx, o: { name: string; n: number; y: number; every: number; speed: number; size?: number; a?: number; tint?: Rgb; seed?: number; from: number; to: number; way?: 1 | -1 }) {
  const s = o.seed ?? 1, span = o.to - o.from, lap = Math.max(o.every, span / o.speed + 4), u = c.t / lap + rand(1, s), turn = Math.floor(u), far = (u - turn) * lap * o.speed;
  for (let i = 0; i < o.n; i++) {
    const at = far - rand(i, s + 1) * 260 + Math.sin(c.t * 0.3 + i) * 16;
    if (at < 0 || at > span) continue;
    const x = o.way === -1 ? o.to - at : o.from + at;
    const y = o.y + (rand(i, s + 2) - 0.5) * 130 + rand(turn, s + 3) * 90 + Math.sin(c.t * 0.5 + i * 1.7) * 9 - Math.sin((at / span) * Math.PI) * 40;
    const rest = Math.sin(c.t * 0.45 + i * 2.1) > 0.35, beat = c.t * (5.2 + rand(i, s + 4) * 2) + i, f = rest ? 2 : [0, 1, 2, 3, 4][Math.floor(beat) % 5];
    const z = (o.size ?? 26) * (0.6 + 0.7 * rand(i, s + 5));
    b.sprite(`${o.name}${f}`, x - z / 2, y - z / 2, { w: z, h: z, a: (o.a ?? 0.9) * Math.min(1, at / 60, (span - at) / 60), tint: o.tint });
  }
}

/** Steam, smoke or mist that rises, spreads and goes. Needs puff0..2. */
export function vapour(b: Batch, c: SceneCtx, o: { x: number; y: number; n: number; rise: number; life: number; a: number; from: number; to: number; drift?: number; tint?: Rgb; add?: boolean; seed?: number }) {
  for (let i = 0; i < o.n; i++) {
    const s = (o.seed ?? 1) + i, u = c.t / o.life + i / o.n, turn = Math.floor(u), k = u - turn, id = turn * 13 + i;
    const z = o.from + (o.to - o.from) * Math.sqrt(k);
    const x = o.x + (rand(id, s) - 0.5) * o.from * 0.5 + Math.sin(k * 5 + id) * o.from * 0.35 * k + (o.drift ?? 0) * k * k, y = o.y - o.rise * k;
    b.sprite(`puff${id % 3}`, x - z / 2, y - z / 2, { w: z, h: z, flipX: id % 2 === 0, a: o.a * ramp(0, 0.18, k) * (1 - k) ** 1.2, tint: o.tint, add: o.add });
  }
}

/** Banks of mist that slide past each other. */
export function mist(b: Batch, c: SceneCtx, o: { box: Box; n: number; size: number; a: number; speed: number; tint?: Rgb; seed?: number; flat?: number }) {
  const [x0, y0, w, h] = o.box, s = o.seed ?? 1, span = w + o.size * 2;
  for (let i = 0; i < o.n; i++) {
    const z = o.size * (0.7 + 0.7 * rand(i, s)), v = o.speed * (0.5 + rand(i, s + 1));
    const x = x0 - o.size + ((((rand(i, s + 2) * span + c.t * v) % span) + span) % span), y = y0 + rand(i, s + 3) * h + Math.sin(c.t * 0.12 + i) * 8;
    b.sprite(`puff${i % 3}`, x - z / 2, y - (z * (o.flat ?? 0.4)) / 2, { w: z, h: z * (o.flat ?? 0.4), a: o.a * (0.6 + 0.4 * Math.sin(c.t * 0.21 + i * 2)), tint: o.tint });
  }
}

/** One painting over another: the second shows through as `k` goes from 0 to 1. */
export function between(b: Batch, first: string, second: string, k: number, o: DrawOpts = {}, dx = 0, dy = 0) {
  if (k < 0.997) b.layer(first, o, dx, dy);
  if (k > 0.003) b.layer(second, { ...o, a: (o.a ?? 1) * k }, dx, dy);
}
export { Fx, TAU };
