import { type RGB, hex, mix, mul, ramp } from "./color";
import { house } from "./furniture";
import { hash2, rng } from "./noise";
import { type Pt, Px } from "./px";
import type { Painted } from "./street";

/** Things you find in an old coffee house. */

/** A cup and saucer from the side, each with its own pattern. The saucer stands on the last row. */
export function cup(c: RGB, band: RGB, seed: number, o: { handle?: -1 | 1 } = {}): Px {
  const p = new Px(20, 14);
  const s = o.handle ?? 1;
  const x0 = 4;
  p.poly([[x0, 1], [x0 + 12, 1], [x0 + 10.5, 9], [x0 + 8, 11], [x0 + 4, 11], [x0 + 1.5, 9]], (x) => mul(c, x < x0 + 3 ? 1.12 : x > x0 + 8 ? 0.76 : 0.98));
  p.rect(x0, 1, 12, 1, mul(c, 1.2)).rect(x0 + 1, 4, 10, 1, band);
  if (seed % 3 === 0) for (let i = 0; i < 3; i++) p.rect(x0 + 2 + i * 3, 6, 2, 2, band);
  else if (seed % 3 === 1) p.rect(x0 + 1, 6, 10, 1, band);
  const hx = s > 0 ? x0 + 12 : x0 - 3;
  p.rect(hx, 3, 3, 1, mul(c, 0.9)).rect(s > 0 ? hx + 2 : hx, 4, 1, 3, mul(c, 0.8)).rect(hx, 7, 3, 1, mul(c, 0.7));
  return p.poly([[1, 11], [19, 11], [15, 14], [5, 14]], (x) => mul(c, x < 7 ? 1.05 : 0.8)).rect(1, 11, 18, 1, mul(c, 1.15));
}

/** Shelf contents: cups, jars of beans, tins and bottles standing on the bottom row. */
export function pantry(w: number, h: number, seed: number, kind: "cups" | "jars" | "mixed" = "mixed"): Px {
  const p = new Px(w, h);
  const r = rng(seed);
  const glaze = ramp("#f4ecdc", "#e8d8c0", "#8fb4c8", "#d87a5a", "#4a6a8a", "#c8a24a", "#7a9a6a", "#f0e4e8");
  const bands = ramp("#b8453a", "#3a5a9a", "#c99a3a", "#4a7a5a", "#6a3a5a");
  for (let x = 1; x < w - 14; ) {
    const k = kind === "cups" ? 0 : kind === "jars" ? 1 + r.int(0, 2) : r.int(0, 3);
    if (k === 0) { p.blit(cup(r.pick(glaze), r.pick(bands), r.int(0, 9), { handle: r.chance(0.8) ? 1 : -1 }), x, h - 14); x += 21; }
    else if (k === 1) {
      // glass jar with a brass lid, full of beans
      const t = Math.min(h, r.int(18, 25));
      const bean = r.pick(ramp("#4a2a1c", "#6a3c24", "#331c14"));
      p.rect(x + 1, h - t + 4, 13, t - 4, (a, b) => (b < h - t + 8 ? hex("#8a7a6a") : mul(bean, 0.7 + hash2(a, b, seed) * 0.8))).rect(x + 1, h - t + 4, 1, t - 4, hex("#c8b8a0")).rect(x + 3, h - t + 6, 1, t - 9, mix(bean, [255, 240, 210], 0.5));
      p.rect(x, h - t, 15, 4, hex("#c9973f")).rect(x, h - t, 15, 1, hex("#f0c878")).rect(x + 4, h - 10, 7, 5, hex("#f0e4c8"));
      x += 17;
    } else if (k === 2) { const c = r.pick(ramp("#8a2f2a", "#2f5a4a", "#c8963a", "#3a3f6a")); const t = Math.min(h, r.int(14, 20)); p.rect(x, h - t, 13, t, (a) => mul(c, a < x + 3 ? 1.2 : a > x + 9 ? 0.7 : 1)).rect(x, h - t, 13, 1, mul(c, 1.6)).rect(x, h - t + 4, 13, 6, hex("#ecd9ae")).rect(x + 3, h - t + 6, 7, 1, mul(c, 0.8)); x += 15; }
    else { const c = r.pick(ramp("#3f6a4a", "#7a4a26", "#9a3a34", "#c8b070")); const t = Math.min(h, r.int(22, 28)); p.rect(x + 1, h - t + 9, 7, t - 9, (a) => mul(c, a < x + 3 ? 1.35 : 0.9)).rect(x + 3, h - t, 3, 10, c).rect(x + 3, h - t, 3, 2, hex("#c9973f")).rect(x + 1, h - t + 13, 7, 6, hex("#efe2c0")); x += 10; }
  }
  return p;
}

