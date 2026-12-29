import { crowd, sittingCat, walker } from "../lib/actors";
import { SceneArt, addBaked } from "../lib/atlas";
import { addFigures } from "../lib/brand";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import { mast, skyline } from "../lib/city";
import * as D from "../lib/clutter";
import { type RGB, hex, mix, mul, ramp, smooth } from "../lib/color";
import { bigText, text } from "../lib/font";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { Px, glow } from "../lib/px";
import * as P from "../lib/props";
import { type Quality, World } from "../lib/rt";
import { pupil } from "../lib/school";
import { cloudBank, moon, skyGradient } from "../lib/sky";
import * as S from "../lib/street";
import { type TempleTones, barrels, greatLantern, hall, pagoda, slabs, stoneLantern } from "../lib/temple";

/** Under the gate of a temple at night, after the rain. The great lantern tells the time. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 345;
const EYE = 1.4;
const F = 460;
const px = (sx: number, z: number) => ((sx - CX) * z) / F;
const Z = 12;
const TOP = 7;
export const LANTERN = { x: 296, y: 106, w: 208, h: 182 };
const RED = hex("#c8362e");
const NIGHT: TempleTones = { roof: hex("#3a4468"), rim: hex("#8a94c0"), wood: hex("#c8483a"), wall: hex("#a89aa8"), lit: hex("#ffca78"), dark: hex("#2a1828") };
/** Small lanterns between the columns: 4 columns, 4 rows on each side. */
export const SMALL = Array.from({ length: 32 }, (_, i) => { const side = i % 2; const k = i >> 1; const row = 3 - (k >> 2); const col = k % 4; return [side ? 543 + col * 20 : 257 - col * 20, 122 + row * 33] as const; });

/** Painted beam: green and blue clouds between gold bands. */
function beam(w: number, h: number): Px {
  const p = new Px(w, h);
  return p.rect(0, 0, w, h, (x, y) => {
    const u = x % 58;
    if (y < 2 || y >= h - 2) return hex("#e0a83c");
    if (u < 3) return hex("#e8b84a");
    const wave = Math.sin((u - 3) / 55 * Math.PI * 4) * h * 0.18 + h / 2;
    const d = Math.abs(y - wave);
    return d < 1.4 ? hex("#fff0d8") : y < wave ? hex("#2f7a8a") : hex("#3a8a5a");
  });
}

