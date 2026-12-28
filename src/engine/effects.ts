import type { Batch } from "./batch";
import { type DrawOpts, Fx, type Phase, type SceneCtx } from "./types";

export const TAU = Math.PI * 2;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function rand(i: number, seed = 0): number {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(seed | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 1D noise, for wind and candle flicker. */
export function wobble(t: number, seed = 0): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return rand(i, seed) * (1 - u) + rand(i + 1, seed) * u;
}

/** Neon tube: steady, with a short stutter now and then. */
export function neonFlicker(t: number, seed: number, every = 9): number {
  const slot = Math.floor(t / every);
  const at = rand(slot, seed) * (every - 1.2);
  const d = t - slot * every - at;
  if (d > 0 && d < 0.75 && rand(slot, seed + 1) < 0.7) return rand(Math.floor(d * 22), seed + slot) > 0.45 ? 1 : 0.18;
  return 0.94 + 0.06 * Math.sin(t * 21 + seed);
}

/** Candle, lantern or torch. */
export const flame = (t: number, seed: number, depth = 0.25) => 1 - depth + depth * (0.6 * wobble(t * 3.1, seed) + 0.4 * wobble(t * 9.7, seed + 3));

/** Points about `step` pixels apart along a smooth curve through `knots` ([x, y, anything else…]). */
export function spline(knots: readonly (readonly number[])[], step: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => knots[Math.max(0, Math.min(knots.length - 1, i + k))]);
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const u = k / n;
      out.push(p1.map((_, q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * u + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * u * u + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * u ** 3)));
    }
  }
  return out;
}

type Rgb = readonly [number, number, number];

/** Slanted rain streaks in screen space. `heavy` 0..1 decides how many fall. */
export function rain(b: Batch, c: SceneCtx, o: { n: number; heavy: number; color: Rgb; a: number; len: number; speed: number; slant?: number; seed?: number }) {
  const { w, h } = c.view;
  const area = (w * h) / 230400;
  const n = Math.round(o.n * area * o.heavy);
  const span = h + 60;
  const slant = o.slant ?? 0.12;
  for (let i = 0; i < n; i++) {
    const r = rand(i, o.seed ?? 1);
    const v = o.speed * (0.8 + r * 0.4);
    const fall = c.t * v + rand(i, 77) * span * 9;
    const pass = Math.floor(fall / span);
    const y = (fall % span) - 40;
    const x = rand(i * 31 + pass, (o.seed ?? 1) + 5) * (w + h * slant) - y * slant;
    const len = Math.round(o.len * (0.7 + 0.6 * r));
    const a = o.a * (0.55 + 0.45 * rand(i, 9));
    const cut = Math.round(len * 0.5);
    b.dot(x, y, 1, cut, ...o.color, a * 0.55);
    b.dot(x - slant * cut, y + cut, 1, len - cut, ...o.color, a);
  }
}

/** Splashes and spreading rings on wet ground, in scene space. Needs ripple0..3 in the atlas. */
export function splashes(b: Batch, c: SceneCtx, o: { n: number; top: number; bottom: number; a: number; heavy: number; seed?: number; tint?: Rgb }) {
  const n = Math.round(o.n * o.heavy);
  for (let i = 0; i < n; i++) {
    const life = 0.55 + rand(i, 3) * 0.35;
    const k = c.t / life + rand(i, 4) * 10;
    const turn = Math.floor(k);
    const p = k - turn;
    const depth = Math.sqrt(rand(turn * 97 + i, 5));
    const y = o.top + depth * (o.bottom - o.top);
    const x = c.view.x - 20 + rand(turn * 53 + i, 6) * (c.view.w + 40);
    const near = depth > 0.45;
    if (p < 0.18) {
      b.rect(x, y - 2, 1, 2, 0.8, 0.88, 1, o.a, false);
      b.rect(x - 2, y - 3, 1, 1, 0.8, 0.88, 1, o.a * 0.7);
      b.rect(x + 2, y - 3, 1, 1, 0.8, 0.88, 1, o.a * 0.7);
    }
    const f = Math.min(near ? 3 : 1, Math.floor(p * 4));
    b.sprite(`ripple${f}`, x - 13, y - 5, { a: o.a * (1 - p) * 0.8, tint: o.tint });
  }
}

