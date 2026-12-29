import { sleeper } from "../figures/sleeper";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures } from "../lib/brand";
import { type RGB, bayer4, clamp, hex, mix, ramp, smooth } from "../lib/color";
import { fbm, rng } from "../lib/noise";
import { Px } from "../lib/px";
import { blade, daisy, field, leaves, relit } from "../lib/wild";

/** A young knight asleep among daisies, seen from above. The shade of a tree crosses him while you work. */
const W = 640, H = 400, X = 164, Y = 98;
const GRASS = ramp("#0b1512", "#122218", "#1c351f", "#2b4e27", "#456c30", "#6f9140", "#a7b65e");
const WHITE = ramp("#7f8f92", "#b4c0b6", "#e2e6d4", "#fffef0"), GOLD = ramp("#7a4a12", "#c88a1e", "#f6c838", "#fff08a");

const evening = (c: RGB, x: number, y: number): RGB => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, k = clamp(0.3 + 0.9 * smooth(640, 0, x + y * 0.4));
  return mix([c[0] * 0.8 + 8, c[1] * 0.62, c[2] * 0.72 + 16], [Math.min(255, c[0] * 0.75 + 190 * l + 16), c[1] * 0.68 + 88 * l, c[2] * 0.52 + 16 * l], clamp(k * (0.25 + l * 1.3)));
};

function meadow(): Px {
  const p = new Px(W, H), r = rng(4);
  field(p, { top: () => 0, bottom: H, tones: GRASS, seed: 9, far: 9, near: 15, dens: 0.9, wind: 0.45, lit: (x, y) => clamp(0.44 + 0.5 * (fbm(x / 80, y / 60, 3, 31) - 0.4) + 0.12 * smooth(400, 0, x)) });
  // clover and other low leaves
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H; if (Math.hypot((x - 320) / 190, (y - 230) / 120) > 0.8) leaves(p, [[x, y, r.range(9, 17)]], GRASS.slice(0, 5), { seed: 50 + i, s: 4, gap: 0.25, dens: 0.5 }); }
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
  for (const [x, y, s] of [[166, 178, 7], [150, 206, 6], [196, 232, 8.5], [178, 252, 6], [224, 280, 7.5], [262, 300, 9], [292, 322, 7], [318, 164, 7], [352, 186, 6], [268, 122, 6.5], [396, 292, 8], [352, 316, 6.5], [470, 262, 8], [448, 338, 9], [474, 318, 6], [410, 214, 5.5], [226, 118, 6], [380, 330, 7.5]] as [number, number, number][]) plant(p, [x, y, s]);
  // one in his hand
  p.taper([[300, 224], [305, 214], [306, 206]], 1, 1, GRASS[4]);
  daisy(p, r, 306, 203, 6, WHITE, GOLD, 0.94);
  return p;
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
  const p = new Px(W, 60), r = rng(70), t = ramp("#0a140e", "#13231a", "#1e371c", "#345426", "#557637");
  for (let n = 0; n < 1000; n++) { const x = r() * W; blade(p, x, 59, r.range(10, 42) * (0.45 + fbm(x / 50, 2, 2, 7)), r.range(-9, 11), t, r.range(0.15, 0.85)); }
  for (let n = 0; n < 24; n++) { const x = r() * W, y = r.range(18, 46), s = r.range(6, 10); p.line(x, y, x + 2, 59, t[3]); daisy(p, r, x, y, s, WHITE, GOLD, r.range(0.55, 0.8)); }
  return late ? relit(p, (c, x) => evening(c, x, 380)) : p;
}
/** Petals on the wind, in four moments of a turn. */
const petals = () => [[4, 2], [3, 3], [2, 4], [4, 3]].map(([w, h], i) => { const p = new Px(5, 5); p.ellipse(2.5, 2.5, w / 2, h / 2, WHITE[3]); p.set(2 + (i & 1), 3, WHITE[1]); return p; });

export async function compose() {
  const a = new SceneArt("dark-fantasy/meadow", W, H, 270), day = meadow();
  a.add("field-day", day).add("field-evening", relit(day, evening));
  a.add("near-day", front(false), { y: H - 60 }).add("near-evening", front(true), { y: H - 60 });
  a.add("shade", shade(), { trim: false }).frames("petal", petals()).add("spark", spark(), { trim: false });
  // the time left, laid out with petals
  addCutFigures(a, (x, y) => ((x * 7 + y * 5) % 11 === 0 ? hex("#dfe6d8") : hex("#fffef4")), { outline: hex("#12301c") });
  return a;
}
