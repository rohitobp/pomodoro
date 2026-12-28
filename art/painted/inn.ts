import { SceneArt } from "../lib/atlas";
import { type RGB, clamp, mix, sample, smooth } from "../lib/color";
import { lights, petals } from "../lib/flecks";
import { type Light, bark, blade, leaves, timber } from "../lib/meadow";
import { fbm, noise3, rng, vnoise } from "../lib/noise";
import { Board, guide, lay } from "../lib/oil";
import { project, shot } from "../lib/sdf";
import { tresses } from "../lib/tresses";
import { model } from "./inn-model";

/** An elf and a knight share something hot outside an inn, under a grey sky that opens little by little. */
export const W = 1760, H = 990;
type Time = "grey" | "open";
const SKY = { w: 1240, h: 620 };

/** A dragon far away: the outline of the body and the wings in one moment of the beat. */
function dragon(up: number) {
  const w = 250, h = 190, cx = 128, cy = 96;
  const poly = (pts: readonly (readonly [number, number])[]) => (x: number, y: number) => {
    let inside = false, d = 1e9;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[i], [c, e] = pts[j];
      if (b > y !== e > y && x < ((c - a) * (y - b)) / (e - b) + a) inside = !inside;
      const l = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1));
      d = Math.min(d, Math.hypot(x - a - (c - a) * l, y - b - (e - b) * l));
    }
    return inside ? -d : d;
  };
  const wing = (s: number, k: number) => {
    const tip: [number, number] = [cx + s * 104 * k, cy - 74 * up * k], el: [number, number] = [cx + s * 44 * k, cy - (30 + 34 * up) * k];
    const rib = (q: number): [number, number] => [cx + s * (100 - q * 84) * k, cy + (18 + q * 14 - up * (58 - q * 60)) * k];
    const notch = (q: number): [number, number] => [cx + s * (92 - q * 84) * k, cy + (4 + q * 14 - up * (50 - q * 52)) * k];
    return poly([[cx + s * 6, cy - 6], el, tip, rib(0.1), notch(0.2), rib(0.36), notch(0.46), rib(0.64), notch(0.72), rib(0.92), [cx + s * 5, cy + 12]]);
  };
  const body = poly([[cx - 74, cy - 2], [cx - 62, cy - 10], [cx - 52, cy - 8], [cx - 28, cy - 9], [cx, cy - 9], [cx + 26, cy - 3], [cx + 60, cy + 6], [cx + 96, cy + 4], [cx + 112, cy - 3], [cx + 104, cy + 9], [cx + 62, cy + 13], [cx + 20, cy + 9], [cx - 4, cy + 9], [cx - 30, cy + 2], [cx - 52, cy + 1], [cx - 62, cy + 4]]);
  const near = wing(-1, 1), far = wing(1, 0.86);
  const g = guide(w, h, (x, y) => {
    const a = near(x, y), b = far(x, y), c = body(x, y);
    if (Math.min(a, b, c) > 0) return null;
    return mix(c < 0 ? [44, 44, 52] : a < 0 ? [70, 66, 76] : [58, 56, 66], [98, 92, 98], fbm(x * 0.06, y * 0.06, 3, 4) * 0.5);
  });
  const b = new Board(w, h);
  b.copy(g, { seed: 3, passes: [{ size: 7, len: 3, a: 0.97 }, { size: 3, len: 4, fix: 4, a: 0.95 }], way: () => 0.4, jit: 5 });
  return b.trim(g, 1).draw(g, 3, 0.7).finish({ ridge: 5, grain: 3 });
}

function sky(time: Time) {
  const open = time === "open";
  return guide(SKY.w, SKY.h, (x, y) => {
    const u = x / SKY.w, v = y / SKY.h;
    const f = fbm(x * 0.0042 + 0.6 * fbm(x * 0.006, y * 0.01, 3, 8), y * 0.0085, 6, 5), g = fbm(x * 0.012, y * 0.02, 4, 6);
    const low = mix([92, 98, 98], [150, 152, 140], v);
    let c = open ? mix([104, 142, 158], [214, 206, 168], smooth(0, 0.9, v)) : low;
    // banks of cloud with a lit edge at the top
    const thick = smooth(open ? 0.5 : 0.32, open ? 0.68 : 0.62, f + 0.08 * Math.sin(v * 8));
    const edge = clamp((fbm(x * 0.0042 + 0.6 * fbm(x * 0.006, y * 0.01, 3, 8), (y - 16) * 0.0085, 6, 5) - f) * -9 + 0.45);
    const cloud = sample(open ? [[120, 120, 122], [188, 176, 156], [250, 232, 192]] : [[84, 90, 92], [142, 144, 136], [196, 194, 178]], clamp(edge * 0.8 + (g - 0.5) * 0.7 + 0.1));
    c = mix(c, cloud, thick * 0.94);
    if (open) { const sun = Math.exp(-(((u - 0.14) / 0.2) ** 2) - ((v - 0.3) / 0.36) ** 2); c = mix(c, [255, 236, 190], sun * 0.62); }
    return c;
  });
}

