import { sleeper } from "../figures/sleeper";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures } from "../lib/brand";
import { type RGB, bayer4, clamp, hex, mix, ramp, shade as tone, smooth } from "../lib/color";
import { bloom, crack, pebble, tuft } from "../lib/detail";
import { Ink, type Stuff } from "../lib/ink";
import { type Rng, fbm, hash2, rng } from "../lib/noise";
import { Px } from "../lib/px";
import { blade, daisy, field, leaves, relit } from "../lib/wild";

/** A young knight asleep among daisies, seen from above. The shade of a tree crosses him while you work. */
const W = 640, H = 400, X = 164, Y = 98;
/** The meadow goes on below what a wide screen shows, for phones with the panel of the timer. */
const LOW = 430;
const GRASS = ramp("#0b1512", "#122218", "#1c351f", "#2b4e27", "#456c30", "#6f9140", "#a7b65e");
const WHITE = ramp("#7f8f92", "#b4c0b6", "#e2e6d4", "#fffef0"), GOLD = ramp("#7a4a12", "#c88a1e", "#f6c838", "#fff08a");

const evening = (c: RGB, x: number, y: number): RGB => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, k = clamp(0.3 + 0.9 * smooth(640, 0, x + y * 0.4));
  return mix([c[0] * 0.8 + 8, c[1] * 0.62, c[2] * 0.72 + 16], [Math.min(255, c[0] * 0.75 + 190 * l + 16), c[1] * 0.68 + 88 * l, c[2] * 0.52 + 16 * l], clamp(k * (0.25 + l * 1.3)));
};

/** His shield, with the cross of his coat. The time is written on its arm; this is the middle of it. */
const SHIELD = { x: 184, y: 278 };
function shield(p: Px) {
  const f = new Ink(W, H, SHIELD.x, SHIELD.y), r = rng(961);
  const RIM: Stuff = { tones: ramp("#171b23", "#2f3742", "#525f6b", "#81909a", "#b6c3c1", "#eaf0e2"), mid: 0.46, gain: 0.7, shine: 0.4, line: hex("#0a0c10") };
  const BLUE: Stuff = { tones: ramp("#10152c", "#1a2348", "#263568", "#364b8a", "#5270ae"), mid: 0.46, gain: 0.7, grit: 0.12, line: hex("#0c1022") };
  const CREAM: Stuff = { tones: ramp("#6f6650", "#9a8f70", "#c2b792", "#ded4b0", "#f3ecd0"), mid: 0.58, gain: 0.5, grit: 0.14, line: hex("#2b2a30") };
  f.light = { x: -0.55, y: -0.7, z: 0.5 };
  // the grass is dark and flat under it
  for (let y = SHIELD.y - 24; y < SHIELD.y + 56; y++) for (let x = SHIELD.x - 30; x < SHIELD.x + 38; x++) { const v = (y - SHIELD.y - 4) / 50, half = 30 * Math.sqrt(clamp(1 - Math.max(0, v) ** 1.7)), d = Math.abs(x - SHIELD.x - 4) - half; if (d < 3 && v < 1 && bayer4(x, y) > d / 3) p.set(x, y, mix(p.get(x, y), [5, 10, 11], 0.68)); }
  f.piece([[-28, -24, 1], [-14, -26], [0, -25], [14, -26], [28, -24, 1], [28.5, 0], [26, 16], [17, 32], [0, 47, 1], [-17, 32], [-26, 16], [-28.5, 0]], RIM, { round: 3 });
  f.piece([[-25, -21, 1], [-13, -23], [0, -22], [13, -23], [25, -21, 1], [25.4, 0], [23, 15], [15, 29], [0, 42, 1], [-15, 29], [-23, 15], [-25.4, 0]], BLUE, { round: 15 });
  const inside = f.mask;
  f.piece([[-6, -24, 1], [6, -24, 1], [6, 45, 1], [-6, 45, 1]], CREAM, { round: 3, only: inside });
  f.piece([[-27, -10, 1], [27, -10, 1], [27, 10, 1], [-27, 10, 1]], CREAM, { round: 3, only: inside });
  f.on([[-26, -9], [26, -9]], CREAM.tones[4]).on([[-26, 9], [26, 9]], CREAM.tones[1]);
  // a gold daisy in each quarter
  for (const [x, y] of [[-15.5, -16], [15.5, -16], [-13.5, 17], [13.5, 17]] as const) { for (const [a, b] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) f.dot(x + a, y + b, hex(a + b < 0 ? "#f0cf6a" : "#c39436")); f.dot(x, y, hex("#7a4a12")); }
  for (const [x, y] of [[-26.5, -22], [0, -24], [26.5, -22], [-27, -4], [27, -4], [-25, 15], [25, 15], [-15, 32], [15, 32], [0, 44]] as const) f.dot(x, y, RIM.tones[5]).dot(x, y + 1, RIM.tones[0]);
  // blows it has taken
  const on = (x: number, y: number) => f.p.alpha(x, y) > 0;
  for (const [x, y, n, a] of [[-20, -19, 8, 0.7], [12, 12, 14, 1], [-9, 22, 9, 0.4], [18, -14, 6, 2.2], [-22, 12, 9, 1.2]] as const) crack(f.p, r, SHIELD.x + x, SHIELD.y + y, n, a, hex("#12131c"), hex("#dfe6dc"), { where: on, k: 0.7, fork: 0 });
  for (let i = 0; i < 30; i++) { const x = SHIELD.x + r.int(-24, 24), y = SHIELD.y + r.int(-20, 36); if (on(x, y) && Math.abs(y - SHIELD.y) > 9) f.p.set(x, y, mix(f.p.get(x, y), hex("#0c0f18"), 0.45)); }
  p.blit(f.p, 0, 0);
  // a few blades over the edge
  for (let i = 0; i < 90; i++) { const s = r.sign(), v = r.range(-20, 44), half = 28 * Math.sqrt(clamp(1 - (Math.max(0, v) / 48) ** 1.7)); blade(p, SHIELD.x + s * (half + r.range(-1, 4)), SHIELD.y + v + r.range(3, 7), r.range(6, 11), -s * r.range(1, 6), GRASS, r.range(0.4, 0.95)); }
}

