import { knight, sword } from "../figures/knight";
import { SceneArt } from "../lib/atlas";
import { spark } from "../lib/bits";
import { addCutFigures } from "../lib/brand";
import { type RGB, clamp, hex, mix, ramp, shade, smooth } from "../lib/color";
import { fbm, rng, vnoise } from "../lib/noise";
import { Px } from "../lib/px";
import { cloudBank, skyGradient } from "../lib/sky";
import { type Field, blade, field, poppy, relit, ridge, treeline } from "../lib/wild";

/** A knight in black sits in a field of poppies under a ruined castle. The day goes out behind the hills. */
const W = 640, H = 400, HORIZON = 226;
const GRASS = ramp("#12180f", "#1f2a17", "#33401f", "#4d5829", "#707237", "#97904a", "#c4b56a");

/** Where the big mountain begins for each column. */
const peak = (x: number) => 226 - 84 * smooth(330, 560, x) - 34 * smooth(560, 640, x) - 8 * smooth(470, 520, x) + (fbm(x / 34, 1, 4, 3) - 0.5) * 26;
const hill = (x: number) => 206 + 12 * Math.sin(x / 88 + 1) + (fbm(x / 60, 1, 3, 8) - 0.5) * 16;
const near = (x: number) => HORIZON + 8 * Math.sin(x / 130 + 2.2) + (fbm(x / 50, 2, 3, 5) - 0.5) * 7;

const dusk = (k: number, warm: number) => (c: RGB, x: number, y: number): RGB => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, west = smooth(560, 0, x) * smooth(400, 200, y);
  const d: RGB = [c[0] * 0.5 + 8, c[1] * 0.33 + 4, c[2] * 0.52 + 22];
  return mix(d, [255 * l * 1.25 + 30, 132 * l + 14, 64 * l + 22], clamp(warm * west * l * 1.8) * k);
};

function ruins(p: Px, c: readonly RGB[]) {
  const wall = (x: number, w: number, h: number, broken = 0) => {
    const base = Math.round(peak(x + w / 2)) + 5;
    for (let i = 0; i < w; i++) {
      const top = h - broken * h * fbm(i / 3, x, 2, 4) + (!broken && i % 4 < 2 ? 2 : 0);
      for (let j = 0; j < top; j++) p.set(x + i, base - j, i > w * 0.62 ? c[0] : (i + j * 3) % 11 ? c[1] : c[2]);
    }
  };
  wall(494, 26, 9, 0.5); wall(479, 9, 24); wall(507, 7, 17, 0.4); wall(521, 11, 35); wall(532, 22, 12, 0.6); wall(550, 8, 22, 0.3);
  for (const [x, y] of [[483, 15], [526, 24], [526, 13]] as const) p.rect(x, Math.round(peak(x)) - y + 4, 1, 3, c[0]);
}

function land(): Px {
  const p = new Px(W, H), r = rng(12);
  // far hills in bands of light
  ridge(p, hill, 300, (x, y, d) => shade(ramp("#6f7c74", "#879079", "#a59d6c", "#b8a964", "#8d8a58"), clamp(d / 34 + (fbm(x / 60, y / 5, 3, 21) - 0.5) * 0.9), x, y, 0.8));
  const M = ramp("#34444f", "#44565e", "#586a6c", "#728078", "#929b88");
  ridge(p, peak, 300, (x, y, d) => {
    const g = fbm((x + y * 0.8) / 26, (y - x * 0.35) / 11, 4, 31), slope = smooth(300, 640, x);
    return shade(M, clamp(0.1 + (g - 0.32) * 1.35 + d * 0.0035 - 0.16 * slope + 0.4 * smooth(150, 236, y)), x, y, 0.55);
  });
  ruins(p, ramp("#25323c", "#3a4a53", "#586a6c"));
  // woods at the foot
  ridge(p, treeline(4, 226, 11, 6), 300, (x, y, d) => shade(ramp("#26322b", "#33412f", "#4c5838"), clamp(0.75 - d / 10 + (vnoise(x / 2, y / 2, 5) - 0.5) * 0.6), x, y, 0.5));
  const lit: Field["lit"] = (x, y) => clamp(0.62 - 0.3 * smooth(230, 400, y) + 0.4 * (fbm(x / 90, y / 24, 2, 77) - 0.4) + 0.2 * smooth(260, 60, x) * smooth(330, 240, y));
  field(p, { top: near, bottom: H, tones: GRASS, seed: 6, far: 2, near: 15, lit, wind: 0.32, dens: 0.8 });
  // drifts of poppies, thicker in some places
  const spots: [number, number][] = [];
  for (let i = 0; i < 3400; i++) { const y = HORIZON + 6 + r() ** 1.5 * 175, x = r() * W; if (fbm(x / 70, y / 26, 3, 55) > 0.5 + r() * 0.12) spots.push([x, y]); }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) { const u = (y - HORIZON) / 175; if (y > near(x) + 3) poppy(p, r, x, y, 0.8 + 3.6 * u ** 1.4 * r.range(0.75, 1.2)); if (r.chance(0.3)) blade(p, x + 3, y + 4, 4 + 12 * u, r.range(-3, 5), GRASS, r.range(0.3, 0.8)); }
  return p;
}

