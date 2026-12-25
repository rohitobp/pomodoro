import { type RGB, hex, mix, mul, ramp } from "./color";
import { text } from "./font";
import { fbm, hash2, rng } from "./noise";
import { type Pt, Px } from "./px";

/** Weathered boards. */
export function boards(w: number, h: number, base: RGB, seed: number, o: { pitch?: number; upright?: boolean } = {}): Px {
  const pitch = o.pitch ?? 6;
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const [a, b] = o.upright ? [y, x] : [x, y];
    const row = Math.floor(b / pitch);
    const shift = Math.floor(hash2(row, 3, seed) * 60);
    const joint = (a + shift) % 74 === 0;
    const edge = b % pitch;
    const tone = 0.84 + hash2(row, Math.floor((a + shift) / 74), seed + 1) * 0.26;
    const grain = (fbm(a / 17, b / 1.6, 3, seed + row) - 0.5) * 0.34;
    const nail = (a + shift) % 74 === 3 && edge === Math.floor(pitch / 2);
    return mul(base, joint || edge === pitch - 1 ? 0.5 : nail ? 0.55 : tone + grain + (edge === 0 ? 0.16 : 0));
  });
}

/** Corrugated iron with rust at the edges. */
export function corrugated(w: number, h: number, base: RGB, seed: number, sheet = 44): Px {
  const rust = ramp("#6e3a2c", "#8a4a30", "#a8613c");
  return new Px(w, h).rect(0, 0, w, h, (x, y) => {
    const k = [1.12, 1.2, 0.94, 0.72][x % 4];
    const r = fbm(x / 9, y / 26, 3, seed) + (y % sheet < 5 ? 0.12 : 0) + (y / h) * 0.08;
    const c = mul(base, k * (y % sheet === 0 ? 0.55 : 1) * (0.94 + hash2(x >> 2, Math.floor(y / sheet), seed) * 0.12));
    return r > 0.66 ? mix(c, mul(rust[Math.floor(hash2(x, y, seed) * 3)], k), 0.7) : c;
  });
}

/** Railing seen from the front, with gaps you can look through. */
export function railing(w: number, h: number, c: RGB, o: { gap?: number; post?: number; mid?: boolean } = {}): Px {
  const p = new Px(w, h);
  const post = o.post ?? 40;
  for (let x = 1; x < w; x += o.gap ?? 5) p.rect(x, 2, 1, h - 2, mul(c, 0.86));
  for (let x = 0; x < w; x += post) p.rect(Math.min(x, w - 2), 0, 2, h, (a) => mul(c, a % 2 ? 0.8 : 1.15));
  p.rect(0, 0, w, 1, mul(c, 1.5)).rect(0, 1, w, 1, mul(c, 0.8)).rect(0, h - 3, w, 1, c);
  if (o.mid) p.rect(0, Math.round(h * 0.42), w, 1, c);
  return p;
}

/** Climbing plant that hangs down in strands. */
export function vine(w: number, h: number, seed: number, o: { strands?: number; tones?: RGB[]; min?: number; bushy?: number; bloom?: RGB } = {}): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  const tones = o.tones ?? ramp("#1f3d2c", "#2f5a34", "#4b7c3a", "#7aa448");
  const leaf = (x: number, y: number, k: number) => {
    const c = tones[Math.max(0, Math.min(tones.length - 1, k))];
    const flip = r.chance(0.5) ? 1 : -1;
    p.set(x, y, c).set(x + flip, y, c).set(x, y + 1, c).set(x + flip, y + 1, mul(c, 0.7)).set(x - flip, y, mul(c, 0.8)).set(x, y - 1, mul(c, 1.25));
  };
  const n = o.strands ?? Math.round(w / 7);
  const strands = Array.from({ length: n }, (_, i) => ({ x: ((i + r.range(0.15, 0.85)) / n) * w, l: r.range(o.min ?? 0.25, 1) * h }));
  for (const pass of [0, 1, 2])
    for (const s of strands) {
      let x = s.x;
      for (let y = 0; y < s.l - 2; y += 2) {
        x += r.range(-0.8, 0.8);
        const thin = 1 - y / s.l;
        const wide = 1 + (o.bushy ?? 2.6) * thin;
        if (r.chance(0.78)) leaf(Math.round(x + r.range(-wide, wide)), Math.round(y + r.range(0, 2)), pass + (r.chance(0.4) ? 1 : 0));
      }
    }
  if (o.bloom) for (let i = 0; i < w * h * 0.004; i++) { const x = r.int(0, w - 2); const y = r.int(0, h - 2); if (p.alpha(x, y)) p.rect(x, y, 2, 1, o.bloom).set(x, y + 1, mul(o.bloom, 0.8)); }
  return p;
}

