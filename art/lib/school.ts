import { Cel } from "./cel";
import { type RGB, hex, mul, ramp } from "./color";
import { house } from "./furniture";
import { fbm, hash2 } from "./noise";
import { type Pt, Px } from "./px";
import type { PrimOpts, World } from "./rt";

/** Furniture and pupils for a Japanese classroom. Metres; the class looks away from us, towards +z. */
const WOOD = hex("#d9a868");
const STEEL = hex("#9aa6ae");

export const plank = (w: number, h: number, c: RGB, seed: number) => house(w, h, c, seed);

/** One school desk with its chair. (x, z) is the middle of the desk top. `out` is how far the chair stands back. */
export function deskSet(w: World, x: number, z: number, seed: number, o: { out?: number; turn?: number; chair?: boolean; things?: number; dim?: number; opt?: PrimOpts; chairOpt?: PrimOpts } = {}) {
  const k = o.dim ?? 1;
  const wood = mul(WOOD, k * (0.92 + hash2(seed, 3) * 0.14));
  const steel = { color: mul(STEEL, k) };
  const id = w.id();
  const opt = { ...o.opt, id };
  w.box(x - 0.33, 0.73, z - 0.22, 0.66, 0.03, 0.44, { front: { color: mul(wood, 0.8) }, top: { img: plank(80, 50, wood, seed) }, side: { color: mul(wood, 0.72) } }, opt);
  w.box(x - 0.27, 0.7, z - 0.2, 0.54, 0.12, 0.36, { front: { color: mul(STEEL, 0.55 * k) }, side: { color: mul(STEEL, 0.62 * k) }, bottom: { color: mul(STEEL, 0.4 * k) } }, o.opt);
  for (const sx of [-0.29, 0.29]) {
    for (const sz of [-0.18, 0.18]) w.pole(x + sx, z + sz, 0.014, 0.02, 0.7, steel, o.opt);
    w.box(x + sx - 0.014, 0.05, z - 0.2, 0.028, 0.03, 0.4, { front: steel, top: steel }, o.opt);
  }
  // hook with a bag on some of them
  if (hash2(seed, 9) > 0.55) w.box(x + 0.31, 0.62, z - 0.16, 0.1, 0.34, 0.3, { front: { color: mul(hex("#2f3a5e"), k) }, side: { color: mul(hex("#28304e"), k) }, top: { color: mul(hex("#4a5680"), k) } }, o.opt);
  if (o.things) {
    const c = ramp("#d8584a", "#4a86b8", "#e8b84a", "#5a9a6a")[seed % 4];
    w.box(x - 0.2, 0.755, z - 0.12, 0.22, 0.025, 0.28, { front: { color: hex("#f4efe2") }, top: { color: mul(c, k) }, side: { color: hex("#e4dccb") } }, o.opt);
    if (o.things > 1) w.floor(x + 0.05, 0.732, z - 0.14, 0.22, 0.28, { color: mul(hex("#fbf7ec"), k) }, o.opt);
  }
  if (o.chair === false) return;
  const co = o.chairOpt ?? o.opt;
  const cz = z - 0.42 - (o.out ?? 0);
  const cx = x + (o.turn ?? 0);
  w.box(cx - 0.19, 0.44, cz - 0.18, 0.38, 0.025, 0.36, { front: { color: mul(wood, 0.8) }, top: { img: plank(44, 40, wood, seed + 7) }, side: { color: mul(wood, 0.7) } }, co);
  // back rest, on two bent tubes
  w.box(cx - 0.19, 0.8, cz - 0.2, 0.38, 0.17, 0.02, { front: { img: plank(50, 22, mul(wood, 1.04), seed + 8) }, top: { color: mul(wood, 1.1) }, side: { color: mul(wood, 0.7) } }, co);
  for (const sx of [-0.165, 0.165]) {
    w.pole(cx + sx, cz - 0.175, 0.013, 0.02, 0.8, steel, co);
    w.pole(cx + sx, cz + 0.15, 0.013, 0.02, 0.42, steel, co);
    w.box(cx + sx - 0.012, 0.045, cz - 0.18, 0.024, 0.025, 0.34, { front: steel, top: steel }, co);
  }
}