const KX = 372, KY = 268;
function person(p: Px, warm: boolean) {
  const k = knight(), s = sword(), r = rng(5);
  if (warm) {
    const f = dusk(1, 0.35);
    for (const i of [k, s]) { i.p.map((c, x, y) => mix(f(c, x + 250, y + 140), [c[0] * 0.6, c[1] * 0.5, c[2] * 0.7], 0.5)); i.edge(null, { dx: -1, dy: 0, c: hex("#ff9a4a"), k: 0.9 }).edge(null, { dx: 0, dy: -1, c: hex("#ffb066"), k: 0.6 }); }
  }
  // the ground is darker under him
  for (let y = 338; y < 356; y++) for (let x = 270; x < 480; x++) { const d = Math.hypot((x - 372) / 100, (y - 346) / 9); if (d < 1) p.set(x, y, mix(p.get(x, y), [8, 10, 12], 0.55 * (1 - d * d))); }
  p.blit(s.p, 424 - 14, 340 - 180);
  p.blit(k.p, KX - 122, KY - 128);
  // grass and flowers over his feet
  const g = warm ? GRASS.map((c, i) => dusk(1, 1)(c, 200, 330 - i)) : GRASS;
  const back = new Px(W, H);
  for (let i = 0; i < 520; i++) { const x = r.range(270, 478), y = 342 + r() * 16; blade(back, x, y, r.range(6, 15), r.range(-4, 6), g, r.range(0.2, 0.85)); }
  for (let i = 0; i < 46; i++) poppy(back, r, r.range(268, 476), r.range(334, 356), r.range(2.2, 4.6), warm ? RED_DUSK : undefined, { h: 9, c: g[2] });
  p.blit(back, 0, 0);
}
const RED_DUSK: readonly RGB[] = ramp("#2a0818", "#4c0c1e", "#7c1722", "#ac2e24", "#e06a3c");

/** Grass and big poppies close to the eye, on their own to move in the wind. */
function front(i: number, warm: boolean) {
  const p = new Px(W, 74), r = rng(80 + i), tones = warm ? ramp("#0a070e", "#160d14", "#26141a", "#3d2018", "#5f3318") : ramp("#0c110c", "#161f12", "#26321a", "#3b4822", "#5d642f");
  for (let n = 0; n < 1150; n++) { const x = r() * W, k = 0.45 + 0.9 * fbm(x / 46, i, 2, 9 + i); blade(p, x, 73, r.range(12, 46) * k, r.range(-6, 13), tones, r.range(0.15, 0.8)); }
  for (let n = 0; n < 34; n++) { const x = r() * W, y = r.range(12, 48); if (fbm(x / 60, 3, 2, 40 + i) > 0.47) poppy(p, r, x, y, r.range(4.5, 8), warm ? RED_DUSK : undefined, { h: 74 - y, c: tones[2] }); }
  return p;
}

/** A crow or a gull from far away, in five moments of a beat. */
export function birds(c: RGB, d: RGB): Px[] {
  return [-3, -1, 0, 2, 1].map((up) => { const p = new Px(13, 9); p.path([[1, 4 + up], [4, 3 + Math.round(up / 3)], [6, 4], [8, 3 + Math.round(up / 3)], [11, 4 + up]], c); p.set(6, 4, d); return p.set(6, 5, d); });
}

export async function compose() {
  const a = new SceneArt("dark-fantasy/knights-rest", W, H, 270);
  a.add("sky-day", skyGradient(W, 240, ramp("#66757a", "#7f8d8c", "#9aa59c", "#b8bda9", "#d3d1b4", "#dcd3ac"), { curve: 0.9 }));
  a.add("sky-dusk", skyGradient(W, 240, ramp("#1d1830", "#33203e", "#5b2a43", "#943d3c", "#d2643a", "#f49a4c", "#ffcf7a"), { curve: 1.15 }));
  const clouds = { seed: 27, cover: 0.5, sx: 256, sy: 40, top: 0.02, bottom: 0.4, least: 60, lx: -2, ly: -3, grain: 0.05 };
  a.add("clouds-day", cloudBank(768, 210, ramp("#5d6b72", "#72807f", "#8f9a93", "#b2b7a6", "#d6d6c0", "#efecd2"), clouds), { trim: false });
  a.add("clouds-dusk", cloudBank(768, 210, ramp("#1a1428", "#2b1a34", "#4b2440", "#83353f", "#cc5f3c", "#ffab5c"), { ...clouds, ly: 3 }), { trim: false });
  const day = land(), night = relit(day, dusk(1, 1));
  person(day, false); person(night, true);
  a.add("land-day", day).add("land-dusk", night);
  for (let i = 0; i < 2; i++) { a.add(`near${i}-day`, front(i, false), { x: 0, y: 330 }); a.add(`near${i}-dusk`, front(i, true), { x: 0, y: 330 }); }
  a.frames("bird", birds([34, 40, 48], [24, 28, 36])).add("spark", spark(), { trim: false });
  // the time left, cut into the stone he sits on
  addCutFigures(a, (_, y) => (y < 7 ? hex("#ffeec0") : hex("#e8b870")), { outline: hex("#17131a") });
  return a;
}
