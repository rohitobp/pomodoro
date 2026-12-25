import { SceneArt, addDigits } from "../lib/atlas";
import { halo } from "../lib/bake";
import { puffs, spark } from "../lib/bits";
import { type RGB, bayer4, clamp, hex, mix, mul, ramp, shade, smooth } from "../lib/color";
import { Mason } from "../lib/gothic";
import { fbm, hash2, rng } from "../lib/noise";
import { Outline } from "../lib/outline-font";
import { type Pt, Px, glow } from "../lib/px";
import { type Light, Relief } from "../lib/relief";
import type { Quality } from "../lib/rt";
import { cloudBank } from "../lib/sky";

/** A twin-towered cathedral on a pillar of rock. Its rose window fills with light as the session goes on. */
export const W = 800;
export const H = 520;
export const C = 440;
export const ROSE = { x: C, y: 266, r: 33 };
export const DOOR = { x: C, top: 306, bottom: 360, w: 22 };
export const DECK = 366;
const TOWERS = [332, 548] as const;
const PETALS = 12;

const STONE = ramp("#3d3858", "#4b4567", "#5b5475", "#6c6485", "#827a99");
const ROCK = ramp("#2c2742", "#38314e", "#463e5c", "#554b69");
const WARM = hex("#ffb657");

// ───────────────────────── building ─────────────────────────

/** Which petal of the rose a point belongs to, or -1 for stone. */
function petal(dx: number, dy: number): number {
  const d = Math.hypot(dx, dy);
  if (d < 5) return PETALS;
  const a = Math.atan2(dx, -dy);
  const i = Math.floor((((a / (Math.PI * 2)) * PETALS + 0.5) % PETALS + PETALS) % PETALS);
  const mid = (i / PETALS) * Math.PI * 2;
  // coordinates along and across the petal
  const u = dx * Math.sin(mid) - dy * Math.cos(mid);
  const v = dx * Math.cos(mid) + dy * Math.sin(mid);
  if (Math.hypot(u - 26.2, v) < 4.1) return i;
  if (u > 8 && u < 21.5 && Math.abs(v) < Math.min(u * 0.2, 0.9 + (21.5 - u) * 0.62)) return i;
  return -1;
}

function rose(R: Relief, m: Mason) {
  const { x: cx, y: cy, r } = ROSE;
  const ring = R.newId();
  const web = R.newId();
  const big = r + 5;
  for (let y = cy - big; y <= cy + big; y++)
    for (let x = cx - big; x <= cx + big; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > big) continue;
      const nx = dx / d;
      const ny = dy / d;
      if (d > r - 1) {
        // moulded ring: outer slope, bright ridge, inner slope into the wall
        const t = (d - r + 1) / 6;
        const s = t > 0.62 ? 0.75 : t > 0.35 ? 0 : -0.8;
        m.dot(x, y, 14 + Math.sin(t * Math.PI) * 4, [nx * s, ny * s, 0.65], ring, t > 0.35 && t < 0.62 ? 1.35 : t < 0.18 ? 0.55 : 1);
        continue;
      }
      if (petal(dx, dy) >= 0) R.dot(x, y, 0, 0, 1, 2, { c: mix(hex("#0e0c20"), hex("#25234a"), hash2(x >> 1, y >> 1, 5) * 0.7), spec: 0.5, gloss: 10 }, web);
      else m.dot(x, y, 6, [nx * 0.12, ny * 0.12 - 0.05, 1], web, 1.12);
    }
}

