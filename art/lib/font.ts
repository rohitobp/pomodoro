import { readFileSync } from "node:fs";
import type { RGB } from "./color";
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

/** Letters made larger with rounded corners (each step of Scale2x doubles them), for signs that are read from afar. */
export function bigText(name: FontName, s: string, fill: Fill, o: { times?: 1 | 2; gap?: number; pad?: number; outline?: RGB } = {}): Px {
  const times = o.times ?? 1;
  const pad = o.pad ?? 1;
  let m = new Px(textWidth(name, s, o.gap ?? 0) + 4, fontSize(name) + 4);
  text(m, name, s, 2, 2, [255, 255, 255], { gap: o.gap });
  for (let n = 0; n < times; n++) {
    const from = m;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < from.w && y < from.h && from.alpha(x, y) > 0;
    m = new Px(from.w * 2, from.h * 2);
    for (let y = 0; y < from.h; y++) for (let x = 0; x < from.w; x++) {
      const [a, b, c, d, p] = [on(x, y - 1), on(x + 1, y), on(x - 1, y), on(x, y + 1), on(x, y)];
      [c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p, d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p].forEach((v, i) => { if (v) m.set(x * 2 + (i & 1), y * 2 + (i >> 1), [255, 255, 255]); });
    }
  }
  let [x0, y0, x1, y1] = [m.w, m.h, 0, 0];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.alpha(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const p = new Px(x1 - x0 + 1 + pad * 2, y1 - y0 + 1 + pad * 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m.alpha(x, y)) p.put(x - x0 + pad, y - y0 + pad, fill);
  return o.outline ? p.outline(o.outline) : p;
}
