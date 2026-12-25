import { type RGB, bayer4, mul } from "./color";
import { type Fill, type Pt, Px } from "./px";

/** Rounded numerals drawn as thick strokes, for in-scene clocks. Unit box: 10 wide, 16 tall. */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Pt[] => {
  const n = 18;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as Pt;
  });
};
const STROKES: Record<string, Pt[][]> = {
  "0": [[...arc(5, 5, 5, 5, 180, 360), ...arc(5, 11, 5, 5, 0, 180), [0, 5]]],
  "1": [[[1.6, 3.2], [5.6, 0], [5.6, 16]]],
  "2": [[...arc(5, 5, 5, 5, 190, 370), [8.6, 8.8], [0, 16], [10, 16]]],
  "3": [[...arc(4.9, 4.2, 4.6, 4.2, 205, 435), [5, 7.8], ...arc(4.9, 11.5, 5.1, 4.5, 285, 515)]],
  "4": [[[7.2, 16], [7.2, 0], [0, 11.4], [10.4, 11.4]]],
  "5": [[[9.2, 0], [1.2, 0], [0.7, 7.4], ...arc(4.9, 10.9, 5.1, 5.1, 222, 505)]],
  "6": [[[8.8, 0.4], [4.6, 2.2], [0.9, 7], ...arc(5, 11, 5, 5, 195, 555)]],
  "7": [[[0, 0], [10, 0], [4, 16]]],
  "8": [[...arc(5, 4.1, 4.3, 4.1, 90, 450)], [...arc(5, 11.9, 5, 4.1, -90, 270)]],
  "9": [[[1.2, 15.6], [5.4, 13.8], [9.1, 9], ...arc(5, 5, 5, 5, 15, 375)]],
  ":": [],
};

const near = (p: Pt, a: Pt, b: Pt) => {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vy * t);
};

/** Digits 0-9 plus the colon (last). `h` is the height in pixels and `t` the stroke thickness. */
export function numerals(h: number, t: number, fill: Fill, o: { width?: number; pad?: number; outline?: RGB; shadow?: { dx: number; dy: number; c: RGB } } = {}): Px[] {
  const pad = o.pad ?? 0;
  const k = (h - t) / 16;
  const w = o.width ?? Math.round(k * 10 + t);
  const kx = (w - t) / 10;
  const make = (ch: string, cw: number) => {
    const on = (x: number, y: number) => {
      if (ch === ":") return [0.32, 0.72].some((q) => Math.max(Math.abs(x + 0.5 - cw / 2), Math.abs(y + 0.5 - h * q)) <= t * 0.52);
      const p: Pt = [(x + 0.5 - t / 2) / kx, (y + 0.5 - t / 2) / k];
      // distances in pixels, so strokes keep an even weight
      return STROKES[ch].some((s) => s.some((b, i) => i > 0 && near([p[0] * kx, p[1] * k], [s[i - 1][0] * kx, s[i - 1][1] * k], [b[0] * kx, b[1] * k]) <= t / 2));
    };
    const p = new Px(cw + pad * 2, h + pad * 2);
    const draw = (dx: number, dy: number, f: Fill) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < cw; x++) if (on(x, y)) p.put(x + pad + dx, y + pad + dy, f);
    };
    if (o.shadow) draw(o.shadow.dx, o.shadow.dy, o.shadow.c);
    draw(0, 0, fill);
    if (o.outline) p.outline(o.outline);
    return p;
  };
  return [..."0123456789"].map((c) => make(c, w)).concat(make(":", Math.round(t * 1.5)));
}

/** Numerals bent from glass tube. `tube` is the lit glass, `halo` the light it throws on the board (additive). */
export function neonNumerals(h: number, w: number, t: number, tones: RGB[], o: { pad?: number; reach?: number; back?: RGB } = {}): { tube: Px[]; halo: Px[] } {
  const pad = o.pad ?? 9;
  const reach = o.reach ?? 4;
  const k = (h - t) / 16;
  const kx = (w - t) / 10;
  const one = (ch: string) => {
    const cw = ch === ":" ? t + 4 : w;
    const lines: Pt[][] = ch === ":" ? [0.31, 0.71].map((q) => [[cw / 2 - 0.5, h * q - 1], [cw / 2 - 0.5, h * q + 1]] as Pt[]) : STROKES[ch].map((s) => s.map(([x, y]): Pt => [t / 2 + x * kx - 0.5, t / 2 + y * k - 0.5]));
    const tube = new Px(cw + pad * 2, h + pad * 2);
    const halo = new Px(tube.w, tube.h);
    tube.each((x, y) => {
      const p: Pt = [x - pad, y - pad];
      const d = Math.min(...lines.flatMap((s) => s.slice(1).map((b, i) => near(p, s[i], b))));
      const r = ch === ":" ? t / 2 + 0.6 : t / 2;
      if (d <= r) tube.set(x, y, tones[Math.min(tones.length - 1, Math.floor((1 - d / r) * tones.length))]);
      else {
        // the tube stands off the board, so it has a shadow under the light
        if (o.back && d <= r + 1) tube.set(x, y, o.back);
        const g = Math.floor(Math.exp(-(d - r) / reach) * 6 + bayer4(x, y) * 0.95) / 6;
        if (g > 0) halo.set(x, y, mul(tones[0], g * 0.55));
      }
    });
    return { tube, halo };
  };
  const all = [..."0123456789:"].map(one);
  return { tube: all.map((a) => a.tube), halo: all.map((a) => a.halo) };
}