export type Pupil = { hair: RGB; shine: RGB; top: RGB; collar?: RGB; skirt: RGB; ribbon?: RGB; tail?: "pony" | "bob" | "short"; cups?: RGB; sock?: RGB; shoe?: RGB };

/**
 * Pupil on a chair seen from behind, about 100 art pixels per metre. (0, 0) is the middle of the seat.
 * `pose`: write = bent over the desk, dream = chin on one hand and face to the window, stretch = arms up.
 */
export function pupil(l: Pupil, pose: "write" | "dream" | "stretch", f: number, light: { ambient: RGB; rim: RGB; side: -1 | 0 | 1; k?: number }): Px {
  const k0 = light.k ?? 1;
  const c = new Cel(110 * k0, 170 * k0, 55 * k0, 118 * k0, k0);
  const sh = (q: RGB, k = 1): RGB => [(q[0] * light.ambient[0] * k) / 255, (q[1] * light.ambient[1] * k) / 255, (q[2] * light.ambient[2] * k) / 255];
  const skin = hex("#efb99c");
  const b = f % 2;
  const lean = pose === "write" ? 3 : 0;
  // legs under the chair
  for (const s of [-1, 1]) {
    c.limb([[s * 9, 2], [s * 10, 26], [s * 9, 40]], 9, 6, sh(skin, 0.74));
    c.limb([[s * 9.4, 24], [s * 9, 42]], 7.4, 6.4, sh(l.sock ?? hex("#eceaf2"), 0.72)).poly([[s * 9 - 5, 40], [s * 9 + 5, 40], [s * 9 + 5, 46], [s * 9 - 5, 46]], sh(l.shoe ?? hex("#4a3038"), 0.9));
  }
  // skirt or trousers spread over the seat
  c.poly([[-13, -12], [13, -12], [20, 4], [21, 10], [-21, 10], [-20, 4]], (x) => sh(l.skirt, Math.floor((x - c.ox + 40) / 4) % 2 ? 0.86 : 1.12));
  c.dy = b;
  // arms first when they rest on the desk
  const sleeve = (pts: Pt[], k: number, w0 = 10) => c.limb(pts, w0, 7, sh(l.top, k));
  if (pose === "write") { sleeve([[-14, -46], [-23, -30], [-20, -20]], 0.84); sleeve([[14, -46], [24 + b, -31], [19 + b, -21]], 0.94); }
  if (pose === "dream") { sleeve([[-14, -46], [-24, -32], [-17, -26]], 0.84); sleeve([[14, -46], [22, -31], [14, -24]], 0.94); }
  if (pose === "stretch") for (const s of [-1, 1]) { sleeve([[s * 13, -48], [s * 22, -66], [s * 13, -86]], s < 0 ? 0.86 : 1, 9); c.limb([[s * 13, -84], [s * 3, -95]], 6, 5, sh(skin, 0.95)); }
  // back
  c.poly([[-7, -54 + lean], [7, -54 + lean], [15, -50 + lean], [17, -40], [13, -20], [14, -8], [-14, -8], [-13, -20], [-17, -40], [-15, -50 + lean]], (x, y) => sh(l.top, (Math.abs(x - c.ox) < 1.2 ? 0.9 : 1) * (y > c.oy - 18 * k0 ? 0.92 : 1)));
  c.stroke([[-9, -34], [-5, -22], [-6, -12]], sh(l.top, 0.78)).stroke([[10, -38], [7, -26]], sh(l.top, 0.8));
  if (l.collar) {
    // sailor collar with two white lines
    c.poly([[-9, -55 + lean], [9, -55 + lean], [14, -50 + lean], [12, -36 + lean], [-12, -36 + lean], [-14, -50 + lean]], sh(l.collar));
    c.stroke([[-12, -47 + lean], [-10, -38 + lean], [10, -38 + lean], [12, -47 + lean]], sh(hex("#ffffff"), 0.95)).stroke([[-13, -45 + lean], [-12, -35 + lean]], sh(l.collar, 0.7));
  }
  c.limb([[0, -52 + lean], [pose === "dream" ? -1 : 0, -60 + lean]], 8, 7, sh(skin, 0.8));
  // head
  const hx = pose === "dream" ? -3 : 0;
  const hy = (pose === "write" ? -67 : pose === "stretch" ? -70 : -69) + lean;
  c.turn(pose === "dream" ? -0.14 : 0, hx, hy + 8);
  c.oval(hx - 12.4, hy + 3, 2.2, 3.4, sh(skin, 0.95)).oval(hx + 12.4, hy + 3, 2.2, 3.4, sh(skin, 0.9));
  if (pose === "dream") c.poly([[hx - 12, hy - 4], [hx - 14.6, hy + 2], [hx - 13, hy + 7], [hx - 9, hy + 11], [hx - 6, hy]], sh(skin, 1.02));
  const hair = (k: number) => (x: number, y: number) => sh(l.hair, k * (hash2(x >> 1, 7, 3) > 0.7 ? 0.86 : 1) * (y > c.oy + (hy + 6) * k0 ? 0.86 : 1));
  if (l.tail === "bob") c.poly([[hx - 13, hy - 4], [hx + 13, hy - 4], [hx + 14.4, hy + 12], [hx + 8, hy + 15], [hx + 3, hy + 13], [hx - 3, hy + 15.5], [hx - 9, hy + 13], [hx - 14, hy + 12]], hair(0.9), 0.8);
  c.oval(hx, hy, 13, 13.4, hair(1));
  if (l.tail !== "bob") for (const [x, n] of [[-8, 9], [-3, 12], [3, 11], [8, 9]] as const) c.poly([[hx + x - 4, hy + 6], [hx + x + 4, hy + 6], [hx + x, hy + 5 + n]], hair(0.92), 0.9);
  for (const x of [-9, -5, 0, 5, 9]) c.stroke([[hx + x * 0.2, hy - 12], [hx + x * 0.9, hy - 4], [hx + x, hy + 7]], sh(l.hair, 0.8));
  for (let x = -9; x <= 9; x++) c.dot(hx + x, hy - 7 + (x / 9) ** 2 * 3 + (Math.abs(x) % 3 === 1 ? 1 : 0), sh(l.shine), Math.ceil(k0), Math.abs(x) % 4 === 2 ? 3 : 2);
  if (l.tail === "pony") {
    const sway = Math.sin((f / 4) * Math.PI * 2) * 1.4;
    c.poly([[hx - 4, hy - 7], [hx + 4, hy - 7], [hx + 7 + sway * 0.4, hy + 8], [hx + 5 + sway, hy + 24], [hx + 1 + sway, hy + 30], [hx - 5 + sway, hy + 20], [hx - 7, hy + 6]], hair(1.1));
    c.stroke([[hx, hy - 4], [hx + 1, hy + 10], [hx + 1 + sway, hy + 24]], sh(l.hair, 0.78)).stroke([[hx - 3, hy - 2], [hx - 4, hy + 10]], sh(l.shine, 0.8));
    if (l.ribbon) c.poly([[hx - 9, hy - 12], [hx, hy - 7], [hx + 9, hy - 12], [hx + 8, hy - 4], [hx, hy - 6], [hx - 8, hy - 4]], sh(l.ribbon)).dot(hx - 1, hy - 8, sh(l.ribbon, 0.7), 3, 3);
  }
  if (l.cups) { c.part((q) => q.path(c.pts([[hx - 14, hy + 2], [hx - 13, hy - 8], [hx - 7, hy - 14.6], [hx, hy - 16], [hx + 7, hy - 14.6], [hx + 13, hy - 8], [hx + 14, hy + 2]]), sh(hex("#f2f0f8")), 2), 1); for (const s of [-1, 1]) c.oval(hx + s * 14, hy + 3, 3, 5.4, sh(l.cups, s === light.side ? 1.1 : 0.85)); }
  c.turn(0);
  // light from the window along one side
  const src = c.p.clone();
  c.p.each((x, y, i) => {
    if (!c.p.d[i + 3]) return;
    const e = !src.alpha(x + light.side, y) ? 0.85 : !src.alpha(x + light.side * 2, y) ? 0.5 : !src.alpha(x, y - 1) ? 0.5 : !src.alpha(x + light.side * 4, y) ? 0.2 : 0;
    if (e) for (let q = 0; q < 3; q++) c.p.d[i + q] += (light.rim[q] - c.p.d[i + q]) * e * 0.75;
  });
  return c.p;
}

