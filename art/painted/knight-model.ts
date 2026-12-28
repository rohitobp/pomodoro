import type { RGB } from "../lib/color";
import { clamp, mix, smooth } from "../lib/color";
import { type Suit, arm, cloth, folds, gauntlet, leather, leg, mail, rock, steel } from "../lib/armour";
import { vnoise } from "../lib/noise";
import { type Field, type Model, type P3, type Part, any, ball, bar, both, box, cut, egg, grow, mid, part, plates, put, relief, shell, side, soft } from "../lib/sdf";

/** A knight in black plate sits on a stone with the head bowed and the hands on the knees. */
const YAW = -52;
const rad = (YAW * Math.PI) / 180, co = Math.cos(rad), si = Math.sin(rad);
/** From the knight's own axes (looking along +z) to those of the meadow. */
export const world = ([x, y, z]: P3): P3 => [x * co + z * si, y, -x * si + z * co];

const M: Suit = {
  plate: steel([96, 102, 112], { rough: 0.2, rust: 0.16 }),
  dark: steel([62, 66, 74], { rough: 0.3, rust: 0.2, seed: 13 }),
  mail: mail([92, 96, 102], 6.5),
  strap: leather([84, 54, 34]),
};
const turn = (name: string, f: Field, at: P3, s: Part["s"]) => part(name, put([0, 0, 0], [0, YAW, 0], f), world(at), s);

