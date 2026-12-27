import { SceneArt, addBaked, addDigits } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import { type RGB, clamp, hex, mix, mul, ramp, smooth } from "../lib/color";
import { cloudDigits, stonework } from "../lib/daylight";
import { numerals } from "../lib/digits";
import { type Lit, type Robe, owl, wizardFront, wizardSide } from "../lib/folk";
import { text } from "../lib/font";
import { house, roundTable, rug } from "../lib/furniture";
import { Mason } from "../lib/gothic";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { type Pt, Px, glow } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import { cloudBank, moon, skyGradient } from "../lib/sky";

/** The library of a wizards' tower at night. Their pipe smoke gathers in the great window and becomes the time. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 262;
const EYE = 1.3;
const F = 460;
const Z = 6;
const PPM = F / Z;
const TOP = 4.2;
const WIN = { x: 400, w: 236, top: 62, sill: 330 };
const OAK = hex("#7a4c34");
/** Potions that light up along the shelves: x, foot. */
export const POTIONS = [118, 144, 170, 196, 222, 248, 552, 578, 604, 630, 656, 682] as const;
export const POTION_Y = 206;

function backWall(): Px {
  const y0 = Math.round(HZ - (TOP - EYE) * PPM);
  const w = 820;
  const h = Math.round(TOP * PPM);
  const p = stonework(w, h, ramp("#6a647a", "#767086", "#5e586e", "#7e7890"), 5, 19);
  const cx = WIN.x + 10;
  const spring = (m: number) => WIN.top - y0 - m + (WIN.w + m * 2) * 0.866;
  p.each((x, y) => {
    const d = Mason.arch(cx, spring(0), WIN.w, x + 0.5, y + 0.5)[0];
    if (y > WIN.sill - y0 + 8) return;
    if (d < -12) return;
    if (d < 0 || y > WIN.sill - y0) { p.set(x, y, mul(hex("#8c86a0"), (d < -10 ? 0.6 : d > -2 ? 0.7 : 1) * (hash2(x >> 3, y >> 3, 6) * 0.2 + 0.9))); return; }
    // tracery: three lights under a wheel
    const u = (x - cx) / (WIN.w / 2);
    const yy = y + y0;
    const wheel = Math.hypot(x - cx, yy - 118);
    const lead = d < 4 || (yy > 214 && (Math.abs(Math.abs(u) - 0.34) < 0.02)) || (yy > 196 && yy < 330 && [-1, 0, 1].some((k) => { const e = Mason.arch(cx + k * 79, 252 - y0 + (k ? 6 : 0), 78, x + 0.5, y + 0.5)[0]; return yy < 262 && e > -4 && e < 1 && yy > 180 + (k ? 6 : 0); })) || Math.abs(yy - 290) < 1;
    void wheel;
    if (lead) p.set(x, y, mul(hex("#7c7690"), d < 2 ? 0.65 : 1)); else p.erase(x, y);
  });
  return p;
}

function books(w: number, h: number, seed: number, row: number): Px {
  const p = new Px(w, h).rect(0, 0, w, h, mul(OAK, 0.34));
  const r = rng(seed);
  const spines = ramp("#8a2f34", "#2f5a6a", "#a8783a", "#3f6a4a", "#5a3a6a", "#c8b48a", "#2a3a5a", "#8a5030", "#6a2a4a");
  for (let j = 0; (j + 1) * row <= h; j++) {
    const base = (j + 1) * row - 5;
    for (let x = 5; x < w - 8; ) {
      if (r.chance(0.07)) { // stack, skull or jar
        const c = r.pick(ramp("#d8ccb0", "#7ab0a0", "#c89a5a"));
        p.ellipse(x + 6, base - 7, 6, 6.4, (a, b) => mul(c, a < x + 5 ? 1.1 : 0.8 + (b % 2) * 0.05)).rect(x + 3, base - 4, 7, 4, mul(c, 0.8));
        x += 15; continue;
      }
      const bw = r.int(4, 9);
      const bh = Math.round((row - 9) * r.range(0.66, 0.96));
      const c = r.pick(spines);
      const lean = r.chance(0.08) ? 3 : 0;
      p.poly([[x + lean, base - bh], [x + bw + lean, base - bh], [x + bw, base], [x, base]], (a) => mul(c, a <= x + 1 ? 1.25 : a >= x + bw - 1 ? 0.6 : 1));
      if (!lean) { p.rect(x + 1, base - bh + 4, bw - 2, 1, hex("#e0b45a")).rect(x + 1, base - 6, bw - 2, 1, hex("#e0b45a")); if (bw > 6) p.rect(x + 2, base - bh + 8, bw - 4, 5, mul(c, 1.6)); }
      x += bw + lean + (r.chance(0.1) ? 4 : 0);
    }
    p.rect(0, base, w, 5, (x, y) => mul(OAK, (y === base ? 1.5 : 0.9) * (0.92 + hash2(x >> 3, y, 3) * 0.14)));
  }
  return p.frame(0, 0, w, h, mul(OAK, 1.05), 4);
}