/** Green board after a day of lessons: dust, swipes of the rubber and a wooden frame. */
export function blackboard(w: number, h: number, base = hex("#2c5a48")): Px {
  const p = new Px(w, h);
  p.rect(0, 0, w, h, hex("#b98a52")).rect(0, 0, w, 1, hex("#e2b67a")).rect(2, 2, w - 4, h - 4, hex("#7a5732"));
  p.rect(3, 3, w - 6, h - 7, (x, y) => {
    const wipe = fbm(x / 40 + y / 60, y / 7, 3, 5);
    const dust = 0.94 + (wipe - 0.5) * 0.34 + (hash2(x, y, 2) - 0.5) * 0.05;
    return mul(base, dust);
  });
  for (const x of [Math.round(w * 0.25), Math.round(w * 0.75)]) p.rect(x, 3, 1, h - 7, mul(base, 0.8));
  p.rect(0, h - 4, w, 4, hex("#c99a60")).rect(0, h - 4, w, 1, hex("#eac48c"));
  for (const [x, c] of [[40, "#ffffff"], [47, "#ffd86a"], [53, "#ff9ab0"], [w - 70, "#ffffff"], [w - 62, "#9ad8ff"]] as const) p.rect(x, h - 5, 5, 1, hex(c));
  p.rect(w - 48, h - 8, 14, 4, hex("#3a4a8a")).rect(w - 48, h - 5, 14, 1, hex("#e8e4da"));
  return p;
}

