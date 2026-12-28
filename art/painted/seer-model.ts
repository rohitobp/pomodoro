import { type RGB, clamp, mix, smooth } from "../lib/color";
import { cells, cloth, hand, leather, rock, skin, steel, wood } from "../lib/armour";
import { face, head, local } from "../lib/head";
import { fbm, hash2, noise3, rng, vnoise } from "../lib/noise";
import { type Field, type Model, type P3, type Part, type Surface, any, ball, bar, both, box, carve, cut, drum, egg, grow, hose, part, put, relief, ring, shell, side, soft } from "../lib/sdf";

/** An old wizard on a stone seat, behind a round table with signs cut into its edge, looks into a crystal ball. */
export const ORB: P3 = [66, 66, 44], ORB_R = 60;
const HEAD: P3 = [-6, 252, -46], TURN: P3 = [17, 10, 3], K = 1.24;
const STONE = rock([132, 110, 114], 31, 1, 1), PALE = rock([150, 136, 134], 37, 1, 1);

/** Little signs in a row: rings, crosses, bars and eyes. Gives how deep it is cut, 0..1. */
function signs(u: number, v: number) {
  const n = Math.floor(u), x = (u - n - 0.5) * 2, y = v * 2 - 1, k = Math.floor(hash2(n, 3, 5) * 7);
  if (Math.abs(x) > 0.82) return 0;
  const line = (d: number, w = 0.13) => smooth(w, w * 0.45, Math.abs(d));
  const r = Math.hypot(x, y);
  const s = [
    () => Math.max(line(r - 0.6), r < 0.2 ? 1 : 0),
    () => Math.max(Math.abs(y) < 0.78 ? line(x) : 0, Math.abs(x) < 0.55 ? line(y - 0.25) : 0, Math.abs(x) < 0.4 ? line(y + 0.45) : 0),
    () => (Math.abs(y) < 0.75 ? Math.max(line(x - 0.45), line(x + 0.45), line(y - x * 1.4)) : 0),
    () => Math.max(line(Math.hypot(x, y * 1.7) - 0.62), r < 0.16 ? 1 : 0, Math.abs(x) < 0.1 && y > 0.4 ? 1 : 0),
    () => (r < 0.8 ? Math.max(line(x + y), line(x - y), line(r - 0.72, 0.1)) : 0),
    () => (Math.abs(y) < 0.7 ? Math.max(line(x + 0.35), x > -0.4 ? line(Math.hypot(x + 0.35, y - 0.3) - 0.42) : 0, line(y + 0.6) * (x < 0.5 && x > -0.5 ? 1 : 0)) : 0),
    () => Math.max(...[-0.5, 0, 0.5].map((q) => (Math.abs(y) < 0.7 - Math.abs(q) * 0.5 ? line(x - q, 0.11) : 0)), Math.abs(x) < 0.62 ? line(y + 0.05, 0.1) : 0),
  ][k]();
  return s;
}
const gown = cloth([98, 74, 84], { worn: [146, 118, 118], seed: 41 });
const hair: Surface = {
  c: (x, y, z) => mix([168, 154, 140], [226, 214, 194], smooth(0.25, 0.8, vnoise((x + z * 0.3) * 0.7 + 2.4 * Math.sin(y * 0.085 + x * 0.06), y * 0.04, 45))),
  rough: 0.8,
};
const up = (f: Field): Field => (x, y, z) => f(x, y - 48, z);
/** Curls: strands that wave as they fall. */
const curly = (f: Field, deep: number, seed: number) => relief(f, (x, y, z) => {
  const w = x * 0.2 + 1.1 * Math.sin(y * 0.085 + x * 0.06 + seed) + 0.8 * vnoise(x * 0.03, y * 0.03, seed + 4) + z * 0.05;
  return (vnoise(w, y * 0.02, seed) - 0.5) * deep * 0.75 + (vnoise(w * 3.1, y * 0.03, seed + 1) - 0.5) * deep * 0.42 + (vnoise(w * 7.5, y * 0.04, seed + 2) - 0.5) * deep * 0.2;
}, 0.55);