const lightAt = (time: Time): Light => (time === "grey" ? (c) => c : (c, l = 0.5) => [c[0] * (1.06 + 0.34 * l) + 26 * l * l, c[1] * (1.05 + 0.26 * l) + 16 * l * l, c[2] * (0.98 - 0.08 * l)]);

/** What stands behind the table. The hole for the sky stays empty. */
function ground(time: Time) {
  const L = lightAt(time), open = time === "open";
  return guide(W, H, (x, y) => {
    const f = fbm(x * 0.005, y * 0.006, 5, 21), g = fbm(x * 0.017, y * 0.02, 4, 22);
    const ridge = (n: number, base: number, high: number, s: number) => base - high * fbm(x * s, n * 7, 5, 30 + n) - Math.max(0, 1 - Math.abs(x - 210 + n * 70) / 260) * high * 0.7;
    const crown = 455 + 90 * Math.sin(y * 0.012) - (y < 260 ? (260 - y) * 0.32 : 0) + (f - 0.5) * 330 + (g - 0.5) * 110;
    const meet = 606 + 16 * Math.sin(x * 0.006) + (f - 0.5) * 40;
    let c: RGB | null = null;
    if (y > ridge(0, 520, 210, 0.0052)) c = mix([112, 124, 130], open ? [186, 178, 156] : [140, 146, 144], smooth(300, 520, y));
    if (y > ridge(1, 560, 170, 0.0075)) c = mix([78, 92, 94], open ? [150, 148, 120] : [112, 120, 114], smooth(400, 560, y));
    if (y > ridge(2, 604, 110, 0.012)) c = mix([50, 60, 50], [84, 92, 74], g);
    if (x > crown && y < meet + 30) {
      // the wood: lighter around the helmet so that it stands out
      const glow = Math.exp(-(((x - 1060) / 260) ** 2) - ((y - 250) / 210) ** 2);
      c = L(mix([22, 27, 21], [82, 92, 62], clamp((f * 0.6 + g * 0.5 - 0.42) * 1.5 + glow * 0.5)), g * 0.8);
    }
    if (y > meet) {
      const d = (y - meet) / (H - meet), stone = noise3(x * 0.008 / (0.4 + d), y * 0.03, 2, 12);
      c = mix(L(mix([46, 50, 34], [98, 98, 66], g), g), L(mix([62, 56, 46], [138, 126, 102], stone * 0.7 + g * 0.3), stone * 0.7), smooth(0.2, 0.55, d + (f - 0.5) * 0.4));
      // the shadow of the table
      c = mix(c, [24, 23, 22], 0.62 * Math.exp(-(((x - 900) / 620) ** 2) - ((y - 900) / 170) ** 2));
    }
    return c;
  });
}