/** Petals, leaves, ash or snow drifting across the view. */
export function drift(b: Batch, c: SceneCtx, o: { n: number; colors: readonly Rgb[]; fall: number; wind: number; size?: 1 | 2; a?: number; seed?: number; flutter?: number; top?: number }) {
  const { w, h } = c.view;
  const span = h + 30;
  for (let i = 0; i < o.n; i++) {
    const r = rand(i, o.seed ?? 21);
    const v = o.fall * (0.6 + r * 0.8);
    const go = c.t * v + rand(i, 8) * span * 7;
    const pass = Math.floor(go / span);
    const y = (go % span) - 15;
    const sway = Math.sin(c.t * (0.8 + r) + i) * (o.flutter ?? 10);
    const x0 = rand(i * 17 + pass, (o.seed ?? 21) + 2) * (w + 80) - 40;
    const x = ((((x0 + sway + (y / span) * o.wind) % (w + 60)) + w + 60) % (w + 60)) - 30;
    const col = o.colors[i % o.colors.length];
    const turn = Math.sin(c.t * (2 + r * 2) + i * 2.1);
    const a = o.a ?? 1;
    if ((o.size ?? 1) === 1) b.dot(x, y, 1, 1, ...col, a);
    else if (turn > 0.35) b.dot(x, y, 3, 2, ...col, a);
    else if (turn > -0.35) {
      b.dot(x, y, 2, 2, ...col, a);
      b.dot(x + 1, y - 1, 2, 1, col[0] * 1.15, col[1] * 1.15, col[2] * 1.15, a);
    } else b.dot(x, y, 1, 3, col[0] * 0.8, col[1] * 0.8, col[2] * 0.8, a);
  }
}

/** Fireflies or embers that wander and pulse. */
export function motes(b: Batch, c: SceneCtx, o: { n: number; color: Rgb; box: readonly [number, number, number, number]; seed?: number; rise?: number; a?: number; glow?: string; speed?: number }) {
  const [bx, by, bw, bh] = o.box;
  const s = o.seed ?? 40;
  const sp = o.speed ?? 1;
  for (let i = 0; i < o.n; i++) {
    const p = rand(i, s) * TAU;
    const rise = o.rise ? (c.t * o.rise * (0.6 + rand(i, s + 1)) + rand(i, s + 2) * bh) % bh : 0;
    const x = bx + ((rand(i, s + 3) * bw + Math.sin(c.t * 0.31 * sp + p) * 26 + Math.sin(c.t * 0.83 * sp + p * 2) * 9 + bw) % bw);
    const y = by + (((rand(i, s + 4) * bh + Math.sin(c.t * 0.43 * sp + p * 1.7) * 12 - rise) % bh) + bh) % bh;
    const edge = o.rise ? ramp(0, 0.25, (y - by) / bh) : 1;
    const pulse = clamp01(0.5 + 0.7 * Math.sin(c.t * (1.1 + rand(i, s + 5)) * sp + p)) * (o.a ?? 1) * edge;
    if (o.glow) b.sprite(o.glow, x - 7, y - 7, { add: true, a: pulse * 0.8, tint: o.color });
    b.rect(x, y, 1, 1, ...o.color, pulse, false);
  }
}

/** Soft puffs that rise, widen and fade: steam and smoke. Needs puff0..2 in the atlas. */
export function steam(b: Batch, c: SceneCtx, o: { x: number; y: number; n: number; rise: number; life: number; a: number; drift?: number; tint?: Rgb; seed?: number }) {
  for (let i = 0; i < o.n; i++) {
    const k = (c.t / o.life + i / o.n) % 1;
    const s = rand(i + Math.floor(c.t / o.life + i / o.n) * 13, o.seed ?? 60);
    const f = k < 0.3 ? 0 : k < 0.65 ? 1 : 2;
    const x = o.x + Math.sin(k * 5 + s * TAU) * 3 * k + (o.drift ?? 0) * k * k;
    b.sprite(`puff${f}`, x - 8, o.y - o.rise * k - 8, { a: o.a * Math.sin(Math.PI * Math.min(1, k * 1.05)), tint: o.tint });
  }
}

