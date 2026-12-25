import { type RGB, hex, mix, mul } from "./color";
import { fbm, hash2, rng } from "./noise";
import { Px } from "./px";

type Tones = { wall: RGB; shade: RGB; light: RGB; pane: RGB; lit: RGB[] };

/** Rows of Japanese city blocks, flats and houses seen against the light. `lights` holds the windows that come on at dusk. */
export function skyline(w: number, h: number, o: { seed: number; tones: Tones; min: number; max: number; wmin?: number; wmax?: number; houses?: number; detail?: number; glow?: number; sun?: number; low?: (x: number) => number }): { img: Px; lights: Px } {
  const img = new Px(w, h);
  const lights = new Px(w, h);
  const r = rng(o.seed);
  const { wall, shade, light, pane, lit } = o.tones;
  const sun = o.sun ?? w / 2;
  const d = o.detail ?? 1;
  for (let x = -20; x < w; ) {
    const bw = r.int(o.wmin ?? 22, o.wmax ?? 54);
    const lower = o.low ? o.low(x + bw / 2) : 1;
    const bh = Math.round(r.range(o.min, o.max) * lower);
    const y = h - bh;
    const tone = mix(wall, r.chance(0.5) ? shade : light, r.range(0, 0.28));
    const house = r.chance(o.houses ?? 0);
    const edgeLeft = x + bw / 2 > sun;
    if (house) {
      const hh = Math.round(r.range(0.28, 0.42) * o.max);
      const yy = h - hh;
      const peak = r.int(7, 13);
      img.poly([[x - 3, yy + 1], [x + bw * 0.5, yy - peak], [x + bw + 3, yy + 1]], (a, b) => (((b + Math.floor(a / 2)) % 3 ? mul(shade, 0.92) : mul(shade, 0.78))));
      img.line(x - 3, yy, x + bw * 0.5, yy - peak - 1, edgeLeft ? light : shade).line(x + bw * 0.5, yy - peak - 1, x + bw + 3, yy, edgeLeft ? shade : light);
      img.rect(x, yy + 1, bw, hh, tone);
      for (let k = 0; k < 2 + (bw > 34 ? 1 : 0); k++) {
        const wx = x + 5 + k * 12;
        if (wx + 7 > x + bw) break;
        img.rect(wx, yy + 7, 7, 6, pane).rect(wx + 3, yy + 7, 1, 6, tone);
        if (r.chance(0.6)) lights.rect(wx, yy + 7, 7, 6, r.pick(lit)).rect(wx + 3, yy + 7, 1, 6, mul(lit[0], 0.6));
      }
      if (r.chance(0.5)) { const ax = x + r.int(4, bw - 4); img.rect(ax, yy - peak - 6, 1, 8, shade).rect(ax - 3, yy - peak - 6, 7, 1, shade).rect(ax - 2, yy - peak - 4, 5, 1, shade); }
      x += bw + r.int(1, 6);
      continue;
    }
    img.rect(x, y, bw, bh, (a, b) => (hash2(a >> 1, b >> 1, o.seed) > 0.93 ? mul(tone, 0.94) : tone));
    // the edge nearest the sun catches light, the far side stays in shade
    const side = Math.max(2, Math.round(bw * 0.2));
    img.rect(edgeLeft ? x + bw - side : x, y, side, bh, mix(tone, shade, 0.65));
    img.rect(edgeLeft ? x : x + bw - 1, y, 1, bh, light).rect(x, y, bw, 1, light);
    const balcony = r.chance(0.4);
    const sx = r.pick([5, 6, 7]);
    const sy = r.pick([6, 7, 8]);
    const mx = 3;
    for (let b = y + 5; b < h - 3; b += sy) {
      if (balcony && d > 0.5) img.rect(x + 1, b + sy - 3, bw - 2, 1, mix(tone, light, 0.35));
      for (let a = x + mx; a + 3 <= x + bw - 2; a += sx) {
        if (hash2(a, b, o.seed + 3) < 0.1) continue;
        img.rect(a, b, 3, sy > 6 ? 4 : 3, pane);
        const q = hash2(a, b, o.seed + 9);
        if (q < (o.glow ?? 0.4)) lights.rect(a, b, 3, sy > 6 ? 4 : 3, lit[Math.floor(q * 97) % lit.length]);
      }
    }
    // things on the roof
    const roof = r.int(0, 4);
    if (roof === 0) { const tx = x + r.int(4, Math.max(5, bw - 14)); img.rect(tx + 1, y - 4, 1, 4, shade).rect(tx + 8, y - 4, 1, 4, shade).rect(tx, y - 13, 10, 9, mix(tone, shade, 0.3)).rect(tx + 1, y - 14, 8, 1, light).rect(edgeLeft ? tx : tx + 9, y - 13, 1, 9, light); }
    else if (roof === 1) { const tx = x + r.int(3, bw - 5); const ah = r.int(9, 22); img.rect(tx, y - ah, 1, ah, shade); for (let k = 0; k < 3; k++) img.rect(tx - 3 + k, y - ah + 2 + k * 3, 7 - k * 2, 1, shade); if (d > 0.5) lights.rect(tx, y - ah - 1, 1, 2, hex("#ff5a4a")); }
    else if (roof === 2) img.rect(x + 3, y - 6, Math.round(bw * 0.4), 6, mix(tone, shade, 0.4)).rect(x + 3, y - 7, Math.round(bw * 0.4), 1, light);
    else if (roof === 3 && d > 0.6 && bw > 26) { img.rect(x + 4, y - 15, bw - 8, 12, mul(shade, 0.9)).frame(x + 4, y - 15, bw - 8, 12, tone); for (let k = x + 6; k < x + bw - 5; k += 6) img.rect(k, y - 3, 1, 3, shade); lights.rect(x + 6, y - 13, bw - 12, 8, (a, b) => (fbm(a / 5, b / 4, 2, o.seed) > 0.5 ? lit[1 % lit.length] : mul(lit[0], 0.7))); }
    x += bw + (r.chance(0.3) ? r.int(1, 7) : 0);
  }
  return { img, lights };
}