/** Glass siphon on its stand. `level` 0..1 is how much coffee has gone up into the top. The flame is drawn by the site. */
export function siphon(level: number): Px {
  const p = new Px(34, 62);
  const glass = hex("#a8c4cc");
  const brown = (x: number, y: number) => mul(hex("#6a3418"), 0.8 + hash2(x, y, 3) * 0.3 + (x < 14 ? 0.3 : 0));
  p.rect(4, 58, 24, 4, hex("#3a2418")).rect(4, 58, 24, 1, hex("#8a5a34")).rect(26, 16, 3, 43, hex("#b8893a")).rect(26, 16, 1, 43, hex("#f0c878")).rect(16, 24, 11, 3, hex("#4a2c1c"));
  p.ellipse(15, 37, 9.4, 9.4, glass).ellipse(15, 37, 8, 8, (x, y) => (y > 46 - (1 - level) * 15 ? brown(x, y) : mix(hex("#4a3a34"), glass, 0.3)));
  p.poly([[6, 2], [24, 2], [23, 18], [18, 25], [12, 25], [7, 18]], glass).poly([[7, 3], [23, 3], [22, 17], [17, 24], [13, 24], [8, 17]], (x, y) => (y > 23 - level * 17 ? (y < 25 - level * 17 ? hex("#c8925a") : brown(x, y)) : mix(hex("#4a3a34"), glass, 0.3)));
  p.rect(5, 1, 20, 1, hex("#e4f4f8")).rect(9, 5, 1, 12, hex("#e4f4f8")).rect(9, 33, 1, 6, hex("#e4f4f8")).rect(14, 24, 3, 5, glass);
  return p.rect(11, 53, 8, 5, hex("#c9973f")).rect(12, 51, 6, 2, hex("#8a6428"));
}

/** Lamp of coloured glass held by lead, lit from inside. */
export function tiffany(w: number, h: number, seed: number, tones: RGB[]): Painted {
  const img = new Px(w, h);
  const e = new Px(w, h);
  img.each((x, y) => {
    const v = (y + 0.5) / h;
    const half = (0.16 + 0.84 * Math.sqrt(Math.min(1, v * 1.12))) * (w / 2);
    const u = (x + 0.5 - w / 2) / half;
    if (Math.abs(u) > 1) return;
    const row = Math.floor(v * 5);
    const n = 5 + row * 2;
    const a = Math.asin(u) / Math.PI + 0.5;
    const cell = Math.floor(a * n + (row % 2) * 0.5);
    const lead = Math.abs(((v * 5) % 1) - 0.02) < 5 / h * 0.6 || Math.abs(((a * n + (row % 2) * 0.5) % 1) - 0.03) < 0.09;
    const c = lead ? hex("#2a1a14") : mul(tones[Math.floor(hash2(cell, row, seed) * tones.length)], 0.86 + 0.2 * Math.cos(u * 1.4) - Math.abs(u) * 0.14);
    img.set(x, y, c);
    if (!lead) e.set(x, y, [255, 255, 255]);
  });
  for (let x = 0; x < w; x++) for (let y = h - 1; y > h - 5; y--) if (img.alpha(x, y) && y > h - 3) img.set(x, y, hex("#4a3018"));
  return { img, emit: e };
}

