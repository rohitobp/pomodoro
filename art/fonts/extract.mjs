// Turns pixel TTF fonts into small JSON bitmap fonts for the art build.
// Usage: node art/fonts/extract.mjs <name> <size> <font.ttf>
// The results (s8, s10, s12 .json) are committed; the original fonts are not needed again.
import { readFileSync, writeFileSync } from "node:fs";
import opentype from "opentype.js";

const [name, sizeArg, file] = process.argv.slice(2);
const size = Number(sizeArg);
const buf = readFileSync(file);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

// ASCII, Latin-1, kana, Japanese punctuation, full-width forms and the 2,965 JIS level 1 kanji.
const chars = new Set();
const range = (a, b) => { for (let c = a; c <= b; c++) chars.add(String.fromCodePoint(c)); };
range(0x21, 0x7e); range(0xa1, 0xff); range(0x3001, 0x303f); range(0x3041, 0x30ff); range(0xff01, 0xff5e);
// A few less common kanji that signs use.
for (const c of "拉饂飩囍龍鰻鮨寳籠蕎麥髙彌廣櫻瀧澤戀鐵") chars.add(c);
for (const c of "★☆♪♨〒→←↑↓●○◆◇■□▲△▼▽※…—‘’“”") chars.add(c);
const euc = new TextDecoder("euc-jp");
for (let hi = 0xb0; hi <= 0xcf; hi++) for (let lo = 0xa1; lo <= 0xfe; lo++) {
  const c = euc.decode(new Uint8Array([hi, lo]));
  if (c.length === 1 && c !== "\ufffd") chars.add(c);
}

const flatten = (cmds) => {
  const rings = []; let ring = []; let x = 0, y = 0;
  for (const c of cmds) {
    if (c.type === "M") { if (ring.length) rings.push(ring); ring = [[c.x, c.y]]; }
    else if (c.type === "L") ring.push([c.x, c.y]);
    else if (c.type === "Q") for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t; ring.push([u * u * x + 2 * u * t * c.x1 + t * t * c.x, u * u * y + 2 * u * t * c.y1 + t * t * c.y]); }
    else if (c.type === "C") for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; ring.push([u ** 3 * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, u ** 3 * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y]); }
    else if (c.type === "Z") { rings.push(ring); ring = []; }
    if (c.type !== "Z") { x = c.x; y = c.y; }
  }
  if (ring.length) rings.push(ring);
  return rings;
};
// non-zero winding test at a pixel centre
const covered = (rings, px, py) => {
  let w = 0;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], [bx, by] = r[i];
    const side = (bx - ax) * (py - ay) - (px - ax) * (by - ay);
    if (ay <= py) { if (by > py && side > 0) w++; } else if (by <= py && side < 0) w--;
  }
  return w !== 0;
};

const ascent = Math.round((font.ascender / font.unitsPerEm) * size);
const glyphs = {};
for (const ch of chars) {
  const g = font.charToGlyph(ch);
  if (!g || g.index === 0) continue;
  const rings = flatten(g.getPath(0, ascent, size).commands);
  const adv = Math.round((g.advanceWidth / font.unitsPerEm) * size);
  if (!rings.length) { glyphs[ch] = [adv, 0, 0, 0, 0, ""]; continue; }
  const all = rings.flat();
  const x0 = Math.floor(Math.min(...all.map((p) => p[0])) + 0.01), x1 = Math.ceil(Math.max(...all.map((p) => p[0])) - 0.01);
  const y0 = Math.floor(Math.min(...all.map((p) => p[1])) + 0.01), y1 = Math.ceil(Math.max(...all.map((p) => p[1])) - 0.01);
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  const bits = new Uint8Array(Math.ceil((w * h) / 8));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (covered(rings, x0 + x + 0.5, y0 + y + 0.5)) bits[(y * w + x) >> 3] |= 1 << ((y * w + x) & 7);
  glyphs[ch] = [adv, x0, y0, w, h, Buffer.from(bits).toString("base64")];
}
writeFileSync(new URL(`./${name}.json`, import.meta.url), JSON.stringify({ size, ascent, glyphs }));
console.log(name, Object.keys(glyphs).length, "glyphs");
