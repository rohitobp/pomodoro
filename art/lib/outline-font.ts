import { readFileSync } from "node:fs";
import opentype, { type Font, type RenderOptions } from "opentype.js";
import type { RGB } from "./color";
import { type Fill, type Pt, Px } from "./px";

/**
 * Turns letters of an outline font into hard-edged pixels at one exact size.
 * Only used while painting: the site ships the resulting picture, not the font.
 */
export class Outline {
  private font: Font;
  constructor(file: string | URL, private axes?: Record<string, number>) {
    const b = readFileSync(file);
    this.font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  }

  /** Contours of a string with its baseline at y = 0. */
  private contours(s: string, size: number): { pts: Pt[][]; w: number } {
    const o = this.axes ? ({ variation: this.axes } as RenderOptions) : undefined;
    const path = this.font.getPath(s, 0, 0, size, o);
    const out: Pt[][] = [];
    let cur: Pt[] = [];
    let last: Pt = [0, 0];
    for (const c of path.commands) {
      if (c.type === "M") {
        if (cur.length > 2) out.push(cur);
        cur = [(last = [c.x, c.y])];
      } else if (c.type === "L") cur.push((last = [c.x, c.y]));
      else if (c.type === "Q" || c.type === "C") {
        const [x0, y0] = last;
        for (let i = 1; i <= 8; i++) {
          const t = i / 8;
          const u = 1 - t;
          cur.push(c.type === "Q" ? [u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, u * u * y0 + 2 * u * t * c.y1 + t * t * c.y] : [u ** 3 * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, u ** 3 * y0 + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y]);
        }
        last = [c.x, c.y];
      }
    }
    if (cur.length > 2) out.push(cur);
    return { pts: out, w: this.font.getAdvanceWidth(s, size, o) };
  }

  /** Draw text; `cut` is the share of a pixel that must be covered for it to be painted. */
  draw(s: string, size: number, fill: Fill, o: { cut?: number; pad?: number; top?: number; bottom?: number } = {}): Px {
    const { pts, w } = this.contours(s, size);
    const pad = o.pad ?? 1;
    const ys = pts.flat().map((p) => p[1]);
    const xs = pts.flat().map((p) => p[0]);
    const top = Math.floor(o.top ?? Math.min(...ys, 0));
    const bottom = Math.ceil(o.bottom ?? Math.max(...ys, 0));
    const left = Math.floor(Math.min(...xs, 0));
    const W = Math.ceil(Math.max(...xs, w)) - left;
    const p = new Px(W + pad * 2, bottom - top + pad * 2);
    const N = 5;
    for (let y = 0; y < bottom - top; y++) {
      const hits = new Float32Array(W);
      for (let k = 0; k < N; k++) {
        const sy = top + y + (k + 0.5) / N;
        // non-zero winding along this scan line
        const cross: [number, number][] = [];
        for (const c of pts)
          for (let i = 0; i < c.length; i++) {
            const a = c[i];
            const b = c[(i + 1) % c.length];
            if (a[1] <= sy !== b[1] <= sy) cross.push([a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]);
          }
        cross.sort((a, b) => a[0] - b[0]);
        let wind = 0;
        for (let i = 0; i < cross.length - 1; i++) {
          wind += cross[i][1];
          if (!wind) continue;
          const x0 = cross[i][0] - left;
          const x1 = cross[i + 1][0] - left;
          for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) hits[x] += Math.max(0, Math.min(x1, x + 1) - Math.max(x0, x)) / N;
        }
      }
      for (let x = 0; x < W; x++) if (hits[x] >= (o.cut ?? 0.5)) p.put(x + pad, y + pad, fill);
    }
    return p;
  }

  /** Clock digits 0-9 and the colon, all sharing one height and one width. */
  digits(height: number, fill: Fill, o: { cut?: number; pad?: number; outline?: RGB; width?: number } = {}): Px[] {
    const probe = this.draw("0123456789", 200, [255, 255, 255], { pad: 0 }).bounds();
    const size = (200 * height) / probe.h;
    const all = [..."0123456789:"].map((c) => this.draw(c, size, fill, { cut: o.cut, pad: 0, top: -height * 1.04, bottom: height * 0.1 }));
    const boxes = all.map((p) => p.bounds());
    const y0 = Math.min(...boxes.slice(0, 10).map((b) => b.y));
    const y1 = Math.max(...boxes.slice(0, 10).map((b) => b.y + b.h));
    const w = o.width ?? Math.max(...boxes.slice(0, 10).map((b) => b.w));
    const pad = o.pad ?? 0;
    return all.map((p, i) => {
      const b = boxes[i];
      const cw = i < 10 ? w : b.w + 2;
      const q = new Px(cw + pad * 2, y1 - y0 + pad * 2).blit(p.crop(b.x, y0, b.w, y1 - y0), pad + Math.round((cw - b.w) / 2), pad);
      if (o.outline) q.outline(o.outline);
      return q;
    });
  }
}