const MARK: Record<Phase, string> = { focus: "phaseFocus", short: "phaseShort", long: "phaseLong" };

const WORD: Record<Phase, string> = { focus: "Focus", short: "Short", long: "Long" };

/** The word of the phase on a sign of the scene, centred on x. The pictures come from the scene's own atlas. */
export function word(b: Batch, c: SceneCtx, x: number, y: number, o: DrawOpts & { prefix?: string } = {}) {
  const { prefix = "word", ...draw } = o;
  const name = prefix + WORD[c.timer.phase];
  b.sprite(name, Math.round(x - (b.meta.frames[name]?.[2] ?? 0) / 2), y, draw);
}

export const phaseMark = (c: SceneCtx) => MARK[c.timer.phase];

/** Everything baked for one layer: the base image plus the light of each switchable group. */
export function baked(b: Batch, name: string, groups: Record<string, number>, o: { tint?: Record<string, Rgb>; wet?: { p1: number; p2: number; a?: number } } = {}) {
  b.layer(name);
  for (const g in groups) b.layer(`${name}+${g}`, { add: true, a: groups[g], tint: o.tint?.[g] });
  if (o.wet) {
    const fx = { add: true, fx: Fx.Ripple, p1: o.wet.p1, p2: o.wet.p2 } as const;
    b.layer(`${name}~`, { ...fx, a: o.wet.a ?? 1 });
    for (const g in groups) b.layer(`${name}~${g}`, { ...fx, a: groups[g] * (o.wet.a ?? 1), tint: o.tint?.[g] });
  }
}

/** Light bleeding into the air around lamps. */
export function halos(b: Batch, groups: Record<string, number>, o: { tint?: Record<string, Rgb>; a?: number } = {}) {
  b.layer("glow+static", { add: true, a: o.a ?? 1 });
  for (const g in groups) b.layer(`glow+${g}`, { add: true, a: groups[g] * (o.a ?? 1), tint: o.tint?.[g] });
}

/** Something that crosses the scene from time to time. Returns null while it is away. */
export function passing(t: number, o: { every: number; speed: number; from: number; to: number; seed: number; chance?: number; delay?: number }) {
  const u = t + o.every - (o.delay ?? 0);
  const slot = Math.floor(u / o.every);
  if (slot < 1 || rand(slot, o.seed) > (o.chance ?? 1)) return null;
  const local = u - slot * o.every - rand(slot, o.seed + 1) * o.every * 0.35;
  if (local < 0) return null;
  const dir = Math.sign(o.to - o.from);
  const x = o.from + dir * local * o.speed;
  return dir * (o.to - x) < 0 ? null : { x, slot, local };
}

/**
 * A row of pictures of the same width that passes by for ever. Each one is chosen when it comes into
 * view and stays the same until it has gone. `fresh` forgets the choices, for single photographs.
 */
export function conveyor(width: number, pick: (i: number) => string) {
  const seen = new Map<number, string>();
  return (b: Batch, y: number, offset: number, o: DrawOpts & { fresh?: boolean } = {}) => {
    const { fresh, ...draw } = o;
    if (fresh) seen.clear();
    const left = offset + b.view.x;
    const first = Math.floor(left / width);
    for (const k of seen.keys()) if (k < first) seen.delete(k);
    for (let i = first; i * width < left + b.view.w + 1; i++) {
      let n = seen.get(i);
      if (!n) seen.set(i, (n = pick(i)));
      b.sprite(n, i * width - offset, y, draw);
    }
  };
}

