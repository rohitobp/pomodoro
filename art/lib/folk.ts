import { Cel } from "./cel";
import { type RGB, hex, mix, mul } from "./color";
import { hash2 } from "./noise";
import { type Pt, Px } from "./px";

/** People of the dark world: wizards in armchairs and the guests of a tavern. */
export type Lit = { ambient: RGB; fire: RGB; cool: RGB; /** Side the fire is on. */ side: -1 | 1; k?: number };
export type Robe = { robe: RGB; trim: RGB; beard: RGB; hat: RGB; chair: RGB; stars?: boolean; glasses?: boolean; short?: boolean };

const SKIN = hex("#e0a684");
const tone = (l: Lit) => (q: RGB, m = 1): RGB => [(q[0] * l.ambient[0] * m) / 255, (q[1] * l.ambient[1] * m) / 255, (q[2] * l.ambient[2] * m) / 255];

/** Warm edge on the side of the fire, cool one from above and behind. */
function edges(p: Px, l: Lit): Px {
  const src = p.clone();
  return p.each((x, y, i) => {
    if (!p.d[i + 3]) return;
    const s = l.side;
    const f = !src.alpha(x + s, y) ? 0.72 : !src.alpha(x + s * 2, y) ? 0.42 : !src.alpha(x + s * 3, y) ? 0.2 : 0;
    const c = !src.alpha(x - s, y) || !src.alpha(x, y - 1) ? 0.4 : 0;
    // light from the hearth fades across the body
    for (let q = 0; q < 3; q++) { const d = p.d[i + q]; p.d[i + q] = d + (l.fire[q] - d) * f + (l.cool[q] - d) * c * (1 - f); }
  });
}

/** Pointed hat that has lost its shape, over a head at (x, y). `d` is the way the wizard looks. */
function hat(c: Cel, x: number, y: number, col: RGB, trim: RGB, sh: (q: RGB, m?: number) => RGB, bend: number, stars?: boolean) {
  c.poly([[x - 13, y - 8], [x + 12, y - 9], [x + 9, y - 28], [x + 4, y - 47], [x - 4 + bend * 6, y - 63], [x + bend * 20, y - 66], [x + bend * 25, y - 58], [x + bend * 10, y - 57], [x - 5, y - 45], [x - 11, y - 26]], (a) => sh(col, a < c.ox + x * c.k ? 0.92 : 1.12));
  c.stroke([[x - 6, y - 30], [x + 2, y - 27], [x + 8, y - 30]], sh(col, 0.66)).stroke([[x - 4, y - 44], [x + 3, y - 42]], sh(col, 0.66));
  c.poly([[x - 13, y - 8], [x + 12, y - 9], [x + 11, y - 15], [x - 12, y - 14]], sh(trim)).poly([[x - 3, y - 15], [x + 3, y - 15], [x + 3, y - 8], [x - 3, y - 8]], sh(hex("#e8b84a")));
  c.poly([[x - 28, y - 4], [x - 16, y - 10], [x, y - 11], [x + 16, y - 10], [x + 29, y - 5], [x + 22, y - 2], [x + 8, y - 5], [x - 8, y - 5], [x - 21, y - 1]], (a, b) => sh(col, b > c.oy + (y - 5) * c.k ? 0.62 : 1.1));
  if (stars) for (const [a, b] of [[-4, -22], [3, -35], [-2, -51], [6, -20]] as const) c.dot(x + a, y + b, sh(hex("#ffe08a")), 2, 2);
}

function beard(c: Cel, pts: Pt[], col: RGB, sh: (q: RGB, m?: number) => RGB) {
  c.poly(pts, (x, y) => sh(col, 0.86 + 0.2 * hash2((x * 2 + (y >> 3)) >> 1, y >> 4, 6)));
}

/** Where the bowl of the pipe is, from the figure's hips, in units of the drawing. */
export const BOWL: Pt = [58, -61];