export function parts(): Part[] {
  const out: Part[] = [], r = rng(12);
  // the room: a wall of stone, two pillars, shelves full of books
  const wall: Surface = { ...rock([104, 86, 96], 51, 1.6, 1), bump: (x, y, z) => { const row = Math.floor(y / 62), u = (x + (row & 1) * 58) / 116, a = Math.abs(u - Math.round(u)) * 116, b = Math.abs(y / 62 - Math.round(y / 62)) * 62; return (fbm(x * 0.05, y * 0.05 + z * 0.02, 4, 52) - 0.5) * 7 - 3 * smooth(3, 0.5, Math.min(a, b)); } };
  out.push(part("wall", side([0, 0, -330], [0, 0, 1]), [0, 200, -345], wall, 1500));
  for (const s of [-1, 1]) {
    out.push(part(`pillar${s}`, any(relief(drum([s * 262, 300, -286], 36, 460), (x, _y, z) => 3 * Math.cos(Math.atan2(x - s * 262, z + 286) * 12)), drum([s * 262, 470, -286], 54, 14, 5), drum([s * 262, 448, -286], 45, 8, 4), drum([s * 262, 20, -286], 50, 18, 6)), [s * 262, 250, -286], STONE));
    for (let i = 0; i < 5; i++) {
      const y = 20 + i * 104, x0 = s > 0 ? 330 : -720, x1 = x0 + 390;
      out.push(part(`shelf${s}${i}`, box([(x0 + x1) / 2, y, -262], [198, 5, 62], 1.5), [(x0 + x1) / 2, y, -262], wood([92, 62, 54], "x", 7 + i)));
      const lots: { f: Field; at: P3; s: Surface }[][] = [[], [], [], []];
      let x = x0 + 6;
      while (x < x1 - 14) {
        const w = r.range(7, 17), h = r.range(56, 88), deep = r.range(36, 50), tilt = r() < 0.14 ? r.range(-13, 13) : 0;
        if (r() < 0.09) { x += r.range(16, 46); continue; }
        const k = r.int(0, 3), at: P3 = [x + w / 2, y + 5 + h / 2, -262 + r.range(-4, 6)];
        lots[k].push({ at, s: gown, f: put(at, [0, 0, tilt], any(box([0, 0, 0], [w / 2 - 0.6, h / 2, deep], 2), ...[-0.3, 0.32].map((q) => box([0, h * q, deep - 0.5], [w / 2 + 0.3, 1.6, 2], 0.8)))) });
        x += w + r.range(0, 1.4);
      }
      lots.forEach((l, k) => { const s2 = leather(([[112, 58, 54], [70, 80, 88], [116, 94, 72], [82, 60, 84]] as RGB[])[k]); for (const q of l) out.push(part("book", q.f, q.at, s2, 78)); });
    }
    out.push(part(`upright${s}`, any(...[330, 722].map((q) => box([s * q, 260, -262], [7, 300, 64], 2))), [s * 526, 260, -262], wood([84, 56, 50], "y", 17)));
  }

  // the seat: a tall back with an arch, and leaves carved up its edge
  const arch = (w: number, top: number): Field => (x, y) => (y < top - w ? Math.abs(x) - w : Math.hypot(x, (y - top + w) * 0.82) - w);
  const back = (w: number, top: number, z0: number, z1: number): Field => { const a = arch(w, top); return (x, y, z) => Math.max(a(x, y, z), z - z1, z0 - z, -40 - y) * 0.85; };
  out.push(part("seat", cut(back(152, 470, -200, -150), back(112, 424, -170, -120)), [0, 200, -170], { ...PALE, bump: (x, y, z) => {
    const e = Math.abs(x) - 132, a = y * 0.05;
    const vine = e > -20 && e < 20 && y < 330 ? smooth(4.4, 1.6, Math.abs(e - 9 * Math.sin(a))) + smooth(8.5, 5, Math.hypot(e + 8 * Math.sin(a), (y * 0.05 / Math.PI - Math.round(y * 0.05 / Math.PI)) * 40)) : 0;
    return vine * 6 + PALE.bump!(x, y, z) * 0.4;
  } }));
  out.push(part("panel", back(114, 426, -186, -172), [0, 200, -178], cloth([70, 84, 92], { worn: [106, 128, 130], seed: 47 })));
  out.push(part("knobs", any(...[-1, 1].flatMap((s) => [ball([s * 152, 338, -168], 17), drum([s * 152, 312, -168], 11, 10, 3)]), ball([0, 482, -172], 15)), [0, 370, -168], steel([138, 116, 78], { rough: 0.32, rust: 0.4 })));

  // gown: from the neck over the shoulders to the sleeves on the table
  const pull = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, 250 - y + 30), d = Math.hypot(x, 250 - y);
    return 15 * smooth(24, 120, d) * (Math.sqrt(Math.sin(a * 6.5 + 2.2 * vnoise(a * 2, d * 0.007, 3) + d * 0.004) ** 2 + 0.05) - 0.5) + (vnoise(a * 9, d * 0.02, 6) - 0.5) * 3 * smooth(30, 120, d) + 3 * Math.sin(z * 0.05 + y * 0.03);
  };
  out.push(part("gown", relief(soft(40, egg([0, 92, -84], [128, 128, 72]), egg([0, 150, -72], [118, 58, 58]), hose([[82, 168, -70, 46], [168, 96, -24, 50], [204, 40, 44, 38]], 24), hose([[-82, 168, -70, 46], [-170, 96, -24, 50], [-206, 40, 48, 38]], 24)), pull, 0.6, 14), [0, 100, -60], gown));
  for (const s of [-1, 1]) out.push(part(`cuff${s}`, relief(cut(egg([s * 208, 26, 62], [46, 30, 42]), egg([s * 209, 20, 96], [31, 20, 40])), (x, y, z) => 1.1 * Math.sin(Math.atan2(y - 26, x - s * 208) * 6 + z * 0.05)), [s * 208, 26, 62], gown));
  // hands on the stone, one a little closer to the ball
  const old = skin([186, 142, 118]);
  out.push(hand("hand-r", [-200, 17, 84], [-176, 10, 138], [0.05, 1, 0.15], 1.28, 17, 11, old, -1));
  out.push(hand("hand-l", [186, 18, 80], [152, 12, 128], [0.05, 1, 0.1], 1.28, 18, 11, old, 1));
  out.push(part("ring", put([-184, 17, 122], [80, 0, -24], ring([0, 0, 0], 6.4, 1.7)), [-184, 17, 122], steel([190, 150, 70], { rough: 0.2, rust: 0.1 })));

  // hood
  const fold = (x: number, y: number, z: number) => 4.4 * Math.sin(Math.atan2(x, z + 60) * 5 + y * 0.045 + 2 * vnoise(x * 0.02, y * 0.02, 5)) + (vnoise(x * 0.08, y * 0.05, 9) - 0.5) * 4;
  const open: Field = soft(18, egg([-4, 254, 4], [43, 55, 66]), egg([-4, 212, 16], [52, 46, 58]));
  const hood = soft(34, egg([-4, 262, -64], [62, 74, 62]), bar([-4, 322, -66], [6, 350, -96], 26, 8), egg([0, 188, -62], [104, 40, 60]));
  out.push(part("hood", relief(carve(9, hood, open), fold, 0.6, 8), [0, 250, -60], gown));
  out.push(part("lining", both(grow(carve(6, grow(hood, -5), open), 0), side([0, 0, -10], [0, 0, 1])), [0, 250, -60], cloth([52, 30, 38], { seed: 49 })));

  const at = local(HEAD, TURN, K);
  const on = (f: Field): Field => put(HEAD, TURN, (x, y, z) => f(x / K, y / K, z / K) * K);
  out.push(part("face", on(relief(soft(3, head({ jaw: 1.06, nose: 1.9, ears: false, eyes: 0 }), bar([-15, 8.4, 20.5], [-3, 6, 26], 3, 3.4), bar([15, 8.4, 20.5], [3, 6, 26], 3, 3.4), egg([12, -7, 20], [5, 4.6, 5]), egg([-12, -7, 20], [5, 4.6, 5])), (x, y, z) => {
    // the years: lines on the brow, beside the eyes and under them
    if (z < 6) return 0;
    const a = Math.abs(x);
    return (y > 10 ? 0.3 * Math.sin(y * 1.25 + 0.9 * Math.cos(x * 0.2) + noise3(x * 0.1, y * 0.1, 0, 3) * 2) : 0) + (a > 14 ? 0.5 * Math.sin((y - (a - 14) * Math.sign(y)) * 1.7) : 0) - 0.8 * Math.exp(-(((y + 5.2 + (a - 9) * 0.12) / 1) ** 2)) * smooth(16, 11, a) * smooth(3, 5, a);
  }, 0.75)), HEAD, face(at, { skin: [190, 146, 120], lips: [138, 88, 78], brow: [214, 204, 186], lash: [40, 28, 28], blush: 0.75, brows: 0.2 })));
  out.push(part("brows", on(curly(any(hose([[-3.4, 7.6, 28, 2.6], [-10, 10, 26.4, 3.4], [-17, 9.4, 21, 2.2], [-20, 6.4, 18, 0.8]]), hose([[3.4, 7.6, 28, 2.6], [10, 10, 26.4, 3.4], [17, 9.4, 21, 2.2], [20, 6.4, 18, 0.8]])), 1.6, 61)), HEAD, hair));
  out.push(part("beard", curly(soft(17, on(hose([[-20, 0, 6, 5], [-19, -12, 11, 8], [-12, -26, 15, 10], [0, -31, 18, 11], [12, -26, 15, 10], [19, -12, 11, 8], [20, 0, 6, 5]], 5)), egg([-4, 192, -4], [42, 32, 26]), egg([-2, 158, 2], [34, 40, 22]), bar([-2, 140, 4], [4, 106, 12], 20, 3)), 9, 63), [-4, 180, -4], hair));
  out.push(part("moustache", on(curly(any(hose([[-1, -11.6, 27.6, 2.6], [-7, -13.6, 26.4, 4], [-13, -19, 22.6, 3.6], [-16, -28, 20, 1.4]], 2), hose([[1, -11.6, 27.6, 2.6], [7, -13.6, 26.4, 4], [13, -19, 22.6, 3.6], [16, -28, 20, 1.4]], 2)), 2.2, 67)), HEAD, hair));

  // the table: a great round slab with signs cut in its edge
  const C: P3 = [0, -46, -300], R = 520;
  const edge: Surface = { ...STONE, bump: (x, y, z) => {
    const q = Math.hypot(x, z + 300), u = Math.atan2(x, z + 300) * 15.5, v = (y + 70) / 42;
    return STONE.bump!(x, y, z) * 0.35 - (q > R - 14 && v > 0 && v < 1 ? signs(u, v) * 5.5 : 0) - (q < R - 24 ? 2.4 * smooth(3, 1, Math.abs(q - R + 40)) + 2 * smooth(3, 1, Math.abs(q - R + 52)) : 0);
  } };
  out.push(part("table", any(drum(C, R - 8, 46, 4), drum([0, -9, -300], R, 9, 5), drum([0, -82, -300], R, 10, 5)), [0, -46, -300], edge));
  // a beast of stone holds it up
  out.push(part("beast", relief(up(soft(16, egg([0, -168, 196], [58, 40, 40]), egg([0, -186, 232], [34, 20, 28]), egg([0, -204, 222], [28, 9, 24]), ...[-1, 1].flatMap((s) => [bar([s * 34, -146, 190], [s * 76, -112, 176], 15, 4), hose([[s * 50, -170, 180, 22], [s * 130, -150, 168, 15], [s * 230, -118, 130, 12], [s * 330, -112, 70, 5]], 14), egg([s * 24, -160, 224], [13, 8, 10])]))), (x, y, z) => (noise3(x * 0.05, y * 0.05, z * 0.05, 71) - 0.5) * 9 + 2.5 * Math.sin(Math.abs(x) * 0.12 + y * 0.09)), [0, -117, 190], STONE));
  out.push(part("teeth", up(any(...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => bar([s * (5 + i * 7), -193, 252 - i * 5], [s * (5 + i * 7), -206 + (i === 2 ? -6 : 0), 254 - i * 5], 3.4, 0.6))), ...[-1, 1].map((s) => ball([s * 23, -166, 233], 5)))), [0, -147, 240], { c: [206, 190, 160], rough: 0.6 }));

  // what stands on the table: the foot of the ball, a candle that is out, an open book
  out.push(part("foot", any(ring([ORB[0], 9, ORB[2]], 31, 7), drum([ORB[0], 4, ORB[2]], 41, 4, 2), ...[0, 1, 2, 3].map((i) => { const a = i * 1.57 + 0.6; return bar([ORB[0] + Math.sin(a) * 38, 6, ORB[2] + Math.cos(a) * 38], [ORB[0] + Math.sin(a) * 47, 31, ORB[2] + Math.cos(a) * 47], 5, 2.4); })), [ORB[0], 10, ORB[2]], steel([148, 120, 72], { rough: 0.3, rust: 0.4 })));
  out.push(part("book", put([-92, 7, 126], [0, 15, 0], any((x, y, z) => { const a = Math.abs(x); return Math.max(a - 44, Math.abs(z) - 31, Math.abs(y - 7 * Math.sin(Math.min(1, a / 44) * 3.0) * 0.9 + a * 0.05) - 2.6) * 0.7; }, box([0, -5, 0], [47, 1.8, 34], 1.4))), [-92, 7, 126], { c: (x, y, z) => { if (y < 4.4) return [92, 44, 40]; const l = Math.abs(((z * 0.97 + x * 0.26) / 5.6) % 1); return l < 0.3 && noise3(x * 0.12, 1, z * 0.12, 5) > 0.4 ? [104, 82, 66] : [212, 194, 160]; }, rough: 0.9 }));
  out.push(part("glasses", any(put([282, 34, 60], [0, 0, 0], any(drum([0, -30, 0], 25, 4, 2), drum([0, 34, 0], 25, 4, 2), ...[0, 1, 2].map((i) => bar([Math.sin(i * 2.1) * 20, -28, Math.cos(i * 2.1) * 20], [Math.sin(i * 2.1) * 20, 32, Math.cos(i * 2.1) * 20], 2.4)), relief(egg([0, 17, 0], [15, 17, 15]), () => 0), egg([0, -14, 0], [15, 17, 15])))), [282, 34, 60], steel([140, 116, 76], { rough: 0.25, rust: 0.2 })));
  out.push(part("candle", relief(any(drum([-296, 40, 40], 13, 42, 4), drum([-276, 20, 62], 10, 22, 4), drum([-286, 3, 48], 34, 3, 2)), (x, y, z) => (noise3(x * 0.12, y * 0.03, z * 0.12, 5) - 0.5) * 5), [-286, 30, 48], { c: [206, 186, 158], rough: 0.5, soft: 0.4 }));
  return out;
}