export function parts(): Part[] {
  const l = (p: P3) => world(p);
  const chest: P3 = [0, 92, 34], neck: P3 = [0, 150, 62], head: P3 = [0, 178, 92];
  const S = 62;
  const out: Part[] = [];
  // body: mail below, a breastplate with a ridge, and the plates of the skirt
  out.push(turn("mail", soft(18, egg([0, 20, 6], [52, 44, 44]), egg([0, 78, 26], [50, 60, 38]), bar([0, 128, 48], [0, 160, 74], 26, 23)), chest, M.mail));
  out.push(turn("breast", put([0, 94, 36], [22, 0, 0], any(
    both(relief(egg([0, 0, 0], [59, 58, 47]), (x, y, z) => (z > 0 ? 5 * Math.exp(-((x / 9) ** 2)) : 0) + (Math.abs(y + 22) < 2.5 ? 1.2 : 0)), side([0, 44, 0], [0, 1, 0])),
    // the rim of the neck and a stop rib
    both(shell(egg([0, 0, 0], [61, 60, 49]), 2.4), side([0, 47, 0], [0, 1, 0]), side([0, 40, 0], [0, -1, 0])),
  )), chest, M.plate));
  out.push(turn("fauld", put([0, 34, 14], [12, 0, 0], any(...[0, 1, 2, 3].map((i) => both(shell(egg([0, 22 - i * 15, 0], [56 + i * 4, 42, 47 + i * 5]), 1.6), side([0, 22 - i * 15 + 6, 0], [0, 1, 0]), side([0, 22 - i * 15 - 13, 0], [0, -1, 0]))))), [0, 30, 14], M.dark));
  out.push(turn("belt", put([0, 58, 20], [16, 0, 0], both(shell(egg([0, 0, 0], [60, 60, 49]), 3.4), side([0, 6, 0], [0, 1, 0]), side([0, -6, 0], [0, -1, 0]))), [0, 58, 20], M.strap));
  out.push(turn("gorget", any(plates([0, 138, 54], [0, 164, 76], 33, 27, 3, 3), ball([0, 150, 62], 24)), neck, M.dark));

  // head: a round skull with a comb, a pointed visor with a slit, and a guard for the neck
  const helm = (f: Field) => put(head, [34, -9, 0], f);
  const skull = relief(egg([0, 4, -4], [31, 39, 40]), (x, y, z) => 4.5 * Math.exp(-((x / 3.2) ** 2)) * smooth(-10, 14, y) + (Math.abs(Math.hypot(y - 3, z + 3) - 30) < 1.2 ? 0 : 0));
  out.push(turn("skull", helm(any(both(skull, side([0, -26, 0], [0, -1, 0.15])), both(shell(egg([0, -18, -12], [34, 26, 36]), 1.7), side([0, -17, 0], [0, 1, 0]), side([0, -33, 0], [0, -1, 0]), side([0, 0, 8], [0, 0, 1])), ...[-24, -12, 0].map((z) => any(ball([29.5, -4, z], 1.9), ball([-29.5, -4, z], 1.9))))), head, M.plate));
  // the visor comes to a point like the bow of a boat
  const bow: Field = (x, y, z) => { const w = 30 * Math.sqrt(clamp(1 - ((y + 4) / 34) ** 2, 0.02, 1)), f = clamp((z + 8) / 66); return Math.max(Math.abs(x) - w * Math.sqrt(Math.max(0, 1 - f ** 1.7)), Math.abs(y + 5) - 27 + z * 0.1, z - 58, -z - 8) * 0.62; };
  out.push(turn("visor", helm(any(
    cut(bow, box([0, 9, 34], [40, 1.7, 40], 0.8), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => bar([0, -6 - (i % 2) * 7, 16 + (i >> 1) * 9], [44, -6 - (i % 2) * 7, 26 + (i >> 1) * 9], 1.7))),
    // a raised edge above the slit, and the hinge
    both(grow(bow, 1.8), side([0, 15, 0], [0, 1, 0.06]), side([0, 11.5, 0], [0, -1, -0.06])),
    both(grow(bow, 1.5), side([0, 0, -3], [0, 0, 1])),
    ball([31, 6, -2], 5.4), ball([-31, 6, -2], 5.4),
  )), head, M.plate));
  // nothing but dark behind the slit
  out.push(turn("inside", helm(egg([0, 1, 6], [21, 22, 32])), head, { c: [4, 4, 6], rough: 1 }));

  // arms rest on the thighs, and the hands hold each other
  const el: [P3, P3] = [[70, 52, 72], [-70, 52, 72]], wr: [P3, P3] = [[24, 40, 128], [-20, 44, 126]];
  for (const i of [0, 1] as const) {
    const s = i ? -1 : 1;
    out.push(...arm(`arm${i}`, l([S * s, 134, 46]), l(el[i]), l(wr[i]), l([s * 0.8, -0.35, -0.45]), 1.02, M));
  }
  out.push(...gauntlet("hand0", l(wr[0]), l([-6, 30, 158]), l([0.25, 1, 0.35]), 0.98, 30, M));
  out.push(...gauntlet("hand1", l(wr[1]), l([12, 24, 152]), l([-0.2, 0.9, 0.7]), 0.98, 34, M));
  // legs
  out.push(...leg("leg0", l([34, 4, 16]), l([50, 20, 122]), l([46, -104, 116]), l([56, -118, 170]), 1.04, M));
  out.push(...leg("leg1", l([-34, 4, 16]), l([-50, 24, 118]), l([-44, -102, 130]), l([-52, -116, 184]), 1.04, M));

  // cloak: from the shoulders over the back, and along the ground behind
  const cape: Field = (x, y, z) => {
    const h = 150 - y;
    // the back leans; below the seat the cloak spreads
    const cz = 34 - h * 0.34 - smooth(120, 270, h) * 60, rx = 62 + h * 0.24 + smooth(110, 270, h) * 70, rz = 46 + h * 0.2 + smooth(130, 270, h) * 90;
    const a = Math.atan2(x / rx, -(z - cz) / rz), q = Math.hypot(x / rx, (z - cz) / rz);
    const d = (q - 1) * Math.min(rx, rz) - folds(a, h, 7, 9 + h * 0.035, 4);
    const open = Math.max(Math.abs(a) - 1.75 + h * 0.0016, 0) * 60;
    return Math.max(Math.abs(d) - 2.6, open, y - 160 - 6 * Math.cos(a * 2), -128 - y) * 0.52;
  };
  out.push(turn("cape", cape, [0, 40, -40], cloth([30, 30, 36], { worn: [58, 58, 66], seed: 31 })));
  const trail: Field = (x, y, z) => {
    const u = -z - 60, w = 78 + u * 0.12;
    const top = -112 + 14 * Math.sin(x * 0.055 + u * 0.012) * Math.exp(-u / 260) + 12 * vnoise(x * 0.035, u * 0.02, 9) - u * 0.03;
    return Math.max(Math.abs(y - top) - 2.6, Math.abs(x + 20 * Math.sin(u * 0.02)) - w - 10 * vnoise(u * 0.05, 1, 5), -u, u - 210 - 30 * vnoise(x * 0.04, 2, 6)) * 0.55;
  };
  out.push(turn("trail", trail, [0, -110, -150], cloth([30, 30, 36], { worn: [60, 60, 68], seed: 33 })));
  // a roll of cloth around the neck
  out.push(turn("scarf", relief(soft(10, bar([-46, 142, 40], [0, 158, 34], 17, 19), bar([0, 158, 34], [46, 142, 40], 19, 17), bar([-46, 142, 40], [-20, 140, 78], 15, 9), bar([46, 142, 40], [20, 140, 78], 15, 9)), (x, y, z) => 3.6 * Math.sin(x * 0.12 + y * 0.32 + z * 0.1 + 3 * vnoise(x * 0.05, z * 0.05, 3))), [0, 146, 44], cloth([32, 32, 38], { worn: [66, 66, 74], seed: 35 })));

  // the stone he sits on
  out.push(part("stone", relief(put([24, -86, -16], [0, 20, 6], box([0, 0, 0], [84, 46, 62], 26)), (x, y, z) => (vnoise(x * 0.03 + z * 0.02, y * 0.04, 71) - 0.5) * 16), [24, -86, -16], rock([92, 92, 84], 15)));

  // a sword leans on the back, point in the grass
  const tip: P3 = [44, -132, 96], pommel: P3 = [124, 236, -14];
  const at = (t: number) => mid(tip, pommel, t);
  const len = Math.hypot(pommel[0] - tip[0], pommel[1] - tip[1], pommel[2] - tip[2]);
  const blade = sword(len);
  out.push(...blade.map(([n, f, s]) => part(`sword-${n}`, lean(tip, pommel, f), at(n === "blade" ? 0.38 : 0.86), s)));
  return out;
}