export async function compose(): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/tavern", W, H, 900);
  const fig = await shot(new URL("./inn-model.ts", import.meta.url).href, W, H);
  const under = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && fig.id[Math.round(y) * W + Math.round(x)] > 0;
  for (const [n, P] of [["cup", [-108, 306, 20]], ["mug", [12, 268, 34]], ["flame", [96, 276, -62]]] as const) console.log(n, project(model().camera, [...P], W, H).map((v) => v.toFixed(0)).join(" "));

  const wide = [{ size: 46, len: 4, a: 0.95 }, { size: 22, len: 4, fix: 6, a: 0.85 }, { size: 10, len: 4.5, fix: 8, a: 0.8, dry: 0.7 }];
  const up = new Board(SKY.w, SKY.h, [130, 134, 128]);
  const plan = up.copy(sky("grey"), { seed: 5, passes: wide, way: (x, y) => 0.1 + (vnoise(x * 0.005, y * 0.008, 41) - 0.5) * 1.6, jit: 8 });
  art.add("sky-grey", up.finish({ ridge: 12, grain: 8 }), { x: -70, trim: false });
  art.add("sky-open", new Board(SKY.w, SKY.h, [180, 180, 160]).again(plan, sky("open"), wide).finish({ ridge: 12, grain: 8 }), { x: -70, trim: false });

  const passes = [{ size: 40, len: 3.5, a: 0.96 }, { size: 19, len: 3.5, fix: 7, a: 0.88 }, { size: 9, len: 4, fix: 8, a: 0.86, dry: 0.7 }];
  const back = { grey: ground("grey"), open: ground("open") };
  const boards = { grey: new Board(W, H), open: new Board(W, H) };
  const land = boards.grey.copy(back.grey, { seed: 7, passes, way: (x, y) => (y > 610 ? 0.05 : 1) + (vnoise(x * 0.005, y * 0.005, 43) - 0.5) * 2.4, jit: 10 });
  boards.open.again(land, back.open, passes);

  const people = { grey: guide(W, H, () => null), open: guide(W, H, () => null) };
  lay(people.grey, fig, { exposure: 1.75, base: 1, mix: { sun: 0 } });
  lay(people.open, fig, { exposure: 1.65, base: 0.72, mix: { sun: 0.95 } });
  const fine = [{ size: 15, len: 4, a: 0.96 }, { size: 8, len: 4.5, fix: 6, a: 0.92 }, { size: 4, len: 5, fix: 6, a: 0.92, jit: 0.7, dry: 0.3 }, { size: 2, len: 5, fix: 8, a: 0.95, jit: 0.3, dry: 0.1 }];
  const body = { grey: new Board(W, H), open: new Board(W, H) };
  const strokes = body.grey.copy(people.grey, { seed: 11, passes: fine, jit: 8, way: () => 1.3 });
  body.open.again(strokes, people.open, fine);

  const names = model().parts.map((p) => p.name), ids = (re: RegExp) => names.flatMap((n, i) => (re.test(n) ? [i + 1] : []));
  for (const time of ["grey", "open"] as const) {
    const b = boards[time], L = lightAt(time), r = rng(31), G: Light = L;
    b.trim(back[time], 2);
    // trunks inside the wood, and long branches that cross the sky
    for (const [x, w, lean] of [[610, 30, 26], [760, 44, -30], [1130, 38, 34], [1330, 50, -20]] as const) bark(b, r, [[x, 596, w * 1.3], [x + lean * 0.5, 420, w], [x + lean, 200, w * 0.8], [x + lean * 2.4, -30, w * 0.6]], [20, 21, 18], [92, 88, 70], G, { dens: 0.8 });
    bark(b, r, [[770, 330, 24], [640, 240, 18], [500, 196, 12], [370, 150, 7], [300, 146, 3]], [24, 25, 21], [88, 84, 66], G);
    bark(b, r, [[770, 200, 22], [650, 110, 16], [540, 60, 10], [420, 20, 6]], [24, 25, 21], [88, 84, 66], G);
    bark(b, r, [[610, 400, 14], [510, 340, 9], [410, 330, 5]], [24, 25, 21], [80, 78, 60], G);
    for (let i = 0; i < 120; i++) {
      const x = 470 + r() ** 0.8 * 1100, y = r.range(-20, 560), far = Math.exp(-(((x - 1060) / 230) ** 2) - ((y - 250) / 180) ** 2);
      leaves(b, r, x, y, r.range(42, 92), r.range(24, 50), 74, 12, mix([22, 27, 20], [48, 55, 40], far), mix([82, 92, 58], [124, 130, 90], far), G);
    }
    for (const [x, y, s] of [[300, 146, 44], [360, 128, 60], [430, 170, 70], [500, 214, 74], [420, 26, 62], [500, 66, 72], [400, 326, 46], [470, 350, 66], [540, 440, 70], [560, 300, 78], [350, 172, 40], [560, 140, 70]] as const) for (let i = 0; i < 3; i++) leaves(b, r, x + r.range(-0.6, 0.6) * s, y + r.range(-0.4, 0.4) * s, s * r.range(0.5, 0.9), s * r.range(0.26, 0.46), 54, 11, [28, 33, 24], [98, 106, 68], G);
    for (let i = 0; i < 46; i++) { const x = r.range(-20, 1500), y = 606 + r.range(-26, 26); leaves(b, r, x, y, r.range(40, 90), r.range(16, 34), 50, 12, [26, 31, 21], [92, 98, 58], G); }

    // the inn: a post, a beam and the wall in the dark, with a window
    const pane = (x0: number, y0: number, x1: number, y1: number, d: RGB, l: RGB, seed: number) => {
      const g = guide(W, H, (x, y) => (x < x0 || x > x1 || y < y0 || y > y1 ? null : mix(d, l, fbm(x * 0.03, y * 0.012, 4, seed))));
      const p = new Board(W, H); p.copy(g, { seed, passes: [{ size: 24, len: 5, a: 0.97 }, { size: 9, len: 6, fix: 5, a: 0.85, dry: 0.7 }], way: () => 1.55, insist: () => 0.9, jit: 8 });
      b.put(p.trim(g, 2));
    };
    pane(1500, -5, 1765, 1000, G([26, 23, 20], 0.1), G([66, 56, 44], 0.2), 71);
    pane(1660, 210, 1765, 470, [128, 74, 28], [246, 178, 86], 72);
    for (const x of [1658, 1716]) b.stroke([x, 200, x + 1, 480], 9, [30, 24, 19], { seed: x, dry: 0.2, a: 1 });
    for (const y of [206, 338, 472]) b.stroke([1650, y, 1770, y + 2], 10, [34, 27, 21], { seed: y, dry: 0.2, a: 1 });
    timber(b, r, 1330, -40, 1540, 262, 30, [30, 26, 21], [122, 108, 86], G);
    timber(b, r, 1548, -20, 1552, 1010, 94, [40, 34, 27], [168, 150, 120], G, 1);
    timber(b, r, 1226, 20, 1800, 26, 58, [26, 22, 18], [104, 91, 71], G);

    // grass between the stones
    for (let i = 0; i < 900; i++) { const y = 640 + r() ** 0.7 * 350, x = r.range(-20, 1520), d = (y - 640) / 350; if (vnoise(x * 0.01, y * 0.02, 77) < 0.42 + d * 0.16) continue; blade(b, r, x, y, 12 + d * 34, r.range(-12, 12), 1.6 + d * 2, G(mix([34, 40, 24], [112, 116, 68], r() ** 1.5), r())); }
    const own = body[time].trim(people[time], 1).draw(people[time], 4, 0.66), warm = time === "open";
    const hue = { light: (warm ? [252, 232, 178] : [222, 210, 174]) as RGB, dark: (warm ? [96, 70, 40] : [74, 64, 46]) as RGB };
    tresses(own, fig, people[time], { ids: ids(/^(mane|lock)/), n: 2600, len: [60, 230], w: [2, 6.5], way: (x, y) => 1.62 + 0.16 * Math.sin(y * 0.012 + x * 0.02) + (vnoise(x * 0.012, y * 0.005, 7) - 0.5) * 0.5, ...hue, seed: 21 });
    tresses(own, fig, people[time], { ids: ids(/^cap$/), n: 420, len: [24, 80], w: [1.6, 4], way: (x, y) => Math.atan2(y - 318, x - 452) * 0.5 + (x > 500 ? 1 : 1.6), ...hue, loose: 0.02, seed: 23 });
    b.put(own);
    for (let i = 0; i < 260; i++) { const x = r.range(150, 1640), y = r.range(955, 1010); if (!under(x, Math.min(H - 1, y - 20))) blade(b, r, x, y, r.range(20, 60), r.range(-18, 18), r.range(2, 4), G(mix([26, 31, 20], [96, 100, 58], r() ** 1.6), r())); }
    art.add(`place-${time}`, b.finish({ ridge: 13, grain: 9 }), { trim: false });
  }
  [0.95, 0.5, 0.02, -0.4, 0.2].forEach((k, i) => art.add(`dragon${i}`, dragon(k), { trim: false }));
  // leaves close to us
  const n = new Board(W, 300), q = rng(61), plainly: Light = (c) => c;
  bark(n, q, [[-40, 40, 30], [140, 84, 20], [290, 70, 11], [380, 96, 5]], [16, 16, 13], [48, 46, 36], plainly);
  for (let i = 0; i < 20; i++) { const x = q.range(-30, 360); leaves(n, q, x, 70 + q.range(-46, 60), q.range(26, 54), q.range(16, 34), 42, 15, [17, 20, 14], [58, 64, 38], plainly); }
  art.add("branch", n.finish({ ridge: 8 }), { y: -30 });
  lights(art);
  petals(art, "leaf", [[136, 122, 62], [150, 96, 50], [98, 108, 58]], 8);
  return art;
}