const LEAF = [ramp("#5a2a14", "#944a1e", "#cc7a30"), ramp("#6a4a14", "#a8822a", "#dcb84a"), ramp("#4a3a1c", "#7a6430", "#a89250")];
/** Clover, buttercups, forget-me-nots, stones, fallen leaves and the small animals of the grass. */
function undergrowth(p: Px) {
  const r = rng(971), low = ramp("#14281a", "#1f3f24", "#2f5c32", "#4a8044", "#79a85e");
  const clover = (x: number, y: number, s: number) => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + r.range(-0.3, 0.3) - 1.57, cx = x + Math.cos(a) * s * 0.8, cy = y + Math.sin(a) * s * 0.7; p.ellipse(cx, cy, s * 0.66, s * 0.58, (u, v) => tone(low, clamp(0.62 - ((u - cx) + (v - cy)) / s * 0.3 + (Math.hypot(u - x, v - y) > s * 0.7 && Math.hypot(u - x, v - y) < s ? 0.24 : 0)), u, v, 0.3)); } p.set(x, y, low[0]); };
  for (let i = 0; i < 46; i++) { const cx = r() * W, cy = r() * H; for (let j = 0; j < 7; j++) clover(Math.round(cx + r.range(-15, 15)), Math.round(cy + r.range(-9, 9)), r.range(2, 3.4)); }
  const drift = (seed: number, n: number, cover: number, f: (x: number, y: number) => void) => { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; if (fbm(x / 46, y / 38, 3, seed) > cover) f(x, y); } };
  drift(972, 420, 0.6, (x, y) => bloom(p, r, x, y, r.range(1.2, 2.3), ramp("#4c6cb0", "#a9c6f0"), hex("#f4dc78")));
  drift(973, 380, 0.6, (x, y) => bloom(p, r, x, y, r.range(1, 2.4), ramp("#c8961e", "#ffe05a"), hex("#a86a14"), { h: 4, c: GRASS[3] }));
  for (let i = 0; i < 90; i++) tuft(p, r, r() * W, r() * H, r.range(9, 18), GRASS, { n: r.int(3, 6), ears: r.chance(0.6) ? ramp("#6f7a3c", "#c0b870") : undefined, lean: 0.4, t: r.range(0.55, 0.85) });
  for (let i = 0; i < 22; i++) { const x = r() * W, y = r() * H, w = r.range(4, 10); p.ellipse(x + 1, y + 1.6, w / 2, w * 0.3, (a, b) => mix(p.get(a, b), GRASS[0], 0.7)); pebble(p, x, y, w, w * 0.62, ramp("#2c3434", "#515b56", "#7f887c", "#b2b7a0"), i); }
  // the tree drops some leaves
  for (let i = 0; i < 44; i++) leafFall(p, r, r() * W, r() * H, r.range(3, 5.4), r.pick(LEAF));
  for (const [x, y, s] of [[118, 120, 4], [125, 124, 2.6], [112, 126, 2.2], [512, 214, 3.6], [519, 219, 2.4], [500, 318, 3]] as const) { p.ellipse(x + 1.4, y + 1.6, s, s * 0.8, (a, b) => mix(p.get(a, b), GRASS[0], 0.7)); p.ellipse(x, y, s, s * 0.84, (a, b) => tone(ramp("#7a3a22", "#b0603a", "#dc9a66", "#f6d2a4"), clamp(0.62 - ((a - x) + (b - y)) / s * 0.26), a, b, 0.3)); p.set(x - s * 0.3, y - s * 0.4, hex("#fff0d8")); }
  // dandelions gone to seed
  for (const [x, y, s] of [[104, 212, 5], [470, 128, 5.4], [482, 136, 4], [548, 292, 5.2], [120, 338, 4.6], [398, 118, 4.2], [250, 336, 4.4], [520, 344, 5]] as const) {
    p.line(x, y, x + 3, y + 12, GRASS[4]);
    p.ellipse(x, y, s, s, (a, b) => { const d = Math.hypot(a + 0.5 - x, b + 0.5 - y) / s, spoke = hash2(a, b, 5) > 0.5; return d < 0.24 ? hex("#8a8f7a") : d > 0.72 ? (spoke ? hex("#e8eee6") : null) : spoke ? mix(p.get(a, b), hex("#dfe8e2"), 0.6) : mix(p.get(a, b), hex("#a8b8b0"), 0.3); });
  }
  // two ladybirds, a snail and a butterfly at rest
  for (const [x, y] of [[452, 206], [132, 232], [404, 344]] as const) p.rect(x, y, 3, 2, hex("#d8322a")).set(x + 1, y - 1, hex("#e85a44")).set(x + 3, y, hex("#140a0c")).set(x + 1, y, hex("#140a0c")).set(x + 2, y + 1, hex("#8a1a1c"));
  p.ellipse(505, 262, 3.4, 3, (a, b) => tone(ramp("#5a3420", "#946038", "#cc9a60", "#f0d098"), clamp(0.6 - ((a - 505) + (b - 262)) * 0.08), a, b, 0.3)).set(505, 262, hex("#5a3420")).set(504, 261, hex("#5a3420")).rect(501, 265, 9, 1, hex("#a89a78")).rect(500, 263, 1, 2, hex("#c2b592")).set(499, 262, hex("#c2b592"));
}
function leafFall(p: Px, r: Rng, x: number, y: number, s: number, c: readonly RGB[]) {
  const a = r() * 3.14, u = Math.cos(a), v = Math.sin(a) * 0.8;
  p.ellipse(x + 1, y + 1.6, s, s * 0.6, (m, n) => ((m + n) & 1 ? mix(p.get(m, n), GRASS[0], 0.6) : null));
  for (let i = -s; i <= s; i += 0.5) for (let j = -s * 0.5; j <= s * 0.5; j += 0.5) if ((i / s) ** 2 + (j / (s * 0.5)) ** 2 < 1) p.set(Math.round(x + u * i - v * j), Math.round(y + v * i + u * j), Math.abs(j) < 0.4 ? c[0] : j < 0 ? c[2] : c[1]);
  p.set(Math.round(x + u * (s + 1)), Math.round(y + v * (s + 1)), c[0]);
}