function cathedral(R: Relief) {
  const m = new Mason(R, STONE, 7);
  const B = 360;
  // side aisles step down on both flanks
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 254 : 584;
    const x1 = x0 + 42;
    m.block(x0, x1, 262, B, -6);
    m.arch(x0 + 21, 288, 346, 22, -6, { orders: 2, lights: 2, glass: { lit: WARM, group: "win", strength: 0.7 } });
    m.ledge(x0 - 2, x1 + 2, 258, -4, 4).ledge(x0 - 1, x1 + 1, 350, -4, 4);
    for (let k = 0; k < 7; k++) m.block(x0 + 1 + k * 6, x0 + 4 + k * 6, 252, 258, -5, { bevel: 0 });
    const out = s < 0 ? x0 : x1;
    m.block(out - 6, out + 6, 236, B, 2).ledge(out - 8, out + 8, 292, 3, 4).pinnacle(out, 238, 11, 50, 2);
    // flying buttress leaning on the tower
    const id = R.newId();
    for (let k = 0; k <= 34; k++) {
      const x = out - s * k;
      const y = 232 - k * 0.85 - Math.sin((k / 34) * Math.PI) * 3;
      for (let j = 0; j < 6; j++) m.dot(x, y + j, 4, j < 1 ? [-s * 0.4, -0.85, 0.3] : j > 4 ? [0, 0.8, 0.5] : [0, 0, 1], id, j < 1 ? 1.3 : j > 4 ? 0.6 : 1);
    }
  }
  // front of the nave
  m.block(364, 516, 214, B, 8, { bevel: 0 });
  for (const [x, y] of [[384, 246], [496, 246]] as const) { m.foil(x, y, 8.5, 9, 4, hex("#5f5878")); m.foil(x, y, 6.5, 6, 4); }
  for (const x of [373, 397, 483, 507]) m.shaft(x, 236, x < 380 || x > 500 ? 352 : 240, 11);
  for (const x of [373, 507]) m.shaft(x, 236, 352, 11);
  rose(R, m);
  m.gallery(372, 508, 210, 232, 13, 10).ledge(366, 514, 231, 11, 4);
  for (let k = 0; k < 17; k++) m.arch(372 + 4 + k * 8, 199, 208, 7, 10, { orders: 0, glass: "hole", step: 1 });
  // open balustrade above the gallery
  for (let x = 368; x < 512; x += 6) { m.block(x, x + 2, 199, 208, 10, { bevel: 0 }); }
  m.ledge(366, 514, 196, 11, 3).ledge(366, 514, 207, 11, 4);
  for (const x of [386, 494]) { m.arch(x, 316, 352, 17, 8, { orders: 1, lights: 1, glass: { lit: WARM, group: "win", strength: 0.65 } }); m.statue(x, 312, 18, 12); }

  // main door
  m.gable(C, 334, 70, 46, 18, { eye: 7 });
  for (const s of [-1, 1]) m.pinnacle(C + s * 34, B, 8, 66, 18);
  m.arch(C, DOOR.top, DOOR.bottom, DOOR.w + 24, 20, {
    orders: 4,
    fill: (x, y, d, z) => {
      const plank = (x - C + 60) % 4 === 0;
      const iron = [326, 340, 352].includes(y);
      const c = iron ? hex("#1c1826") : plank ? hex("#1d1420") : hex("#3a2430");
      R.dot(x, y, 0, 0, 1, z, { c: Math.abs(x + 0.5 - C) < 1 ? hex("#120c16") : mul(c, 0.9 + hash2(x, y, 3) * 0.3) }, 0);
      void d;
    },
  });

  // towers
  for (const cx of TOWERS) {
    const x0 = cx - 37;
    const x1 = cx + 37;
    m.block(x0, x1, 138, B, 26);
    // belfry, open to the sky
    for (const s of [-1, 1]) m.arch(cx + s * 11.5, 150, 212, 20, 26, { orders: 1, glass: "hole" });
    m.gallery(x0 + 10, x1 - 10, 226, 240, 5, 27);
    m.arch(cx, 246, 290, 28, 26, { orders: 2, lights: 2, glass: { lit: WARM, group: "win", strength: 0.8 } });
    for (const s of [-1, 1]) { m.shaft(cx + s * 17.5, 243, 291, 29).shaft(cx + s * 21.5, 243, 291, 28, 2); m.shaft(cx + s * 24.5, 146, 216, 29, 2); }
    m.shaft(cx, 146, 216, 30, 3);
    m.gable(cx, 338, 46, 36, 30, { eye: 5 });
    m.arch(cx, 320, B, 30, 30, { orders: 3, fill: (x, y, _d, z) => R.dot(x, y, 0, 0, 1, z, { c: mul(hex("#251a28"), (x % 3 === 0 ? 0.6 : 1) * (y > 350 ? 0.8 : 1)) }, 0) });
    // corner buttresses, slimmer as they climb
    for (const s of [-1, 1]) {
      const e = cx + s * 33;
      m.block(e - 5, e + 5, 156, 236, 34).block(e - 7, e + 7, 236, 300, 36).block(e - 8, e + 8, 300, B, 38);
      m.ledge(e - 7, e + 7, 234, 36, 5).ledge(e - 9, e + 9, 298, 38, 5);
      m.arch(e, 250, 276, 8, 36, { orders: 0, fill: (x, y, _d, z) => R.dot(x, y, 0, 0, 1, z - 3, { c: hex("#17132a") }, 0) }).statue(e, 275, 17, 35);
      m.pinnacle(e, 158, 9, 42, 34);
    }
    m.ledge(x0 - 2, x1 + 2, 217, 28, 5).ledge(x0 + 6, x1 - 6, 292, 28, 5).ledge(x0 - 3, x1 + 3, 354, 39, 4);
    m.spire(cx, 138, 46, 69, 24, { crockets: 7, finial: 6, vents: true });
    for (const s of [-1, 1]) m.pinnacle(cx + s * 19, 142, 7, 30, 30);
    m.ledge(x0 - 3, x1 + 3, 136, 30, 5);
  }
  // stairs
  for (let k = 0; k < 4; k++) m.ledge(C - 40 - k * 9, C + 40 + k * 9, B + k * 3, 44 + k * 7, 4);
  m.block(258, 622, 372, 384, 74, { bevel: 0 }).ledge(254, 626, 370, 76, 5).ledge(256, 624, 382, 74, 4);
}