/** Strokes drawn with a stick of chalk: broken where the board is rough. */
export function chalk(p: Px, lines: readonly (readonly Pt[])[], c: RGB, seed: number, x = 0, y = 0, k = 1) {
  const f = (a: number, b: number) => (hash2(a, b, seed) > 0.86 ? null : mul(c, 0.82 + hash2(a, b, seed + 1) * 0.18));
  for (const l of lines) p.path(l.map(([a, b]): Pt => [x + a * k, y + b * k]), f);
  return p;
}

/** The same World, seen by furniture that stands turned: its forward becomes -x around the point (x0, z0). */
export function turned(w: World, x0: number, z0: number): World {
  const t = Object.create(w) as World;
  t.box = (x, y, z, wd, h, d, m, opt) => { w.box(x0 - (z + d - z0), y, z0 + (x - x0), d, h, wd, { front: m.right ?? m.side ?? m.front, back: m.left ?? m.side ?? m.front, left: m.back ?? m.side ?? m.front, right: m.front, side: m.side ?? m.front, top: m.top, bottom: m.bottom }, opt); return t; };
  t.pole = (x, z, r, y0, y1, m, opt) => { w.pole(x0 - (z - z0), z0 + (x - x0), r, y0, y1, m, opt); return t; };
  t.floor = (x, y, z, wd, d, m, opt) => { w.floor(x0 - (z + d - z0), y, z0 + (x - x0), d, wd, m, opt); return t; };
  return t;
}

/**
 * Pupil at a desk seen from the side, facing left. (0, 0) is where the hips meet the seat; 100 art pixels per metre.
 * Poses: write, up (looks at the window), rest (leans back with a drink).
 */