/** A wizard in a winged armchair, seen from the side, looking right. f: 0,1 breathe, 2 draws at the pipe, 3 blows, 4,5 laugh. */
export function wizardSide(r: Robe, f: number, l: Lit): Px {
  const k = l.k ?? 1;
  const c = new Cel(Math.round(150 * k), Math.round(250 * k), 58 * k, 180 * k, k);
  const sh = tone(l);
  const b = f % 2 ? 0.8 : 0;
  const laugh = f > 3;
  // chair
  const wood = hex("#7a4a30");
  c.poly([[-44, 60], [-36, 60], [-32, 24], [-42, 24]], sh(wood, 0.8)).poly([[34, 60], [42, 60], [44, 24], [34, 24]], sh(wood));
  c.poly([[-36, 28], [-50, -70], [-48, -98], [-36, -108], [-20, -104], [-12, -84], [-10, -62], [-14, -40], [-10, 28]], (x, y) => sh(r.chair, (x < c.ox - 40 * k ? 0.66 : 0.9) * (hash2(x, y, 4) * 0.1 + 0.95)));
  c.stroke([[-20, -98], [-16, -80], [-17, -58]], sh(r.chair, 0.55));
  c.poly([[-34, 28], [-34, 4], [44, 2], [46, 28]], (_, y) => sh(r.chair, y < c.oy + 8 * k ? 1.15 : 0.82));
  // robe over the legs, shoe with a curled tip
  c.poly([[46, 53], [62, 50], [74, 52], [78, 44], [80, 54], [74, 61], [46, 61]], sh(hex("#5a3a2a")));
  c.poly([[-14, -10], [34, -16], [50, -10], [57, 6], [62, 54], [34, 59], [26, 22], [-14, 16]], (x) => sh(r.robe, x > c.ox + 48 * k ? 1.05 : 0.86));
  for (const [a, d, e, g] of [[42, -6, 48, 54], [34, -4, 40, 56], [22, -8, 30, 20]] as const) c.stroke([[a, d], [e, g]], sh(r.robe, 0.6));
  c.poly([[33, 53], [62, 49], [62, 55], [34, 60]], sh(r.trim));
  c.dy = -b;
  // body
  c.poly([[-18, -62], [-8, -72], [8, -74], [18, -58], [22, -30], [20, -6], [-18, 2], [-22, -34]], (x) => sh(r.robe, x < c.ox - 8 * k ? 0.72 : 0.94));
  c.stroke([[2, -60], [-4, -30], [-2, -4]], sh(r.robe, 0.62));
  if (r.stars) for (const [x, y] of [[-10, -46], [-6, -18], [28, 8], [46, 30], [10, 0], [40, 12]] as const) c.dot(x, y, sh(hex("#ffd87a")), 2, 2);
  // head
  const hx = laugh ? 6 : 9;
  const hy = -88;
  c.turn(laugh ? -0.26 : f === 3 ? -0.12 : 0.04, hx, hy + 8);
  const long: Pt[] = r.short ? [[hx - 6, hy + 2], [hx + 14, hy + 5], [hx + 20, hy + 16], [hx + 16, hy + 30], [hx + 6, hy + 34], [hx - 4, hy + 22], [hx - 8, hy + 10]] : [[hx - 7, hy + 2], [hx + 14, hy + 5], [hx + 20, hy + 20], [hx + 19, hy + 44], [hx + 12, hy + 70], [hx + 7, hy + 84], [hx + 1, hy + 62], [hx - 4, hy + 34], [hx - 9, hy + 12]];
  // hair at the back
  c.poly([[hx - 14, hy - 8], [hx - 4, hy - 8], [hx - 4, hy + 14], [hx - 12, hy + 26], [hx - 18, hy + 14]], (x, y) => sh(r.beard, 0.74 + hash2(x >> 1, y >> 4, 3) * 0.16));
  c.oval(hx + 2, hy, 12, 13, sh(SKIN));
  c.poly([[hx + 11, hy - 5], [hx + 23, hy + 1], [hx + 22, hy + 5], [hx + 11, hy + 5]], sh(SKIN, 1.06));
  c.oval(hx - 3, hy + 1, 3, 4, sh(SKIN, 0.86));
  beard(c, long, r.beard, sh);
  c.limb([[hx + 8, hy + 6], [hx + 15, hy + 7], [hx + 21, hy + 11]], 5, 3, sh(r.beard, 1.05));
  if (laugh) c.oval(hx + 14, hy + 11, 3.4, 2.6, sh(hex("#5a1c20")));
  const shut = f === 2 || laugh;
  c.dot(hx + 9, hy - 3 + (shut ? 1 : 0), hex("#1c1418"), Math.ceil(2 * k), shut ? 1 : 3).limb([[hx + 5, hy - 8], [hx + 13, hy - 7]], 4, 3, sh(r.beard, 1.05));
  if (r.glasses) c.part((q) => q.path(c.pts([[hx + 6, hy - 5], [hx + 13, hy - 5], [hx + 13, hy + 1], [hx + 6, hy + 1]]), hex("#e8c060"), 1, true), 1).stroke([[hx + 6, hy - 3], [hx - 3, hy - 2]], hex("#e8c060"));
  if (f === 2) c.oval(hx + 11, hy + 4, 3, 2, sh(hex("#e88a70")));
  hat(c, hx + 1, hy, r.hat, r.trim, sh, -1, r.stars);
  c.turn(0);
  // pipe and the arm that holds it
  if (!laugh) {
    const m: Pt = f === 3 ? [36, -72] : [27, -79];
    c.part((q) => q.path(c.pts([m, [42, -62], [54, -53]]), sh(hex("#8a5a34")), Math.max(1, 2 * k)), 0.7);
    c.poly([[53, -64], [64, -64], [62, -52], [55, -50]], (x) => sh(hex("#a8683a"), x < c.ox + 58 * k ? 1.15 : 0.8)).dot(54, -65, f === 2 ? hex("#ffe07a") : hex("#e8602c"), Math.round(9 * k), Math.max(1, Math.round(2 * k)));
  }
  const hand: Pt = laugh ? [34, -20] : [54, -47];
  c.poly([[-12, -62], [2, -66], [12, -52], [22, -34], [hand[0] - 2, hand[1] - 6], [hand[0] + 3, hand[1] + 8], [30, -8], [12, -14], [-6, -32]], (x, y) => sh(r.robe, y > c.oy - 26 * k ? 0.86 : 1.12));
  c.stroke([[12, -46], [20, -26], [34, -16]], sh(r.robe, 0.68)).poly([[hand[0] - 5, hand[1] - 5], [hand[0], hand[1] - 6], [hand[0] + 5, hand[1] + 8], [hand[0] - 1, hand[1] + 10]], sh(r.trim));
  c.oval(hand[0] + 3, hand[1], 5, 4.4, sh(SKIN));
  c.dy = 0;
  // near arm of the chair
  c.poly([[-24, 28], [-24, -14], [-16, -20], [34, -14], [44, -8], [42, 2], [34, 4], [36, 28]], (x, y) => sh(r.chair, (y < c.oy - 6 * k ? 1.24 : 0.96) * (0.95 + hash2(x, y, 5) * 0.1)));
  c.oval(38, -6, 6, 6, sh(r.chair, 1.2)).oval(38, -6, 2.4, 2.4, sh(hex("#e0a848"))).stroke([[-22, 14], [34, 14]], sh(r.chair, 0.66));
  return edges(c.p, l);
}