/** Craggy stone: `top` gives its upper edge at each column. */
function crag(R: Relief, x0: number, x1: number, top: (x: number) => number, z: number, seed: number, lean = 0) {
  R.field(x0, 200, x1 - x0, H - 200, (x, y) => {
    if (y < top(x)) return undefined;
    const u = x + (y - 360) * lean;
    const ridge = 1 - Math.abs(fbm(u / 27, y / 64, 3, seed) * 2 - 1);
    const block = 1 - Math.abs(fbm(u / 12 + 7, y / 30, 3, seed + 6) * 2 - 1);
    return z + ridge * 30 + block * 13 + fbm(u / 7, y / 10, 2, seed + 4) * 3;
  }, {
    c: (x, y) => mul(ROCK[clamp(Math.floor(fbm(x / 11, y / 19, 4, seed + 9) * 5 - 0.4), 0, 3)], (y - top(x) < 3 ? 1.25 : 1) * (0.9 + hash2(x, y, seed) * 0.2) * (fbm((x + (y - 360) * lean) / 12 + 7, y / 30, 3, seed + 6) > 0.485 && fbm((x + (y - 360) * lean) / 12 + 7, y / 30, 3, seed + 6) < 0.515 ? 0.5 : 1)),
    spec: 0.1, gloss: 5,
  });
}

