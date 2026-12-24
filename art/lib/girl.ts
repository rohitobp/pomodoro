import { type RGB, hex, mix, mul } from "./color";
import { Px, type Pt } from "./px";

export type Outfit = { hair: RGB; shine: RGB; skin: RGB; knit: RGB; skirt: RGB; scarf?: RGB; sock: RGB; shoe: RGB; cups?: RGB };

/** Everyday colours; scenes shift them to their own light. */
export const OUTFIT: Outfit = { hair: hex("#4a2f45"), shine: hex("#a8627a"), skin: hex("#eeb49a"), knit: hex("#efe0cf"), skirt: hex("#3b4276"), scarf: hex("#d9434a"), sock: hex("#f0eaf4"), shoe: hex("#5a3440"), cups: hex("#4ccbc4") };

/**
 * Student seen from behind, leaning on a railing. Flat cel shading: `base` is her in the shade,
 * `sun` the light a low sun adds along her right and upper edges.
 */
export function girl(frame: number, frames: number, o: { outfit?: Outfit; ambient: RGB; rim: RGB }): { base: Px; sun: Px } {
  const W = 104;
  const H = 150;
  const ox = 38;
  const oy = 144;
  const c = o.outfit ?? OUTFIT;
  const ph = (frame / frames) * Math.PI * 2;
  const wave = (lag: number, k = 1) => Math.sin(ph - lag) * k;
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [ox + x, oy + y]);
  /** Colour as seen in the shade of the evening. */
  const sh = (q: RGB, k = 1): RGB => mul([(q[0] * o.ambient[0]) / 255, (q[1] * o.ambient[1]) / 255, (q[2] * o.ambient[2]) / 255], k);
  const p = new Px(W, H);
  const part = (draw: (q: Px) => void) => {
    const q = new Px(W, H);
    draw(q);
    return q;
  };
  const put = (q: Px, line = true) => {
    if (line) q.each((x, y, i) => {
      // a darker line where one shape overlaps another
      if (q.d[i + 3] || !p.alpha(x, y)) return;
      if (q.alpha(x - 1, y) || q.alpha(x + 1, y) || q.alpha(x, y - 1) || q.alpha(x, y + 1)) p.set(x, y, mul(p.get(x, y), 0.62));
    });
    p.blit(q, 0, 0);
  };

  // ── legs ──
  const leg = (skin: Pt[], sock: Pt[], shoe: Pt[], dark: number) => {
    put(part((q) => q.poly(at(skin), sh(c.skin, dark))));
    put(part((q) => { q.poly(at(sock), sh(c.sock, dark)); q.poly(at([[sock[0][0] - 1, sock[0][1]], [sock[1][0] + 1, sock[1][1]], [sock[1][0] + 1, sock[1][1] + 3], [sock[0][0] - 1, sock[0][1] + 3]]), sh(c.sock, dark * 0.86)); }));
    put(part((q) => q.poly(at(shoe), sh(c.shoe, dark))));
  };
  leg([[3, -44], [13, -44], [14, -32], [16, -22], [10, -21], [6, -32]], [[9, -25], [16, -26], [19, -14], [19, -5], [13, -4], [11, -14]], [[12, -6], [20, -7], [22, -2], [20, 1], [14, 1]], 0.86);
  leg([[-13, -44], [-1, -44], [-2, -31], [-3, -21], [-11, -21], [-12, -31]], [[-12, -25], [-3, -25], [-3, -14], [-4, -4], [-10, -4], [-11, -14]], [[-12, -6], [-3, -6], [-2, -1], [-4, 1], [-14, 1], [-15, -2]], 1);

  // ── skirt: pleats fan out and the hem lifts in the wind ──
  const N = 9;
  const top = (i: number): Pt => [-12.5 + (i / N) * 25.5, -73];
  const hem = (i: number): Pt => {
    const t = i / N;
    return [-19 + t * 39 + 2.5 * t + wave(t * 2.2, 1.6) * (0.4 + t), -32 + Math.sin(t * Math.PI) * 2.4 - t * 1.8 + wave(t * 2.8 + 0.5, 1.7) * (0.2 + t)];
  };
  put(part((q) => {
    for (let i = 0; i < N; i++) {
      const [a, b, d, e] = [top(i), top(i + 1), hem(i + 1), hem(i)];
      const m: Pt = [e[0] + (d[0] - e[0]) * 0.62, e[1] + (d[1] - e[1]) * 0.62 + 0.8];
      const n: Pt = [a[0] + (b[0] - a[0]) * 0.62, a[1]];
      const body = 0.82 + 0.24 * (i / N);
      q.poly(at([a, n, m, e]), sh(c.skirt, body * 1.12)).poly(at([n, b, d, m]), sh(c.skirt, body * 0.68));
      q.line(ox + e[0], oy + e[1] - 3, ox + m[0], oy + m[1] - 3, sh(c.sock, 0.86)).line(ox + m[0], oy + m[1] - 3, ox + d[0], oy + d[1] - 3, sh(c.sock, 0.6));
    }
  }));

  // ── knitted cardigan ──
  const knit = (x: number, y: number, k: number): RGB => sh(c.knit, k * ((x + (y % 4 < 2 ? 0 : 1)) % 3 === 0 && y % 2 ? 0.94 : 1));
  const sleeve = (pts: Pt[], fold: Pt[], k: number) => put(part((q) => q.poly(at(pts), (x, y) => knit(x, y, k)).poly(at(fold), sh(c.knit, k * 0.78))));
  sleeve([[-13, -102], [-19, -99], [-26, -90], [-29, -85], [-26, -81], [-14, -83], [-11, -92]], [[-14, -89], [-24, -84], [-26, -81], [-14, -82]], 0.94);
  sleeve([[13, -102], [20, -99], [27, -91], [31, -86], [28, -82], [15, -84], [11, -93]], [[15, -90], [25, -85], [28, -82], [15, -83]], 1);
  put(part((q) => {
    q.poly(at([[-10, -106], [-15, -102], [-15.5, -92], [-13.5, -80], [-14.5, -66], [15, -66], [14, -80], [15.5, -92], [15.5, -102], [10, -106]]), (x, y) => knit(x, y, 1));
    // folds: under the arms, down the spine and gathering above the hem
    q.poly(at([[-15, -96], [-11, -90], [-12, -78], [-14, -70], [-15, -80]]), sh(c.knit, 0.8));
    q.poly(at([[-2, -98], [0, -96], [-1, -80], [-3, -72], [-4, -84]]), sh(c.knit, 0.88));
    q.poly(at([[-12, -72], [-2, -69], [9, -71], [14, -74], [14, -68], [-14, -68]]), sh(c.knit, 0.86));
    q.poly(at([[15, -96], [11, -92], [12, -84], [15, -86]]), sh(c.knit, 0.84));
  }));
  put(part((q) => q.poly(at([[-15, -67], [15.5, -67], [15, -62], [-14.5, -62]]), (x) => sh(c.knit, x % 2 ? 0.92 : 0.72))));

  // ── scarf ──
  if (c.scarf) {
    const red = c.scarf;
    const ribbon = (y0: number, len: number, rise: number, lag: number, k: number) => {
      const mid = (t: number): Pt => [8 + t * len, y0 + rise * t + Math.sin(t * 5.2 - ph + lag) * 5.2 * Math.pow(t, 0.8)];
      put(part((q) => {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const a = mid(i / n);
          const b = mid((i + 1) / n);
          const wd = 4 + Math.sin((i / n) * 3) * 0.8;
          // the cloth turns towards and away from the light as it ripples
          const slope = (b[1] - a[1]) / (len / n);
          const tone = slope > 0.35 ? 0.66 : slope > 0.02 ? 0.84 : 1.05;
          const band = Math.floor((i / n) * 6) % 3 === 2 ? 0.78 : 1;
          q.poly(at([[a[0], a[1] - wd], [b[0] + 0.6, b[1] - wd], [b[0] + 0.6, b[1] + wd], [a[0], a[1] + wd]]), sh(red, tone * k * band));
        }
        const e = mid(1);
        for (let j = -3; j <= 3; j += 2) q.line(ox + e[0], oy + e[1] + j, ox + e[0] + 4, oy + e[1] + j + wave(lag + 3, 1.2), sh(red, 0.8 * k));
      }));
    };
    ribbon(-103, 42, -7, 0.2, 0.84);
    ribbon(-100, 33, 5, 1.1, 1);
    put(part((q) => {
      q.poly(at([[-10, -110], [10, -111], [14, -105], [11, -99], [2, -97], [-9, -98], [-14, -104]]), sh(red));
      q.poly(at([[-13, -103], [-4, -100], [8, -101], [12, -99], [2, -97], [-9, -98]]), sh(red, 0.72));
      q.path(at([[-11, -107], [-2, -104], [9, -106]]), sh(red, 0.72));
    }));
  }

  // ── hair: a bob with pointed locks blown sideways ──
  const lock = (x: number, w: number, len: number, bend: number, lag: number, k: number) => {
    const g = wave(lag, 1.7) * (bend / 6);
    put(part((q) => q.poly(at([[x - w, -116], [x + w, -116], [x + w * 0.9 + bend * 0.4 + g * 0.4, -108], [x + bend + g, -116 + len - Math.abs(g) * 0.3], [x - w * 0.6 + bend * 0.35 + g * 0.3, -107]]), sh(c.hair, k))), false);
  };
  lock(-9, 3.4, 15, 1.5, 0.2, 0.92);
  lock(9, 3.6, 14, 8, 1.2, 0.9);
  lock(12, 2.6, 9, 9, 1.6, 0.8);
  lock(-4.5, 3.6, 16.5, 3, 0.4, 1.04);
  lock(5, 3.8, 15.5, 6, 1, 0.96);
  lock(0, 3.8, 17, 4.4, 0.7, 1.08);
  put(part((q) => {
    q.poly(at([[-12, -114], [-13, -120], [-11, -127], [-6, -132], [1, -134], [7, -132.5], [11.5, -128], [13.5, -121], [13.5, -114], [9, -111], [-9, -111]]), sh(c.hair));
    // strands from the crown
    for (const [x, k] of [[-10, 0.8], [-6, 0.9], [-2, 0.8], [3, 0.9], [7, 0.8], [11, 0.76]] as const) q.path(at([[1 + x * 0.12, -131], [x * 0.8, -124], [x, -112]]), sh(c.hair, k));
    // the ring of light that follows the curve of the head
    for (let x = -10; x <= 11; x++) {
      const y = -124.5 + (x / 10) ** 2 * 3.4 + (Math.abs(x) % 3 === 1 ? 1.2 : 0);
      q.rect(ox + x, oy + y, 1, Math.abs(x) % 4 === 2 ? 3 : 2, sh(c.shine, 0.95));
    }
  }));
  p.path(at([[1, -134], [4, -137 - wave(0.6, 0.8)], [8 + wave(1, 1), -137.5]]), sh(c.hair));

  // ── headphones ──
  if (c.cups) {
    put(part((q) => { for (const [d, k] of [[0, 1], [1, 0.8]] as const) q.path(at([[-13.4 + d, -119], [-12 + d, -127 + d], [-6, -133.4 + d], [1, -135.4 + d], [8, -133.8 + d], [12.6 - d, -128.4 + d], [14.2 - d, -119]]), sh([246, 242, 252], k)); }), false);
    for (const x of [-13.5, 14]) put(part((q) => q.ellipse(ox + x + 0.5, oy - 116.5, 3, 5, sh(c.cups!, 1)).ellipse(ox + x, oy - 118, 1.4, 2.4, sh(c.cups!, 1.3))));
  }

  // ── low sun behind her: warm edges on everything that faces up or right ──
  const sun = new Px(W, H);
  p.each((x, y, i) => {
    if (!p.d[i + 3]) return;
    const right = !p.alpha(x + 1, y);
    const up = !p.alpha(x, y - 1);
    const right2 = !p.alpha(x + 2, y);
    const inner = !right && p.get(x + 1, y)[0] + 60 < p.get(x, y)[0];
    const k = right ? 1 : up ? 0.85 : right2 ? 0.5 : inner ? 0.3 : 0;
    const q = p.get(x, y);
    const lit = mix(q, mix(o.rim, q, 0.16), k);
    const wash = mul([o.rim[0] * 0.09, o.rim[1] * 0.05, o.rim[2] * 0.02], 1);
    const d: RGB = [Math.max(0, lit[0] - q[0]) + wash[0], Math.max(0, lit[1] - q[1]) + wash[1], Math.max(0, lit[2] - q[2]) + wash[2]];
    sun.set(x, y, d);
  });
  return { base: p, sun };
}