/** The eldest, from the front, down to the table that hides the rest. */
export function wizardFront(r: Robe, f: number, l: Lit): Px {
  const k = l.k ?? 1;
  const c = new Cel(Math.round(150 * k), Math.round(190 * k), 75 * k, 170 * k, k);
  const sh = tone(l);
  const b = f % 2 ? 0.8 : 0;
  const laugh = f > 3;
  c.poly([[-46, 18], [-50, -70], [-42, -96], [-20, -108], [0, -112], [20, -108], [42, -96], [50, -70], [46, 18]], (x, y) => sh(r.chair, (0.8 + hash2(x, y, 4) * 0.1) * (Math.abs(x - c.ox) > 42 * k ? 1.3 : 0.9)));
  for (const [x, y] of [[-26, -88], [26, -88], [-34, -62], [34, -62]] as const) c.dot(x, y, sh(hex("#e0a848")), 2, 2);
  c.dy = -b;
  c.poly([[-16, -66], [16, -66], [34, -54], [42, -20], [44, 18], [-44, 18], [-42, -20], [-34, -54]], (x) => sh(r.robe, x < c.ox ? 0.92 : 0.8));
  for (const s of [-1, 1]) c.stroke([[s * 26, -48], [s * 24, -14], [s * 28, 16]], sh(r.robe, 0.6));
  const hy = -80;
  c.turn(laugh ? 0.08 : -0.03, 0, hy);
  c.poly([[-15, hy - 8], [15, hy - 8], [19, hy + 16], [12, hy + 24], [-12, hy + 24], [-19, hy + 16]], (x, y) => sh(r.beard, 0.74 + hash2(x >> 1, y >> 4, 3) * 0.16));
  c.oval(0, hy, 12.5, 13, sh(SKIN, 1.2));
  beard(c, [[-13, hy + 2], [-6, hy + 7], [6, hy + 7], [13, hy + 2], [18, hy + 22], [16, hy + 48], [9, hy + 74], [1, hy + 92], [-8, hy + 74], [-16, hy + 48], [-18, hy + 22]], r.beard, sh);
  c.oval(0, hy + 3, 3.4, 4.4, sh(SKIN, 1.08));
  c.limb([[-1, hy + 8], [-9, hy + 9], [-16, hy + 14]], 5, 2, sh(r.beard, 1.08)).limb([[1, hy + 8], [9, hy + 9], [16, hy + 14]], 5, 2, sh(r.beard, 1.08));
  if (laugh) c.oval(0, hy + 12, 4, 3, sh(hex("#5a1c20")));
  const shut = f === 2 || laugh;
  for (const s of [-1, 1]) { c.dot(s * 5 - 1, hy - 2 + (shut ? 1 : 0), hex("#1c1418"), Math.ceil(2 * k), shut ? 1 : 3); c.limb([[s * 2, hy - 7], [s * 10, hy - 6]], 4, 3, sh(r.beard, 1.08)); }
  hat(c, 0, hy + 1, r.hat, r.trim, sh, 1, r.stars);
  c.turn(0);
  if (!laugh) {
    c.part((q) => q.path(c.pts([[4, hy + 11], [16, hy + 24], [30, hy + 32]]), sh(hex("#8a5a34")), Math.max(1, 2 * k)), 0.7);
    c.poly([[28, hy + 20], [40, hy + 20], [38, hy + 34], [30, hy + 36]], (x) => sh(hex("#a8683a"), x < c.ox + 33 * k ? 1.15 : 0.8)).dot(29, hy + 19, f === 2 ? hex("#ffe07a") : hex("#e8602c"), Math.round(9 * k), 2);
  }
  // both hands over the ball: he lets it speak
  for (const s of [-1, 1]) {
    const lift = f === 3 ? -5 : 0;
    c.poly([[s * 30, -52], [s * 42, -36], [s * 46, -6], [s * 30, 6], [s * 22, -8], [s * 28, -20]], sh(r.robe, 1.08)).poly([[s * 24, -10 + lift], [s * 32, 2 + lift], [s * 28, 8 + lift], [s * 20, -4 + lift]], sh(r.trim));
    c.oval(s * 20, -5 + lift, 5.4, 4, sh(SKIN));
  }
  return edges(c.p, l);
}