function bridge(R: Relief) {
  const m = new Mason(R, STONE.map((c) => mul(c, 0.92)), 19);
  m.block(70, 262, DECK + 4, H, 44, { bevel: 0 });
  // tall arches open to the mist
  for (const cx of [104, 160, 216]) {
    for (let y = DECK + 14; y < H; y++) for (let x = cx - 23; x <= cx + 23; x++) {
      const [d, gx, gy] = Mason.arch(cx, DECK + 14 + 40, 46, x + 0.5, y + 0.5);
      if (d < 0) continue;
      if (d < 3) m.dot(x, y, 46 - d, d < 1 ? [-gx * 0.3, -gy * 0.3, 0.9] : [gx * 0.85, gy * 0.85, 0.5], R.newId(), d < 1 ? 1.25 : 0.55);
      else m.punch(x, y);
    }
  }
  m.ledge(66, 266, DECK, 50, 5).ledge(70, 262, DECK + 8, 46, 4);
  for (const x of [76, 132, 188, 244]) { m.block(x - 5, x + 5, DECK + 8, H, 52).pinnacle(x, DECK + 2, 8, 24, 54); }
}

function ground(): Relief {
  const R = new Relief(W, H);
  const jag = (x: number, s: number, a: number) => (1 - Math.abs(fbm(x / 21, 3, 4, s) * 2 - 1)) * a + (fbm(x / 5, 9, 2, s) - 0.5) * 7;
  // pillar of rock under the cathedral
  crag(R, 262, 620, (x) => 382 + jag(x, 31, 10) - 6 + 46 * smooth(44, 0, Math.min(x - 262, 620 - x)), 30, 31);
  // cliffs on both sides
  crag(R, 0, 112, (x) => 372 - jag(x, 41, 26) - 34 * smooth(66, 0, x) + 70 * smooth(84, 112, x), 40, 41, 0.12);
  crag(R, 648, W, (x) => 382 - jag(x, 47, 44) - 74 * smooth(690, 800, x) + 110 * smooth(676, 648, x), 34, 47, -0.12);
  bridge(R);
  cathedral(R);
  return R;
}

const LIGHTS: Light[] = [
  // cold light from the planets on the left, magenta from the cloud behind
  { color: hex("#a9b8ff"), power: 1.25, dir: [-0.74, -0.5, 0.42], wrap: 0.04, shadow: 0.9 },
  { color: hex("#ff4a9e"), power: 1.7, dir: [0.92, -0.12, -0.12], wrap: 0.06, shadow: 0.5 },
  { color: hex("#d24ad0"), power: 0.7, dir: [-0.94, -0.05, -0.1], wrap: 0.04 },
  { group: "star", color: hex("#ffd38a"), power: 5.5, at: [C, 110, 78], reach: 96, wrap: 0.18, shadow: 0.55 },
  { group: "door", color: hex("#ffb14e"), power: 11, at: [C, 352, 62], reach: 40, wrap: 0.2 },
  { group: "win", color: hex("#ff9e45"), power: 1.2, at: [C, 330, 60], reach: 60, wrap: 0.3 },
];
const LIT = { sky: hex("#6a55b0"), ground: hex("#5a2360"), ambient: 0.4, exposure: 1.25, ao: 1.35, outline: 0.46, size: 7 };

// ───────────────────────── heavens ─────────────────────────

function nebula(): Px {
  const p = new Px(W, 460);
  const deep = ramp("#04030d", "#080616", "#0f0a24", "#180d33", "#220f40", "#2c1149");
  const gas = ramp("#2c1149", "#431354", "#661865", "#8f1f70", "#b92d77", "#dd457d", "#f46a88", "#ff9a94");
  return p.rect(0, 0, W, 460, (x, y) => {
    const wx = (fbm(x / 80, y / 80, 3, 71) - 0.5) * 70;
    const wy = (fbm(x / 80 + 9, y / 80, 3, 72) - 0.5) * 52;
    const n = fbm((x + wx) / 84, (y + wy) / 54, 6, 73) + (fbm(x / 9, y / 8, 3, 79) - 0.5) * 0.16;
    const band = Math.exp(-(((y - 318 + (x - 400) * 0.1) / 86) ** 2));
    const plume = Math.exp(-(((x - 676) / 108) ** 2) - ((y - 232) / 104) ** 2) + 0.75 * Math.exp(-(((x - 178) / 120) ** 2) - ((y - 262) / 70) ** 2);
    const quiet = 1 - 0.75 * Math.exp(-(((x - C) / 92) ** 2) - ((y - 160) / 56) ** 2);
    const env = clamp(band * 0.8 + plume) * quiet;
    const v = clamp((n - 0.36) * 2.1 * env + env * 0.2 - 0.06);
    // dark lanes of dust in front of the glowing gas
    const dust = smooth(0.55, 0.68, fbm((x - wx) / 44, (y + wy) / 25, 4, 77));
    const lit = v * (1 - dust * 0.62);
    return lit < 0.045 ? shade(deep, y / 430, x, y, 1) : shade(gas, lit * 1.04, x, y, 0.9);
  });
}

