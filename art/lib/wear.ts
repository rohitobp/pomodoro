import { type RGB, bayer4, hex, mix, mul, ramp } from "./color";
import { dish, fuseBox, gasMeter, pipe, ventHood } from "./clutter";
import { text } from "./font";
import { type Rng, fbm, hash2, rng, vnoise } from "./noise";
import { Px } from "./px";
import { type Painted, acUnit } from "./street";

/**
 * What the years and the neighbours leave on a wall that is already painted: rain under the ledges, cables,
 * boxes, vents, patches. Windows, signs and everything else that was there stay as they were: things are only
 * put where the wall is bare.
 */

const lum = (p: Px, x: number, y: number) => { const i = (y * p.w + x) * 4; return p.d[i] * 0.3 + p.d[i + 1] * 0.59 + p.d[i + 2] * 0.11; };

/** Is that part of the wall empty? Joints between tiles do not count. */
export function bare(p: Painted, x: number, y: number, w: number, h: number): boolean {
  const { img, emit } = p;
  if (x < 1 || y < 1 || x + w >= img.w - 1 || y + h >= img.h - 1) return false;
  let sum = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { if (!img.alpha(i, j) || emit?.alpha(i, j)) return false; sum += lum(img, i, j); }
  const mean = sum / (w * h);
  let odd = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (Math.abs(lum(img, i, j) - mean) > mean * 0.3 + 4) odd++;
  return odd < w * h * 0.03;
}

/** Streaks of rain and a dark foot. `k` = how dirty. */
export function rained(p: Painted, seed: number, k = 1, o: { tone?: RGB; foot?: number } = {}): Painted {
  const tone = o.tone ?? hex("#14121c"), { img, emit } = p, foot = o.foot ?? 14;
  img.map((c, x, y) => {
    if (emit?.alpha(x, y)) return c;
    const cell = Math.floor((y + hash2(x >> 2, 3, seed) * 46) / 46), from = cell * 46 - hash2(x >> 2, 3, seed) * 46, n = vnoise(x / 1.8, cell * 7.3, seed) - 0.56 - (y - from) / 190;
    const low = Math.max(0, 1 - (img.h - y) / foot) * (0.5 + fbm(x / 9, y / 5, 2, seed + 4)), t = (n > 0 ? n * 1.5 : 0) + low * 0.6;
    return t * 4 > bayer4(x, y) * 0.7 ? mix(c, tone, Math.min(0.34, t * 0.62) * k) : c;
  });
  return p;
}

type Thing = { w: number; h: number; draw: (r: Rng) => Px | Painted; /** Water runs down from it. */ drip?: boolean };
const STEEL = hex("#98a0ae"), INK = hex("#14161f");
const lamp = (): Painted => { const img = new Px(7, 8).rect(2, 0, 3, 2, mul(STEEL, 0.7)).ellipse(3.5, 4.6, 3, 2.8, hex("#ffe6b0")).rect(0, 3, 7, 1, mul(STEEL, 0.9)), emit = new Px(7, 8).ellipse(3.5, 5.4, 2.6, 2, [255, 255, 255]); return { img, emit }; };
const louvre = (w = 10, h = 8) => new Px(w, h).rect(0, 0, w, h, (x, y) => mul(STEEL, x === 0 || y === 0 ? 1.05 : x === w - 1 || y === h - 1 ? 0.5 : y % 2 ? 0.34 : 0.78));
const patch = (r: Rng) => { const w = r.int(9, 18), h = r.int(7, 14); return new Px(w, h).rect(0, 0, w, h, (x, y) => (x === 0 || y === 0 ? hex("#8d8a92") : x === w - 1 || y === h - 1 ? hex("#3c3a46") : mul(hex("#6f6c78"), 0.9 + hash2(x, y, 3) * 0.16))); };
const note = (r: Rng) => { const c = r.pick(ramp("#e9e2cc", "#e2c65a", "#c8d6dc", "#d88a7a")); return new Px(7, 9).rect(0, 0, 7, 9, c).rect(1, 1, 5, 2, mul(c, 0.55)).rect(1, 4, 5, 1, mul(c, 0.7)).rect(1, 6, 4, 1, mul(c, 0.7)); };
const number = (r: Rng) => text(new Px(14, 10).rect(0, 0, 14, 10, hex("#2f5aa8")).rect(0, 0, 14, 1, hex("#6d92d0")), "s8", String(r.int(1, 9)) + "-", 2, 1, hex("#f2f2ec"));
const elbow = (r: Rng) => { const c = mul(STEEL, r.range(0.6, 0.95)); return new Px(6, 6).rect(1, 1, 4, 4, c).rect(1, 1, 4, 1, mul(c, 1.35)).rect(2, 2, 2, 2, INK); };
const post = () => { const c = hex("#8a4038"); return new Px(12, 8).rect(0, 0, 12, 8, (x, y) => mul(c, y === 0 ? 1.4 : x === 0 ? 1.15 : y === 7 || x === 11 ? 0.55 : 0.95)).rect(2, 2, 8, 1, INK).rect(4, 5, 4, 1, hex("#e6dcc4")); };