export function owl(f: number, l: Lit): Px {
  const c = new Cel(30, 38, 15, 34);
  const sh = tone(l);
  c.oval(0, -12, 10, 13, (x, y) => sh(hex("#a8825a"), (y >> 1) % 3 === x % 3 ? 0.76 : 1)).oval(0, -10, 6, 9, (x, y) => sh(hex("#ecd8b4"), (x + y) % 4 ? 1 : 0.7));
  c.poly([[-10, -18], [-6, -4], [-11, 0]], sh(hex("#7a5a40"))).poly([[10, -18], [6, -4], [11, 0]], sh(hex("#7a5a40")));
  const t = f === 2 ? 2 : 0;
  c.oval(t, -24, 9.4, 7.6, sh(hex("#b08a62"))).poly([[-8 + t, -28], [-9 + t, -34], [-3 + t, -30]], sh(hex("#8a6848"))).poly([[8 + t, -28], [9 + t, -34], [3 + t, -30]], sh(hex("#8a6848")));
  for (const s of [-1, 1]) { c.oval(s * 4 + t, -24, 3.8, 3.8, sh(hex("#f4e4c4"))); if (f === 1) c.stroke([[s * 4 - 2 + t, -24], [s * 4 + 2 + t, -24]], hex("#3a2418")); else c.oval(s * 4 + t, -24, 2.2, 2.2, hex("#ffb02c")).dot(s * 4 - 0.5 + t, -25, hex("#140c10"), 2, 2); }
  c.poly([[-1.6 + t, -23], [1.6 + t, -23], [t, -19]], sh(hex("#e8a040"))).stroke([[-4, 0], [-4, 2]], sh(hex("#e8a040"))).stroke([[4, 0], [4, 2]], sh(hex("#e8a040")));
  return edges(c.p, l);
}

