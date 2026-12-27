import { sittingCat } from "../lib/actors";
import { SceneArt, addBaked, addDigits } from "../lib/atlas";
import { bake } from "../lib/bake";
import { puffs } from "../lib/bits";
import { hex, mix, mul, ramp } from "../lib/color";
import { stonework } from "../lib/daylight";
import { type Guest, type Lit, guest, keeper } from "../lib/folk";
import { text } from "../lib/font";
import { house } from "../lib/furniture";
import * as N from "../lib/nature";
import { fbm, hash2, rng } from "../lib/noise";
import { Outline } from "../lib/outline-font";
import { type Pt, Px, glow } from "../lib/px";
import { type Quality, World } from "../lib/rt";
import * as S from "../lib/street";

/** A tavern on a cold night. The time is burnt into the sign over the hall and glows like embers. */
export const W = 800;
export const H = 520;
const CX = 400;
const HZ = 256;
const EYE = 1.45;
const F = 460;
const Z = 7;
const PPM = F / Z;
const TOP = 4.3;
export const SIGN = { x: 288, y: 92, w: 224, h: 92 };
const OAK = hex("#7c4c30");
const DARK = hex("#54321f");
const HEARTH = { x0: -4.8, x1: -2.5 };

const beamTex = (w: number, h: number, seed: number, upright = false) => house(w, h, DARK, seed, { upright });

/** Plaster between crossed timbers. */
function backWall(): Px {
  const w = Math.round(11.6 * PPM);
  const h = Math.round(TOP * PPM);
  const p = S.plaster(w, h, hex("#c8a478"), 9, { stain: 1 });
  p.blit(stonework(w, 74, ramp("#6e6468", "#7a7074", "#645a60"), 4, 17), 0, h - 74);
  const post = beamTex(12, h, 3, true);
  for (let x = 0; x < w; x += 92) p.blit(post, x, 0);
  for (const y of [0, 96, h - 78]) p.blit(beamTex(w, 11, 5 + y), 0, y);
  for (let x = 0; x < w; x += 184) for (const s of [0, 1]) { const a = x + 12 + s * 92; const b = a + 80; for (let k = -5; k <= 5; k++) p.line(s ? b : a, 107 + k, s ? a : b, h - 79 + k, mul(DARK, 1 - Math.abs(k) * 0.05)); }
  return p;
}

function barrelEnd(d: number, seed: number): Px {
  const p = new Px(d, d);
  const r = d / 2;
  p.ellipse(r, r, r, r, (x, y) => mul(hex("#4a4650"), 0.8 + (y < r ? 0.5 : 0) + hash2(x, y, seed) * 0.1));
  p.ellipse(r, r, r - 3, r - 3, (x, y) => mul(hex("#a8703e"), (Math.floor(x / 7) % 2 ? 0.86 : 1.06) * (x % 7 === 0 ? 0.6 : 1) * (0.86 + fbm(x / 3, y / 18, 2, seed) * 0.28)));
  p.rect(r - 2, r + r * 0.42, 5, 5, hex("#d8a84a")).rect(r - 1, r + r * 0.42 + 5, 2, 4, hex("#a87a2c"));
  return p;
}

function board(): Px {
  const { w, h } = SIGN;
  const p = new Px(w, h);
  const wood = house(w, h, hex("#8a5836"), 12, { board: 30 });
  const r = rng(4);
  const ragged = Array.from({ length: 4 }, () => [r.int(0, 5), r.int(0, 5)]);
  p.each((x, y) => { const [a, b] = ragged[Math.floor(y / 30)] ?? [0, 0]; if (x < a || x >= w - b) return; const e = y < 2 || y >= h - 2 || x < a + 2 || x >= w - b - 2; p.set(x, y, mul(wood.get(x, y), (e ? 0.62 : 1) * (y % 30 === 0 ? 0.5 : 1))); });
  for (const x of [16, w - 28]) p.rect(x, 0, 12, h, (a, y) => mul(hex("#4a4854"), (a === x ? 1.5 : 1) * (y % 30 === 14 && (a - x === 5 || a - x === 6) ? 2 : 1)));
  return p;
}