function stars(): { calm: Px; lively: Px } {
  const calm = new Px(W, 380);
  const lively = new Px(W, 380);
  const r = rng(505);
  const tones = ramp("#ffffff", "#ffe2b0", "#ffc46a", "#b8c8ff", "#8fa4ff", "#ffb0c8");
  for (let i = 0; i < 1500; i++) {
    const x = r.int(0, W - 1);
    const y = Math.floor(Math.pow(r(), 1.2) * 379);
    const c = mul(r.pick(tones), 0.18 + Math.pow(r(), 2.2) * 0.82);
    const t = r.chance(0.35) ? lively : calm;
    t.set(x, y, c);
    if (r.chance(0.035)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) t.set(x + a, y + b, mul(c, 0.5));
  }
  return { calm, lively };
}

/** A world hanging in the sky, lit from below by the nebula. */
function planet(r: number, tones: RGB[], seed: number, o: { ring?: RGB[]; bands?: boolean } = {}): Px {
  const pad = o.ring ? Math.ceil(r * 0.95) : 1;
  const s = Math.ceil(r) * 2 + pad * 2 + 1;
  const p = new Px(s, s);
  const c = s / 2;
  const ringAt = (dx: number, dy: number) => {
    const u = dx * 0.94 + dy * 0.34;
    const v = (-dx * 0.34 + dy * 0.94) / 0.24;
    return Math.hypot(u, v) / r;
  };
  const band = (d: number) => (d > 1.24 && d < 1.86 && !(d > 1.5 && d < 1.56));
  p.each((x, y) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    const d = Math.hypot(dx, dy) / r;
    const ring = o.ring ? ringAt(dx, dy) : 0;
    const front = -dx * 0.34 + dy * 0.94 > 0;
    if (o.ring && band(ring) && (d > 1 || front)) { p.set(x, y, mul(o.ring[Math.floor(hash2(Math.floor(ring * 26), 3, seed) * o.ring.length)], (front ? 1 : 0.55) * (0.75 + 0.35 * clamp((dx / r + 1.6) / 3)))); return; }
    if (d > 1) return;
    const nz = Math.sqrt(1 - d * d);
    const nx = dx / r;
    const ny = dy / r;
    const l = clamp(nx * 0.62 + ny * 0.42 + nz * 0.42);
    const tex = o.bands ? fbm(nx * 1.4 + 3, ny * 7 + fbm(nx * 3, ny * 3, 2, seed) * 1.6, 4, seed) : fbm(nx * 2.6 / (0.5 + nz) + 5, ny * 2.6 / (0.5 + nz), 5, seed);
    const crater = !o.bands && fbm(nx * 6, ny * 6, 2, seed + 5) > 0.66 ? 0.8 : 1;
    const t = clamp(0.06 + l * (0.55 + tex * 0.75));
    p.set(x, y, mul(shade(tones, t, x, y, 0.8), crater));
  });
  return p;
}