function meadow(): Px {
  const p = new Px(W, H), r = rng(4);
  field(p, { top: () => 0, bottom: H, tones: GRASS, seed: 9, far: 9, near: 15, dens: 0.9, wind: 0.45, lit: (x, y) => clamp(0.44 + 0.5 * (fbm(x / 80, y / 60, 3, 31) - 0.4) + 0.12 * smooth(400, 0, x)) });
  // clover and other low leaves
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H; if (Math.hypot((x - 320) / 190, (y - 230) / 120) > 0.8) leaves(p, [[x, y, r.range(9, 17)]], GRASS.slice(0, 5), { seed: 50 + i, s: 4, gap: 0.25, dens: 0.5 }); }
  undergrowth(p);
  const f = sleeper(), body = f.p, on = f.shape(), at = (x: number, y: number) => { x = Math.round(x - X); y = Math.round(y - Y); return x >= 0 && y >= 0 && x < f.w && y < f.h && on[y * f.w + x] > 0; };

  const flowers: [number, number, number][] = [];
  for (let i = 0; i < 2600 && flowers.length < 235; i++) {
    const x = r() * W, y = r() * H, s = r.range(2.6, 5) + (r.chance(0.25) ? r.range(1.5, 4) : 0) + y / 260;
    if (fbm(x / 60, y / 50, 3, 66) + r() * 0.24 < 0.52) continue;
    if (flowers.some(([a, b, c]) => Math.hypot(a - x, b - y) < (c + s) * 1.12)) continue;
    flowers.push([x, y, s]);
  }
  flowers.sort((a, b) => a[1] - b[1]);
  const plant = (q: Px, [x, y, s]: [number, number, number]) => {
    q.ellipse(x + 1.5, y + s * 0.7 + 1.5, s * 1.05, s * 0.6, (a, b) => (q.alpha(a, b) && q.get(a, b)[2] < 150 ? mix(q.get(a, b), GRASS[0], (a + b) & 1 ? 0.75 : 0.5) : null));
    daisy(q, r, x, y, s, WHITE, GOLD, r.range(0.72, 1));
  };
  for (const d of flowers) if (!at(d[0], d[1])) plant(p, d);
  // his weight on the grass: a soft dark edge, thicker away from the sun
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let k = 0;
    for (let i = 1; i <= 10 && !k; i++) if (at(x - i * 0.7, y - i)) k = 1 - (i - 1) / 11;
    if (k && k > bayer4(x, y) * 0.8) p.set(x, y, mix(p.get(x, y), [6, 12, 12], 0.42 + 0.3 * k));
  }
  p.blit(body, X, Y);
  // grass and flowers that lean over his edges
  for (let i = 0; i < 4200; i++) {
    const x = r() * W, y = r() * H;
    if (at(x, y) || !at(x + r.range(-3, 3), y - r.range(2, 7))) continue;
    if (Math.hypot(x - X - 60, y - Y - 74) < 44 && r() < 0.8) continue; // not over the face
    blade(p, x, y + 2, r.range(6, 13), r.range(-5, 5), GRASS, r.range(0.3, 0.95));
  }
  shield(p);
  for (const [x, y, s] of [[166, 178, 7], [150, 206, 6], [196, 232, 8.5], [178, 252, 6], [224, 280, 7.5], [262, 300, 9], [292, 322, 7], [318, 164, 7], [352, 186, 6], [268, 122, 6.5], [396, 292, 8], [352, 316, 6.5], [470, 262, 8], [448, 338, 9], [474, 318, 6], [410, 214, 5.5], [226, 118, 6], [380, 330, 7.5]] as [number, number, number][]) plant(p, [x, y, s]);
  // one in his hand
  p.taper([[300, 224], [305, 214], [306, 206]], 1, 1, GRASS[4]);
  daisy(p, r, 306, 203, 6, WHITE, GOLD, 0.94);

  // more of the same grass under the picture
  const q = new Px(W, LOW).blit(p, 0, 0), s = rng(980), more: [number, number, number][] = [];
  field(q, { top: () => H, bottom: LOW, tones: GRASS, seed: 981, far: 15, near: 15, dens: 0.9, wind: 0.45, lit: (x, y) => clamp(0.44 + 0.5 * (fbm(x / 80, y / 60, 3, 31) - 0.4) + 0.12 * smooth(400, 0, x)) });
  for (let i = 0; i < 40; i++) bloom(q, s, s() * W, H + s() * 34, s.range(1.2, 2.3), ramp("#4c6cb0", "#a9c6f0"), hex("#f4dc78"));
  for (let i = 0; i < 900 && more.length < 30; i++) {
    const x = s() * W, y = H - 2 + s() * 34, k = s.range(4.2, 8);
    if (fbm(x / 60, y / 50, 3, 66) + s() * 0.24 > 0.5 && !more.some(([a, b, c]) => Math.hypot(a - x, b - y) < (c + k) * 1.1)) more.push([x, y, k]);
  }
  for (const d of more.sort((a, b) => a[1] - b[1])) plant(q, d);
  return q;
}