/** Commuter train with lit windows. */
export function train(cars: number, body: RGB, stripe: RGB, lit: RGB): Px {
  const cw = 58;
  const p = new Px(cars * cw, 19);
  for (let i = 0; i < cars; i++) {
    const x = i * cw;
    p.rect(x + 1, 2, cw - 2, 13, body).rect(x + 2, 1, cw - 4, 1, mul(body, 1.15)).rect(x + 1, 12, cw - 2, 2, stripe).rect(x + 1, 4, cw - 2, 1, mul(body, 0.92));
    for (const [a, w] of [[4, 7], [20, 7], [31, 7], [47, 7]] as const) p.rect(x + a, 5, w, 5, lit).rect(x + a, 5, w, 1, mix(lit, [255, 255, 255], 0.5));
    for (const a of [13, 40]) p.rect(x + a, 4, 5, 10, mul(body, 0.86)).rect(x + a + 1, 5, 3, 4, lit).rect(x + a + 2, 4, 1, 10, mul(body, 0.7));
    for (const a of [8, 13, 43, 48]) p.rect(x + a, 15, 3, 3, hex("#1a1230"));
    p.rect(x + 1, 15, cw - 2, 1, mul(body, 0.4)).rect(x + 20, 0, 9, 1, mul(body, 0.5));
    if (i) p.rect(x - 1, 5, 2, 8, mul(body, 0.35));
  }
  return p;
}

/** Broadcasting mast of painted steel, narrow at the top. `lights` is what shines on it at night. */
export function mast(h: number, foot: number, steel: RGB, light: RGB): { img: Px; lights: Px } {
  const w = foot * 2 + 3;
  const img = new Px(w, h);
  const lights = new Px(w, h);
  const cx = foot + 1;
  const half = (y: number) => 1 + Math.pow(Math.max(0, y - h * 0.16) / (h * 0.84), 1.8) * foot;
  for (let y = 0; y < h; y++) {
    if (y < h * 0.16) { img.set(cx, y, steel); continue; }
    const s = half(y);
    const step = Math.max(5, Math.round(s * 0.9));
    const u = (y % step) / step;
    const l = Math.round(cx - s);
    const r = Math.round(cx + s);
    img.rect(l, y, s > 8 ? 2 : 1, 1, steel).rect(r - (s > 8 ? 1 : 0), y, s > 8 ? 2 : 1, 1, mul(steel, 0.75));
    img.set(Math.round(cx - s + 2 * s * u), y, mul(steel, 0.8)).set(Math.round(cx + s - 2 * s * u), y, mul(steel, 0.65));
    if (y % step === 0) img.rect(l, y, r - l, 1, mul(steel, 0.9));
    const k = 0.45 + 0.55 * (y / h);
    lights.rect(l, y, 1, 1, light, k).rect(r, y, 1, 1, light, k * 0.8);
    if (y % step === 0) lights.rect(l, y, r - l, 1, light, k * 0.7);
  }
  for (const [q, k] of [[0.4, 5], [0.68, 11]] as const) {
    const y = Math.round(h * q);
    img.rect(cx - k, y, k * 2 + 1, 5, mix(steel, [255, 240, 230], 0.5)).rect(cx - k, y + 4, k * 2 + 1, 1, mul(steel, 0.6));
    lights.rect(cx - k, y + 1, k * 2 + 1, 2, [255, 236, 190]);
  }
  lights.rect(cx - 1, 0, 2, 2, hex("#ff5a4a"));
  return { img, lights };
}