function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.075, 0.07, 0.15];
  w.ground = [0.05, 0.035, 0.06];
  w.fog = { color: [60, 44, 100], density: 0.008, start: 18 };
  const pool = (n: number, a: number, b: number) => { const p = new Px(n, 400); return p.rect(0, 0, n, 400, (x, y) => { const v = Math.round(255 * (a + (b - a) * smooth(0.45, 0.6, fbm(x / 34, y / 26, 3, 14)))); return [v, v, v]; }); };
  w.floor(-3.4, 0, 3, 6.8, 42, { img: slabs(260, 1200, ramp("#8a86a0", "#7c7894", "#9894ac", "#868098"), 4), wet: pool(260, 0.22, 0.75) }, { noOutline: true });
  for (const x of [-20, 3.4]) w.floor(x, 0, 3, 16.6, 42, { img: slabs(600, 1200, ramp("#5c5874", "#66627e", "#544f6c"), 7, 26, 26), wet: pool(400, 0.12, 0.6) }, { noOutline: true });

  const petals = new Px(900, 700), rr = rng(23);
  for (let i = 0; i < 620; i++) petals.rect(rr.int(0, 899), rr.int(0, 699), 2, rr.int(2, 4), mul(rr.pick(ramp("#d86a5a", "#e8a04a", "#f0b8c8", "#b8503a")), rr.range(0.6, 1)));
  w.floor(-10, 0.006, 4, 20, 16, { img: petals }, { noOutline: true, noShadow: true });

  // columns with bronze shoes on round stones
  for (const z of [Z, Z + 3.6]) for (const x of [-5.9, -3.1, 3.1, 5.9]) {
    w.pole(x, z, 0.52, 0, 0.26, { color: hex("#9a94a4") });
    w.pole(x, z, 0.34, 0.26, TOP + 0.7, { color: RED });
    w.pole(x, z, 0.36, 0.26, 0.95, { color: hex("#3a3038") }).pole(x, z, 0.37, 0.92, 1.0, { color: hex("#d8a03c") });
    w.pole(x, z, 0.355, TOP - 0.75, TOP - 0.1, { color: hex("#2f7a5c") }).pole(x, z, 0.37, TOP - 0.8, TOP - 0.72, { color: hex("#d8a03c") });
  }
  w.box(-8.6, TOP + 0.42, Z - 0.2, 17.2, 0.5, 0.4, { front: { img: beam(660, 19) }, bottom: { color: mul(RED, 0.8) }, side: { color: RED } });
  // brackets under the eaves
  const br = new Px(700, 26).rect(0, 0, 700, 26, hex("#7a2424"));
  for (let x = 0; x < 700; x += 35) { br.rect(x + 13, 12, 9, 14, RED).rect(x + 6, 9, 23, 5, mul(RED, 1.15)).rect(x + 1, 1, 33, 5, mul(RED, 1.2)); for (const a of [2, 15, 28]) br.rect(x + a, 5, 5, 4, hex("#fff0d8")); br.rect(x + 16, 19, 3, 3, hex("#e8b84a")); }
  w.front(-9.1, TOP + 1.12, Z - 0.25, 18.2, 0.7, { img: br });
  const rafters = new Px(560, 240).rect(0, 0, 560, 240, (x, y) => (x % 14 < 7 ? mul(RED, x % 14 === 0 ? 1.2 : x % 14 === 6 ? 0.7 : 0.95) : y % 60 < 4 ? mul(RED, 0.8) : hex("#e8dcc4")));
  w.ceil(-12, TOP + 1.12, 6, 24, 10.5, { img: rafters });
  w.box(-6.2, TOP, Z + 3.4, 12.4, 0.5, 0.4, { front: { img: beam(500, 19) }, bottom: { color: RED }, side: { color: RED } });

  // the great lantern
  const L = LANTERN;
  const zl = Z - 1;
  const great = greatLantern(L.w, L.h, hex("#d8301f"));
  w.paste(great, L.x, L.y, zl, { group: "great", gain: 0.95 });
  const k = zl / F;
  const lx = (L.x - CX) * k;
  const lw = L.w * k;
  const ly = (y: number) => EYE - (y - HZ) * k;
  w.pole(0, zl + 0.9, 0.12, ly(L.y), TOP + 1, { color: hex("#2a2028") });
  w.area([lx + 0.3, ly(L.y + 16), zl - 0.08], [lw - 0.6, 0, 0], [0, -3.6, 0], hex("#ff7a40"), 1.25, "great");
  w.area([lx + 0.3, ly(L.y + 16), zl + 0.3], [0, -3.6, 0], [lw - 0.6, 0, 0], hex("#ff7a40"), 1.0, "great");
  w.area([lx + 0.8, ly(L.y + L.h) - 0.03, zl - 0.7], [lw - 1.6, 0, 0], [0, 0, 1.4], hex("#ff9a58"), 2.4, "great");
  const plaque = new Px(92, 27).rect(0, 0, 92, 27, hex("#e0a83c")).rect(2, 2, 88, 23, hex("#18222e"));
  text(plaque, "s12", "夜月門", 46, 8, hex("#ffd87a"), { align: "center", gap: 10 });
  w.paste(plaque, 354, 78, Z - 0.7);

  // walls of small lanterns, barrels under them
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -5.56 : 3.44;
    for (let r = 0; r < 5; r++) w.box(x0, EYE + ((HZ - 119 - r * 33) * Z) / F, Z + 0.05, 2.12, 0.07, 0.07, { front: { color: mul(RED, 1.1) } });
    w.front(x0, TOP, Z + 0.6, 2.12, TOP, { img: new Px(80, 260).rect(0, 0, 80, 260, (x, y) => (x % 8 < 2 || y % 16 < 2 ? hex("#8a2c28") : hex("#241420"))) });
    w.paste(barrels(3, 4, 7 + s, 27), s < 0 ? 187 : 532, 274, Z + 0.1, {}, {});
    for (let r = 0; r < 4; r++) w.area([x0 + 0.1, EYE + ((HZ - 130 - r * 33) * Z) / F, Z - 0.25], [1.9, 0, 0], [0, -0.4, 0], hex("#ffcf8a"), 0.62, `row${r}`, true);
    w.floor(x0 - 0.6, 0.35, Z - 0.5, 3.3, 1.3, { color: hex("#8a8498") });
    w.front(x0 - 0.6, 0.35, Z - 0.5, 3.3, 0.35, { color: hex("#8a8498") });
  }

  // the way to the main hall
  const big = hall(300, 170, NIGHT);
  w.paste(big, 250, 192, 44, { gain: 0.95, group: "hall" }, { noOutline: true });
  w.area([-8, 5, 43], [16, 0, 0], [0, -4, 0], hex("#ffc878"), 1.1, "hall");
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const z = 17.5 + i * 4.4;
    const h = Math.round((0.95 * F) / z);
    const x = s * 3.7;
    const [a, b] = w.project(x, 2.75, z);
    w.pole(x, z, 0.05, 0, 3, { color: hex("#4a2a2c") });
    w.paste(S.lantern(Math.round(h * 0.72), h, hex("#ffdca0"), ""), Math.round(a - h * 0.36), Math.round(b), z - 0.1, { gain: 0.6, group: "way" });
    w.bulb(x, 2.3, z - 0.3, 0.18, hex("#ffc070"), 0.5, "way");
  }
  // incense burner
  const pot = new Px(56, 52);
  pot.poly([[4, 12], [28, 2], [52, 12], [46, 14], [10, 14]], hex("#5a6a7a")).rect(12, 14, 3, 12, hex("#4a5464")).rect(41, 14, 3, 12, hex("#4a5464")).poly([[6, 26], [50, 26], [46, 40], [10, 40]], (x) => mul(hex("#6a7a86"), x < 18 ? 1.25 : x > 40 ? 0.7 : 1)).rect(4, 24, 48, 3, hex("#a8b4b8")).rect(14, 22, 28, 2, hex("#ff9a4a")).rect(12, 40, 5, 12, hex("#3a4450")).rect(39, 40, 5, 12, hex("#3a4450")).ellipse(28, 33, 4, 4, hex("#d8a03c"));
  w.paste(pot, 372, 326, 20);
  w.bulb(0, 1.15, 19.6, 0.2, hex("#ff8a3a"), 0.5);
  // stalls beside the gate
  const shop = (sx: number, z: number, name: string, c: RGB, seed: number) => { const h = Math.round((3 * F) / z); const v = Math.round((3.4 * F) / z); const foot = Math.round(HZ + (EYE * F) / z); w.paste(P.market(v, h, name, c, seed, seed % 4 === 1 ? 1 : 0), sx, foot - h, z, { gain: 0.7 }); w.area([(sx - CX) * z / F, 2, z - 0.1], [3.2, 0, 0], [0, -1, 0], hex("#ffc070"), 1.1); };
  shop(62, 17, "お守り", hex("#c8402f"), 3); shop(648, 17, "だんご", hex("#2f6a8a"), 5); shop(-34, 15.2, "おみくじ", hex("#3a7a5a"), 9); shop(750, 15.2, "お茶", hex("#8a4a8a"), 11);
  // between the stalls and the gate
  const stand = (p: Px | S.Painted, sx: number, z: number, y = 0) => { const h = p instanceof Px ? p.h : p.img.h; w.paste(p, sx, Math.round(HZ + ((EYE - y) * F) / z) - h, z, { gain: 0.9 }); };
  stand(P.emaRack(70, 76, 4), 664, 13.4); stand(P.fortunes(46, 58, 5), 104, 13.2);
  stand(stoneLantern(92, hex("#8a8698"), hex("#ffca78")), 34, 10.4); stand(stoneLantern(92, hex("#8a8698"), hex("#ffca78")), 730, 10.4);
  w.bulb(px(56, 10), 1.5, 9.9, 0.14, hex("#ffb868"), 0.6); w.bulb(px(752, 10), 1.5, 9.9, 0.14, hex("#ffb868"), 0.6);
  stand(D.flag("お守り", hex("#c8402f"), hex("#fff0d8")), 78, 14.2); stand(D.flag("甘酒", hex("#2f6a8a"), hex("#fff0d8"), 2), 742, 14.4); stand(D.menuBoard("甘酒", 7), 626, 13); stand(D.planter(44, 6, hex("#f08ab0")), 60, 12.2); stand(D.planter(44, 8, hex("#f0b0d0")), 684, 12.2);
  for (const [x, z, a, b] of [[214, 8.6, 0, 1], [232, 8.9, 1, 0], [246, 8.4, 0, 0], [560, 8.2, 1, 1], [586, 8.6, 1, 0], [604, 8.3, 0, 1], [330, 9.8, 0, 0]] as const) stand(P.pigeon(!!a, !!b), x, z);
  // slips pasted on the pillars by people who came before us
  for (const [x, y, h, s] of [[-5.9, 176, 120, 3], [-3.1, 190, 130, 5], [3.1, 186, 134, 7], [5.9, 180, 116, 9]] as const) { const [a] = w.project(x, 3, Z); w.paste(P.pilgrims(20, h, s), Math.round(a) - 10, y, Z - 0.37, { emit: 0.12 }, { noOutline: true }); }
  // votive boards on the beam and lanterns in a row under the eaves
  for (const [i, x] of [112, 160, 604, 652].entries()) w.paste(D.plate(["魚がし", "米問屋", "染物", "花火師"][i], hex("#e8d4a8"), hex("#2a1820"), { font: "s10", pad: 3 }), x, 86, Z - 0.4, { emit: 0.1 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const sx = Math.round(400 + s * (252 + i * 17)) - 6; if (sx < -10 || sx > 800) continue; w.paste(S.lantern(11, 15, hex(i % 2 ? "#f0583a" : "#ffe0a8")), sx, 118 + Math.round(Math.sin((i / 8) * Math.PI) * 5), 10.6, { gain: 0.7, group: "way" }); }
  // moonlight from the right
  w.area([30, 34, -14], [0, 0, 8], [0, -8, 0], hex("#8aa4ff"), 34, "static", true);
  return w;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("tokyo/temple", W, H);
  addBaked(art, await bake(world(), ["main"], q, { exposure: 1.3, glow: 0.9, outline: 0.5 }));
  art.add("sky", skyGradient(W, 380, ramp("#070822", "#0d0f35", "#1a184c", "#2f2466", "#51347e", "#7e4690", "#b05e98"), { curve: 1.2 }), { trim: false });
  const st = new Px(W, 240);
  const r = rng(12);
  for (let i = 0; i < 200; i++) st.set(r.int(0, W - 1), Math.floor(r() ** 1.3 * 238), mul(r.pick(ramp("#ffffff", "#ffe2f4", "#c9ccff")), r.range(0.3, 0.95)));
  art.add("stars", st).add("moon", moon(19, ramp("#e8cfa0", "#fff0c4", "#fffbe6"), { seed: 4 }), { trim: false }).add("moonGlow", glow(64, hex("#ffd9a0"), 0.5), { trim: false });
  art.add("clouds", cloudBank(960, 100, ramp("#2c2260", "#4a3080", "#7a4696", "#b466a4"), { seed: 31, cover: 0.44, sx: 160, sy: 20, lx: 1, ly: -4 }), { trim: false });
  const city = skyline(W, 130, { seed: 18, tones: { wall: hex("#3a2c68"), shade: hex("#2e245a"), light: hex("#6a4488"), pane: hex("#241c4a"), lit: ramp("#ffd27a", "#ffb457", "#ffe6b0", "#bfe4ff") }, min: 30, max: 112, wmin: 18, wmax: 40, detail: 1, glow: 0.45 });
  art.add("city", city.img, { x: 0, y: 224, trim: false }).add("city+", city.lights, { x: 0, y: 224, trim: false });
  const steel = mast(190, 34, hex("#6a78c0"), hex("#a8d8ff"));
  art.add("mast", steel.img, { x: 676, y: 150, trim: false }).add("mast+", steel.lights, { x: 676, y: 150, trim: false });
  const five = pagoda(120, 236, NIGHT);
  const lit = new Px(120, 236);
  five.emit!.each((x, y, i) => { if (five.emit!.d[i + 3]) lit.set(x, y, NIGHT.lit); });
  const warm = five.img.clone().map((c, x, y) => mul(mix(c, hex("#ff9a5a"), 0.14), 0.72 + 0.35 * smooth(60, 230, y) + (x < 40 ? 0.1 : 0)));
  art.add("pagoda", five.img.clone().map((c) => mul(mix(c, hex("#3a3478"), 0.45), 0.62)), { x: 66, y: 118, trim: false }).add("pagodaLit", warm.blit(lit, 0, 0), { x: 66, y: 118, trim: false });
  art.add("trees", N.treeline(W, 60, { seed: 6, tones: ramp("#241c48", "#2f2656", "#3a2f62"), kind: "round", min: 18, max: 46, step: 7, ground: () => 58 }), { x: 0, y: 300 });

  // one large character on the lantern: purpose, tea, dream
  const brush = (s: string) => bigText("s12", s, (x, y) => mul(hex("#1c0a10"), 1 + (hash2(x, y >> 1, 2) > 0.8 ? 0.4 : 0)), { times: 2, pad: 2, outline: hex("#ffe9c0") });
  art.add("wordFocus", brush("志"), { trim: false }).add("wordShort", brush("茶"), { trim: false }).add("wordLong", brush("夢"), { trim: false });
  addFigures(art, (x, y) => mul(hex("#1c0a10"), 1 + (hash2(x, y >> 1, 2) > 0.8 ? 0.4 : 0)), { outline: hex("#ffcf9a") });
  const mark = (jp: string, en: string) => { const p = new Px(120, 14); text(p, "s12", jp, 34, 1, hex("#1c0a10"), { align: "center", gap: 4 }); text(p, "s12", en, 82, 1, hex("#1c0a10"), { align: "center", gap: 3 }); return p; };
  art.add("phaseFocus", mark("集中", "FOCUS"), { trim: false }).add("phaseShort", mark("休憩", "BREAK"), { trim: false }).add("phaseLong", mark("休息", "REST"), { trim: false });
  const names = [..."福寿桜月花雪竹松梅鶴空海星風光夢"];
  const small = names.map((s) => S.lantern(18, 28, hex("#fff0d0"), s).img);
  art.frames("on", small).frames("off", small.map((p) => p.clone().map((c) => mul(mix(c, hex("#4a3a5c"), 0.6), 0.42))));
  art.add("lampGlow", glow(20, hex("#ffc070"), 0.55), { trim: false });
  const l = crowd(8).map((v) => ({ ...v, umbrella: undefined }));
  l.slice(0, 4).forEach((v, i) => art.frames(`walker${i}_`, Array.from({ length: 8 }, (_, f) => walker(v, f).rim(0, -1, (c) => mix(c, hex("#ffb070"), 0.4)))));
  const girl = { hair: hex("#4a3040"), shine: hex("#ffb0a0"), top: hex("#3a5aa8"), collar: hex("#f8e0e8"), skirt: hex("#2f4a94"), ribbon: hex("#ffb03c"), tail: "bob" as const, sock: hex("#f4e8f0"), shoe: hex("#8a3a34") };
  art.frames("girl", [0, 1].map((f) => pupil(girl, "dream", f, { ambient: hex("#8a7cb8"), rim: hex("#ffb070"), side: 0, k: 0.62 })));
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#e8dcd8"), hex("#ffc89a"), f).map((c) => mul(c, 0.8))));
  art.frames("puff", puffs(hex("#e4d8f0")));
  return art;
}