/** Plant in a pot. */
export function potted(seed: number, pot: RGB, w = 22, h = 28, bloom?: RGB): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  const t = ramp("#1f4230", "#2f6338", "#4f8a40", "#86b352");
  const cx = w / 2;
  for (let i = 0; i < 90; i++) {
    const a = r.range(-Math.PI, 0);
    const d = Math.sqrt(r()) * (w / 2 - 1);
    const x = Math.round(cx + Math.cos(a) * d);
    const y = Math.round(h - 11 + Math.sin(a) * d * ((h - 12) / (w / 2)));
    const c = t[Math.min(3, Math.floor((i / 90) * 3 + r()))];
    p.set(x, y, c).set(x + 1, y, c).set(x, y + 1, mul(c, 0.7));
    if (bloom && i > 70 && r.chance(0.5)) p.set(x, y, bloom).set(x + 1, y, mul(bloom, 0.8));
  }
  p.poly([[cx - 6, h - 11], [cx + 6, h - 11], [cx + 4, h], [cx - 4, h]], (x) => mul(pot, 1.15 - (x - cx + 6) * 0.05)).rect(cx - 7, h - 12, 14, 2, mul(pot, 1.2));
  return p;
}

/** Bottles, bowls and jars on kitchen shelves with paper menus above. */
export function kitchenWall(w: number, h: number, seed: number): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  p.rect(0, 0, w, h, (x, y) => mul(hex("#d9b27c"), 0.74 + 0.2 * fbm(x / 26, y / 12, 2, seed) + (x % 13 === 0 || y % 13 === 0 ? -0.08 : 0)));
  const menu = ["味噌", "塩味", "餃子", "焼飯", "替玉", "醤油", "海苔", "煮卵", "麦酒"];
  // the top is hidden by the curtain at the counter, so the menus hang low
  p.rect(0, 22, w, 2, hex("#7a4c2c"));
  for (let x = 4, i = 0; x < w - 12; x += 13, i++) {
    p.rect(x, 24, 11, 21, i % 3 === 1 ? hex("#f0d060") : hex("#f4ead0")).rect(x + 10, 24, 1, 21, hex("#b89a70"));
    text(p, "s8", menu[i % menu.length], x + 1, 26, i % 4 === 2 ? hex("#a83028") : hex("#3a2420"), { vertical: true, gap: 1 });
  }
  const glass = ramp("#3d6b4a", "#7a3b26", "#c9a24a", "#e4ded0", "#5a7f9a", "#b8483a", "#2f4f6a");
  for (let y = 62; y < h; y += 17) {
    p.rect(0, y, w, 2, hex("#6b4327")).rect(0, y + 2, w, 1, hex("#3a2418"));
    for (let x = 3; x < w - 6; ) {
      const c = r.pick(glass);
      if (r.chance(0.3)) { p.rect(x, y - 5, 8, 5, hex("#f2ead8")).rect(x, y - 4, 8, 1, hex("#c23a30")).rect(x + 1, y - 7, 6, 2, hex("#e6dcc6")); x += 10; }
      else { const bh = r.int(7, 11); p.rect(x, y - bh, 4, bh, c).rect(x + 1, y - bh - 3, 2, 3, c).rect(x, y - bh, 1, bh, mix(c, [255, 255, 255], 0.4)).rect(x, y - bh + 3, 4, 3, hex("#efe6cc")); x += 5; }
    }
  }
  return p;
}

/** A hot spring mark: a basin with three wisps of steam, as neon strokes. */
export const HOT_SPRING: Pt[][] = [
  [[1, 9], [0.4, 11], [1.6, 13.4], [4.4, 15], [8, 15.6], [11.6, 15], [14.4, 13.4], [15.6, 11], [15, 9]],
  [[4.6, 11], [3.6, 8.6], [5, 6.4], [4, 3.8]], [[8, 12], [7, 8.4], [9, 5], [7.8, 1]], [[11.6, 11], [10.8, 8.6], [12.2, 6.4], [11.4, 3.8]],
];
/** A bowl of ramen with chopsticks and steam. */
export const BOWL: Pt[][] = [
  [[0, 11], [24, 11], [22.6, 16], [19, 20.4], [15.4, 22], [8.6, 22], [5, 20.4], [1.4, 16], [0, 11]], [[9, 24], [15, 24]],
  [[4, 11], [6, 9], [8, 10.6], [10, 8.6], [12, 10.6], [14, 8.8], [16, 10.6]], [[17, 10], [25, 1]], [[20, 10.6], [27, 3]],
  [[5, 6], [4, 4], [5.6, 2], [4.8, 0]], [[10, 5.4], [9, 3.4], [10.6, 1.4], [9.8, -1]],
];

/** Draw strokes as lit tubes on a transparent ground, with the same picture as light. */
export function tubes(w: number, h: number, strokes: readonly (readonly Pt[])[], c: RGB, o: { x?: number; y?: number; k?: number; t?: number } = {}): { img: Px; emit: Px } {
  const p = new Px(w, h);
  const t = o.t ?? 2;
  for (const s of strokes) for (let i = 1; i < s.length; i++) p.taper([[(o.x ?? 0) + s[i - 1][0] * (o.k ?? 1), (o.y ?? 0) + s[i - 1][1] * (o.k ?? 1)], [(o.x ?? 0) + s[i][0] * (o.k ?? 1), (o.y ?? 0) + s[i][1] * (o.k ?? 1)]], t, t, mix(c, [255, 255, 255], 0.42));
  return { img: p, emit: p.clone() };
}