export type Guest = { kind: "knight" | "dwarf" | "hood" | "bard" | "elf"; top: RGB; hair: RGB; cloak?: RGB };

/** Someone on a bench, side view, looking right. f 0,1 sit; 2 drinks; 3 laughs. The bard plucks a lute on every frame. Hips at (46, 96). */
export function guest(g: Guest, f: number, l: Lit): Px {
  const k = l.k ?? 1;
  const c = new Cel(Math.round(118 * k), Math.round(150 * k), 46 * k, 98 * k, k);
  const sh = tone(l);
  const short = g.kind === "dwarf";
  const steel = hex("#a4b0c4");
  const boot = hex("#4a3226");
  const leg = g.kind === "knight" ? steel : hex("#6a5444");
  const y0 = short ? 6 : 0;
  c.limb([[0, -4 + y0], [24, -6 + y0], [26, 34]], 13, 9, sh(leg, 0.62)).poly([[20, 32], [32, 32], [40, 42], [20, 42]], sh(boot, 0.7));
  c.limb([[0, -3 + y0], [30, -4 + y0], [32, 34]], 16, 11, sh(leg)).poly([[25, 28], [39, 28], [40, 34], [48, 42], [25, 42]], sh(g.kind === "knight" ? steel : boot, 0.9));
  if (g.kind === "knight") c.oval(31, -4, 7, 7, sh(steel, 1.15));
  c.dy = f % 2 ? 0.7 : 0;
  const h = short ? 0.78 : 1;
  const Y = (y: number) => y * h + y0;
  if (g.cloak) c.poly([[-6, Y(-58)], [8, Y(-60)], [2, Y(-20)], [-4, 30], [-24, 32], [-20, Y(-26)]], (x) => sh(g.cloak!, x < c.ox - 14 * k ? 0.7 : 0.94));
  const wide = short ? 5 : 0;
  c.poly([[-10 - wide, Y(-50)], [2, Y(-58)], [12 + wide, Y(-50)], [14 + wide, Y(-22)], [12 + wide, 4], [-12 - wide, 4], [-13 - wide, Y(-24)]], (x) => sh(g.kind === "knight" ? steel : g.top, x < c.ox - 4 * k ? 0.76 : 1));
  c.poly([[-13 - wide, Y(-8)], [13 + wide, Y(-8)], [13 + wide, Y(-2)], [-13 - wide, Y(-2)]], sh(hex("#5a3a24"))).dot(8 + wide, Y(-7), sh(hex("#e8b84a")), 4, 4);
  const hx = 5;
  const hy = Y(-70);
  c.turn(f === 3 ? -0.24 : f === 2 ? -0.16 : 0, hx, hy + 8);
  if (g.kind === "hood") {
    c.poly([[hx - 13, hy + 12], [hx - 13, hy - 6], [hx - 4, hy - 16], [hx + 8, hy - 14], [hx + 13, hy - 4], [hx + 9, hy + 12]], sh(g.top, 0.9)).poly([[hx + 1, hy - 9], [hx + 12, hy - 5], [hx + 9, hy + 9], [hx + 1, hy + 9]], hex("#120c14")).dot(hx + 7, hy - 1, hex("#ffd070"), 2, 1);
  } else {
    c.limb([[2, Y(-54)], [hx + 1, hy + 8]], 9, 9, sh(SKIN, 0.8)).oval(hx + 1, hy, 10, 11, sh(SKIN)).poly([[hx + 9, hy - 3], [hx + 15, hy + 2], [hx + 9, hy + 4]], sh(SKIN, 1.05));
    c.dot(hx + 6, hy - 2 + (f > 1 ? 1 : 0), hex("#1c1418"), 2, f > 1 ? 1 : 3);
    if (g.kind === "elf") { c.poly([[hx - 9, hy - 3], [hx - 9, hy - 10], [hx + 1, hy - 14], [hx + 10, hy - 9], [hx + 4, hy - 7], [hx + 0, hy + 2], [hx - 2, hy + 14], [hx - 6, hy + 34], [hx - 14, hy + 32], [hx - 13, hy + 8]], sh(g.hair)).poly([[hx - 2, hy + 2], [hx - 13, hy - 5], [hx - 3, hy - 4]], sh(SKIN, 1.05)); }
    else c.poly([[hx - 10, hy + 6], [hx - 11, hy - 6], [hx - 2, hy - 13], [hx + 8, hy - 11], [hx + 11, hy - 5], [hx + 3, hy - 5], [hx - 1, hy + 1], [hx - 3, hy + 8]], sh(g.hair));
    if (short) c.poly([[hx - 5, hy + 3], [hx + 9, hy + 6], [hx + 14, hy + 16], [hx + 9, hy + 36], [hx + 2, hy + 42], [hx - 5, hy + 24]], (x, y) => sh(g.hair, 0.9 + hash2(x >> 1, y >> 3, 2) * 0.24)).poly([[hx - 12, hy - 5], [hx - 8, hy - 14], [hx + 1, hy - 17], [hx + 10, hy - 12], [hx + 12, hy - 5]], sh(steel)).poly([[hx - 8, hy - 11], [hx - 17, hy - 20], [hx - 4, hy - 15]], sh(hex("#ecdcb8"))).poly([[hx + 7, hy - 12], [hx + 14, hy - 21], [hx + 11, hy - 9]], sh(hex("#ecdcb8")));
    if (g.kind === "knight") c.poly([[hx - 2, hy + 5], [hx + 9, hy + 6], [hx + 8, hy + 12], [hx, hy + 12]], sh(g.hair));
    if (g.kind === "bard") c.poly([[hx - 14, hy - 6], [hx - 6, hy - 14], [hx + 8, hy - 15], [hx + 16, hy - 8], [hx + 10, hy - 6]], sh(g.top, 1.1)).limb([[hx - 8, hy - 11], [hx - 18, hy - 20], [hx - 25, hy - 18]], 4, 1.4, sh(hex("#f04a3c")));
    if (f === 3) c.oval(hx + 8, hy + 7, 2.6, 2, sh(hex("#5a1c20")));
  }
  c.turn(0);
  const sleeve = g.kind === "knight" ? steel : g.top;
  if (g.kind === "bard") {
    const s = [0, 3, 1, 4][f];
    c.turn(-0.5, 16, -22);
    c.oval(16, -20, 15, 10, sh(hex("#d08a44"))).oval(18, -20, 4, 4, sh(hex("#3a2014"))).poly([[28, -23], [56, -22], [56, -18], [28, -17]], sh(hex("#7a4a2c"))).poly([[55, -24], [64, -28], [63, -18], [56, -16]], sh(hex("#5a3420")));
    for (const y of [-21, -19]) c.stroke([[6, y], [56, y]], sh(hex("#ffeec0")));
    c.turn(0);
    c.limb([[2, -48], [18, -44], [44, -44]], 9, 6, sh(sleeve, 0.7)).oval(45, -44, 3.6, 3.4, sh(SKIN));
    c.limb([[0, -48], [-6, -26], [15, -21 + s]], 10, 7, sh(sleeve, 1.1)).oval(17, -21 + s, 3.8, 3.4, sh(SKIN));
  } else {
    const up = f === 2;
    const hand: Pt = up ? [22, hy + 8] : f === 3 ? [36, Y(-44)] : [34, Y(-24)];
    const elbow: Pt = up ? [22, Y(-34)] : [10, Y(-26)];
    c.limb([[-1, Y(-48)], elbow, hand], 11 + wide * 0.5, 8, sh(sleeve, 1.12)).oval(hand[0], hand[1], 4.4, 4, sh(g.kind === "knight" ? steel : SKIN));
    if (g.kind === "knight") c.oval(-1, -48, 9, 8, sh(steel, 1.2));
    c.turn(up ? -0.7 : 0, hand[0] + 6, hand[1]);
    c.poly([[hand[0] + 2, hand[1] - 9], [hand[0] + 14, hand[1] - 9], [hand[0] + 14, hand[1] + 6], [hand[0] + 2, hand[1] + 6]], (x) => sh(hex("#b07a44"), Math.floor(x / 3) % 2 ? 0.8 : 1.1)).poly([[hand[0] + 1, hand[1] - 12], [hand[0] + 15, hand[1] - 12], [hand[0] + 15, hand[1] - 8], [hand[0] + 1, hand[1] - 8]], sh(hex("#fff4dc")));
  }
  return edges(c.p, l);
}

