/**
 * Draws the frames of panels, buttons and fields for each world, as nine-slice images.
 * `npm run frames` writes src/ui/frames.css; `-- --preview` also saves an enlarged sheet.
 * It also takes out of the pixel font the few letters that the station sign of Tokyo needs.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { type RGB, hex, mix } from "./lib/color";
import { Px } from "./lib/px";
import { preview } from "./lib/save";

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];
type Slice = { img: Px; cut: number };

/** Rectangle whose corners step inwards: `steps` lists how many pixels each row leaves out. */
function plate(size: number, inset: number, steps: readonly number[], paint: (x: number, y: number) => RGB | null, p = new Px(size, size)) {
  const e = size - 1 - inset;
  for (let y = inset; y <= e; y++)
    for (let x = inset; x <= e; x++) {
      const dy = Math.min(y - inset, e - y);
      const dx = Math.min(x - inset, e - x);
      if (dx < (steps[dy] ?? 0)) continue;
      const c = paint(x, y);
      if (c) p.set(x, y, c);
    }
  return p;
}
const flat = (c: RGB) => () => c;
/** Light from above: top and left edges bright, bottom and right dark. */
const bevel = (size: number, inset: number, top: RGB, left: RGB, right: RGB, bottom: RGB) => (x: number, y: number): RGB => {
  const e = size - 1 - inset;
  const d = [y - inset, x - inset, e - x, e - y];
  return [top, left, right, bottom][d.indexOf(Math.min(...d))];
};

// ── Tokyo: a station sign in its metal frame ──
const T = { line: hex("#05070a"), fill: hex("#12161d"), lift: hex("#1f2631"), well: hex("#090c11") };
const tokyo = {
  panel(): Slice {
    const n = 24;
    const p = plate(n, 0, [2, 1], flat(T.line));
    plate(n, 1, [1], bevel(n, 1, hex("#93a0ae"), hex("#6f7c8b"), hex("#4a545f"), hex("#343c46")), p);
    plate(n, 2, [], bevel(n, 2, hex("#5c6876"), hex("#4d5865"), hex("#39424c"), hex("#272e36")), p);
    plate(n, 3, [], flat(T.line), p);
    plate(n, 4, [], (_, y) => (y === 4 ? T.lift : T.fill), p);
    return { img: p, cut: 7 };
  },
  button: (c: RGB, down: boolean): Slice => {
    const n = 16;
    const p = plate(n, 0, [2, 1], flat(T.line));
    plate(n, 1, [1], (_, y) => (down ? (y === 1 ? mix(c, BLACK, 0.4) : mix(c, BLACK, 0.16)) : y === 1 ? mix(c, WHITE, 0.38) : y >= n - 3 ? mix(c, BLACK, 0.3) : c), p);
    return { img: p, cut: 5 };
  },
  chip: (on: boolean): Slice => {
    const n = 16;
    const p = plate(n, 0, [2, 1], flat(T.line));
    plate(n, 1, [1], (_, y) => (y === 1 ? hex(on ? "#55616f" : "#3b4552") : y >= n - 2 ? hex("#0c0f14") : hex(on ? "#2c3541" : "#1b212a")), p);
    return { img: p, cut: 5 };
  },
  well(): Slice {
    const n = 16;
    const p = plate(n, 0, [1], (_, y) => (y === n - 1 ? hex("#39434f") : hex("#2a323c")));
    plate(n, 1, [], (_, y) => (y === 1 ? hex("#040507") : T.well), p);
    return { img: p, cut: 4 };
  },
};

