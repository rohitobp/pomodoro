import { readFileSync } from "node:fs";
import { Px, type Fill } from "./px";

/**
 * Bitmap fonts for signs. The glyphs are extracted once from open-licensed (OFL) pixel fonts by
 * art/fonts/extract.mjs, so the art build does not need the original font files.
 */
type Glyph = { adv: number; x: number; y: number; w: number; h: number; bits: Uint8Array };
type FontFile = { size: number; ascent: number; glyphs: Record<string, [number, number, number, number, number, string]> };

export type FontName = "s8" | "s10" | "s12";
const cache = new Map<FontName, { size: number; ascent: number; map: Map<string, Glyph> }>();

function load(name: FontName) {
  let f = cache.get(name);
  if (f) return f;
  const raw = JSON.parse(readFileSync(new URL(`../fonts/${name}.json`, import.meta.url), "utf8")) as FontFile;
  const map = new Map<string, Glyph>();
  for (const [ch, [adv, x, y, w, h, b64]] of Object.entries(raw.glyphs)) {
    const packed = Buffer.from(b64, "base64");
    const bits = new Uint8Array(w * h);
    for (let i = 0; i < bits.length; i++) bits[i] = (packed[i >> 3] >> (i & 7)) & 1;
    map.set(ch, { adv, x, y, w, h, bits });
  }
  f = { size: raw.size, ascent: raw.ascent, map };
  cache.set(name, f);
  return f;
}

export function textWidth(name: FontName, s: string, gap = 0, scale = 1) {
  const f = load(name);
  let w = 0;
  for (const ch of s) w += ((f.map.get(ch)?.adv ?? f.size / 2) + gap) * scale;
  return w - gap * scale;
}

export const fontSize = (name: FontName) => load(name).size;

type TextOpts = { scale?: number; gap?: number; align?: "left" | "center" | "right"; vertical?: boolean; bold?: boolean };

/** Draw text with its top-left at (x, y). `vertical` stacks the characters like Japanese signs. */
export function text(px: Px, name: FontName, s: string, x: number, y: number, f: Fill, o: TextOpts = {}) {
  const font = load(name);
  const k = o.scale ?? 1;
  const gap = o.gap ?? 0;
  const drawGlyph = (g: Glyph, gx: number, gy: number) => {
    for (let j = 0; j < g.h; j++)
      for (let i = 0; i < g.w; i++)
        if (g.bits[j * g.w + i]) px.rect(gx + (g.x + i) * k, gy + (g.y + j) * k, o.bold ? k + 1 : k, k, f);
  };
  if (o.vertical) {
    let cy = y;
    for (const ch of s) {
      const g = font.map.get(ch);
      if (g) drawGlyph(g, Math.round(x + ((font.size - g.adv) / 2) * k), cy);
      cy += (font.size + gap) * k;
    }
    return px;
  }
  let cx = x;
  if (o.align === "center") cx = Math.round(x - textWidth(name, s, gap, k) / 2);
  else if (o.align === "right") cx = Math.round(x - textWidth(name, s, gap, k));
  for (const ch of s) {
    const g = font.map.get(ch);
    if (g) drawGlyph(g, cx, y);
    cx += ((g?.adv ?? font.size / 2) + gap) * k;
  }
  return px;
}