/** The innkeeper behind the bar, drying a mug. */
export function keeper(f: number, l: Lit): Px {
  const c = new Cel(80, 104, 40, 98);
  const sh = tone(l);
  c.dy = f % 2 ? 0.7 : 0;
  c.poly([[-24, 4], [-27, -34], [-20, -52], [-8, -58], [8, -58], [20, -52], [27, -34], [24, 4]], (x) => sh(hex("#d8c4a0"), x < 30 ? 0.76 : 1)).poly([[-14, 4], [-13, -40], [13, -40], [14, 4]], sh(hex("#7a4030")));
  c.limb([[0, -56], [0, -66]], 13, 13, sh(SKIN, 0.8)).oval(0, -74, 12, 13, sh(SKIN)).oval(-12, -73, 2.4, 4, sh(SKIN, 0.9)).oval(12, -73, 2.4, 4, sh(SKIN));
  const ginger = hex("#c8642c");
  c.poly([[-13, -74], [-6, -70], [6, -70], [13, -74], [12, -60], [5, -52], [-5, -52], [-12, -60]], (x, y) => sh(ginger, 0.9 + hash2(x >> 1, y >> 2, 3) * 0.24)).oval(0, -74, 3, 3.6, sh(SKIN, 1.1)).limb([[-9, -68], [0, -70], [9, -68]], 4, 4, sh(ginger, 1.15));
  for (const s of [-1, 1]) c.dot(s * 5 - 1, -79, hex("#1c1418"), 2, 2).stroke([[s * 3, -83], [s * 8, -82]], sh(ginger));
  const m = [0, 2, 3, 1][f % 4];
  c.limb([[-20, -46], [-26, -24], [-6, -20]], 12, 9, sh(hex("#e4d2b0"))).limb([[20, -46], [26, -24], [8, -24 + m]], 12, 9, sh(hex("#e4d2b0"), 0.94));
  c.poly([[-8, -30], [6, -30], [6, -12], [-8, -12]], (x) => sh(hex("#b07a44"), Math.floor(x / 3) % 2 ? 0.8 : 1.1)).oval(-8, -20, 4, 4, sh(SKIN)).poly([[2, -30 + m], [14, -32 + m], [12, -14 + m], [3, -16 + m]], sh(hex("#f4ecd8"))).oval(9, -25 + m, 4, 4, sh(SKIN));
  return edges(c.p, l);
}
export { mix, mul };
