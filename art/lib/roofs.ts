import { type RGB, hex, mix, mul, ramp } from "./color";
import { text } from "./font";
import { hash2, rng } from "./noise";
import { Px } from "./px";

/**
 * People for the rows of buildings that skyline() draws: curtains, lamps and somebody at the windows, air
 * conditioners under them, and what every flat roof carries. No building and no window moves.
 */
type City = { img: Px; lights: Px };
type Lived = {
  seed: number;
  /** The colours the row was drawn with */
  tones: { shade: RGB; light: RGB; pane: RGB };
  /** 0..1, how much there is on the roofs */
  roofs?: number;
  /** How many neon signs hang on the walls */
  signs?: number;
  neon?: readonly RGB[];
  /** Rows of small windows from far away: only what fits in three pixels */
  far?: boolean;
};

const WORDS = ["酒", "湯", "薬", "本", "茶", "米", "花", "寿司", "旅館", "質", "食堂", "歯科", "書店"];
const NEON = ramp("#ff6fa8", "#5fe0ff", "#ffd05a", "#8affb0", "#ff9a5a");
const WHITE: RGB = [255, 255, 255];

export function inhabited<C extends City>(city: C, o: Lived): C {
  const { img, lights } = city, { shade, light, pane } = o.tones, r = rng(o.seed), neon = o.neon ?? NEON;
  const is = (x: number, y: number, c: RGB) => { if (!img.alpha(x, y)) return false; const a = img.get(x, y); return Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) + Math.abs(a[2] - c[2]) < 8; };

  // ── windows ──
  for (let y = 1; y < img.h - 3; y++) for (let x = 1; x < img.w - 3; x++) {
    if (!is(x, y, pane) || is(x - 1, y, pane) || is(x, y - 1, pane)) continue;
    let w = 1, h = 1;
    while (w < 9 && is(x + w, y, pane)) w++;
    while (h < 9 && is(x, y + h, pane)) h++;
    if (w < 3 || w > 8 || h < 3 || h > 8) continue;
    const q = hash2(x, y, o.seed), foot = y + h;
    if (lights.alpha(x, y)) {
      const c = lights.get(x, y);
      if (q < 0.2) lights.rect(x + (q < 0.1 ? 0 : w - 1), y, 1, h, mul(c, 0.62));
      else if (q < 0.36) lights.rect(x, y, w, h > 3 && q < 0.28 ? 2 : 1, mul(c, 0.6));
      else if (q < 0.46) lights.rect(x + 1, foot - 2, 1, 2, mul(c, 0.36));
      else if (q < 0.58) lights.set(x + 1, y, mix(c, WHITE, 0.65));
    } else if (q < 0.3) { img.set(x, y, mix(pane, light, 0.45)); if (h > 3) img.set(x + 1, y, mix(pane, light, 0.22)).set(x, y + 1, mix(pane, light, 0.22)); }
    if (o.far || is(x, foot, pane) || !img.alpha(x, foot + 1)) continue;
    const wall = img.get(x, foot);
    if (q > 0.58 && q < 0.74 && !is(x + 1, foot + 1, pane)) img.rect(x, foot, 3, 2, mix(wall, hex("#efe6f0"), 0.34)).set(x + 1, foot + 1, mul(shade, 0.7));
    else if (q > 0.86) img.rect(x, foot, w, 1, mix(wall, light, 0.45));
  }

  // ── roofs ──
  const top = (x: number) => { let y = 0; while (y < img.h && !img.alpha(x, y)) y++; return y; };
  const steel = mix(shade, light, 0.3), dark = mul(shade, 0.78), cloth = ramp("#f2dfe6", "#e0909a", "#8fb0d8", "#e8c987", "#8fc0a8");
  const things: { w: number; high: number; draw: (x: number, y: number) => void }[] = [
    { w: 6, high: 4, draw: (x, y) => void img.rect(x, y - 3, 5, 3, steel).rect(x, y - 4, 5, 1, light).set(x + 1, y - 2, dark).set(x + 3, y - 2, dark) },
    { w: 4, high: 6, draw: (x, y) => { const h = r.int(3, 5); img.rect(x + 1, y - h, 1, h, steel).rect(x, y - h - 1, 3, 1, light); } },
    { w: 11, high: 9, draw: (x, y) => { img.rect(x, y - 7, 10, 7, mix(shade, light, 0.14)).rect(x - 1, y - 8, 12, 1, light).rect(x + 6, y - 5, 3, 5, dark); if (r.chance(0.7)) lights.rect(x + 7, y - 6, 1, 1, hex("#ffe0a0")).rect(x + 1, y - 5, 3, 2, hex("#ffcf80")); } },
    { w: 6, high: 6, draw: (x, y) => void img.rect(x + 2, y - 2, 1, 2, steel).ellipse(x + 2.5, y - 4, 2.4, 2.4, light).set(x + 3, y - 4, dark) },
    { w: 3, high: 16, draw: (x, y) => { const h = r.int(7, 13); img.rect(x + 1, y - h, 1, h, steel); for (let i = 0; i < 2; i++) img.rect(x, y - h + 2 + i * 2, 3, 1, steel); lights.set(x + 1, y - h - 1, hex("#ff5a4a")); } },
    { w: 16, high: 7, draw: (x, y) => { img.rect(x, y - 6, 1, 6, steel).rect(x + 15, y - 6, 1, 6, steel).rect(x, y - 6, 16, 1, steel); for (let i = 2; i < 14; i += r.int(2, 4)) img.rect(x + i, y - 5, 2, r.int(2, 4), mix(r.pick(cloth), shade, 0.35)); } },
    { w: 11, high: 13, draw: (x, y) => { img.rect(x + 1, y - 4, 1, 4, steel).rect(x + 8, y - 4, 1, 4, steel).rect(x, y - 11, 10, 7, mix(shade, light, 0.2)).rect(x, y - 12, 10, 1, light).rect(x + 7, y - 11, 1, 7, dark); } },
    { w: 15, high: 5, draw: (x, y) => { img.rect(x, y - 4, 15, 1, steel); for (let i = 0; i < 15; i += 2) img.rect(x + i, y - 3, 1, 3, mix(shade, light, 0.12)); } },
  ];
  for (let x = 0; x < img.w; ) {
    const y = top(x);
    let n = 1;
    while (x + n < img.w && top(x + n) === y) n++;
    // no roof, a slope, or the top of a lit board
    if (n >= 9 && y > 6 && y < img.h - 6 && !lights.alpha(x + 3, y + 3)) {
      for (let at = x + r.int(1, 4); at < x + n - 4; ) {
        const t = r.pick(things);
        if (r() > (o.roofs ?? 0.6) || t.w > x + n - at || t.high > y || (o.far && t.w > 6)) { at += r.int(3, 8); continue; }
        t.draw(at, y);
        at += t.w + r.int(1, 6);
      }
    }
    x += n;
  }

  // ── signs that stick out of the walls ──
  for (let i = 0, tries = 0; i < (o.signs ?? 0) && tries < 400; tries++) {
    const s = r.pick(WORDS), h = s.length * 9 + 3, x = r.int(4, img.w - 16), y = r.int(4, img.h - h - 6);
    // it needs a wall behind all of it, and a dark one
    let ok = true;
    for (const [a, b] of [[0, -3], [10, -3], [0, h], [10, h], [5, h >> 1]] as const) if (!img.alpha(x + a, y + b)) ok = false;
    if (!ok) continue;
    const c = r.pick(neon);
    img.rect(x, y, 11, h, mul(shade, 0.42)).frame(x, y, 11, h, mix(c, shade, 0.6));
    lights.rect(x, y, 11, h, mix(mul(shade, 0.4), c, 0.16)).frame(x, y, 11, h, mix(c, WHITE, 0.12));
    text(img, "s8", s, x + 2, y + 2, mix(c, shade, 0.5), { vertical: true, gap: 1 });
    text(lights, "s8", s, x + 2, y + 2, mix(c, WHITE, 0.5), { vertical: true, gap: 1 });
    i++;
  }
  return city;
}
