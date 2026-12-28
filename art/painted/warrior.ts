import { SceneArt } from "../lib/atlas";
import { type RGB, clamp, mix, sample, smooth } from "../lib/color";
import { lights, petals } from "../lib/flecks";
import { type Light, bark, blade, blossom, leaves } from "../lib/meadow";
import { fbm, rng, vnoise } from "../lib/noise";
import { Board, type Guide, guide, lay } from "../lib/oil";
import { shot } from "../lib/sdf";

/** Old trees in a violet dusk, and somebody who keeps watch on a rock between blue flowers. */
export const W = 1760, H = 990;
const FIG = { x: 520, y: 24, w: 720, h: 946 };
type Time = "dim" | "glow";

/** Where the flowers grow: x, y, size of the patch. Their light reaches what is around. */
const BEDS = [[300, 800, 150], [470, 902, 120], [150, 560, 90], [1290, 760, 130], [1440, 880, 170], [1385, 560, 105], [1620, 690, 120], [640, 950, 70], [1130, 945, 90], [60, 900, 120]] as const;
const near = (x: number, y: number) => { let k = 0; for (const [a, c, s] of BEDS) k += Math.exp(-(((x - a) / (s * 1.25)) ** 2) - ((y - c) / (s * 0.95)) ** 2) * 0.95; return Math.min(1, k); };

const lightAt = (time: Time) => (x: number, y: number): Light => {
  if (time === "dim") return (c) => c;
  const k = near(x, y);
  return (c, lit = 0.6) => { const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * (0.6 + lit * 0.7); return [c[0] * (0.82 - k * 0.2) + l * k * 0.1, c[1] * 0.84 + l * k * 0.86, c[2] * 0.92 + l * k * 1.5 + k * 12]; };
};

function backdrop(time: Time): Guide {
  const L = lightAt(time);
  return guide(W, H, (x, y) => {
    const u = x / W, v = y / H;
    const gap = Math.exp(-(((u - 0.47) / 0.2) ** 2)) * smooth(1.02, 0.25, v);
    const f = fbm(x * 0.004, y * 0.005, 5, 21), g = fbm(x * 0.014, y * 0.017, 4, 22);
    let c = sample([[26, 20, 34], [52, 38, 72], [96, 72, 130], [140, 108, 170]], clamp(gap * 1.05 + (f - 0.5) * 0.7 + 0.06));
    // far trunks, almost the colour of the air
    const trunk = Math.max(0, 1 - Math.abs(((x + 40 * vnoise(y * 0.006, 3, 9)) % 210) - 105) / (14 + 9 * vnoise(Math.floor(x / 210), 1, 4)));
    c = mix(c, [58, 42, 74], smooth(0, 0.5, trunk) * 0.6 * smooth(0.8, 0.3, v));
    // leaves far above and at the sides
    c = mix(c, [24, 22, 34], smooth(0.5, 0.62, g * 0.6 + f * 0.4 + 0.24 * Math.abs(u - 0.47) * 1.6 + 0.2 * smooth(0.22, 0, v)) * 0.75);
    // the ground
    const lie = 700 + 40 * Math.sin(x * 0.005) + (f - 0.5) * 120;
    if (y > lie) c = mix(c, mix([26, 22, 30], [72, 58, 58], smooth(0.4, 0.75, g)), smooth(lie, lie + 50, y));
    return L(x, y)(c, g);
  });
}