/** Shade of a crown of leaves on the ground, in dithered steps. */
function shade() {
  const w = 560, h = 460, p = new Px(w, h);
  return p.each((x, y, i) => {
    const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
    const n = fbm(x / 34, y / 34, 4, 8), v = clamp((1.04 - d + (n - 0.5) * 0.9 - (fbm(x / 9, y / 9, 2, 5) > 0.62 ? 0.3 : 0)) * 3.4);
    const q = Math.floor(v * 3 + bayer4(x, y)) / 3;
    if (q <= 0) return;
    p.d[i] = 9; p.d[i + 1] = 14; p.d[i + 2] = 26; p.d[i + 3] = 255 * Math.min(1, q) * 0.56;
  });
}
function front(late: boolean) {
  const p = new Px(W, 60 + LOW - H), r = rng(70), t = ramp("#0a140e", "#13231a", "#1e371c", "#345426", "#557637");
  for (let n = 0; n < 1000; n++) { const x = r() * W; blade(p, x, 59, r.range(10, 42) * (0.45 + fbm(x / 50, 2, 2, 7)), r.range(-9, 11), t, r.range(0.15, 0.85)); }
  for (let n = 0; n < 24; n++) { const x = r() * W, y = r.range(18, 46), s = r.range(6, 10); p.line(x, y, x + 2, 59, t[3]); daisy(p, r, x, y, s, WHITE, GOLD, r.range(0.55, 0.8)); }
  for (let y = 66; y < p.h + 8; y++) for (let n = 0; n < 40; n++) blade(p, r() * W, y, r.range(12, 34), r.range(-9, 11), t, r.range(0.15, 0.8));
  return late ? relit(p, (c, x) => evening(c, x, 380)) : p;
}
/** Petals on the wind, in four moments of a turn. */
const petals = () => [[4, 2], [3, 3], [2, 4], [4, 3]].map(([w, h], i) => { const p = new Px(5, 5); p.ellipse(2.5, 2.5, w / 2, h / 2, WHITE[3]); p.set(2 + (i & 1), 3, WHITE[1]); return p; });