const dimRoom: Model["env"] = (_x, y, z) => { const k = smooth(-0.6, 0.9, y); return [0.05 + 0.13 * k + 0.04 * Math.max(0, z), 0.036 + 0.075 * k + 0.02 * Math.max(0, z), 0.05 + 0.1 * k + 0.03 * Math.max(0, z)]; };
const orbRoom: Model["env"] = (_x, y, z) => { const k = 0.05 + 0.07 * Math.max(0, z) + 0.03 * Math.max(0, -y); return [k * 0.14, k * 0.72, k * 0.8]; };
export const model = (): Model => ({
  parts: parts(),
  camera: { eye: [0, 190, 1500], to: [0, 122, 0], tall: 528 },
  lamps: [
    { dir: [-0.55, 0.72, 0.45], color: [255, 190, 160], power: 0.62, size: 0.2 },
    { dir: [0.75, 0.5, 0.2], color: [176, 120, 200], power: 0.35, size: 0.2 },
    // the ball shines all around, so its own shape throws no shadow
    { group: "orb", at: [ORB[0], ORB[1] + 6, ORB[2] + 62], color: [96, 232, 240], power: 3.1, reach: 128, size: 0.3 },
    { group: "orb", at: [ORB[0] - 10, ORB[1] + 40, ORB[2] - 50], color: [88, 224, 240], power: 1.5, reach: 150, size: 0.35 },
    { group: "room", at: [ORB[0], 170, 40], color: [110, 226, 236], power: 1.15, reach: 420, size: 0.4 },
  ],
  env: dimRoom,
  envs: { orb: orbRoom },
});
void [cells, clamp, shell];