export function pupilSide(l: Pupil, pose: "write" | "up" | "rest", f: number, light: { ambient: RGB; rim: RGB; glow: RGB; k?: number }): Px {
  const k = light.k ?? 1;
  const c = new Cel(120 * k, 160 * k, 74 * k, 104 * k, k);
  const sh = (q: RGB, m = 1): RGB => [(q[0] * light.ambient[0] * m) / 255, (q[1] * light.ambient[1] * m) / 255, (q[2] * light.ambient[2] * m) / 255];
  const skin = hex("#e8b494");
  const b = f % 2;
  const lean = pose === "write" ? -9 : pose === "up" ? -3 : 6;
  // far leg, near leg
  c.limb([[0, -4], [-32, -7], [-33, 18], [-31, 36]], 14, 9, sh(l.skirt, 0.62)).poly([[-41, 36], [-26, 36], [-26, 43], [-43, 43]], sh(hex("#e8e4ec"), 0.6));
  c.limb([[2, -4], [-27, -6]], 17, 14, sh(l.skirt)).limb([[-27, -6], [-26, 18], [-23, 37]], 13, 9, sh(l.skirt, 0.92));
  c.poly([[-35, 36], [-18, 36], [-17, 43], [-37, 43]], sh(hex("#f0ecf4"), 0.95)).poly([[-37, 41], [-17, 41], [-17, 44], [-37, 44]], sh(hex("#c8404a")));
  c.dy = b * 0.6;
  const neck: Pt = [lean, -50];
  if (pose === "rest") c.limb([[neck[0] - 2, neck[1] + 9], [neck[0] - 12, -28], [neck[0] - 19, -34]], 9, 7, sh(l.top, 0.6));
  else c.limb([[neck[0] - 2, neck[1] + 9], [neck[0] - 18, -34], [-34, -29]], 9, 7, sh(l.top, 0.6)).oval(-35, -30, 3.4, 3, sh(skin, 0.8));
  c.poly([[neck[0] - 7, neck[1] + 1], [neck[0] + 8, neck[1] + 2], [neck[0] + 14, neck[1] + 14], [13, -20], [12, 2], [-10, 2], [-9, -18], [neck[0] - 9, neck[1] + 14]], (x) => sh(l.top, x > c.ox + 4 * k ? 0.84 : 1));
  c.stroke([[2, -22], [6, -12], [5, -2]], sh(l.top, 0.72)).stroke([[neck[0] + 6, neck[1] + 12], [8, -24]], sh(l.top, 0.74));
  // hood behind the neck
  c.poly([[neck[0] + 1, neck[1] - 1], [neck[0] + 13, neck[1] + 1], [neck[0] + 16, neck[1] + 10], [neck[0] + 7, neck[1] + 12], [neck[0] - 3, neck[1] + 6]], sh(l.collar ?? l.top, 0.8));
  // head
  const hx = neck[0] - (pose === "write" ? 7 : pose === "up" ? 3 : 0);
  const hy = neck[1] - (pose === "write" ? 11 : 15);
  c.limb([[neck[0] + 1, neck[1] + 2], [hx + 2, hy + 7]], 8, 8, sh(skin, 0.72));
  c.turn(pose === "write" ? -0.34 : pose === "up" ? 0.08 : 0.16, hx, hy);
  if (l.tail === "pony") c.poly([[hx + 4, hy - 12], [hx + 15, hy - 9], [hx + 22, hy + 6], [hx + 24, hy + 24], [hx + 18, hy + 38 + b], [hx + 11, hy + 26], [hx + 3, hy + 10]], (x) => sh(l.hair, x > c.ox + (hx + 17) * k ? 0.8 : 0.94));
  c.poly([[hx - 9, hy - 9], [hx - 11, hy - 2], [hx - 13.4, hy + 2], [hx - 11, hy + 3], [hx - 11, hy + 6], [hx - 9, hy + 10], [hx - 3, hy + 11], [hx + 6, hy + 6], [hx + 5, hy - 8]], sh(skin));
  const shut = pose === "rest" || (f === 3 && pose === "up");
  c.dot(hx - 9.4, hy - 1 + (shut ? 1 : 0), hex("#2a1c28"), Math.ceil(2 * k * 0.8), shut ? 1 : 3).dot(hx - 9.6, hy - 5, sh(l.hair), 3, 1).dot(hx - 9.6, hy + 6, sh(hex("#a8584e")), 2, 1).dot(hx - 7, hy + 3, sh(hex("#f09a84")), 2, 1);
  const hair = (x: number, y: number) => sh(l.hair, hash2(x >> 1, 5, 2) > 0.7 ? 0.84 : 1 + (y < c.oy + (hy - 8) * k ? 0.1 : 0));
  c.poly([[hx - 11, hy - 3], [hx - 13, hy - 9], [hx - 8, hy - 15], [hx + 1, hy - 17], [hx + 10, hy - 13], [hx + 14, hy - 4], [hx + 13, hy + 5], [hx + 9, hy + 10], [hx + 5, hy + 9], [hx + 2, hy + 1], [hx - 1, hy - 4], [hx - 4, hy + 0.5], [hx - 6, hy - 5], [hx - 9, hy - 1]], hair);
  for (const x of [-6, 0, 6]) c.stroke([[hx + x * 0.4, hy - 15], [hx + x, hy - 8]], sh(l.hair, 0.72));
  for (let x = -7; x <= 9; x++) c.dot(hx + x, hy - 11 + ((x - 1) / 9) ** 2 * 4, sh(l.shine), 1, Math.abs(x) % 3 === 1 ? 2 : 1);
  if (l.ribbon) c.poly([[hx + 9, hy - 14], [hx + 14, hy - 9], [hx + 21, hy - 13], [hx + 18, hy - 5], [hx + 12, hy - 6], [hx + 9, hy - 1]], sh(l.ribbon));
  if (l.cups) { c.part((q) => q.path(c.pts([[hx + 2, hy + 1], [hx + 1, hy - 9], [hx + 0, hy - 18]]), sh(hex("#f2f0f8")), 2), 1); c.oval(hx + 2, hy + 1, 5, 6.4, sh(l.cups)).oval(hx + 2, hy + 1, 2.4, 3.4, sh(l.cups, 0.7)); }
  c.turn(0);
  // near arm
  if (pose === "rest") { c.limb([[neck[0] + 2, neck[1] + 10], [neck[0] - 6, -26], [neck[0] - 17, -33]], 11, 8, sh(l.top, 1.05)).oval(neck[0] - 19, -34, 4, 3.6, sh(skin)); c.poly([[neck[0] - 24, -44], [neck[0] - 17, -44], [neck[0] - 17, -31], [neck[0] - 24, -31]], sh(hex("#e8505a"))).dot(neck[0] - 24, -39, sh(hex("#ffffff")), 6, 3); }
  else { const w = pose === "write" ? b * 1.6 : 0; c.limb([[neck[0] + 2, neck[1] + 10], [-6, -27], [-27 - w, -29]], 11, 8, sh(l.top, 1.05)).oval(-30 - w, -30, 3.8, 3.2, sh(skin)); if (pose === "write") c.stroke([[-31 - w, -30], [-29 - w, -40]], hex("#ffd86a")); }
  // the city on the far side (up and to the left) and the lamp of the desk in front
  const src = c.p.clone();
  c.p.each((x, y, i) => {
    if (!c.p.d[i + 3]) return;
    const e = !src.alpha(x, y - 1) || !src.alpha(x + 1, y) ? 0.6 : !src.alpha(x, y - 2) || !src.alpha(x + 2, y) ? 0.25 : 0;
    const g = !src.alpha(x - 1, y) ? 0.7 : !src.alpha(x - 2, y) ? 0.35 : 0;
    for (let q = 0; q < 3; q++) { const d = c.p.d[i + q]; c.p.d[i + q] = d + (light.rim[q] - d) * e * 0.6 * (1 - g) + (light.glow[q] - d) * g * 0.65; }
  });
  return c.p;
}