/** Stone needles standing in mist. */
function needles(h: number, o: { seed: number; tones: RGB[]; mist: RGB; n: number; min: number; max: number; w: number }): Px {
  const p = new Px(W, h);
  const r = rng(o.seed);
  for (let i = 0; i < o.n; i++) {
    const cx = ((i + r.range(0.1, 0.9)) / o.n) * (W + 40) - 20;
    const away = 0.55 + 0.45 * smooth(60, 260, Math.abs(cx - C));
    const tall = r.range(o.min, o.max) * away;
    const wd = o.w * r.range(0.7, 1.4) * (0.7 + tall / o.max);
    const tip = h - tall;
    for (let y = Math.floor(tip); y < h; y++) {
      const t = (y - tip) / tall;
      // broken shoulders instead of a smooth cone
      const stepAt = Math.floor(t * 7 + hash2(i, 5, o.seed)) / 7;
      const e = (Math.pow(t, 0.9) * 0.55 + stepAt * 0.45) * wd * (0.8 + fbm(y / 5, i, 3, o.seed) * 0.5) + 0.6;
      const off = (fbm(y / 24, i + 40, 2, o.seed) - 0.5) * 5;
      for (let x = Math.floor(cx + off - e); x <= cx + off + e; x++) {
        const u = (x - cx - off) / e;
        const g = fbm(x / 5, y / 15, 3, o.seed + 3);
        const c = shade(o.tones, clamp(0.34 + u * 0.36 + (g - 0.5) * 0.9), x, y, 0.8);
        p.set(x, y, mix(c, o.mist, Math.round(clamp(smooth(0.36, 1, y / h) + (bayer4(x, y) - 0.5) * 0.12) * 10) / 10));
      }
    }
  }
  return p;
}

/** Exploding star: long rays in gold and blue with sparks between them. */
function nova(): Px {
  const s = 190;
  const p = new Px(s, s);
  const c = s / 2;
  p.each((x, y, i) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    const d = Math.hypot(dx, dy) / (s / 2);
    if (d >= 1) return;
    const a = Math.atan2(dy, dx);
    const ray = Math.pow(Math.abs(Math.sin(a * 6 + 0.4)), 9) * 0.42 + Math.pow(Math.abs(Math.sin(a * 11 + 1.3)), 14) * 0.34 + Math.pow(Math.abs(Math.cos(a * 2)), 60) * 0.7;
    const v = Math.pow(1 - d, 3.1) * 0.9 + ray * Math.pow(1 - d, 2) * 0.62 + (hash2(x, y, 6) > 0.955 ? (1 - d) * 0.6 : 0);
    const q = Math.floor(v * 9 + bayer4(x, y)) / 9;
    if (q <= 0) return;
    const col = mix(hex("#ffcf88"), hex("#6f7cff"), smooth(0.12, 0.62, d));
    p.d.set([col[0] * Math.min(1, q), col[1] * Math.min(1, q), col[2] * Math.min(1, q), 255], i);
  });
  return p;
}

// ───────────────────────── small things ─────────────────────────

/** Hooded monk with a lantern, walking to the right. The robe hides the feet; only the hem moves. */
function monk(f: number): Px {
  const p = new Px(20, 28);
  const robe = hex("#8a2436");
  const k = Math.sin((f / 4) * Math.PI * 2);
  const hem = 26;
  p.poly([[6, 9], [11, 8], [13, 14], [14 + k * 0.7, hem], [3 + k * 0.7, hem], [5, 15]], (x) => mul(robe, x < 6 ? 0.55 : x < 9 ? 0.85 : 1.1));
  p.poly([[8, 12], [15, 12], [15, 15], [9, 16]], mul(robe, 1.25));
  p.ellipse(9.5, 6.5, 4, 4.6, (x) => mul(robe, x < 8 ? 0.7 : 1.1)).poly([[5, 6], [7, 2], [10, 3]], mul(robe, 0.75));
  p.rect(11, 6, 2, 3, hex("#1a0a12"));
  p.rect(15, 5, 1, 21, hex("#4a3426")).rect(15, 5, 4, 1, hex("#4a3426"));
  p.rect(17, 6, 3, 4, hex("#ffd27a")).rect(18, 7, 1, 2, hex("#fff6d8")).rect(17, 10, 3, 1, hex("#4a3426"));
  return p;
}

