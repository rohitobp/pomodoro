import { type RGB, bayer4, mul } from "./color";
import { bigText } from "./font";
import { Px } from "./px";

/** Letters bent from glass tube. `tube` is the lit glass, `halo` the light it throws on the board (additive). */
export function neonText(s: string, tones: readonly [RGB, RGB], back: RGB, o: { pad?: number; reach?: number; gap?: number } = {}): { tube: Px; halo: Px } {
  const pad = o.pad ?? 9;
  const reach = o.reach ?? 4;
  const flat = bigText("s12", s, [255, 255, 255], { pad, gap: o.gap });
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < flat.w && y < flat.h && flat.alpha(x, y) > 0;
  const tube = new Px(flat.w, flat.h);
  const halo = new Px(flat.w, flat.h);
  tube.each((x, y) => {
    if (on(x, y)) return tube.set(x, y, on(x, y - 1) && !on(x, y + 1) ? tones[0] : tones[1]);
    let d = 99;
    for (let j = -pad; j <= pad; j++) for (let i = -pad; i <= pad; i++) if (on(x + i, y + j)) d = Math.min(d, Math.hypot(i, j));
    if (d < 1.5) tube.set(x, y, back);
    const g = Math.floor(Math.exp(-d / reach) * 6 + bayer4(x, y) * 0.95) / 6;
    if (g > 0) halo.set(x, y, mul(tones[0], g * 0.55));
  });
  return { tube, halo };
}
