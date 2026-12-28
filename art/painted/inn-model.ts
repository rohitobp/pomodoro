import { type RGB, clamp, mix, smooth } from "../lib/color";
import { type Suit, arm, cloth, folds, gauntlet, hand, leather, leg, mail, plank, skin, steel, strands, wood } from "../lib/armour";
import { face, local } from "../lib/head";
import { noise3, rng, vnoise } from "../lib/noise";
import { type Field, type Model, type P3, type Part, any, ball, bar, carve, both, box, cut, drum, egg, hose, part, plates, put, relief, ring, shell, side, soft } from "../lib/sdf";

/**
 * A rough table outside an inn. An elf with very long hair sits at the left with a cup in both hands;
 * a knight in black, twice as big, leans on the table at the right. y = 0 is the ground.
 */
const M: Suit = {
  plate: steel([66, 66, 70], { rough: 0.27, rust: 0.12, rustC: [58, 46, 38] }),
  dark: steel([44, 44, 48], { rough: 0.33, rust: 0.12, seed: 13, rustC: [50, 40, 34] }),
  mail: mail([62, 62, 66], 7),
  strap: leather([70, 48, 34]),
};
const OAK = plank([122, 113, 97], "x", 5), POST = plank([92, 84, 72], "y", 11);
const TOP = 236;
/** Axes of somebody who sits at `at` and looks towards `yaw` degrees; 90 is to the right. */
const sit = (at: P3, yaw: number) => {
  const a = (yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return { p: ([x, y, z]: P3): P3 => [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c], f: (f: Field): Field => put(at, [0, yaw, 0], f), d: ([x, y, z]: P3): P3 => [x * c + z * s, y, -x * s + z * c] };
};

function elf(): Part[] {
  const out: Part[] = [], E = sit([-204, 168, 6], 80), { p, f } = E;
  const SKIN: RGB = [214, 172, 142];
  const linen = cloth([96, 100, 78], { worn: [140, 140, 108], seed: 61 }), wine = cloth([78, 32, 38], { worn: [116, 60, 58], seed: 63 }), dark = leather([62, 46, 38]);
  // she sits straight: a long tunic, a bodice of leather, a wine-red skirt to the ground
  out.push(part("tunic", f(relief(soft(12, egg([0, 40, 0], [32, 46, 24]), egg([0, 92, 3], [34, 34, 23]), bar([-32, 116, 0], [32, 116, 0], 14)), (x, y, z) => 1.6 * Math.sin(Math.atan2(x, z) * 9 + y * 0.05))), p([0, 70, 0]), linen));
  out.push(part("bodice", f(any(both(shell(egg([0, 50, 1], [33, 52, 26]), 2.2), side([0, 86, 0], [0, 1, 0.2]), side([0, 14, 0], [0, -1, 0])), ...[0, 1, 2, 3, 4].map((i) => bar([-7, 26 + i * 12, 27.5], [7, 32 + i * 12, 27.5], 1.3)))), p([0, 50, 0]), dark));
  out.push(part("belt", f(relief(both(shell(egg([0, 12, 0], [36, 30, 30]), 3), side([0, 17, 0], [0, 1, 0]), side([0, 5, 0], [0, -1, 0])), () => 0)), p([0, 12, 0]), M.strap));
  const skirt = soft(14, egg([0, -6, 6], [44, 26, 40]), bar([-17, -2, 20], [-19, -4, 92], 25, 21), bar([17, -2, 20], [19, -4, 92], 25, 21), hose([[-19, -6, 92, 22], [-22, -80, 94, 23], [-24, -150, 92, 30]]), hose([[19, -6, 92, 22], [22, -80, 94, 23], [24, -150, 92, 30]]), hose([[0, -14, 88, 20], [0, -90, 90, 22], [0, -152, 90, 30]]));
  out.push(part("skirt", f(relief(skirt, (x, y, z) => 3.8 * Math.sin(x * 0.2 + 1.6 * vnoise(x * 0.03, y * 0.012, 4) + z * 0.04) * smooth(10, -50, y) + 1.8 * Math.sin(z * 0.16 + x * 0.1) * smooth(-50, 0, y))), p([0, -70, 60]), wine));
  out.push(part("boots", f(any(bar([-22, -150, 96], [-24, -158, 126], 11, 8), bar([22, -150, 96], [25, -158, 126], 11, 8))), p([0, -154, 110]), dark));

  const HD = p([0, 172, 16]), T: P3 = [13, 80, 0], K = 0.98, at = local(HD, T, K);
  const on = (g: Field): Field => put(HD, T, (x, y, z) => g(x / K, y / K, z / K) * K);
  out.push(part("neck", f(bar([0, 118, 0], [0, 150, 8], 11.5, 10.5)), p([0, 134, 4]), skin(SKIN)));
  // softer than the others: a round brow, a small nose, a full mouth
  const soul = soft(1.8, carve(5, soft(9, egg([0, 5, -4], [23, 25.5, 28]), egg([0, -9, 7], [14.6, 20, 18]), egg([0, -24.5, 15.6], [7.6, 6.2, 7])), ball([9.4, -0.6, 28], 4.6), ball([-9.4, -0.6, 28], 4.6)), bar([0, 3, 23.4], [0, -6.8, 29.4], 1.7, 2.3), ball([2.2, -7.8, 26], 1.7), ball([-2.2, -7.8, 26], 1.7), egg([9.2, -0.4, 19.4], [5.6, 3.8, 4.4]), egg([-9.2, -0.4, 19.4], [5.6, 3.8, 4.4]), egg([0, -14.4, 24.4], [5, 1.6, 2.5]), egg([0, -17.2, 23.8], [4.4, 1.9, 2.6]));
  out.push(part("face", on(soul), HD, face(at, { skin: SKIN, lips: [176, 92, 84], brow: [150, 122, 78], lash: [70, 48, 36], blush: 0.4, brows: 0.5 })));
  // long ears that go back and up
  for (const s of [-1, 1]) out.push(part(`ear${s}`, on(put([s * 22, 0, -4], [16, s * -38, 0], (x, y, z) => { const t = clamp(-z / 62), w = 9.5 * (1 - t) ** 0.8 * smooth(-0.12, 0.1, -z / 62 + 0.05) + 0.4; return (Math.max(Math.abs(y - 6 * t * t) - w, Math.abs(x) - 2.4 + 1.5 * smooth(w * 0.7, 0, Math.abs(y - 6 * t * t)), -z - 62, z - 5)) * 0.6; })), HD, skin([222, 158, 132])));
  // the hair falls behind her, past the bench
  const GOLD = strands([146, 124, 86], [232, 216, 172], 71, 0.36, 0.5);
  const comb = (g: Field, deep: number, seed: number) => relief(g, (x, y, z) => { const w = (x * 0.55 + z * 0.5) * 0.24 + 0.7 * Math.sin(y * 0.03 + seed); return (vnoise(w, y * 0.006, seed) - 0.5) * deep * 0.8 + (vnoise(w * 3.4, y * 0.012, seed + 1) - 0.5) * deep * 0.4 + (vnoise(w * 9, y * 0.016, seed + 2) - 0.5) * deep * 0.2; }, 0.6);
  out.push(part("cap", comb(on((x, y, z) => Math.max(egg([0, 6, -5], [28, 28, 32])(x, y, z), -Math.max(Math.abs(x) - 24, y - 18 + Math.abs(x) * 0.4, 3 - z))), 3.4, 82), HD, GOLD));
  out.push(part("mane", comb(f(soft(16, egg([0, 172, -13], [30, 32, 23]), hose([[0, 168, -24, 27], [0, 110, -38, 31], [0, 40, -46, 33], [4, -40, -56, 30], [-4, -110, -50, 22], [6, -156, -60, 5]], 20), hose([[-20, 150, -16, 16], [-30, 70, -36, 18], [-26, -30, -44, 17], [-34, -120, -56, 4]], 12), hose([[22, 150, -16, 16], [32, 80, -34, 18], [30, -10, -46, 17], [40, -96, -58, 4]], 12))), 10, 84), p([0, 40, -40]), GOLD));
  for (const s of [-1, 1]) out.push(part(`lock${s}`, comb(f(s > 0 ? hose([[25, 186, 6, 5], [30, 160, 2, 6], [33, 126, 10, 7], [30, 88, 24, 6], [29, 46, 32, 2]], 9) : hose([[-25, 186, 2, 6], [-31, 160, -6, 8], [-34, 126, -4, 8.5], [-33, 84, 0, 8], [-36, 30, -2, 2]], 9)), 3.4, 86 + s), p([s * 25, 120, 28]), GOLD));

  // both hands round the cup, elbows on the table
  const CUP: P3 = [-108, TOP + 58, 20];
  const near: [P3, P3, P3] = [p([-33, 112, 2]), [-152, TOP + 7, 62], [-120, TOP + 44, 44]], far: [P3, P3, P3] = [p([33, 112, 2]), [-138, TOP + 7, -34], [-112, TOP + 46, -8]];
  for (const [i, [a, b, c]] of [near, far].entries()) {
    out.push(part(`sleeve${i}`, relief(soft(6, bar(a, b, 14, 12.5), bar(b, c, 12, 9.5)), (x, y, z) => 1.5 * Math.sin(x * 0.2 + y * 0.28 + z * 0.1)), b, linen));
    out.push(part(`bracer${i}`, relief(bar([b[0] + (c[0] - b[0]) * 0.3, b[1] + (c[1] - b[1]) * 0.3, b[2] + (c[2] - b[2]) * 0.3], c, 13, 10.4), (_x, y, z) => 0.8 * Math.sin(y * 0.7 + z * 0.3)), c, dark));
    out.push(hand(`hand${i}`, c, [CUP[0] + 12, CUP[1] + 4, CUP[2] + (i ? -13 : 13)], [0, 0.1, i ? -1 : 1], 0.84, 30, 3, skin(SKIN), i ? 1 : -1));
  }
  out.push(part("cup", cut(relief(drum(CUP, 17, 15, 5), (_x, y) => (Math.abs(y - CUP[1] - 11) < 1.4 ? 1 : 0)), drum([CUP[0], CUP[1] + 10, CUP[2]], 13.6, 14, 2)), CUP, { c: (x, y, z) => mix([120, 78, 54], [88, 52, 38], noise3(x * 0.1, y * 0.2, z * 0.1, 3)), rough: 0.42 }));
  out.push(part("tea", drum([CUP[0], CUP[1] + 8, CUP[2]], 14.2, 1.2), CUP, { c: [92, 44, 20], rough: 0.08 }));
  // a flower in the hair
  const petal = (i: number, l: number, w: number, o: number): Field => { const u = i * 60 + o * 30, q = (u * Math.PI) / 180, d = l * 0.62; return put([-32.5 - o * 1.4, 176 + Math.cos(q) * d, 2 + Math.sin(q) * d], [u, 0, 0], egg([0, 0, 0], [1.5, l * 0.62, w])); };
  out.push(part("bloom", f(any(...[0, 1, 2, 3, 4, 5].flatMap((i) => [petal(i, 11, 4.4, 0), petal(i, 7, 3.2, 1)]))), p([-33, 176, 2]), { c: (x, y, z) => mix([206, 120, 138], [244, 196, 200], noise3(x * 0.3, y * 0.3, z * 0.3, 3)), rough: 0.9, soft: 0.3 }));
  out.push(part("heart", f(ball([-36, 176, 2], 2.6)), p([-36, 176, 2]), { c: [236, 196, 110], rough: 0.8 }));
  return out;
}

function knight(): Part[] {
  const out: Part[] = [], k = 1.42, S = sit([222, 170, -6], -80), { p, f } = S;
  const s = (g: Field): Field => f((x, y, z) => g(x / k, y / k, z / k) * k), q = ([x, y, z]: P3): P3 => p([x * k, y * k, z * k]);
  // the back is bent over the table
  out.push(part("mail", s(soft(18, egg([0, 14, 2], [52, 40, 42]), egg([0, 72, 26], [52, 56, 38]), bar([0, 112, 44], [0, 138, 70], 26, 22))), q([0, 70, 24]), M.mail));
  out.push(part("breast", s(put([0, 78, 32], [30, 0, 0], any(both(relief(egg([0, 0, 0], [60, 56, 45]), (x, y, z) => (z > 0 ? 5 * Math.exp(-((x / 8) ** 2)) : 0) + 1.6 * Math.sin(y * 0.33)), side([0, 42, 0], [0, 1, 0]))))), q([0, 78, 32]), M.plate));
  out.push(part("fauld", s(put([0, 26, 10], [12, 0, 0], any(...[0, 1, 2, 3].map((i) => both(shell(egg([0, 18 - i * 14, 0], [55 + i * 4, 40, 46 + i * 5]), 1.6), side([0, 24 - i * 14, 0], [0, 1, 0]), side([0, 5 - i * 14, 0], [0, -1, 0])))))), q([0, 20, 10]), M.dark));
  out.push(part("gorget", s(plates([0, 118, 52], [0, 142, 72], 34, 27, 3, 3)), q([0, 130, 60]), M.dark));

  // a helmet like the head of a dragon: a beak, a slit and rows of spikes that go back
  const HD = q([0, 160, 100]), T: P3 = [30, -84, 0], K = k * 1.02;
  const on = (g: Field): Field => put(HD, T, (x, y, z) => g(x / K, y / K, z / K) * K);
  const skull = relief(egg([0, 3, -4], [27, 31, 39]), (x, y, z) => 3.2 * Math.exp(-((x / 3) ** 2)) + 1.3 * Math.sin(Math.abs(x) * 0.42 + z * 0.16) * smooth(-10, 10, y));
  const beak: Field = (x, y, z) => { const t = clamp((z + 6) / 70), w = 28 * Math.sqrt(1 - t ** 1.8 * 0.98); return Math.max(Math.abs(x) - w * (1 - 0.25 * clamp((-y - 6) / 30)), y - 10 + t * t * 20, -y - 34 + t * 16, z - 64, -z - 6) * 0.55; };
  out.push(part("helm", on(any(both(skull, side([0, -28, 0], [0, -1, 0.2])), cut(beak, put([0, 3, 30], [10, 0, 0], box([0, 0, 0], [40, 1.8, 30], 0.8)), ...[0, 1, 2, 3].map((i) => bar([0, -10 - (i % 2) * 6, 22 + i * 7], [40, -10 - (i % 2) * 6, 26 + i * 7], 1.4)), bar([-20, -20, 60], [20, -20, 60], 1.6)))), HD, M.plate));
  const r = rng(33), spikes: Field[] = [];
  for (let row = 0; row < 5; row++) for (const sx of row ? [-1, 1] : [0]) for (let i = 0; i < 9; i++) {
    const a = 0.12 + i * 0.33 + (row & 1) * 0.16, side2 = sx * row * 0.34, rad = 33, px = Math.sin(side2) * rad * 0.92, py = 4 + Math.cos(side2) * Math.sin(a) * rad, pz = -4 + Math.cos(a) * 37 * Math.cos(side2 * 0.6), l = r.range(24, 52) * (1 - row * 0.08) * (i > 5 ? 0.72 : 1);
    spikes.push(bar([px * 0.9, py * 0.9, pz * 0.9], [px * 1.05 + sx * l * 0.22, py + l * (0.2 + r() * 0.34) - row * 2, pz - l * 0.94], 7.4 - row * 0.4, 0.5));
  }
  out.push(part("spikes", on(any(...spikes)), HD, M.dark));
  out.push(part("inside", on(egg([0, 0, 8], [22, 16, 28])), HD, { c: [5, 5, 6], rough: 1 }));

  const wr: [P3, P3] = [[52, TOP + 15, 62], [46, TOP + 15, -20]], el: [P3, P3] = [[142, TOP + 19, 88], [140, TOP + 19, -58]], sh: [P3, P3] = [q([-58, 118, 40]), q([58, 118, 40])];
  for (const i of [0, 1] as const) {
    out.push(...arm(`arm${i}`, sh[i], el[i], wr[i], [0.55, -0.1, i ? -0.8 : 0.8], 1.42, M));
    out.push(...gauntlet(`hand${i}`, wr[i], [wr[i][0] - 44, TOP + 11, wr[i][2] + (i ? 16 : -14)], [0, 1, 0.1], 1.34, i ? 16 : 24, M));
    out.push(...leg(`leg${i}`, q([i ? 34 : -34, -2, 14]), [118, 156, i ? -66 : 72], [130, 26, i ? -62 : 68], [74, 12, i ? -70 : 76], 1.36, M));
  }
  const cape: Field = (x, y, z) => {
    const h = 122 - y, cz = 12 - h * 0.16, rx = 66 + h * 0.2, rz = 46 + h * 0.14, a = Math.atan2(x / rx, -(z - cz) / rz), e = Math.hypot(x / rx, (z - cz) / rz);
    const d = (e - 1) * Math.min(rx, rz) - folds(a, h, 7, 9 + h * 0.03, 4);
    return Math.max(Math.abs(d) - 2.4, (Math.abs(a) - 1.72) * 60, y - 128, -114 - y + 7 * vnoise(a * 4, 2, 6)) * 0.5;
  };
  out.push(part("cape", s(cape), q([0, 10, -30]), cloth([30, 31, 34], { worn: [62, 64, 66], seed: 31 })));
  out.push(part("scarf", s(relief(soft(10, bar([-50, 122, 26], [0, 138, 22], 17, 20), bar([0, 138, 22], [50, 122, 26], 20, 17), bar([-50, 122, 26], [-18, 116, 72], 15, 10), bar([50, 122, 26], [18, 116, 72], 15, 10)), (x, y, z) => 3.8 * Math.sin(x * 0.13 + y * 0.3 + z * 0.12 + 3 * vnoise(x * 0.05, z * 0.05, 3)))), q([0, 124, 40]), cloth([34, 35, 38], { worn: [70, 72, 74], seed: 35 })));
  // a mantle of old cloth over both shoulders, torn along its edge
  out.push(part("mantle", s((x, y, z) => {
    const u = x / 92, v = (y - 96) / 46, w = (z - 22) / 64, e = Math.sqrt(u * u + v * v + w * w), an = Math.atan2(z - 22, x);
    const d = (e - 1) * 44 - 7 * smooth(0.15, 0.8, 1 - v) * (Math.sqrt(Math.sin(an * 8 + 2.4 * vnoise(an * 2, y * 0.02, 5) + y * 0.02) ** 2 + 0.04) - 0.5) - 3 * (vnoise(an * 7, y * 0.04, 8) - 0.5);
    return Math.max(Math.abs(d) - 2, 78 + 11 * vnoise(an * 5, 2, 6) + 6 * vnoise(an * 21, 3, 7) - y) * 0.5;
  }), q([0, 104, 22]), cloth([34, 35, 39], { worn: [78, 80, 84], seed: 37 })));
  // his own cup, small in front of such hands
  const C: P3 = [12, TOP + 17, 34];
  out.push(part("cup2", any(cut(drum(C, 18, 16, 4), drum([C[0], C[1] + 9, C[2]], 14.6, 15, 2)), put([C[0] - 19, C[1], C[2]], [90, 0, 0], ring([0, 0, 0], 9, 2.6))), C, { c: [104, 72, 52], rough: 0.45 }));
  out.push(part("tea2", drum([C[0], C[1] + 9, C[2]], 15, 1.2), C, { c: [92, 44, 20], rough: 0.08 }));
  return out;
}

export function parts(): Part[] {
  const out = [...elf(), ...knight()], r = rng(5);
  // the table: four boards that do not match, and thick legs
  for (let i = 0; i < 4; i++) { const z = -78 + i * 52; out.push(part(`board${i}`, relief(put([6, TOP - 9, z], [r.range(-1, 1), 0, r.range(-0.4, 0.4)], box([0, 0, 0], [184 + r.range(-7, 7), 9, 25], 2.5)), (x, y) => (vnoise(x * 0.05, y * 0.1 + i * 9, 3) - 0.5) * 4 - 3 * smooth(0.62, 0.8, vnoise(x * 0.09, i * 3 + y * 0.3, 15))), [6, TOP - 9, z], OAK)); }
  for (const x of [-150, 160]) {
    for (const z of [-66, 66]) out.push(part("post", relief(box([x, (TOP - 18) / 2, z], [15, (TOP - 18) / 2, 14], 3), (a, y, b) => (vnoise((a + b) * 0.08, y * 0.02, 5) - 0.5) * 5), [x, 110, z], POST));
    out.push(part("rail", box([x, 60, 0], [9, 9, 66], 2), [x, 60, 0], POST));
  }
  out.push(part("rail2", box([5, 64, 0], [156, 9, 8], 2), [5, 64, 0], OAK));
  // the benches
  for (const [x, w, y] of [[-232, 74, 146], [262, 92, 128]] as const) {
    out.push(part("bench", relief(box([x, y - 8, 0], [w, 8, 92], 3), (a, _b, c) => (vnoise(a * 0.05, c * 0.05, 3) - 0.5) * 3), [x, y - 8, 0], OAK));
    for (const e of [-1, 1]) for (const z of [-66, 66]) out.push(part("foot", relief(put([x + e * (w - 18), (y - 16) / 2, z], [0, 0, e * 4], box([0, 0, 0], [10, (y - 14) / 2, 10], 2)), (a, b, c) => (vnoise((a + c) * 0.1, b * 0.03, 7) - 0.5) * 4), [x + e * (w - 18), y / 2, z], POST));
  }
  // bread on a board, a candle in a bottle
  out.push(part("loaf", relief(egg([-46, TOP + 15, -30], [30, 17, 20]), (x, _y, z) => 3.4 * Math.abs(Math.sin((x + z * 0.6) * 0.14)) - 1.5), [-46, TOP + 15, -30], { c: (x, y, z) => mix([186, 124, 62], [112, 62, 30], clamp(noise3(x * 0.08, y * 0.08, z * 0.08, 4) * 1.4 - (y - TOP - 18) * 0.02)), rough: 0.85 }));
  out.push(part("plate", drum([-46, TOP + 2, -30], 42, 2.4, 1.5), [-46, TOP + 2, -30], wood([112, 78, 52], "z", 9)));
  out.push(part("lantern", any(drum([96, TOP + 5, -62], 20, 4, 2), drum([96, TOP + 62, -62], 20, 4, 3), hose([[96, TOP + 66, -62, 14], [96, TOP + 78, -62, 5]]), put([96, TOP + 86, -62], [90, 0, 0], ring([0, 0, 0], 8, 1.8)), ...[0, 1, 2, 3].map((i) => bar([96 + Math.sin(i * 1.57 + 0.4) * 17, TOP + 6, -62 + Math.cos(i * 1.57 + 0.4) * 17], [96 + Math.sin(i * 1.57 + 0.4) * 17, TOP + 62, -62 + Math.cos(i * 1.57 + 0.4) * 17], 2))), [96, TOP + 40, -62], steel([92, 78, 58], { rough: 0.4, rust: 0.5 })));
  out.push(part("flame", hose([[96, TOP + 26, -62, 5], [96, TOP + 36, -62, 5.4], [97, TOP + 50, -62, 0.8]], 3), [96, TOP + 36, -62], { c: [255, 214, 140], emit: 5, rough: 1 }));
  return out;
}

/** Under trees on a grey day. The sky is open at the left, behind her. */
const grey: Model["env"] = (x, y, z) => {
  const gap = Math.max(0, x * -0.72 + y * 0.6 + z * 0.35) ** 9 * 1.9 + Math.max(0, y) ** 5 * 0.24;
  const c = mix([0.06, 0.056, 0.04], [0.25, 0.265, 0.235], smooth(-0.6, 0.7, y));
  return [c[0] + gap * 0.92, c[1] + gap * 0.94, c[2] + gap * 0.86];
};
/** The clouds have opened: warm sun from behind her, and light that comes through the leaves. */
const open: Model["env"] = (x, y, z) => {
  const sun = Math.max(0, x * -0.74 + y * 0.52 + z * 0.42) ** 18 * 4.4;
  const c = mix([0.05, 0.05, 0.022], [0.2, 0.25, 0.27], smooth(-0.3, 0.8, y));
  return [c[0] + sun, c[1] + sun * 0.82, c[2] + sun * 0.5];
};
export const model = (): Model => ({
  parts: parts(),
  camera: { eye: [0, 340, 1900], to: [0, 284, 0], tall: 484 },
  lamps: [
    { dir: [-0.62, 0.66, 0.42], color: [232, 236, 224], power: 1.5, size: 0.24 },
    { at: [96, TOP + 40, -40], color: [255, 176, 92], power: 0.75, reach: 70, size: 0.3, shadow: false },
    { group: "sun", dir: [-0.7, 0.5, 0.36], color: [255, 214, 150], power: 2.2, size: 0.07 },
  ],
  env: grey,
  envs: { sun: open },
});