function bell(lean: number): Px {
  const p = new Px(28, 26);
  const a = lean * 0.22;
  const q = (x: number, y: number): Pt => [14 + x * Math.cos(a) - y * Math.sin(a), 2 + x * Math.sin(a) + y * Math.cos(a)];
  const f = (x: number) => (x < 12 ? hex("#5a3f2c") : x < 16 ? hex("#c08a48") : hex("#7a5434"));
  p.poly([q(-3, 2), q(3, 2), q(5, 11), q(8, 18), q(-8, 18), q(-5, 11)], f);
  p.line(...q(-9, 1), ...q(9, 1), hex("#241a26"), 2).line(...q(-8, 18), ...q(8, 18), hex("#e0ac62"));
  const [cx, cy] = q(-lean * 1.2, 21);
  p.ellipse(cx, cy, 1.8, 1.8, hex("#2c1f26"));
  return p;
}

/** Nave seen through the open door: rows of candles running towards a bright altar. */
function nave(): Px {
  const w = DOOR.w;
  const top = DOOR.top + 12;
  const h = DOOR.bottom - top;
  const p = new Px(w, h);
  const spring = top + w * 0.866;
  return p.each((x, y) => {
    if (Mason.arch(w / 2, spring - top, w, x + 0.5, y + 0.5)[0] < 0) return;
    const dx = Math.abs(x + 0.5 - w / 2);
    const vy = 24;
    const depth = Math.max(dx / (w / 2), Math.abs(y - vy) / (y > vy ? h - vy : vy));
    let c = shade(ramp("#fffbe4", "#ffeaa8", "#ffce68", "#f59f3c", "#c96a28", "#8a3d22"), clamp(depth * 1.05), x, y, 0.8);
    if (dx > 3 && Math.floor(6 / Math.max(0.12, dx / (w / 2))) % 2 === 0 && y < h - 6) c = mul(c, 0.7);
    if (y > vy + 4 && dx < 1 + (y - vy) * 0.18) c = mix(c, hex("#b02a34"), 0.6);
    if (dx < 1 && y > vy - 7 && y < vy + 3) c = hex("#ffffff");
    if (dx < 2.2 && y === vy - 4) c = hex("#ffffff");
    p.set(x, y, c);
  });
}