function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.13, 0.11, 0.2];
  w.ground = [0.13, 0.08, 0.07];
  w.floor(-5.4, 0, 1.2, 10.8, Z - 1.2, { img: house(900, 400, hex("#7a5540"), 7, { board: 26 }), wet: 0.1 }, { noOutline: true });
  w.floor(-2.9, 0.012, 2.3, 5.8, 3, { img: rug(420, 210, hex("#6a2436"), hex("#2a2a50"), hex("#d8a04a")) }, { noOutline: true });
  w.paste(backWall(), -10, Math.round(HZ - (TOP - EYE) * PPM), Z);
  w.ceil(-5.4, TOP, 1.2, 10.8, Z - 1.2, { color: hex("#4a3a40") });
  for (let k = 0; k < 7; k++) w.box(-4.8 + k * 1.55, TOP, 1.2, 0.2, 0.2, Z - 1.2, { front: { color: OAK }, bottom: { img: house(20, 220, OAK, k, { upright: true }) }, side: { color: mul(OAK, 0.8) } });
  // deep sill
  w.box(-1.85, EYE - ((WIN.sill + 2 - HZ) * Z) / F, Z - 0.3, 3.7, 0.1, 0.3, { front: { color: hex("#8c86a0") }, top: { color: hex("#a09ab4") }, bottom: { color: hex("#4a4458") } });
  // bookcases on both sides, one shelf kept for potions
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -4.62 : 1.86;
    const wd = 2.76;
    const p = books(212, 306, 11 + s, 51);
    const shelf = new Px(212, 306).blit(p, 0, 0);
    const py = 51 * 2;
    shelf.rect(4, py, 204, 46, (x, y) => mul(OAK, 0.3 + hash2(x >> 2, y >> 3, 3) * 0.05));
    w.front(x0, 3.75, Z - 0.42, wd, 4, { img: shelf });
    w.box(x0, 3.75, Z - 0.4, wd, 4, 0.36, { side: { img: house(30, 300, OAK, 21, { upright: true }) }, top: { color: OAK } });
    w.front(x0 - 0.06, 3.86, Z - 0.48, wd + 0.12, 0.14, { color: mul(OAK, 1.4) });
  }
  // round table with the crystal ball, books and candles
  const zt = 3.5;
  const id = { layer: "table" } as const;
  roundTable(w, 0, zt, 0.62, 0.74, { img: house(160, 160, hex("#9a6040"), 31) }, { color: OAK }, id);
  w.pole(0, zt, 0.2, 0, 0.7, { color: mul(OAK, 0.9) }, id);
  const [bx, by] = w.project(0, 0.76, zt - 0.1);
  const stand = new Px(46, 16).poly([[6, 0], [40, 0], [46, 16], [0, 16]], (x) => mul(hex("#c8963c"), x < 16 ? 1.3 : x > 32 ? 0.65 : 1));
  w.paste(stand, Math.round(bx) - 23, Math.round(by) - 12, zt - 0.2, {}, id);
  const st = new Px(54, 26);
  for (const [y, wd, c, dx] of [[18, 52, "#8a2f34", 0], [10, 46, "#2f5a6a", 4], [3, 40, "#a8783a", 2]] as const) st.rect(dx, y, wd, 8, (x, yy) => (x > dx + wd - 4 ? hex("#e8dcc0") : mul(hex(c), yy === y ? 1.3 : yy === y + 7 ? 0.6 : 1)));
  w.paste(st, Math.round(bx) + 28, Math.round(by) - 27, zt - 0.05, {}, id);
  // light
  w.area([-2.2, 0.5, 0.9], [4.4, 0, 0], [0, 0.9, 0.5], hex("#ff9a4a"), 1.5, "fire", true);
  w.area([-1.4, 2.6, Z - 0.02], [2.8, 0, 0], [0, -2, 0], hex("#8aa8ff"), 1.1, "moon");
  w.bulb(0, 1.02, zt - 0.4, 0.16, hex("#b07aff"), 1.0, "orb");
  for (const s of [-1, 1]) w.area([s < 0 ? -4.3 : 2.1, 2.1, Z - 0.7], [2.2, 0, 0], [0, -0.5, 0], hex("#7affc8"), 0.55, s < 0 ? "potA" : "potB", true);
  for (const [x, z] of [[-3.4, 4.3], [3.4, 4.3]] as const) {
    w.pole(x, z, 0.03, 0, 1.95, { color: hex("#3a3440") }).pole(x, z, 0.2, 0, 0.05, { color: hex("#3a3440") }).box(x - 0.34, 1.96, z - 0.03, 0.68, 0.05, 0.06, { front: { color: hex("#3a3440") }, side: { color: hex("#3a3440") } });
    for (const d of [-0.3, 0, 0.3]) w.pole(x + d, z, 0.04, 1.98, 2.2, { color: hex("#f4e4c4") });
    w.bulb(x, 2.3, z - 0.1, 0.12, hex("#ffb05a"), 1.6, "candle");
  }
  return w;
}