/** Jukebox with an arch of light. The arch belongs to its own light group; the site cycles its colour. */
export function jukebox(): { body: Px; arch: Px } {
  const w = 96;
  const h = 164;
  const body = new Px(w, h);
  const arch = new Px(w, h);
  const wood = hex("#6a3520");
  const inside = (x: number, y: number, m: number) => (y < 48 ? Math.hypot((x + 0.5 - w / 2) / (w / 2 - m), (y + 0.5 - 48) / (48 - m)) <= 1 : x >= m && x < w - m);
  body.each((x, y) => { if (inside(x, y, 0)) body.set(x, y, mul(wood, (x < 6 ? 1.3 : x > w - 7 ? 0.7 : 1) * (0.9 + hash2(x >> 1, y >> 4, 4) * 0.2))); });
  for (let y = 0; y < 132; y++) for (let x = 0; x < w; x++) { const on = inside(x, y, 5) && !inside(x, y, 14); if (on) { body.set(x, y, hex("#ffe0c0")); arch.set(x, y, inside(x, y, 8) && !inside(x, y, 11) ? [255, 255, 255] : [210, 210, 210]); } else if (inside(x, y, 14) && !inside(x, y, 16)) body.set(x, y, hex("#d8b060")); }
  // window with the record, titles and the grille
  body.each((x, y) => { if (inside(x, y, 17) && y < 66) body.set(x, y, mix(hex("#3a1420"), hex("#8a2c34"), y / 66)); });
  body.ellipse(48, 44, 17, 6, hex("#17121a")).ellipse(48, 44, 5, 2, hex("#e8503c")).ellipse(48, 44, 11, 4, hex("#2a2430")).ellipse(48, 44, 5, 2, hex("#e8503c")).line(68, 30, 57, 43, hex("#e4d8c0"), 2);
  body.rect(17, 66, 62, 24, hex("#f0e2be"));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) body.rect(19 + i * 20, 68 + j * 5, 18, 4, hex("#fffaf0")).rect(20 + i * 20, 70 + j * 5, 9 + ((i * 5 + j * 3) % 7), 1, i % 2 ? hex("#b83a40") : hex("#3a4a8a"));
  body.rect(17, 91, 62, 5, hex("#c8b48a"));
  for (let i = 0; i < 10; i++) body.rect(20 + i * 6, 92, 4, 3, i === 6 ? hex("#e8503c") : hex("#fff8e8"));
  body.rect(17, 98, 62, 56, (x, y) => (((x + y) % 8 === 0 || (x - y + 200) % 8 === 0) ? hex("#d8a84a") : hex("#5a1f22")));
  body.ellipse(48, 126, 13, 13, hex("#c9973f")).ellipse(48, 126, 10, 10, hex("#f0d08a")).ellipse(48, 126, 7, 7, hex("#7a2a28"));
  return { body: body.rect(4, 156, w - 8, 8, hex("#2c1810")), arch };
}