export async function compose(q: Quality): Promise<SceneArt> {
  void q;
  const art = new SceneArt("dark-fantasy/cathedral", W, H);
  const st = stars();
  art.add("sky", nebula(), { trim: false }).add("stars", st.calm).add("twinkle", st.lively);
  art.add("nova", nova(), { trim: false });
  art.add("planet", planet(36, ramp("#0b0a1e", "#1c1a38", "#39355c", "#5f5a80", "#8a86a2", "#b9b4c0", "#e2d8d2"), 12), { x: 158 - 37, y: 158 - 37 });
  art.add("ringed", planet(17, ramp("#1a0f26", "#4a2440", "#8a4454", "#c87a62", "#f0b482"), 23, { bands: true, ring: ramp("#d8a07a", "#a86a6a", "#e8c49a", "#7a4a62") }), { x: 676 - 34, y: 122 - 34 });
  art.add("moonlet", planet(8, ramp("#0e0c20", "#3a3a60", "#7a7ea8", "#c8cce0"), 31), { x: 232, y: 98 });

  const mist = hex("#5a2f7a");
  art.add("needlesFar", needles(170, { seed: 61, tones: ramp("#2a1550", "#3a1c60", "#552570", "#7c3080"), mist: hex("#7a3088"), n: 34, min: 50, max: 138, w: 11 }), { x: 0, y: 232 });
  art.add("needlesNear", needles(170, { seed: 67, tones: ramp("#150d30", "#1f1240", "#301850", "#4c2060"), mist, n: 19, min: 50, max: 128, w: 18 }), { x: 0, y: 274 });
  art.add("mistFar", cloudBank(900, 60, ramp("#5a2a7c", "#7a3a92", "#a452a4", "#cc74ae"), { seed: 81, cover: 0.6, sx: 150, sy: 15, ly: -2, lx: 0, top: 0.4, bottom: 0.5 }), { trim: false });
  art.add("mistNear", cloudBank(900, 74, ramp("#2c1850", "#43246c", "#623488", "#8a4c9c"), { seed: 85, cover: 0.62, sx: 180, sy: 17, ly: -2, lx: 0, top: 0.35, bottom: 0.4 }), { trim: false });

  const lit = ground().light(LIGHTS, LIT);
  // the terrace keeps the light of the door off the rock below it
  lit.groups.door.map((c, x, y) => (y > 386 ? mul(c, 0.3 * smooth(130, 60, Math.abs(x - C))) : c));
  art.add("stone", lit.base);
  for (const [k, p] of Object.entries(lit.groups)) art.add(`stone+${k}`, p);
  art.add("glow+win", halo(lit.glow.win, W, H, 1));

  // stained glass, one image per petal; the round heart of the window belongs to the last one
  const glass = ramp("#2f6bff", "#5a4bff", "#a63cf0", "#ff3f86", "#ff6a3c", "#ffb63c");
  for (let i = 0; i < PETALS; i++) {
    const p = new Px(2 * ROSE.r + 1, 2 * ROSE.r + 1);
    p.each((x, y) => {
      const dx = x + 0.5 - ROSE.r - 0.5;
      const dy = y + 0.5 - ROSE.r - 0.5;
      const k = petal(dx, dy);
      if (k !== i && !(k === PETALS && i === PETALS - 1)) return;
      const d = Math.hypot(dx, dy);
      const c = k === PETALS ? hex("#ffe9a0") : d > 21.6 ? glass[(i % 2) * 3 + 2 - (Math.floor(d) % 2)] : glass[clamp(Math.floor((21 - d) / 13 * 6 + (hash2(x >> 1, y >> 1, 9) - 0.5) * 1.4), 0, 5)];
      p.set(x, y, mix(c, [255, 255, 255], (hash2(x, y, 4) > 0.8 ? 0.35 : 0.08)));
    });
    art.add(`petal${i}`, p, { x: ROSE.x - ROSE.r, y: ROSE.y - ROSE.r });
  }
  art.add("roseGlow", glow(76, hex("#c06aff"), 0.62), { trim: false });
  art.add("nave", nave(), { x: DOOR.x - DOOR.w / 2, y: DOOR.top + 12, trim: false });
  art.add("doorGlow", glow(64, hex("#ffb24e"), 0.7), { trim: false });
  // light falling down the steps in front of the open door
  const spill = new Px(150, 27);
  spill.each((x, y) => { const u = Math.abs(x - 75) / (13 + y * 2.2); const v = (1 - u) * (1 - y / 52); if (v > 0 && v * 1.1 > bayer4(x, y)) spill.set(x, y, mul(hex("#ffb860"), 0.42)); });
  art.add("spill", spill, { trim: false });

  const digits = new Outline(new URL("../fonts/UnifrakturCook-Bold.ttf", import.meta.url)).digits(41, (_, y) => (y < 11 ? hex("#fff6d2") : y < 23 ? hex("#ffdc8a") : y < 33 ? hex("#f2b04e") : hex("#c87a34")), { pad: 2, width: 23, outline: hex("#1a0a20") });
  addDigits(art, digits);
  art.frames("monk", [0, 1, 2, 3].map(monk));
  art.frames("bell", [-2, -1, 0, 1, 2].map(bell));
  art.add("lamp", glow(13, hex("#ffb85c"), 0.85), { trim: false });
  art.add("spark", spark(), { trim: false });
  art.frames("puff", puffs(hex("#b98ad0")));
  return art;
}