export const CANDLES = ([[-3.4, 4.3], [3.4, 4.3]] as const).flatMap(([x, z]) => [-0.3, 0, 0.3].map((d) => [CX + ((x + d) * F) / z, HZ - ((2.2 - EYE) * F) / z] as const));

function potion(seed: number, c: RGB, lit: boolean): Px {
  const p = new Px(22, 36);
  const kind = seed % 3;
  const glass = (x: number) => mix(hex("#6a7a90"), hex("#c0d4e4"), x < 8 ? 0.6 : 0.1);
  const liquid = (x: number, y: number) => mul(lit ? mix(c, [255, 255, 255], clamp(0.75 - Math.hypot(x - 11, y - 26) / 11)) : mul(mix(c, hex("#3a3a4a"), 0.55), 0.6), x < 7 ? 1.15 : x > 15 ? 0.75 : 1);
  if (kind === 0) p.ellipse(11, 26, 9, 9, glass).ellipse(11, 27, 7.4, 7.4, (x, y) => (y < 23 ? null : liquid(x, y)));
  else if (kind === 1) p.poly([[8, 16], [14, 16], [20, 35], [2, 35]], glass).poly([[7, 23], [15, 23], [18.4, 34], [3.6, 34]], liquid);
  else p.round(4, 14, 14, 21, 3, glass).round(5, 20, 12, 14, 2, liquid);
  p.rect(8, 6, 6, 11, glass).rect(7, 5, 8, 2, hex("#a8b8c8")).rect(8, 1, 6, 5, hex("#a8703c"));
  return p.rect(7, 22, 1, 6, hex("#ffffff"));
}

