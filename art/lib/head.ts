import { type RGB, clamp, mix, smooth } from "./color";
import { noise3, vnoise } from "./noise";
import { type Field, type P3, type Surface, ball, bar, carve, egg, put, soft } from "./sdf";

/** A human head looking along +z, with the middle of the skull at 0 and about 64 units from chin to crown. */
export type Face = { jaw?: number; /** 0 shut, 1 open */ eyes?: number; nose?: number; ears?: number | false; beard?: boolean };
export function head(o: Face = {}): Field {
  const j = o.jaw ?? 1, n = o.nose ?? 1, open = o.eyes ?? 0;
  const base = soft(9, egg([0, 5, -4], [23.5, 25.5, 28.5]), egg([0, -9, 6], [19 * j, 22, 19]), egg([0, -24, 14], [9.5 * j, 7, 8.5]));
  // sockets under the brow, and the hollow of the cheeks
  const holes = carve(6, base, ball([9.6, 0.5, 27.5], 5.6), ball([-9.6, 0.5, 27.5], 5.6), egg([18.5 * j, -15, 18], [4, 8, 7]), egg([-18.5 * j, -15, 18], [4, 8, 7]));
  const lids = [-1, 1].map((s) => egg([9.5 * s, 0, 19.6], [5.8, 3.9 + open * 0.5, 4.6]));
  const nose = [bar([0, 3.5, 23.8], [0, -7.6, 29.2 + n * 1.6], 2.1, 3.1), ball([2.9, -8.6, 25.6], 2.2), ball([-2.9, -8.6, 25.6], 2.2)];
  const brows = [-1, 1].map((s) => bar([3.4 * s, 5.2, 24.6], [14 * s, 6.4, 19.6], 1.9, 1.4));
  const lips = [bar([-5.6, -15.4, 22.4], [0, -14.5, 25.2], 1.1, 1.7), bar([5.6, -15.4, 22.4], [0, -14.5, 25.2], 1.1, 1.7), bar([-4.6, -17.2, 22.4], [4.6, -17.2, 22.4], 1.7, 1.7), egg([0, -17.3, 23.4], [4.6, 1.9, 2.2])];
  const ears = o.ears === false ? [] : [-1, 1].map((s) => put([23 * s, -2, -3], [0, 24 * s, -6 * s], egg([0, 0, 0], [2.4, 7.4, 4.6])));
  const whole = soft(2.4, holes, ...brows, ...nose, ...lids, ...lips, ...ears);
  // the mouth is a line between the lips
  return carve(1, whole, bar([-5.4, -15.9, 25.2], [5.4, -15.9, 25.2], 0.75, 0.75));
}

export type Makeup = { skin: RGB; lips: RGB; brow: RGB; lash: RGB; blush?: number; stubble?: number; brows?: number };
/** Colours of a face, in the axes of the head: `local` turns a point of the scene into them. */
export function face(local: (x: number, y: number, z: number) => P3, m: Makeup): Surface {
  return {
    c: (X, Y, Z) => {
      const [x, y, z] = local(X, Y, Z), a = Math.abs(x);
      let c: RGB = m.skin;
      const v = noise3(X * 0.18, Y * 0.18, Z * 0.18, 61) - 0.5;
      c = [c[0] * (1 + v * 0.12), c[1] * (1 + v * 0.22), c[2] * (1 + v * 0.22)];
      if (z > 6) {
        const warm = Math.exp(-(((a - 11) / 6) ** 2) - ((y + 8) / 6) ** 2) + 0.9 * Math.exp(-((x / 4) ** 2) - ((y + 7) / 5) ** 2);
        c = mix(c, [c[0] * 0.96, c[1] * 0.66, c[2] * 0.62], clamp(warm * (m.blush ?? 0.5)));
        // brows, thicker near the nose
        const by = 7.4 + (a - 3) * 0.17 - Math.max(0, a - 11) * 0.34;
        const bw = 1.7 * (m.brows ?? 1) * smooth(16.5, 9, a) * smooth(1.8, 3.6, a);
        c = mix(c, m.brow, smooth(bw + 0.7, bw - 0.4, Math.abs(y - by)) * (bw > 0.2 ? 0.88 : 0));
        // lashes along a shut or lowered lid
        const ly = -1.9 - 0.05 * Math.max(0, 6 - Math.abs(a - 9.5)) ** 1.35;
        if (Math.abs(a - 9.5) < 6.4) c = mix(c, m.lash, smooth(1.15, 0.35, Math.abs(y - ly)) * 0.92);
        c = mix(c, [c[0] * 0.66, c[1] * 0.5, c[2] * 0.52], 0.5 * Math.exp(-(((a - 9) / 6.5) ** 2) - ((y - 2.6) / 2.6) ** 2));
        if (a < 6.4 && y < -13.2 && y > -19.4) c = mix(c, m.lips, smooth(1, 0.72, Math.hypot(x / 6.4, (y + 16.2) / 3.1)) * 0.86);
        if (Math.abs(y + 15.9) < 0.6 && a < 5.6) c = mix(c, [44, 16, 18], 0.8);
        if (a < 3.6 && a > 1.4 && Math.abs(y + 10.4) < 0.9) c = mix(c, [60, 24, 22], 0.75);
      }
      if (m.stubble) c = mix(c, [72, 62, 58], m.stubble * smooth(-9, -17, y) * smooth(-4, 8, z) * (0.5 + 0.5 * vnoise(X * 1.3, Y * 1.3, 5)));
      return c;
    },
    rough: 0.58,
    soft: 0.3,
    bump: (x, y, z) => (noise3(x * 0.9, y * 0.9, z * 0.9, 63) - 0.5) * 0.14,
  };
}

/** Turns points the other way round from `put`: from the scene to the axes of a thing. */
export function local(at: P3, turn: P3, k = 1) {
  const [a, b, c] = turn.map((v) => (v * Math.PI) / 180);
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  const m = [cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc, cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc, -sb, sa * cb, ca * cb];
  return (x: number, y: number, z: number): P3 => {
    x = (x - at[0]) / k; y = (y - at[1]) / k; z = (z - at[2]) / k;
    return [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
  };
}
/** The same shape, bigger or smaller. */
export const sized = (k: number, f: Field): Field => (x, y, z) => f(x / k, y / k, z / k) * k;
