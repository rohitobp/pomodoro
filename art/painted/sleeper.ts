import { SceneArt } from "../lib/atlas";
import { type RGB, clamp, mix, smooth } from "../lib/color";
import { lights, petals } from "../lib/flecks";
import { type Light, blade, daisy, grass, leaves } from "../lib/meadow";
import { blur } from "../lib/oil";
import { fbm, rng, vnoise } from "../lib/noise";
import { Board, guide, lay } from "../lib/oil";
import { Px } from "../lib/px";
import { shot } from "../lib/sdf";

/** A young knight asleep in tall grass full of daisies, seen from above. */
export const W = 1760, H = 990;
type Time = "day" | "evening";

/** Where the daisies grow thicker. */
const patch = (x: number, y: number) => fbm(x * 0.0042, y * 0.0055, 3, 51);

export async function compose(): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/meadow", W, H, 900);
  const fig = await shot(new URL("./sleeper-model.ts", import.meta.url).href, W, H);
  const mask = new Float32Array(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = fig.id[i] ? 1 : 0;
  // how deep he lies in the grass: dark next to him
  const wide = blur(mask, W, H, 1, 46), tight = blur(mask, W, H, 1, 12);
  const pick = (m: Float32Array, x: number, y: number) => m[clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)];
  const under = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && pick(mask, x, y) > 0;
  const shade = (x: number, y: number) => clamp(1 - pick(wide, x, y) * 0.95 - pick(tight, x, y) * 0.35, 0.22, 1);

  const at = (time: Time) => (x: number, y: number): Light => {
    const s = shade(x, y);
    if (time === "day") return (c) => [c[0] * s, c[1] * s, c[2] * s];
    const low = 0.72 + 0.34 * smooth(300, 1700, x + (H - y) * 0.4);
    return (c, l = 0.6) => [c[0] * s * (1.08 + 0.22 * l) * low + 9 * l, c[1] * s * (0.86 + 0.1 * l) * low + 3 * l, c[2] * s * 0.66 * low];
  };
  const ground = (time: Time) => guide(W, H, (x, y) => {
    const f = fbm(x * 0.005, y * 0.006, 5, 21), g = fbm(x * 0.02, y * 0.012, 4, 22);
    return at(time)(x, y)(mix(mix([18, 24, 14], [44, 56, 28], f), [74, 70, 38], smooth(0.56, 0.78, g) * 0.6), g);
  });
  const passes = [{ size: 40, len: 3.5, a: 0.96 }, { size: 18, len: 4, fix: 6, a: 0.86, dry: 0.7 }];
  const boards = { day: new Board(W, H, [24, 30, 18]), evening: new Board(W, H, [34, 28, 14]) };
  const base = boards.day.copy(ground("day"), { seed: 5, passes, way: (x, y) => 1.45 + (vnoise(x * 0.005, y * 0.005, 41) - 0.5) * 1.6, jit: 9 });
  boards.evening.again(base, ground("evening"), passes);

  const people = { day: guide(W, H, () => null), evening: guide(W, H, () => null) };
  lay(people.day, fig, { exposure: 1.5, mix: { day: 1 } });
  lay(people.evening, fig, { exposure: 1.45, mix: { evening: 1, day: 0.06 } });
  const fine = [{ size: 15, len: 4, a: 0.96 }, { size: 8, len: 4.5, fix: 6, a: 0.92 }, { size: 4, len: 5, fix: 6, a: 0.92, jit: 0.7, dry: 0.3 }, { size: 2, len: 5, fix: 8, a: 0.95, jit: 0.3, dry: 0.1 }];
  const body = { day: new Board(W, H), evening: new Board(W, H) };
  const strokes = body.day.copy(people.day, { seed: 11, passes: fine, jit: 8, way: () => 0.75 });
  body.evening.again(strokes, people.evening, fine);

  /** A flower on its stem; the head looks up at us or a little to one side. */
  const flower = (b: Board, r: ReturnType<typeof rng>, x: number, y: number, s: number, L: Light, glow: Light) => {
    if (s > 9) blade(b, r, x + r.range(-10, 10), y + s * r.range(2.4, 4), s * 3, r.range(-6, 6), Math.max(1.5, s * 0.13), L([66, 84, 38]));
    daisy(b, r, x, y, s, glow, r.range(0.62, 1));
  };
  /** White petals keep their white: a little dimmer next to him, and warm in the evening. */
  const petal = (time: Time, x: number, y: number, over = false): Light => { const s = over ? 0.97 : 0.4 + 0.6 * shade(x, y); return time === "day" ? (c, l = 1) => [c[0] * s * (0.8 + 0.2 * l), c[1] * s * (0.8 + 0.2 * l), c[2] * s * (0.8 + 0.2 * l)] : (c, l = 1) => [c[0] * s * (0.8 + 0.2 * l), c[1] * s * (0.7 + 0.17 * l), c[2] * s * (0.5 + 0.14 * l)]; };
  for (const time of ["day", "evening"] as const) {
    const b = boards[time], light = at(time), r = rng(31);
    grass(b, r, {
      x0: -20, x1: W + 20, y0: -10, y1: H + 70, dens: 7.4, h: (y) => 74 + y * 0.03, w: (y) => 3 + y * 0.0014, seed: 6,
      c: (x, y, lit) => light(x, y - 40)(mix([22, 32, 17], mix([92, 112, 50], [126, 118, 62], vnoise(x * 0.008, y * 0.008, 9)), lit ** 1.5), lit),
      skip: (x, y) => under(x, y - 30) && under(x, y),
    });
    // little things between the blades: buds, seeds and orange flowers
    for (let i = 0; i < 420; i++) {
      const x = r.range(0, W), y = r.range(0, H), c = r.pick([[206, 196, 160], [198, 120, 44], [176, 168, 120], [150, 96, 60], [214, 208, 190]] as RGB[]), s = r.range(1.6, 4.4);
      if (under(x, y)) continue;
      b.stroke([x, y, x + r.range(-s, s), y + s], s * 1.5, light(x, y)(c, 0.7), { a: 0.85, seed: i, dry: 0.3 });
    }
    for (let i = 0; i < 70; i++) { const x = r.range(-20, W + 20), y = r.range(-10, H + 10); if (!under(x, y)) leaves(b, r, x, y, r.range(26, 60), r.range(14, 30), 26, 11, [22, 34, 18], [88, 110, 52], light(x, y)); }
    const spots = Array.from({ length: 560 }, () => [r.range(-10, W + 10), r.range(-10, H + 10), r() ** 1.7, r()] as const).sort((p, q) => p[1] - q[1]);
    for (const [x, y, z, k] of spots) {
      if (k > smooth(0.4, 0.66, patch(x, y)) * 0.95 + 0.06 || pick(tight, x, y) > 0.1) continue;
      flower(b, r, x, y, 7 + z * 23, light(x, y), petal(time, x, y));
    }
    b.put(body[time].trim(people[time], 1).draw(people[time], 4, 0.72));

    // grass and flowers that close over him from the edges
    const q = rng(47), edge = at(time);
    for (let i = 0; i < 5200; i++) {
      const x = q.range(0, W), y = q.range(60, H + 40), t = pick(tight, x, y), dn = pick(mask, x, Math.min(H - 1, y - 34));
      if (t < 0.02 || t > 0.62 || !dn && q() < 0.7) { q(); continue; }
      const lit = q();
      blade(b, q, x, y + 8, q.range(26, 62), q.range(-22, 22), q.range(1.8, 3.6), edge(x, y + 30)(mix([26, 36, 18], [110, 126, 58], lit ** 1.6), lit));
    }
    for (const [x, y, s] of [[322, 356, 27], [388, 470, 22], [470, 690, 30], [590, 806, 25], [664, 905, 33], [838, 936, 24], [905, 180, 23], [1010, 150, 17], [1236, 500, 28], [1330, 610, 21], [1130, 905, 30], [1560, 900, 26], [742, 126, 18], [560, 90, 20], [1480, 474, 17]] as const) flower(b, q, x, y, s, edge(x, y + 60), petal(time, x, y, true));
    art.add(`field-${time}`, b.finish({ ridge: 13, grain: 9 }), { trim: false });
  }
  console.log("names seen", new Set(fig.id).size);

  // the shade of a tree: a crown with holes where the light comes through
  const n = 460, p = new Px(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n - 0.5) * 2, v = (y / n - 0.5) * 2, d = Math.hypot(u, v) + (fbm(x * 0.013, y * 0.013, 4, 61) - 0.5) * 0.7;
    const hole = smooth(0.5, 0.64, fbm(x * 0.03, y * 0.03, 4, 62) + d * 0.12);
    p.d.set([255, 255, 255, 255 * smooth(0.96, 0.66, d) * (1 - hole * 0.8)], (y * n + x) * 4);
  }
  art.add("shade", p, { trim: false });
  // close to us, moved by the wind
  const f = new Board(W, 300), z = rng(67), dim: Light = (c) => [c[0] * 0.62, c[1] * 0.62, c[2] * 0.6];
  for (let i = 0; i < 420; i++) { const x = z.range(-20, W + 20), e = Math.abs(x - 760) / 900; blade(f, z, x, 304, z.range(50, 170) * (0.35 + e * 0.8), z.range(-44, 44), z.range(3, 7.5), dim(mix([20, 28, 15], [92, 108, 52], z() ** 1.6))); }
  for (let i = 0; i < 15; i++) { const l = z() < 0.5, x = l ? z.range(10, 330) : z.range(1180, 1740), s = z.range(22, 38), y = z.range(90, 230); flower(f, z, x, y, s, dim, (c) => [c[0] * 0.86, c[1] * 0.86, c[2] * 0.84]); }
  art.add("near", f.finish({ ridge: 9 }), { y: H - 292 });
  lights(art);
  petals(art, "petal", [[238, 236, 224], [226, 222, 206]], 9);
  return art;
}