function world(): World {
  const w = new World({ x: 0, y: EYE, f: F, cx: CX, horizon: HZ }, W, H);
  w.sky = [0.13, 0.095, 0.1];
  w.ground = [0.15, 0.09, 0.06];
  w.floor(-5.8, 0, 1.3, 11.6, Z - 1.3, { img: house(980, 480, hex("#80573a"), 7, { board: 30 }), wet: 0.08 }, { noOutline: true });
  const wall = backWall();
  // a small frosty window
  const wx = Math.round(7.35 * PPM);
  for (let y = 120; y < 196; y++) for (let x = wx; x < wx + 58; x++) if (y > 122 && y < 194 && x > wx + 2 && x < wx + 55 && (x - wx) % 14 > 1 && (y - 120) % 18 > 1) wall.erase(x, y); else wall.set(x, y, mul(DARK, 1.2));
  w.front(-5.8, TOP, Z, 11.6, TOP, { img: wall });
  for (const s of [-1, 1] as const) w.side(s * 5.8, TOP, 1.3, Z, TOP, s < 0 ? 1 : -1, { img: wall.crop(0, 0, 374, wall.h) });
  // roof beams
  w.ceil(-5.8, TOP, 1.3, 11.6, Z - 1.3, { img: house(760, 370, hex("#5a3a28"), 15, { upright: true, board: 24 }) });
  for (let k = 0; k < 4; k++) w.box(-5.8, TOP, 2.9 + k * 1.25, 11.6, 0.26, 0.26, { front: { img: beamTex(800, 20, 40 + k) }, bottom: { img: beamTex(800, 20, 50 + k) }, side: { color: DARK } });
  for (const x of [-2.35, 2.35]) { w.box(x - 0.14, TOP, 5.2, 0.28, TOP, 0.28, { front: { img: beamTex(26, 380, 60 + x * 3, true) }, side: { img: beamTex(26, 380, 65, true) } }); for (const s of [-1, 1]) w.quad([x + s * 0.1, 3.2, 5.3], [s * 0.75, 0.86, 0], [0, -0.24, 0], { color: DARK }); }

  // the hearth: stones, mantel, hood, black mouth
  const { x0, x1 } = HEARTH;
  const zh = 6.05;
  const stones = ramp("#7a6e70", "#887c7c", "#6c6066", "#94888a");
  const mouth = { a: x0 + 0.42, b: x1 - 0.42, h: 1.42 };
  w.box(x0, 1.95, zh, 0.42, 1.95, Z - zh, { front: { img: stonework(34, 150, stones, 71, 15) }, side: { img: stonework(70, 150, stones, 72, 15) } });
  w.box(x1 - 0.42, 1.95, zh, 0.42, 1.95, Z - zh, { front: { img: stonework(34, 150, stones, 73, 15) }, side: { img: stonework(70, 150, stones, 74, 15) } });
  const lintel = stonework(130, 40, stones, 75, 15);
  for (let x = 0; x < 130; x++) for (let y = Math.round(26 - 0) ; y < 40; y++) { const u = (x - 65) / 65; if (y > 26 + 14 * u * u) lintel.erase(x, y); }
  w.front(mouth.a, 1.95, zh, mouth.b - mouth.a, 0.53, { img: lintel });
  w.box(x0 - 0.14, 2.1, zh - 0.2, x1 - x0 + 0.28, 0.17, Z - zh + 0.2, { front: { img: beamTex(210, 13, 81) }, top: { color: OAK }, bottom: { color: DARK }, side: { color: DARK } });
  w.box(x0 + 0.25, TOP, zh + 0.2, x1 - x0 - 0.5, TOP - 2.1, Z - zh - 0.2, { front: { img: stonework(150, 165, stones, 77, 15) }, side: { img: stonework(60, 165, stones, 78, 15) } });
  w.front(mouth.a, mouth.h, Z - 0.03, mouth.b - mouth.a, mouth.h, { img: stonework(110, 100, ramp("#2a2024", "#33262a"), 79, 12) });
  w.floor(x0 - 0.1, 0.1, zh - 0.55, x1 - x0 + 0.2, 1.5, { color: hex("#7a6e70") }).front(x0 - 0.1, 0.1, zh - 0.55, x1 - x0 + 0.2, 0.1, { color: hex("#8a7e80") });
  for (const [y, a, l] of [[0.2, -4.2, 1.1], [0.2, -4.05, 0.9], [0.32, -4.15, 1]] as const) w.box(a, y, 6.35 + (y > 0.3 ? 0.1 : l * 0.2 - 0.1), l, 0.14, 0.14, { front: { color: hex("#4a2a1c") }, side: { color: hex("#c87a4a") }, top: { color: hex("#5a3424") } });
  // shield, crossed swords and a trophy over the mantel
  const crest = new Px(92, 84);
  crest.line(6, 78, 80, 4, hex("#b8c4d4"), 3).line(86, 78, 12, 4, hex("#b8c4d4"), 3).line(8, 64, 20, 76, hex("#d8a84a"), 3).line(84, 64, 72, 76, hex("#d8a84a"), 3);
  crest.poly([[24, 14], [46, 8], [68, 14], [67, 44], [46, 68], [25, 44]], hex("#d8a84a")).poly([[28, 18], [46, 13], [46, 62], [29, 42]], hex("#8a2a34")).poly([[64, 18], [46, 13], [46, 62], [63, 42]], hex("#2f4a7a")).ellipse(46, 34, 8, 8, hex("#f0d890")).ellipse(49, 32, 6.4, 6.4, hex("#4a3a50"));
  w.paste(crest, Math.round(CX + ((x0 + x1) / 2) * (F / 6.2)) - 46, 118, 6.2, {}, { noOutline: true });
  w.area([mouth.a + 0.2, 0.85, zh + 0.32], [mouth.b - mouth.a - 0.4, 0, 0], [0, -0.6, 0.1], hex("#ff8a3a"), 5.5, "fire", true);

  // bar on the right with the barrels behind it
  const zb = 5.0;
  const bar = { layer: "bar" } as const;
  w.box(2.75, 1.08, zb, 3.2, 0.08, 0.62, { front: { color: mul(OAK, 1.3) }, top: { img: house(300, 60, hex("#9a6440"), 91) }, side: { color: OAK } }, bar);
  w.box(2.85, 1.0, zb + 0.08, 3.1, 1, 0.5, { front: { img: house(290, 92, OAK, 92, { upright: true, board: 18 }) }, side: { img: house(50, 92, OAK, 93, { upright: true, board: 18 }) } }, bar);
  for (const [x, y, d] of [[3.05, 2.98, 74], [4.2, 2.98, 74], [3.6, 3.82, 60], [4.72, 3.82, 60]] as const) { const px = Math.round(CX + (x * F) / 6.4); const py = Math.round(HZ - ((y - EYE) * F) / 6.4); w.paste(barrelEnd(d, px), px, py, 6.4); }
  w.box(2.9, 1.95, 6.25, 2.9, 0.1, 0.75, { front: { color: OAK }, bottom: { color: DARK }, side: { color: DARK }, top: { color: OAK } });
  const shelf = new Px(200, 34);
  const r = rng(31);
  for (let x = 4; x < 190; ) { const k = r.int(0, 2); const c = r.pick(ramp("#3f7a5a", "#8a3a34", "#b8924a", "#3a5a8a")); if (k === 0) { shelf.round(x, 12, 10, 21, 3, (a) => mul(c, a < x + 3 ? 1.4 : 0.9)).rect(x + 3, 4, 4, 9, c).rect(x + 3, 2, 4, 3, hex("#c89a5a")); x += 14; } else { shelf.rect(x, 18, 12, 15, (a) => mul(hex("#b07a44"), a % 4 ? 1 : 0.7)).rect(x - 1, 18, 14, 2, hex("#5a5460")).rect(x - 1, 28, 14, 2, hex("#5a5460")).rect(x + 12, 21, 4, 8, hex("#8a5a34")).rect(x + 12, 23, 2, 4, mul(OAK, 0.4)); x += 20; } }
  w.paste(shelf, Math.round(CX + (2.95 * F) / 6.5), Math.round(HZ - ((1.95 - EYE) * F) / 6.5) - 33, 6.5, {}, { noOutline: true });
  w.bulb(3.4, 1.62, zb + 0.2, 0.1, hex("#ffb45a"), 1.5, "candle");

  // two long tables; the near one is a layer in front of the people
  const table = (x: number, z: number, len: number, seed: number, layer: string) => {
    const o = { layer };
    w.box(x, 0.8, z, len, 0.07, 0.8, { front: { color: mul(hex("#a06a42"), 1.15) }, top: { img: house(Math.round(len * 90), 80, hex("#a06a42"), seed, { board: 20 }) }, side: { color: OAK } }, o);
    for (const a of [x + 0.25, x + len - 0.4]) w.box(a, 0.74, z + 0.12, 0.13, 0.74, 0.5, { front: { color: OAK }, side: { color: DARK } }, o);
    w.box(x + 0.2, 0.3, z + 0.3, len - 0.4, 0.09, 0.07, { front: { color: OAK }, top: { color: OAK }, side: { color: DARK } }, o);
  };
  table(-1.35, 3.7, 2.7, 101, "table");
  const on = (img: Px, x: number, z: number) => { const [a, b] = w.project(x, 0.82, z); w.paste(img, Math.round(a) - (img.w >> 1), Math.round(b) - img.h, z, {}, { layer: "table", noOutline: true }); };
  const plate = new Px(48, 20).ellipse(24, 16, 23, 4, hex("#8a8490")).ellipse(24, 11, 15, 8, (x, y) => mul(hex("#b8683a"), y < 8 ? 1.35 : 0.9)).ellipse(18, 8, 4, 2, hex("#f0b070")).rect(36, 6, 9, 3, hex("#f4e8d0")).ellipse(45, 6, 2.4, 2.4, hex("#f4e8d0"));
  const loaf = new Px(36, 15).ellipse(18, 9, 17, 6.6, (x, y) => mul(hex("#d89a50"), (y < 6 ? 1.2 : 0.85) * (x % 8 < 2 && y < 9 ? 1.25 : 1)));
  const cheese = new Px(26, 16).poly([[0, 15], [0, 8], [22, 2], [25, 15]], hex("#ffd05a")).poly([[0, 8], [22, 2], [25, 6], [4, 9]], hex("#ffe48a")).ellipse(9, 12, 2, 1.6, hex("#d8a030")).ellipse(18, 10, 2.2, 1.8, hex("#d8a030"));
  on(plate, 0, 3.95); on(loaf, -0.62, 3.95); on(cheese, 0.62, 3.9);
  for (const s of [-1, 1]) w.box(s < 0 ? -2.1 : 1.35, 0.46, 3.75, 0.75, 0.07, 0.42, { front: { color: OAK }, top: { color: hex("#8a5a3a") }, side: { color: DARK } }).box(s < 0 ? -2.0 : 1.5, 0.4, 3.85, 0.1, 0.4, 0.25, { front: { color: DARK }, side: { color: DARK } }).box(s < 0 ? -1.55 : 1.92, 0.4, 3.85, 0.1, 0.4, 0.25, { front: { color: DARK }, side: { color: DARK } });

  // the sign on its chains, and two iron lanterns
  const zs = 4.4;
  w.paste(board(), SIGN.x, SIGN.y, zs);
  const k = zs / F;
  w.area([(SIGN.x + 20 - CX) * k, EYE - (SIGN.y + 14 - HZ) * k, zs - 0.08], [(SIGN.w - 40) * k, 0, 0], [0, -60 * k, 0], hex("#ff7a2c"), 0.75, "sign", true);
  const chain = (h: number) => { const p = new Px(5, h); for (let y = 0; y < h; y += 5) p.frame(y % 10 ? 1 : 0, y, y % 10 ? 3 : 5, 5, hex("#6a6874")); return p; };
  for (const x of [SIGN.x + 20, SIGN.x + SIGN.w - 25]) w.paste(chain(60), x, SIGN.y - 59, zs, {}, { noOutline: true });
  for (const x of [-2.0, 2.0]) {
    const [a, b] = w.project(x, 2.95, 4.2);
    const l = new Px(26, 36).poly([[4, 9], [13, 1], [22, 9]], hex("#3a3640")).rect(4, 9, 18, 22, (q, y) => (q === 4 || q === 21 || q === 13 ? hex("#3a3640") : mix(hex("#ffb84a"), hex("#fff2c0"), Math.max(0, 1 - Math.hypot(q - 13, y - 21) / 10)))).rect(3, 31, 20, 4, hex("#3a3640"));
    const e = new Px(26, 36).rect(5, 10, 16, 21, (q) => (q === 13 ? null : [255, 255, 255]));
    w.paste({ img: l, emit: e }, Math.round(a) - 13, Math.round(b), 4.2, { group: "candle", gain: 1.1 });
    w.paste(chain(50), Math.round(a) - 2, Math.round(b) - 49, 4.2, {}, { noOutline: true });
    w.bulb(x, 2.75, 4.1, 0.12, hex("#ffb050"), 1.9, "candle");
  }
  w.area([1.55, 2.4, Z - 0.05], [0.9, 0, 0], [0, -1.1, 0], hex("#7a9aff"), 0.7);
  return w;
}