// ── Dark Fantasy: black iron with a line of gold and cut corners ──
const F = { line: hex("#060403"), fill: hex("#15110e"), gold: hex("#b8893e"), bright: hex("#ecc673"), dim: hex("#5a4120"), deep: hex("#7c5726") };
const fantasy = {
  panel(): Slice {
    const n = 48;
    const p = plate(n, 0, [6, 6, 6, 5, 4, 3], flat(F.line));
    plate(n, 1, [6, 6, 5, 4, 3, 2], bevel(n, 1, hex("#4a4038"), hex("#3a322c"), hex("#2a2420"), hex("#1f1a17")), p);
    plate(n, 2, [6, 5, 4, 3, 2, 1], flat(F.line), p);
    plate(n, 3, [5, 4, 3, 2, 1], bevel(n, 3, F.bright, F.gold, F.deep, F.deep), p);
    plate(n, 4, [4, 3, 2, 1], flat(F.fill), p);
    plate(n, 6, [4, 3, 2, 1], flat(F.dim), p);
    plate(n, 7, [3, 2, 1], flat(F.fill), p);
    // a small gold stud in each corner
    for (const [cx, cy] of [[8, 8], [n - 9, 8], [8, n - 9], [n - 9, n - 9]]) {
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) <= 2) p.set(cx + x, cy + y, Math.abs(x) + Math.abs(y) === 2 ? F.deep : x + y < 0 ? F.bright : F.gold);
      p.set(cx, cy, hex("#fff0c4"));
    }
    return { img: p, cut: 14 };
  },
  button: (c: RGB, down: boolean): Slice => {
    const n = 20;
    const p = plate(n, 0, [3, 2, 1], flat(F.line));
    plate(n, 1, [3, 2, 1], bevel(n, 1, F.bright, F.gold, F.deep, F.deep), p);
    plate(n, 2, [2, 1], flat(F.line), p);
    plate(n, 3, [1], (_, y) => (down ? mix(c, BLACK, y === 3 ? 0.4 : 0.2) : y === 3 ? mix(c, WHITE, 0.45) : y >= n - 6 ? mix(c, BLACK, 0.18) : c), p);
    return { img: p, cut: 7 };
  },
  chip: (on: boolean): Slice => {
    const n = 16;
    const p = plate(n, 0, [2, 1], flat(F.line));
    plate(n, 1, [2, 1], flat(on ? F.gold : F.dim), p);
    plate(n, 2, [1], (_, y) => (y === 2 ? hex(on ? "#4b3a26" : "#2d251e") : hex(on ? "#352818" : "#1e1813")), p);
    return { img: p, cut: 5 };
  },
  well(): Slice {
    const n = 16;
    const p = plate(n, 0, [1], flat(hex("#4a3820")));
    plate(n, 1, [], (_, y) => (y === 1 ? hex("#040302") : hex("#0c0907")), p);
    return { img: p, cut: 4 };
  },
};

// ── Anime: the dialogue box of a visual novel ──
const A = { line: hex("#1d2a52"), fill: WHITE, soft: hex("#d5e2f7") };
const anime = {
  panel(): Slice {
    const n = 24;
    const p = plate(n, 0, [5, 3, 2, 1, 1], flat(A.line));
    plate(n, 1, [4, 2, 1, 1], (_, y) => (y >= n - 3 ? A.soft : A.fill), p);
    return { img: p, cut: 7 };
  },
  button: (c: RGB, down: boolean): Slice => {
    const n = 18;
    const p = new Px(n, n);
    const top = down ? 1 : 0;
    // hard shadow underneath; pressing the button closes it
    plate(n, 0, [4, 2, 1, 1], (_, y) => (y >= 1 ? A.line : null), p);
    const face = new Px(n, n - 1);
    for (let y = 0; y < n - 1; y++)
      for (let x = 0; x < n; x++) {
        const dy = Math.min(y, n - 2 - y);
        const dx = Math.min(x, n - 1 - x);
        const s = [4, 2, 1, 1][dy] ?? 0;
        if (dx < s) continue;
        const edge = dx === s || dy === 0 || dx < ([4, 2, 1, 1][dy - 1] ?? 0) + (dy < 5 ? 0 : 1);
        face.set(x, y, edge || dx === 0 ? A.line : down ? mix(c, BLACK, 0.08) : y === 1 ? mix(c, WHITE, 0.55) : y >= n - 4 ? mix(c, BLACK, 0.12) : c);
      }
    if (down) for (let x = 0; x < n; x++) p.erase(x, 0);
    p.blit(face, 0, top);
    return { img: p, cut: 6 };
  },
  chip: (on: boolean): Slice => {
    const n = 16;
    const p = plate(n, 0, [3, 1, 1], flat(A.line));
    plate(n, 1, [2, 1], (_, y) => (y >= n - 2 ? hex(on ? "#ffc9b8" : "#d5e2f7") : on ? hex("#ffe6de") : WHITE), p);
    return { img: p, cut: 5 };
  },
  well(): Slice {
    const n = 16;
    const p = plate(n, 0, [2, 1], flat(hex("#7d8db8")));
    plate(n, 1, [1], (_, y) => (y === 1 ? hex("#d3def2") : hex("#edf3fc")), p);
    return { img: p, cut: 5 };
  },
};