export async function compose(): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/violet-wood", W, H, 900);
  const fig = await shot(new URL("./warrior-model.ts", import.meta.url).href, FIG.w, FIG.h);
  const under = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); return x >= FIG.x && y >= FIG.y && x < FIG.x + FIG.w && y < FIG.y + FIG.h && fig.id[(y - FIG.y) * FIG.w + x - FIG.x] > 0; };
  const boards = {} as Record<Time, Board>;
  const passes = [{ size: 44, len: 3.5, a: 0.95 }, { size: 20, len: 3.5, fix: 8, a: 0.85 }, { size: 9, len: 4, fix: 9, a: 0.85, dry: 0.7 }];
  const far = new Board(W, H, [40, 30, 52]);
  const plan = far.copy(backdrop("dim"), { seed: 5, passes, way: (x, y) => 1.2 + (vnoise(x * 0.005, y * 0.005, 41) - 0.5) * 3, jit: 11 });
  boards.dim = far;
  boards.glow = new Board(W, H, [34, 30, 56]).again(plan, backdrop("glow"), passes);

  const model = { dim: guide(W, H, () => null), glow: guide(W, H, () => null) };
  lay(model.dim, fig, { x: FIG.x, y: FIG.y, exposure: 1.55, mix: { glow: 0.1 } });
  lay(model.glow, fig, { x: FIG.x, y: FIG.y, exposure: 1.5, base: 0.74, mix: { glow: 1.15 } });
  const fine = [{ size: 16, len: 4, a: 0.96 }, { size: 8, len: 4.5, fix: 6, a: 0.92 }, { size: 4, len: 5, fix: 6, a: 0.92, jit: 0.7, dry: 0.3 }, { size: 2, len: 5, fix: 8, a: 0.95, jit: 0.3, dry: 0.1 }];

  /** Everything between the far wood and the rock, painted with the same strokes in both lights. */
  const wood = (b: Board, at: (x: number, y: number) => Light) => {
    const r = rng(31), G = at;
    // a great tree at the left, half in the light
    bark(b, r, [[196, 1000, 150], [226, 760, 104], [262, 520, 80], [240, 300, 74], [292, 90, 84], [330, -60, 96]], [30, 27, 36], [146, 140, 130], G(240, 520), { dens: 1.5 });
    bark(b, r, [[270, 240, 46], [390, 120, 34], [500, 40, 26], [640, -30, 18]], [28, 25, 34], [112, 106, 106], G(400, 120));
    bark(b, r, [[230, 420, 40], [120, 300, 30], [40, 160, 24], [-40, 60, 18]], [28, 25, 34], [104, 98, 100], G(100, 260));
    bark(b, r, [[70, 1000, 60], [30, 600, 44], [60, 300, 40], [-10, 0, 36]], [22, 20, 28], [66, 60, 70], G(40, 600));
    // and rocks with roots at the right
    bark(b, r, [[1700, 1000, 120], [1660, 700, 96], [1700, 420, 90], [1640, 180, 86], [1700, -40, 100]], [24, 21, 30], [98, 90, 92], G(1660, 520), { dens: 1.3 });
    bark(b, r, [[1650, 230, 48], [1500, 140, 36], [1380, 90, 28], [1240, 10, 20], [1180, -40, 14]], [24, 21, 30], [90, 82, 88], G(1450, 130));
    bark(b, r, [[1520, 1040, 150], [1484, 800, 104], [1512, 560, 82], [1474, 330, 74], [1530, 120, 80], [1540, -80, 92]], [30, 27, 36], [140, 132, 122], G(1470, 720), { dens: 1.6 });
    // crowns
    for (let i = 0; i < 58; i++) {
      const left = i % 2 === 0, x = left ? r.range(-40, 560 - r() * 260) : r.range(1180 + r() * 260, 1800), y = r.range(-30, 260) * (0.4 + Math.abs(x - 860) / 900);
      leaves(b, r, x, y, r.range(50, 110), r.range(30, 62), 90, 15, [20, 20, 30], [78, 84, 98], G(x, y));
    }
    for (let i = 0; i < 34; i++) { const x = i % 2 ? r.range(1330, 1780) : r.range(-20, 470), y = r.range(330, 760); leaves(b, r, x, y, r.range(34, 76), r.range(24, 46), 60, 13, [22, 24, 34], [84, 100, 112], G(x, y)); }
  };
  const flowers = (b: Board, at: (x: number, y: number) => Light, time: Time, low: boolean) => {
    const r = rng(47);
    for (const [bx, by, s] of BEDS) {
      if (by > 890 !== low) continue;
      const L = at(bx, by);
      leaves(b, r, bx, by + s * 0.12, s * 1.15, s * 0.66, Math.round(s * 2.2), 15, [18, 26, 34], [66, 106, 112], L);
      for (let i = 0; i < s * 0.16; i++) leaves(b, r, bx + r.range(-1, 1) * s, by + r.range(-0.3, 0.6) * s, 14, 9, 7, 12, [70, 40, 34], [168, 104, 72], L);
      const n = Math.round(s * 0.95), list = Array.from({ length: n }, () => { const a = r() * 6.283, d = Math.sqrt(r()); return [bx + Math.cos(a) * d * s * 1.1, by + Math.sin(a) * d * s * 0.62] as const; }).sort((p, q) => p[1] - q[1]);
      for (const [x, y] of list) {
        const c = r.pick([[74, 98, 196], [104, 122, 214], [82, 128, 206], [128, 116, 214], [92, 150, 214]] as RGB[]), z = r.range(5.5, 11) * (0.7 + 0.5 * smooth(500, 950, y));
        const own: Light = time === "dim" ? (q) => [q[0] * 0.92, q[1] * 0.92, q[2] * 0.92] : (q, k = 1) => [q[0] * 0.75 + 44 * k, q[1] * 0.95 + 74 * k, Math.min(255, q[2] * 0.95 + 58 * k)];
        blossom(b, r, x, y, z, c, own, time === "dim" ? [214, 206, 176] : [236, 255, 255]);
      }
    }
  };
  for (const time of ["dim", "glow"] as const) {
    const b = boards[time], at = lightAt(time);
    wood(b, at);
    flowers(b, at, time, false);
  }
  const body = { dim: new Board(W, H), glow: new Board(W, H) };
  const strokes = body.dim.copy(model.dim, { seed: 11, passes: fine, jit: 9, way: () => 1.45 });
  body.glow.again(strokes, model.glow, fine);
  for (const time of ["dim", "glow"] as const) {
    const b = boards[time], at = lightAt(time), r = rng(53);
    b.put(body[time].trim(model[time], 1).draw(model[time], 4, 0.9));
    // moss, grass and leaves over the edge of the stone
    for (let i = 0; i < 420; i++) { const x = r.range(360, 1400), y = r.range(900, 995) - Math.exp(-(((x - 880) / 420) ** 2)) * 16; if (y > 905 || !under(x, y)) blade(b, r, x, y + 14, r.range(16, 44), r.range(-16, 16), r.range(1.6, 3), at(x, y)(mix([24, 28, 26], [92, 96, 74], r() ** 1.6), r())); }
    flowers(b, at, time, true);
    art.add(`wood-${time}`, b.finish({ ridge: 13, grain: 9 }), { trim: false });
  }
  // branches close to us, out of the light
  const b = new Board(W, 360), r = rng(61), plainly: Light = (c) => c;
  bark(b, r, [[-40, 60, 34], [160, 96, 26], [330, 70, 16], [470, 96, 8]], [12, 11, 18], [38, 34, 48], plainly);
  bark(b, r, [[1800, 30, 36], [1600, 84, 28], [1430, 66, 18], [1290, 100, 9]], [12, 11, 18], [38, 34, 48], plainly);
  for (let i = 0; i < 30; i++) { const l = i % 2 === 0, x = l ? r.range(-30, 430) : r.range(1330, 1790); leaves(b, r, x, 70 + r.range(-50, 74) + (l ? x : W - x) * 0.02, r.range(30, 64), r.range(20, 40), 44, 17, [11, 11, 18], [44, 44, 62], plainly); }
  art.add("branches", b.finish({ ridge: 8 }), { y: -26 });
  const n = new Board(W, 230), q = rng(67);
  for (let i = 0; i < 260; i++) { const x = q() < 0.5 ? q.range(-20, 560) : q.range(1220, 1780), e = Math.abs(x - 880) / 880; blade(n, q, x, 230, q.range(60, 190) * (0.35 + e * 0.75), q.range(-46, 46), q.range(3, 7), mix([10, 10, 16], [40, 46, 58], q())); }
  art.add("near", n.finish({ ridge: 8 }), { y: H - 226 });
  lights(art);
  petals(art, "petal", [[112, 132, 220], [140, 122, 214]], 8);
  return art;
}
export { near };