/** A long sword along +y, with the point at 0. */
export function sword(len: number, k = 1, gold: RGB = [104, 98, 88], share = 0.72): [string, Field, Part["s"]][] {
  const b = len * share;
  return [
    ["blade", (x, y, z) => {
      const w = 11.5 * k * clamp(y / (34 * k), 0, 1) * (1 - 0.0 * y);
      const q = clamp(Math.abs(x) / Math.max(w, 0.1));
      const thick = (4.4 * (1 - q) + 0.5 - (Math.abs(x) < 2.6 * k && y > b * 0.35 ? 1.2 : 0)) * k;
      return Math.max(Math.abs(x) - w, Math.abs(z) - thick, -y, y - b) * 0.55;
    }, steel([150, 158, 168], { rough: 0.2, rust: 0.3, seed: 23 })],
    ["guard", any(bar([0, b + 3 * k, 0], [44 * k, b - 3 * k, 0], 6 * k, 4.4 * k), bar([0, b + 3 * k, 0], [-44 * k, b - 3 * k, 0], 6 * k, 4.4 * k), ball([45 * k, b - 4 * k, 0], 6.4 * k), ball([-45 * k, b - 4 * k, 0], 6.4 * k), box([0, b + 2 * k, 0], [9 * k, 7 * k, 7 * k], 3 * k)), steel(gold, { rough: 0.32, rust: 0.45, seed: 25 })],
    ["grip", relief(bar([0, b + 8 * k, 0], [0, len - 10 * k, 0], 5.8 * k, 5 * k), (x, y) => Math.sin(y * 0.9 / k + x * 0.3) * 0.9 * k), leather([52, 34, 26])],
    ["pommel", soft(2 * k, egg([0, len - 3 * k, 0], [10.5 * k, 10.5 * k, 7 * k]), ball([0, len + 6 * k, 0], 4 * k)), steel(gold, { rough: 0.25, rust: 0.3, seed: 27 })],
  ];
}
/** Puts something made along +y between two points; its flat side looks at the viewer. */
export function lean(a: P3, b: P3, f: Field): Field {
  const Y = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...Y);
  const y = Y.map((v) => v / l), fz = [0.35, 0, 1];
  const x = [y[1] * fz[2] - y[2] * fz[1], y[2] * fz[0] - y[0] * fz[2], y[0] * fz[1] - y[1] * fz[0]], m = Math.hypot(...x);
  const X = x.map((v) => v / m), Z = [X[1] * y[2] - X[2] * y[1], X[2] * y[0] - X[0] * y[2], X[0] * y[1] - X[1] * y[0]];
  return (p, q, r) => {
    p -= a[0]; q -= a[1]; r -= a[2];
    return f(X[0] * p + X[1] * q + X[2] * r, y[0] * p + y[1] * q + y[2] * r, Z[0] * p + Z[1] * q + Z[2] * r);
  };
}

const lerp3 = (a: RGB, b: RGB, t: number): RGB => mix(a, b, clamp(t));
/** A clouded day: a bright gap in the clouds at the upper left, dark grass below. */
const day: Model["env"] = (x, y, z) => {
  const gap = Math.max(0, x * -0.42 + y * 0.78 + z * 0.46) ** 22 * 6.5 + Math.max(0, x * 0.75 + y * 0.6 - z * 0.28) ** 26 * 3;
  const sky = lerp3([0.5, 0.55, 0.52], [0.62, 0.72, 0.74], y);
  const g: RGB = [0.07, 0.066, 0.028];
  const c = lerp3(g, sky, smooth(-0.12, 0.16, y));
  return [c[0] + gap, c[1] + gap * 1.0, c[2] + gap * 0.95];
};
/** When the sun has just gone: fire low on the left, blue above. */
const dusk: Model["env"] = (x, y, z) => {
  const low = Math.exp(-((y - 0.08) ** 2) / 0.02) * clamp(0.35 - x * 0.75 - z * 0.1, 0, 1) * 2.6;
  const sky = lerp3([0.24, 0.16, 0.2], [0.07, 0.1, 0.2], y * 1.4);
  const c = lerp3([0.022, 0.02, 0.022], sky, smooth(-0.1, 0.14, y));
  return [c[0] + low, c[1] + low * 0.42, c[2] + low * 0.16];
};

export const model = (): Model => ({
  parts: parts(),
  camera: { eye: [0, 150, 1900], to: [0, 60, 0], tall: 490 },
  lamps: [
    { dir: [-0.55, 0.8, 0.42], color: [255, 250, 236], power: 1.5, size: 0.16 },
    { group: "dusk", dir: [-0.95, 0.16, 0.1], color: [255, 142, 62], power: 2.6, size: 0.08 },
  ],
  env: day,
  envs: { dusk },
});