/** Fireworks far away over the city. Every burst is computed from the clock, so nothing has to be stored. */
export function fireworks(b: Batch, c: SceneCtx, o: { x: number; y: number; w: number; h: number; ground: number; every: number; a: number; colors: readonly Rgb[]; seed?: number }) {
  const s = o.seed ?? 500;
  for (let lane = 0; lane < 3; lane++) {
    const u = c.t / o.every + lane / 3;
    const slot = Math.floor(u);
    const id = slot * 7 + lane * 1000;
    const local = (u - slot) * o.every;
    const cx = o.x + rand(id, s) * o.w;
    const cy = o.y + rand(id, s + 1) * o.h;
    const col = o.colors[Math.floor(rand(id, s + 2) * o.colors.length)];
    const col2 = o.colors[Math.floor(rand(id, s + 3) * o.colors.length)];
    const rise = 1.05;
    if (local < rise) {
      const k = 1 - (1 - local / rise) ** 2;
      const y = o.ground + (cy - o.ground) * k;
      for (let i = 0; i < 6; i++) b.rect(cx + Math.sin((y + i * 3) * 0.12) * 1.2, y + i * 3, 1, 3, 1, 0.85, 0.6, o.a * (1 - i / 6) * 0.8, true);
      continue;
    }
    const age = local - rise;
    const life = 2.1;
    if (age > life) continue;
    const size = 34 + rand(id, s + 4) * 26;
    const grow = 1 - Math.exp(-age * 3.2);
    const fade = ramp(life, 0.7, age);
    if (age < 0.22) b.sprite("puffLight", cx - 26, cy - 26, { add: true, a: o.a * (1 - age / 0.22), tint: col });
    const n = 46;
    for (let i = 0; i < n; i++) {
      const inner = i % 3 === 0;
      const a = (i * 2.39996) % TAU;
      const z = Math.sqrt(1 - ((i + 0.5) / n) ** 2) * 0.35 + 0.65;
      const q = inner ? col2 : col;
      for (let tail = 0; tail < 3; tail++) {
        const g = Math.max(0, grow - tail * 0.05);
        const x = cx + Math.cos(a) * size * z * g * (inner ? 0.55 : 1);
        const y = cy + Math.sin(a) * size * z * g * (inner ? 0.55 : 1) + age * age * 7;
        const blink = age > 1.1 && rand(i + Math.floor(age * 14), id) < 0.45 ? 0 : 1;
        b.rect(x, y, tail ? 1 : 2, tail ? 1 : 2, ...q, o.a * fade * blink * (tail ? 0.45 / tail : 1), true);
      }
    }
  }
}

/** The same picture in two lights: the second one shows through as `k` goes from 0 to 1. */
export function between(b: Batch, first: string, second: string, k: number, o: DrawOpts = {}, dx = 0, dy = 0) {
  if (k < 0.997) b.layer(first, o, dx, dy);
  if (k > 0.003) b.layer(second, { ...o, a: (o.a ?? 1) * k }, dx, dy);
}

/** A few birds that cross far away, beating their wings and gliding. Needs `name`0..4, five moments of a beat. */
export function flock(b: Batch, c: SceneCtx, o: { name: string; n: number; y: number; high?: number; every: number; speed: number; from: number; to: number; a?: number; tint?: Rgb; seed?: number }) {
  const s = o.seed ?? 1, span = Math.abs(o.to - o.from), way = Math.sign(o.to - o.from), lap = Math.max(o.every, span / o.speed + 4), u = c.t / lap + rand(1, s), turn = Math.floor(u), far = (u - turn) * lap * o.speed;
  for (let i = 0; i < o.n; i++) {
    const at = far - rand(i, s + 1) * 110 + Math.sin(c.t * 0.3 + i) * 6;
    if (at < 0 || at > span) continue;
    const y = o.y + (rand(i, s + 2) - 0.5) * (o.high ?? 46) + rand(turn, s + 3) * 24 + Math.sin(c.t * 0.5 + i * 1.7) * 3 - Math.sin((at / span) * Math.PI) * 14;
    const f = Math.sin(c.t * 0.45 + i * 2.1) > 0.35 ? 2 : Math.floor(c.t * (5.2 + rand(i, s + 4) * 2) + i) % 5;
    b.sprite(`${o.name}${f}`, o.from + way * at, y, { a: (o.a ?? 1) * Math.min(1, at / 20, (span - at) / 20), tint: o.tint, flipX: way < 0 });
  }
}