/** A shape of smoke for the breaks. */
const ship = () => { const p = new Px(120, 78); p.poly([[8, 50], [112, 46], [98, 70], [28, 72]], [255, 255, 255]).rect(40, 8, 3, 44, [255, 255, 255]).rect(72, 2, 3, 50, [255, 255, 255]).poly([[44, 10], [66, 24], [62, 42], [44, 44]], [255, 255, 255]).poly([[76, 4], [104, 20], [98, 40], [76, 42]], [255, 255, 255]).poly([[38, 14], [38, 44], [16, 42]], [255, 255, 255]); return p; };
const dragon = () => { const p = new Px(140, 84); p.taper([[8, 52], [28, 62], [52, 52], [74, 46], [94, 50], [108, 40], [112, 26]] as Pt[], 4, 13, [255, 255, 255]).poly([[104, 26], [112, 14], [122, 18], [134, 26], [120, 32], [108, 34]], [255, 255, 255]).poly([[112, 14], [104, 4], [118, 14]], [255, 255, 255]).poly([[70, 46], [44, 10], [30, 6], [40, 26], [26, 26], [42, 40], [56, 52]], [255, 255, 255]).poly([[84, 46], [92, 8], [106, 0], [102, 20], [112, 22], [100, 40]], [255, 255, 255]).taper([[70, 50], [76, 66], [84, 68]] as Pt[], 6, 3, [255, 255, 255]); return p; };

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/wizards", W, H);
  addBaked(art, await bake(world(), ["main", "table"], q, { exposure: 1.25, outline: 0.5, glow: 0.7 }));
  art.add("sky", skyGradient(300, 300, ramp("#070a22", "#0d1338", "#182050", "#2a3270", "#46488c", "#6c609c"), { curve: 1.1 }), { x: 250, y: 50, trim: false });
  const st = new Px(300, 260);
  const r = rng(19);
  for (let i = 0; i < 260; i++) { const x = r.int(0, 299); const y = r.int(0, 259); st.set(x, y, mul(r.pick(ramp("#ffffff", "#cfe0ff", "#ffe6b8")), r.range(0.3, 1))); if (r.chance(0.07)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) st.set(x + a, y + b, [90, 100, 150]); }
  art.add("stars", st, { x: 250, y: 50, trim: false });
  art.add("moon", moon(26, ramp("#b8c4e0", "#d8e0f0", "#f4f6fc"), { seed: 3, phase: 0.42 }), { trim: false }).add("moonGlow", glow(80, hex("#9ab4ff"), 0.6), { trim: false });
  art.add("clouds", cloudBank(500, 60, ramp("#232a5c", "#3a4078", "#5a5a94"), { seed: 7, cover: 0.45, sx: 110, sy: 13, lx: 0, ly: -3 }), { trim: false });
  art.add("hills", N.mountains(300, 120, { seed: 12, tones: ramp("#1a2250", "#242c60", "#303a72", "#525c98"), mist: hex("#4a4c8a"), mistAt: 0.4, peak: 0.9, scale: 80, light: 1 }), { x: 250, y: 220, trim: false });

  const lit = (side: -1 | 1): Lit => ({ ambient: hex("#a890a4"), fire: hex("#ffb068"), cool: hex("#8a98e0"), side, k: 0.96 });
  const blue: Robe = { robe: hex("#34508e"), trim: hex("#d8a84a"), beard: hex("#ece6e0"), hat: hex("#2f4888"), chair: hex("#4f7a5a"), stars: true };
  const red: Robe = { robe: hex("#96343c"), trim: hex("#e0b870"), beard: hex("#a8683a"), hat: hex("#7c2c3c"), chair: hex("#4a5a8a"), glasses: true, short: true };
  const old: Robe = { robe: hex("#5c4690"), trim: hex("#c8b0e8"), beard: hex("#f6f2f0"), hat: hex("#50407e"), chair: hex("#8a3a3e") };
  const F6 = [0, 1, 2, 3, 4, 5];
  art.frames("blue", F6.map((f) => wizardSide(blue, f, lit(1))));
  // painted looking right and mirrored in the scene, so its light is mirrored here
  art.frames("red", F6.map((f) => wizardSide(red, f, lit(1))));
  art.frames("old", F6.map((f) => wizardFront(old, f, { ...lit(1), k: 0.92 })));
  art.frames("owl", [0, 1, 2].map((f) => owl(f, lit(-1))));

  const orb = new Px(40, 40).ellipse(20, 20, 19, 19, (x, y) => { const d = Math.hypot(x - 20, y - 20) / 19; const n = fbm(x / 7, y / 7, 3, 4); return mix(mix(hex("#5a3aa8"), hex("#c08aff"), n), hex("#f0e0ff"), clamp(0.7 - d) + smooth(0.86, 1, d) * 0.45); }).ellipse(13, 12, 3.4, 2.6, [255, 255, 255]);
  art.add("orb", orb, { trim: false }).add("orbGlow", glow(60, hex("#a870ff"), 0.7), { trim: false });
  const hues = ramp("#5affb0", "#ff6ab0", "#ffd04a", "#6ab8ff", "#c87aff", "#ff8a4a");
  POTIONS.forEach((_, i) => art.add(`pot${i}`, potion(i, hues[i % 6], true), { trim: false }).add(`dim${i}`, potion(i, hues[i % 6], false), { trim: false }));
  hues.forEach((c, i) => art.add(`hue${i}`, glow(22, c, 0.75), { trim: false }));
  art.add("warm", glow(34, hex("#ffa850"), 0.75), { trim: false });

  // the time, made of smoke
  const flat = numerals(52, 11, [255, 255, 255], { width: 34 });
  const smoke = ramp("#6a6aa8", "#9a98cc", "#c8c4e8", "#ece8fc", "#ffffff");
  addDigits(art, cloudDigits(flat, smoke, { seed: 31, pad: 3, lx: 0.2, ly: -0.8 }));
  const [boat, wyrm] = cloudDigits([ship(), dragon()], smoke, { seed: 77, pad: 4, lx: 0.2, ly: -0.8 });
  art.add("ship", boat, { trim: false }).add("dragon", wyrm, { trim: false });
  art.frames("ring", [0, 1, 2, 3].map((i) => { const w = 14 + i * 9; const p = new Px(w + 4, Math.round(w * 0.6) + 4); const a = (p.w - 1) / 2; const b = (p.h - 1) / 2; return p.each((x, y) => { const d = Math.hypot((x - a) / (w / 2), (y - b) / (w * 0.3)); if (Math.abs(d - 0.82) < 0.2 - i * 0.02) p.set(x, y, smoke[clamp(Math.round(3.4 - (y / p.h) * 2), 0, 4)]); }); }));
  art.frames("puff", puffs(hex("#d4d0f0")));
  const mark = (s: string, c: RGB) => { const p = new Px(100, 14); text(p, "s12", s, 51, 2, hex("#080818"), { align: "center", gap: 5 }); text(p, "s12", s, 50, 1, c, { align: "center", gap: 5 }); return p; };
  art.add("phaseFocus", mark("FOCUS", hex("#ffd890")), { trim: false }).add("phaseShort", mark("BREAK", hex("#9affd0")), { trim: false }).add("phaseLong", mark("REST", hex("#c8b8ff")), { trim: false });
  return art;
}
