import { warrior } from "../figures/warrior";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures, haze } from "../lib/brand";
import { type RGB, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { Ink, type Stuff } from "../lib/ink";
import { type Rng, fbm, hash2, rng, vnoise } from "../lib/noise";
import { Px } from "../lib/px";
import { blade, field, leaves, mistBank, trunk } from "../lib/wild";

/** A swordswoman keeps watch in an old wood. The blue flowers around her begin to glow while you work. */
const W = 640, H = 400, FX = 320, FY = 336;
/** Middle and size of each patch of flowers. The live scene uses the same list for the light. */
export const BEDS = [[96, 316, 46], [178, 338, 40], [52, 238, 30], [226, 366, 34], [470, 308, 44], [548, 334, 50], [580, 236, 32], [420, 366, 36], [30, 366, 44], [622, 372, 40]] as const;

const near = (x: number, y: number) => { let l = 0; for (const [a, b, s] of BEDS) l += Math.exp(-(((x - a) / (s * 1.7)) ** 2) - ((y - b) / (s * 1.35)) ** 2); return clamp(l); };

function blossom(p: Px, r: Rng, x: number, y: number, t: readonly RGB[], k: number) {
  x = Math.round(x); y = Math.round(y);
  const i = clamp(Math.floor(k * t.length), 1, t.length - 1);
  if (r.chance(0.35)) { p.set(x, y, t[i]).set(x + 1, y, t[i - 1]).set(x, y - 1, t[Math.min(t.length - 1, i + 1)]); return; }
  for (const [a, b, d] of [[0, -1, 1], [-1, 0, 0], [1, 0, 0], [0, 1, -1]] as const) p.set(x + a, y + b, t[clamp(i + d, 0, t.length - 1)]);
  p.set(x, y, t[Math.max(0, i - 2)]);
}
function bed(p: Px, x: number, y: number, s: number, seed: number, glow: boolean) {
  const r = rng(seed), leaf = glow ? ramp("#0a0d20", "#12213c", "#1d3c5e", "#2c6486") : ramp("#0a0814", "#141127", "#211d3c", "#332f55");
  const pet = glow ? ramp("#1c3f9e", "#2f6fe0", "#56aaff", "#9fe0ff", "#eaffff") : ramp("#1d2158", "#30398a", "#4a5cba", "#7089d8", "#a5b9ec");
  leaves(p, [[x, y, s], [x - s * 0.6, y + s * 0.3, s * 0.7], [x + s * 0.6, y + s * 0.25, s * 0.72]], leaf, { seed, s: 3.4, gap: 0.1, dens: 0.8 });
  // heads of flowers, each a ball of blossoms
  for (let i = 0; i < s * 0.62; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * s * 1.02, cx = x + Math.cos(a) * d * 1.15, cy = y + Math.sin(a) * d * 0.62, R = r.range(3.6, 6.4);
    for (let j = 0; j < R * 5; j++) { const u = r() * 6.283, v = Math.sqrt(r()) * R; const dx = Math.cos(u) * v, dy = Math.sin(u) * v * 0.85; blossom(p, r, cx + dx, cy + dy, pet, clamp(0.55 - (dx * 0.35 + dy * 0.6) / R * 0.5 + r.range(-0.14, 0.14))); }
  }
}

function wood(glow: boolean): Px {
  const p = new Px(W, H), r = rng(3);
  const sky = glow ? ramp("#0d0a20", "#181336", "#271f55", "#3a2f7c", "#524aa4", "#7672c8") : ramp("#0f081c", "#1d102f", "#331a4c", "#50296f", "#743f95", "#a166bd");
  p.rect(0, 0, W, H, (x, y) => {
    const d = Math.hypot((x - FX) / 210, (y - 176) / 190), n = fbm(x / 54, y / 40, 5, 11);
    return shade(sky, clamp(1.02 - d * 0.86 + (n - 0.5) * 1.15 - 0.24 * smooth(250, 360, y)), x, y, 0.7);
  });
  // trunks lost in the mist, then nearer ones
  const veil: [number, number, RGB[]][] = [[0.2, 9, glow ? ramp("#2a2560", "#352f74", "#413c88") : ramp("#37204f", "#442861", "#533372")], [0.6, 15, glow ? ramp("#17163c", "#201e4e", "#2c2a64") : ramp("#201331", "#2b1a40", "#382352")]];
  for (const [k, w, t] of veil)
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.2 + r() * 0.6) * (W / 9), wd = w * r.range(0.6, 1.3), lean = r.range(-16, 16);
      if (Math.abs(x - FX) < 74 + k * 40) continue;
      trunk(p, [[x, 340, wd * 1.5], [x + lean * 0.4, 230, wd], [x + lean, 100, wd * 0.8], [x + lean * 1.6, -10, wd * 0.6]], t, { seed: i + 20 * w, mid: 0.5 });
      for (let j = 0; j < 3; j++) { const y = r.range(30, 190), s = r.sign(); trunk(p, [[x + lean * 0.7, y, wd * 0.36], [x + s * 26, y - 22, wd * 0.22], [x + s * 50, y - r.range(26, 56), 1.5]], t, { seed: j + i * 5, mid: 0.5 }); }
      leaves(p, [[x + lean, r.range(10, 70), 34], [x + 26, r.range(0, 90), 26]], t, { seed: i * 7 + w, s: 3, gap: 0.3, dens: 0.6 });
    }
  p.map((c, x, y) => { const m = smooth(230, 330, y) * 0.55 * (0.6 + 0.8 * vnoise(x / 40, y / 12, 6)); const q = Math.floor(m * 5 + ((x + y) & 1) * 0.5) / 5; return mix(c, glow ? hex("#3a3a86") : hex("#4a2c62"), q); });
  field(p, { top: (x) => 306 + (fbm(x / 40, 1, 3, 9) - 0.5) * 12, bottom: H, tones: glow ? ramp("#0a0b1c", "#10162e", "#182846", "#264a6c", "#3f7a9a") : ramp("#0b0815", "#130e22", "#1e1833", "#2e2749", "#453c66"), seed: 8, far: 4, near: 15, lit: (x, y) => 0.3 + 0.2 * Math.exp(-(((x - FX) / 120) ** 2)) + (glow ? 0.55 * near(x, y) : 0) });

  // two great trees frame the picture
  const bark = glow ? ramp("#0a0818", "#14122b", "#211f44", "#333a68", "#4d6296", "#79a4cf") : ramp("#0c0814", "#171022", "#261b36", "#3b2d50", "#574670", "#7d6a98");
  const tree = (s: 1 | -1, x: number, seed: number) => {
    const X = (d: number) => x + d * s, o = { seed, lx: -0.9 * -s, ly: -0.45 };
    trunk(p, [[X(-6), 60, 13], [X(34), 34, 9], [X(66), 40, 5], [X(94), 28, 2]], bark, { ...o, seed: seed + 1 });
    trunk(p, [[X(2), 130, 14], [X(38), 104, 9], [X(62), 98, 6], [X(84), 80, 3], [X(98), 82, 1.5]], bark, { ...o, seed: seed + 2 });
    trunk(p, [[X(-14), -8, 40], [X(-8), 80, 44], [X(-4), 170, 48], [X(-2), 250, 54], [X(-4), 312, 74]], bark, o);
    for (const [a, b, c] of [[34, 338, 20], [58, 334, 14], [12, 348, 22], [-34, 346, 22]]) trunk(p, [[X(a * 0.35), 286, 24], [X(a * 0.8), 318, c * 0.8], [X(a * 1.25), b, 5]], bark, { ...o, seed: seed + a });
    // hollow
    p.ellipse(X(2), 206, 7, 13, bark[0]); p.ellipse(X(3), 208, 5, 10, [5, 3, 10]);
  };
  tree(1, 118, 40); tree(-1, 528, 60);
  if (glow) p.map((c, x, y) => { const l = near(x, y) * (y > 180 ? 1 : 0.6); const q = Math.floor(l * 6 + hash2(x >> 1, y >> 1, 4) * 0.7) / 6; const v = (c[0] + c[1] + c[2]) / 300; return [c[0] + 8 * q * v, c[1] + 40 * q * v, c[2] + 66 * q * v]; });

  // the stone she stands on
  const f = new Ink(W, H, FX, FY), ROCK: Stuff = { tones: glow ? ramp("#14142c", "#24284c", "#3a4a78", "#5f82b0", "#92c0dc", "#d2f2f4") : ramp("#191428", "#2f2644", "#4d4164", "#776a8c", "#a99cb6", "#dcd2de"), mid: 0.44, gain: 0.8, grit: 0.12, facet: 17, line: hex("#0a0714") };
  f.light = { x: -0.35, y: -0.85, z: 0.35 };
  f.piece([[-104, 26, 1], [-88, 8], [-58, 0], [-10, -5], [40, -3], [80, 4], [100, 18], [112, 36, 1], [70, 56], [-60, 58]], ROCK, { round: 14 });
  p.blit(f.p, 0, 0);
  BEDS.forEach(([x, y, s], i) => bed(p, x, y, s, 30 + i, glow));
  const w = warrior(glow);
  // her shadow on the stone
  for (let y = FY - 6; y < FY + 16; y++) for (let x = FX - 86; x < FX + 96; x++) { const d = Math.hypot((x - FX - 6) / 84, (y - FY - 3) / 11); if (d < 1) p.set(x, y, mix(p.get(x, y), [10, 7, 20], 0.6 * (1 - d ** 3))); }
  p.blit(w.p, FX - 95, FY - 214);
  const g = glow ? ramp("#0a0b1c", "#14203c", "#224468", "#3f7a9a") : ramp("#0b0815", "#171128", "#282040", "#40375f");
  for (let i = 0; i < 260; i++) { const x = FX + r.range(-120, 120), y = FY + r.range(26, 46) - Math.abs(x - FX) * 0.06; blade(p, x, y, r.range(6, 17), r.range(-4, 5), g, r.range(0.2, 0.9)); }
  return p;
}