const THINGS: Thing[] = [
  { w: 13, h: 17, draw: gasMeter }, { w: 10, h: 9, draw: ventHood, drip: true }, { w: 17, h: 13, draw: (r) => acUnit(17, 13, r.pick(ramp("#8a93a0", "#a09c98", "#77808e"))), drip: true },
  { w: 10, h: 12, draw: () => fuseBox(10, 12) }, { w: 10, h: 8, draw: () => louvre(), drip: true }, { w: 18, h: 14, draw: patch }, { w: 7, h: 9, draw: note },
  { w: 6, h: 6, draw: elbow, drip: true }, { w: 9, h: 9, draw: () => dish(9) }, { w: 7, h: 8, draw: lamp }, { w: 14, h: 10, draw: number }, { w: 12, h: 8, draw: post },
];
const SMALL: Thing[] = [
  { w: 6, h: 5, draw: () => louvre(6, 5), drip: true }, { w: 5, h: 5, draw: (r) => elbow(r).crop(0, 0, 5, 5), drip: true }, { w: 10, h: 7, draw: () => acUnit(10, 7), drip: true }, { w: 6, h: 8, draw: () => fuseBox(8, 8).crop(0, 0, 6, 8) },
  { w: 9, h: 9, draw: () => dish(9) }, { w: 7, h: 8, draw: lamp }, { w: 5, h: 6, draw: (r) => note(r).crop(0, 0, 5, 6) },
];

/** Things fixed to the bare parts of a wall. `n` = how many. */
export function furnish(p: Painted, seed: number, n: number, o: { small?: boolean; from?: number; to?: number; lit?: boolean } = {}): Painted {
  const r = rng(seed), { img } = p, all = o.small ? SMALL : THINGS, y0 = o.from ?? 2, y1 = o.to ?? img.h - 2;
  for (let tries = 0, done = 0; tries < n * 60 && done < n; tries++) {
    const t = r.pick(all), x = r.int(2, img.w - t.w - 3), y = r.int(y0, Math.max(y0, y1 - t.h));
    if (!bare(p, x - 1, y - 1, t.w + 3, t.h + 3)) continue;
    const q = t.draw(r), pic = q instanceof Px ? q : q.img, light = q instanceof Px ? undefined : q.emit;
    img.rect(x + 1, y + 2, pic.w, pic.h, (a, b) => (pic.alpha(a - x - 1, b - y - 2) ? mul(img.get(a, b), 0.55) : null));
    img.blit(pic, x, y);
    if (light && o.lit !== false && p.emit) for (let j = 0; j < light.h; j++) for (let i = 0; i < light.w; i++) if (light.alpha(i, j)) p.emit.set(x + i, y + j, [255, 255, 255]);
    if (t.drip) for (let i = 1; i < pic.w - 1; i++) { const len = Math.floor(hash2(x + i, y, seed) ** 2 * 26); for (let j = 0; j < len; j++) { const Y = y + pic.h + 1 + j; if (!p.emit?.alpha(x + i, Y) && img.alpha(x + i, Y)) img.set(x + i, Y, mul(img.get(x + i, Y), 0.72 + 0.26 * (j / len))); } }
    done++;
  }
  return p;
}

/** Thin conduits that climb a bare strip of the wall, with a box half way. */
export function wired(p: Painted, seed: number, n: number, base: RGB): Painted {
  const r = rng(seed), { img } = p;
  for (let tries = 0, done = 0; tries < n * 50 && done < n; tries++) {
    const x = r.int(3, img.w - 6), y = r.int(2, Math.max(3, img.h - 40)), h = r.int(24, 64);
    if (!bare(p, x - 1, y, 4, h)) continue;
    const side = r.sign() * r.int(6, 22), turn = bare(p, Math.min(x, x + side), y + h - 3, Math.abs(side) + 2, 4);
    pipe(img, turn ? [[x, y], [x, y + h], [Math.max(1, x + side), y + h]] : [[x, y], [x, y + h]], mul(base, 1.2), 1);
    if (r.chance(0.6)) img.blit(new Px(6, 6).rect(0, 0, 6, 6, (a, b) => mul(STEEL, a === 0 || b === 0 ? 0.95 : a === 5 || b === 5 ? 0.42 : 0.68)), x - 2, y + r.int(4, h - 10));
    done++;
  }
  return p;
}

/** All of it at once. */
export const aged = (p: Painted, seed: number, base: RGB, o: { things?: number; wires?: number; dirt?: number; small?: boolean; from?: number; to?: number; lit?: boolean } = {}) =>
  furnish(wired(rained(p, seed, o.dirt ?? 1), seed + 1, o.wires ?? 2, base), seed + 2, o.things ?? 5, o);