export type Barman = { shirt: RGB; vest: RGB; hair: RGB };
/** The master behind his counter, from the head to the hips. Polishes a cup, or pours from a long-necked kettle. */
export function master(pose: "polish" | "pour", f: number, l: Barman, light: RGB): Px {
  const p = new Px(92, 100);
  const skin = hex("#e2ab86");
  const cx = 42;
  const b = f % 2;
  const sh = (c: RGB, k = 1): RGB => [(c[0] * light[0] * k) / 255, (c[1] * light[1] * k) / 255, (c[2] * light[2] * k) / 255];
  const far = (pts: Pt[], w0: number, w1: number, c: RGB) => p.taper(pts, w0, w1, c);
  // torso
  p.poly([[cx - 8, 43], [cx + 8, 43], [cx + 20, 49], [cx + 21, 74], [cx + 17, 100], [cx - 17, 100], [cx - 21, 74], [cx - 20, 49]], (x) => sh(l.shirt, x < cx - 12 ? 1.02 : x > cx + 12 ? 0.76 : 0.94));
  p.poly([[cx - 11, 46], [cx - 4, 44], [cx, 62], [cx + 4, 44], [cx + 11, 46], [cx + 15, 100], [cx - 15, 100]], (x) => sh(l.vest, x < cx - 6 ? 1.25 : x > cx + 6 ? 0.75 : 1));
  p.poly([[cx - 5, 43], [cx + 5, 43], [cx, 60]], sh(l.shirt));
  p.poly([[cx - 7, 44], [cx, 47], [cx + 7, 44], [cx + 7, 50], [cx, 48], [cx - 7, 50]], sh(hex("#9a2430")));
  for (const y of [68, 78, 88]) p.rect(cx, y, 2, 2, sh(hex("#d8b060")));
  p.rect(cx - 15, 90, 30, 10, sh(hex("#f0e8d8"), 0.94)).rect(cx - 15, 90, 30, 1, sh(hex("#ffffff")));
  // head: grey temples, glasses and a moustache
  p.rect(cx - 5, 36, 10, 9, sh(skin, 0.76));
  p.ellipse(cx, 25, 12, 14.4, (x) => sh(skin, x > cx + 6 ? 0.82 : 1)).ellipse(cx - 12, 27, 2.4, 3.6, sh(skin, 0.9)).ellipse(cx + 12, 27, 2.4, 3.6, sh(skin, 0.74));
  p.poly([[cx - 13, 24], [cx - 13.6, 14], [cx - 8, 7], [cx + 2, 5], [cx + 10, 8], [cx + 13.6, 15], [cx + 13, 24], [cx + 10.6, 17], [cx + 4, 13], [cx - 6, 14], [cx - 10.6, 18]], (x, y) => sh(l.hair, hash2(x >> 1, 3, 5) > 0.66 ? 0.8 : y < 10 ? 1.2 : 1));
  for (const s of [-1, 1]) { p.rect(cx + s * 6 - 1, 25, 3, f === 3 ? 1 : 2, hex("#2a1c20")).rect(cx + s * 6 - 3, 20, 6, 1, sh(l.hair, 0.8)); p.frame(cx + s * 6 - 4, 22, 8, 7, sh(hex("#c9a24a"))); }
  p.rect(cx - 2, 24, 4, 1, sh(hex("#c9a24a"))).rect(cx - 1, 29, 3, 2, sh(skin, 0.8));
  p.poly([[cx - 7, 34], [cx, 31.4], [cx + 7, 34], [cx + 4, 35.4], [cx, 34], [cx - 4, 35.4]], sh(l.hair, 1.1));
  if (pose === "polish") {
    far([[cx + 17, 53], [cx + 22, 70], [cx + 8, 76]], 11, 8, sh(l.shirt, 0.82));
    far([[cx - 17, 53], [cx - 23, 70], [cx - 7, 73 + b]], 11, 8, sh(l.shirt, 1.04));
    p.poly([[cx - 8, 67], [cx + 6, 67], [cx + 4, 79], [cx - 6, 79]], (x) => mul(hex("#fff8ee"), x > cx ? 0.78 : 1)).rect(cx - 8, 70, 13, 1, hex("#b8453a"));
    p.poly([[cx - 2 + b * 2, 66], [cx + 10, 67], [cx + 12, 78 + b], [cx + 4, 82], [cx + b, 76]], sh(hex("#f4f0e4")));
    p.ellipse(cx - 8, 75, 4, 4, sh(skin)).ellipse(cx + 8, 74 + b, 4, 4, sh(skin, 0.86));
  } else {
    far([[cx - 17, 53], [cx - 24, 68], [cx - 20, 84]], 11, 8, sh(l.shirt, 1.02));
    p.ellipse(cx - 20, 86, 4, 4, sh(skin));
    far([[cx + 17, 53], [cx + 26, 62 - b], [cx + 30, 52 - b]], 11, 8, sh(l.shirt, 0.86));
    p.poly([[cx + 26, 44 - b], [cx + 40, 44 - b], [cx + 43, 58 - b], [cx + 23, 58 - b]], (x) => mul(hex("#c8d0d4"), x < cx + 30 ? 1.1 : x > cx + 37 ? 0.6 : 0.85)).rect(cx + 29, 41 - b, 8, 3, hex("#8a949c"));
    p.path([[cx + 24, 54 - b], [cx + 17, 50 - b], [cx + 14, 57 - b]], hex("#aab4ba"), 2);
    p.ellipse(cx + 32, 51 - b, 4, 4.4, sh(skin, 0.95));
  }
  return p.rim(0, -1, (c) => mix(c, hex("#ffdca0"), 0.42)).rim(-1, 0, (c) => mix(c, hex("#ffdca0"), 0.18));
}

/** Upright wooden shelf unit against the wall, painted flat; the boards themselves are boxes in the scene. */
export const backboard = (w: number, h: number, c: RGB, seed: number) => house(w, h, c, seed, { upright: true, board: 12 });