function front(glow: boolean) {
  const p = new Px(W, 60), r = rng(90), t = glow ? ramp("#050510", "#0a0f20", "#122038", "#1d3a58") : ramp("#06040d", "#0c0916", "#151023", "#211a34");
  for (let n = 0; n < 900; n++) { const x = r() * W; blade(p, x, 59, r.range(8, 40) * (0.4 + Math.abs(x - FX) / 260), r.range(-9, 9), t, r.range(0.2, 0.9)); }
  return p;
}
/** Dark branches with leaves that hang into the picture. */
function above() {
  const p = new Px(W, 130), t = ramp("#07050e", "#0f0a1a", "#1a1229", "#2a1f3f");
  trunk(p, [[0, 14, 12], [80, 24, 8], [150, 18, 5], [214, 34, 2]], t, { seed: 5 });
  trunk(p, [[640, 4, 13], [560, 26, 8], [486, 24, 5], [430, 40, 2]], t, { seed: 6 });
  leaves(p, [[20, 20, 34], [66, 40, 28], [112, 26, 26], [150, 44, 20], [186, 34, 17], [214, 44, 10], [620, 16, 36], [574, 40, 30], [526, 30, 26], [488, 44, 20], [452, 36, 15], [430, 48, 9]], t, { seed: 8, s: 4, gap: 0.28 });
  return p;
}

export async function compose() {
  const a = new SceneArt("dark-fantasy/violet-wood", W, H, 270);
  a.add("wood-dim", wood(false)).add("wood-glow", wood(true));
  a.add("near-dim", front(false), { y: H - 60 }).add("near-glow", front(true), { y: H - 60 }).add("above", above());
  a.add("mist", mistBank(512, 70, [150, 130, 220], 4), { trim: false }).add("spark", spark(), { trim: false });
  // the time left, in cold light over her head
  addCutFigures(a, (_, y) => (y < 6 ? hex("#ffffff") : hex("#b8ecff")), { outline: hex("#2b3a96") });
  a.add("timeGlow", haze([70, 130, 255], 0.5, 18, 3, 6), { trim: false });
  return a;
}
