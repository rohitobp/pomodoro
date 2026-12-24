import { type RGB, bayer4 } from "./color";
import { fbm } from "./noise";
import { Px } from "./px";

/** Three sizes of a soft dithered puff, for steam and smoke. */
export const puffs = (c: RGB): Px[] =>
  [4, 6, 7.6].map((r, i) => {
    const p = new Px(17, 17);
    return p.each((x, y) => {
      const d = Math.hypot(x - 8, y - 8) / r + (fbm(x / 4, y / 4, 2, 7 + i) - 0.5) * 0.7;
      if (d < 1 && 1 - d > bayer4(x, y) * (0.35 + i * 0.25)) p.set(x, y, c);
    });
  });

/** Small round glow used by fireflies and embers. White, tinted when drawn. */
export function spark(): Px {
  const p = new Px(15, 15);
  return p.each((x, y, i) => {
    const d = Math.hypot(x - 7, y - 7) / 7;
    if (d >= 1) return;
    const v = Math.round((1 - d) ** 2 * 5) / 5;
    if (!v) return;
    p.d[i] = p.d[i + 1] = p.d[i + 2] = 150 * v;
    p.d[i + 3] = 255;
  });
}