/** Button colour per phase. The same three colours are in the in-scene clocks. */
const PHASES = {
  tokyo: { focus: "#d13a28", short: "#0b7d69", long: "#2c6fd2" },
  "dark-fantasy": { focus: "#e2963a", short: "#7fb4cc", long: "#c9c2ae" },
  anime: { focus: "#ff8a75", short: "#7cc3f5", long: "#7fd6b4" },
} as const;

const SCALE = 2;
async function url({ img, cut }: Slice) {
  const png = await sharp(Buffer.from(img.d.buffer), { raw: { width: img.w, height: img.h, channels: 4 } }).resize(img.w * SCALE, img.h * SCALE, { kernel: "nearest" }).png({ palette: true, colours: 24, compressionLevel: 9, effort: 10 }).toBuffer();
  const px = cut * SCALE;
  return `url("data:image/png;base64,${png.toString("base64")}") ${px} fill / ${px}px stretch`;
}

const sheets = { tokyo, "dark-fantasy": fantasy, anime };
let css = "/* Generated by art/ui.ts. Do not edit. */\n";
const tiles: Px[] = [];
for (const [world, s] of Object.entries(sheets) as [keyof typeof sheets, typeof tokyo][]) {
  const vars: Record<string, Slice> = { panel: s.panel(), chip: s.chip(false), "chip-on": s.chip(true), well: s.well() };
  for (const [phase, c] of Object.entries(PHASES[world])) {
    vars[`button-${phase}`] = s.button(hex(c), false);
    vars[`button-${phase}-down`] = s.button(hex(c), true);
  }
  css += `[data-world="${world}"] {\n`;
  for (const [k, v] of Object.entries(vars)) {
    css += `  --f-${k}: ${await url(v)};\n`;
    tiles.push(v.img);
  }
  css += "}\n";
}
await writeFile(fileURLToPath(new URL("../src/ui/frames.css", import.meta.url)), css);
console.log(`src/ui/frames.css ${(css.length / 1024).toFixed(1)} KB`);

const LETTERS = [...Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)), ..."áéíóúüñÁÉÍÓÚÜÑ¡¿’集中長い休憩"];
const font = JSON.parse(await readFile(fileURLToPath(new URL("./fonts/s12.json", import.meta.url)), "utf8")) as { glyphs: Record<string, unknown> };
const led = Object.fromEntries(LETTERS.map((c) => {
  if (!font.glyphs[c]) throw new Error(`the pixel font has no ${c}`);
  return [c, font.glyphs[c]];
}));
await writeFile(fileURLToPath(new URL("../src/world/led-font.json", import.meta.url)), JSON.stringify(led));
console.log(`src/world/led-font.json ${LETTERS.length} letters`);

if (process.argv.includes("--preview")) {
  const sheet = new Px(10 * 52, 3 * 52).rect(0, 0, 520, 156, hex("#6a7f8f"));
  tiles.forEach((t, i) => sheet.blit(t, (i % 10) * 52 + 2, Math.floor(i / 10) * 52 + 2));
  await preview(sheet, process.argv[process.argv.indexOf("--preview") + 1], 3);
}