/** A blue butterfly in four moments of a beat. */
const butterfly = () => [5, 4, 2, 4].map((w, i) => {
  const p = new Px(13, 9), c = ramp("#1f3f8a", "#4a86dc", "#a8d6ff");
  for (const s of [-1, 1]) { p.ellipse(6.5 + s * w * 0.62, 3.2 - (i === 2 ? 1 : 0), w * 0.62, 2.7, (x, y) => c[y < 3 ? 2 : 1]); p.ellipse(6.5 + s * w * 0.46, 6.2, w * 0.42, 1.7, () => c[0]); }
  return p.rect(6, 2, 1, 6, hex("#120f1c")).set(5, 1, hex("#120f1c")).set(7, 1, hex("#120f1c"));
});

export async function compose() {
  const a = new SceneArt("dark-fantasy/meadow", W, LOW, 270), day = meadow();
  a.add("field-day", day).add("field-evening", relit(day, evening));
  a.add("near-day", front(false), { y: H - 60 }).add("near-evening", front(true), { y: H - 60 });
  a.add("shade", shade(), { trim: false }).frames("petal", petals()).add("spark", spark(), { trim: false });
  // the time left, painted on his shield
  addCutFigures(a, (_, y) => (y < 7 ? hex("#1c2650") : hex("#121834")), { edge: hex("#c4ba96") });
  a.frames("fly", butterfly());
  return a;
}