export async function compose(q: Quality): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/tavern", W, H);
  addBaked(art, await bake(world(), ["main", "bar", "table"], q, { exposure: 1.42, outline: 0.5, glow: 0.7 }));
  const night = new Px(80, 90).rect(0, 0, 80, 90, (x, y) => mul(ramp("#141c44", "#1e2a5a", "#2c3c74", "#445a90")[Math.min(3, Math.floor(y / 24))], 1));
  night.poly([[0, 90], [0, 66], [20, 52], [44, 68], [80, 56], [80, 90]] as Pt[], hex("#c8d8f0"));
  art.add("night", night, { x: 474, y: 180, trim: false });

  const L = (side: -1 | 1, k = 0.94): Lit => ({ ambient: hex("#b8948c"), fire: hex("#ffa050"), cool: hex("#8a86c0"), side, k });
  const people: Record<string, [Guest, -1 | 1]> = {
    // painted looking right; those on the right-hand bench are mirrored in the scene
    knight: [{ kind: "knight", top: hex("#a4b0c4"), hair: hex("#6a3f2a"), cloak: hex("#8a2430") }, -1],
    dwarf: [{ kind: "dwarf", top: hex("#3f6a4a"), hair: hex("#c8642c") }, 1],
    elf: [{ kind: "elf", top: hex("#3a6a8a"), hair: hex("#f0dca0"), cloak: hex("#2c4a5a") }, 1],
    hood: [{ kind: "hood", top: hex("#4a5a3c"), hair: hex("#2a2024"), cloak: hex("#3f4e34") }, -1],
    bard: [{ kind: "bard", top: hex("#7a3a8a"), hair: hex("#4a2c20"), cloak: hex("#d8a03c") }, -1],
  };
  for (const [n, [g, s]] of Object.entries(people)) art.frames(n, [0, 1, 2, 3].map((f) => guest(g, f, L(s, n === "knight" || n === "dwarf" ? 0.96 : 0.84))));
  art.frames("keeper", [0, 1, 2, 3].map((f) => keeper(f, L(-1))));
  art.frames("fire", N.flames(92, 74, 12, ramp("#8a1c14", "#c93a16", "#f0641c", "#ff9a2c", "#ffc850", "#ffeda6", "#fffbe6")));
  art.add("fireGlow", glow(120, hex("#ff8a3a"), 0.5), { trim: false }).add("warm", glow(34, hex("#ffa850"), 0.75), { trim: false });
  art.frames("cat", Array.from({ length: 8 }, (_, f) => sittingCat(hex("#2c2630"), hex("#ff9a50"), f)));
  art.frames("puff", puffs(hex("#d8c8c8")));
  const mug = new Px(16, 18).rect(1, 3, 11, 14, (x) => mul(hex("#b07a44"), x % 4 ? 1 : 0.7)).rect(0, 5, 13, 2, hex("#5a5460")).rect(0, 13, 13, 2, hex("#5a5460")).rect(12, 6, 4, 8, hex("#8a5a34")).rect(12, 8, 2, 4, hex("#3a2018")).ellipse(6.5, 3, 6, 3, hex("#fff4dc"));
  art.add("mug", mug, { trim: false });
  const note = new Px(9, 12).rect(3, 0, 1, 9, [255, 255, 255]).rect(3, 0, 5, 2, [255, 255, 255]).rect(7, 1, 1, 6, [255, 255, 255]).ellipse(2, 9.6, 2, 1.8, [255, 255, 255]).ellipse(6.4, 7.6, 2, 1.8, [255, 255, 255]);
  art.add("note", note, { trim: false });

  // numerals burnt into the wood: charred edge, glowing heart
  const font = new Outline(new URL("../fonts/UnifrakturCook-Bold.ttf", import.meta.url));
  const flat = font.digits(48, [255, 255, 255], { pad: 3, width: 32 });
  const solid = (p: Px, x: number, y: number) => p.alpha(x, y) > 0;
  addDigits(art, flat.map((p) => new Px(p.w, p.h).blit(p, 0, 0, { map: (_, x, y) => { const e = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !solid(p, x + a, y + b)); const n = fbm(x / 4, y / 4, 2, 8); return e ? hex("#f2641c") : n > 0.6 ? hex("#ffb040") : n > 0.42 ? hex("#ffd878") : hex("#fff2b8"); } }).outline(hex("#2a120c"), true)));
  addDigits(art, flat.map((p) => { const g = new Px(p.w, p.h); g.each((x, y) => { let v = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (solid(p, x + a, y + b)) v += 1 / (1 + a * a + b * b); if (v > 0.2) g.set(x, y, mul(hex("#ff6a1c"), Math.min(0.42, v * 0.05))); }); return g; }), "g");
  const mark = (s: string) => { const p = new Px(100, 14); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [1, 1], [0, 2]] as const) text(p, "s12", s, 50 + a, 1 + b, hex("#2a120c"), { align: "center", gap: 6 }); text(p, "s12", s, 50, 1, hex("#ffc060"), { align: "center", gap: 6 }); return p; };
  art.add("phaseFocus", mark("FOCUS"), { trim: false }).add("phaseShort", mark("BREAK"), { trim: false }).add("phaseLong", mark("REST"), { trim: false });
  return art;
}
