import { type RGB, bayer4, hex, mix, mul, ramp, shade } from "./color";
import { type FontName, fontSize, text, textWidth } from "./font";
import { fbm, hash2, rng, vnoise } from "./noise";
import { type Fill, Px } from "./px";

/** Painted textures for streets and shops. `emit` marks the pixels that give off light. */
export type Painted = { img: Px; emit?: Px };

const WHITE: RGB = [255, 255, 255];

/** Copy the pixels a drawing adds into an emission mask as well. */
function lit(w: number, h: number, draw: (p: Px) => void, strength = 1): Px {
  const e = new Px(w, h);
  draw(e);
  for (let i = 3; i < e.d.length; i += 4) e.d[i] = e.d[i] * strength;
  return e;
}

export function plaster(w: number, h: number, base: RGB, seed = 1, o: { stain?: number; seams?: number } = {}): Px {
  const p = new Px(w, h);
  const st = o.stain ?? 0.5;
  p.rect(0, 0, w, h, (x, y) => {
    const n = fbm(x / 26, y / 34, 3, seed);
    const drip = vnoise(x / 3.2, y / 60, seed + 9) * Math.min(1, y / (h * 0.7));
    const k = 0.92 + (n - 0.5) * 0.26 - drip * 0.2 * st + (hash2(x, y, seed) - 0.5) * 0.045;
    return mul(base, k);
  });
  if (o.seams) for (let y = o.seams; y < h; y += o.seams) p.rect(0, y, w, 1, (x, yy) => mul(p.get(x, yy), 0.78));
  return p;
}

export function brick(w: number, h: number, r: RGB[], seed = 2, bw = 7, bh = 3): Px {
  const p = new Px(w, h);
  const mortar = mul(r[0], 0.62);
  p.rect(0, 0, w, h, (x, y) => {
    const row = Math.floor(y / bh);
    const off = row % 2 ? Math.floor(bw / 2) : 0;
    const col = Math.floor((x + off) / bw);
    if (y % bh === bh - 1 || (x + off) % bw === 0) return mortar;
    const t = hash2(col, row, seed) * 0.8 + fbm(x / 30, y / 24, 2, seed) * 0.4;
    const c = r[Math.min(r.length - 1, Math.floor(t * r.length))];
    return y % bh === 0 ? mul(c, 1.14) : c;
  });
  return p;
}

export function tiles(w: number, h: number, base: RGB, s = 5, seed = 3): Px {
  const p = new Px(w, h);
  return p.rect(0, 0, w, h, (x, y) => {
    if (x % s === 0 || y % s === 0) return mul(base, 0.72);
    const k = 0.92 + hash2(Math.floor(x / s), Math.floor(y / s), seed) * 0.16;
    return mul(base, x % s === 1 && y % s === 1 ? k * 1.2 : k);
  });
}

export function shutter(w: number, h: number, base: RGB, seed = 4): Px {
  const p = new Px(w, h);
  p.rect(0, 0, w, h, (x, y) => mul(base, [1.12, 0.96, 0.7][y % 3] * (0.9 + 0.14 * vnoise(x / 14, y / 30, seed))));
  p.frame(0, 0, w, h, mul(base, 0.5));
  p.rect(1, h - 4, w - 2, 3, mul(base, 0.62));
  return p;
}

/** Rows of small packages; reads as a stocked shop shelf at this size. */
export function shelves(w: number, h: number, seed: number, o: { rows?: number; back?: RGB; board?: RGB; drinks?: boolean } = {}): Px {
  const r = rng(seed);
  const p = new Px(w, h);
  const rowH = o.rows ?? 9;
  const back = o.back ?? hex("#c9c0a4");
  const goods = ramp("#d8432f", "#f0a030", "#f3d04a", "#4f9a4a", "#3a78b8", "#e8e2d0", "#c75a8a", "#7a4fa0", "#2f8f8a", "#f07850", "#8c5a34", "#f6efe0");
  p.rect(0, 0, w, h, (x, y) => mul(back, 0.78 + 0.2 * ((y % rowH) / rowH)));
  for (let y = 0; y < h; y += rowH) {
    let x = 0;
    while (x < w) {
      const c = r.pick(goods);
      const gw = o.drinks ? 2 : r.int(2, 4);
      const n = r.int(2, o.drinks ? 5 : 4);
      const gh = Math.min(rowH - 2, o.drinks ? rowH - 3 : r.int(rowH - 5, rowH - 3));
      for (let k = 0; k < n && x < w; k++) {
        const top = y + rowH - 1 - gh;
        p.rect(x, top, gw, gh, c);
        p.rect(x, top, 1, gh, mul(c, 1.22));
        if (o.drinks) p.rect(x, top - 1, 1, 1, mix(c, WHITE, 0.55));
        else p.rect(x, top + (gh >> 1), gw, 1, mix(c, r.chance(0.5) ? WHITE : hex("#30203a"), 0.45));
        x += gw + (r.chance(0.3) ? 1 : 0);
      }
      if (r.chance(0.16)) x += r.int(1, 3);
    }
    p.rect(0, y + rowH - 1, w, 1, o.board ?? hex("#efe9da"));
  }
  return p;
}

type SignOpts = { bg?: RGB; fg?: RGB; edge?: RGB; font?: FontName; scale?: number; vertical?: boolean; pad?: number; gap?: number; glow?: number; stripes?: RGB[]; w?: number; h?: number };

/** A plastic sign lit from inside: the whole face glows. */
export function lightbox(s: string, o: SignOpts = {}): Painted {
  const font = o.font ?? "s12";
  const k = o.scale ?? 1;
  const pad = o.pad ?? 3;
  const gap = o.gap ?? 0;
  const size = fontSize(font) * k;
  const tw = o.vertical ? size : textWidth(font, s, gap, k);
  const th = o.vertical ? [...s].length * (size + gap * k) - gap * k : size;
  const w = o.w ?? tw + pad * 2 + 2;
  const h = o.h ?? th + pad * 2 + 2;
  const bg = o.bg ?? hex("#f4ecd8");
  const fg = o.fg ?? hex("#b3242a");
  const edge = o.edge ?? hex("#1a1622");
  const face = (p: Px, a: number) => {
    p.rect(1, 1, w - 2, h - 2, (x, y) => mul(bg, a * (0.9 + 0.12 * Math.sin((Math.PI * y) / h))));
    if (o.stripes) o.stripes.forEach((c, i) => p.rect(1, h - 2 - (o.stripes!.length - i) * 2, w - 2, 2, c));
    text(p, font, s, Math.round((w - tw) / 2), Math.round((h - th) / 2) - (o.stripes ? o.stripes.length : 0), fg, { scale: k, vertical: o.vertical, gap });
  };
  const img = new Px(w, h);
  img.rect(0, 0, w, h, edge);
  face(img, 1);
  return { img, emit: lit(w, h, (e) => face(e, 1), o.glow ?? 1) };
}

/** Neon tubes on a dark board: only the letters and the frame glow. */
export function neon(s: string, color: RGB, o: SignOpts & { frame?: RGB | null; core?: number } = {}): Painted {
  const font = o.font ?? "s12";
  const k = o.scale ?? 1;
  const pad = o.pad ?? 4;
  const gap = o.gap ?? 0;
  const size = fontSize(font) * k;
  const tw = o.vertical ? size : textWidth(font, s, gap, k);
  const th = o.vertical ? [...s].length * (size + gap * k) - gap * k : size;
  const w = o.w ?? tw + pad * 2 + 2;
  const h = o.h ?? th + pad * 2 + 2;
  const bg = o.bg ?? hex("#17121f");
  const tube = mix(color, WHITE, o.core ?? 0.35);
  const frame = o.frame === undefined ? color : o.frame;
  const img = new Px(w, h);
  img.rect(0, 0, w, h, mul(bg, 0.55));
  img.rect(1, 1, w - 2, h - 2, (x, y) => mul(bg, 0.9 + 0.2 * hash2(x, y >> 2, 5)));
  const tubes = (p: Px) => {
    if (frame) p.frame(1, 1, w - 2, h - 2, frame);
    text(p, font, s, Math.round((w - tw) / 2), Math.round((h - th) / 2), tube, { scale: k, vertical: o.vertical, gap });
  };
  tubes(img);
  return { img, emit: lit(w, h, tubes, o.glow ?? 1) };
}

export function acUnit(w = 17, h = 13, base = hex("#8f98a3")): Px {
  const p = new Px(w, h);
  p.rect(0, 0, w, h, base).rect(0, 0, w, 1, mul(base, 1.25)).rect(0, h - 2, w, 2, mul(base, 0.6)).rect(w - 1, 0, 1, h, mul(base, 0.7));
  const r = Math.min(h - 5, w - 7) / 2;
  const cx = 2 + r;
  const cy = (h - 1) / 2;
  p.ellipse(cx, cy, r, r, mul(base, 0.38));
  p.ellipse(cx, cy, r - 1, r - 1, (x, y) => ((x + y) % 2 ? mul(base, 0.52) : mul(base, 0.3)));
  p.rect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2, mul(base, 0.8));
  for (let y = 2; y < h - 3; y += 2) p.rect(w - 4, y, 3, 1, mul(base, 0.6));
  return p;
}

export function vending(w: number, h: number, body: RGB, seed: number, label = "ドリンク"): Painted {
  const r = rng(seed);
  const img = new Px(w, h);
  img.rect(0, 0, w, h, body);
  img.rect(0, 0, 1, h, mul(body, 1.35)).rect(w - 1, 0, 1, h, mul(body, 0.55)).rect(0, 0, w, 1, mul(body, 1.4));
  const wx = 3;
  const ww = w - 6;
  const wy = 14;
  const wh = Math.round(h * 0.42);
  const head = (p: Px) => {
    p.rect(2, 2, w - 4, 10, mix(body, WHITE, 0.8));
    text(p, "s8", label, Math.round(w / 2), 3, mul(body, 0.7), { align: "center" });
  };
  const win = (p: Px) => {
    p.rect(wx, wy, ww, wh, (x, y) => mul(hex("#f3f6ee"), 0.86 + 0.14 * (((y - wy) % 10) / 10)));
    const drinks = ramp("#d8432f", "#e8912c", "#3f8f4a", "#2f6fb8", "#6a3a22", "#efe6cf", "#c23a78", "#1f2a44", "#e9c53a");
    const rr = rng(seed + 1);
    for (let y = wy + 1; y + 8 < wy + wh; y += 10) {
      let c = rr.pick(drinks);
      for (let x = wx + 1; x + 3 <= wx + ww; x += 4) {
        if (rr.chance(0.45)) c = rr.pick(drinks);
        p.rect(x, y + 1, 3, 6, c).rect(x, y + 1, 1, 6, mix(c, WHITE, 0.4)).rect(x, y + 3, 3, 1, mix(c, WHITE, 0.7)).rect(x + 1, y, 1, 1, hex("#d8dde2"));
        p.rect(x + 1, y + 8, 1, 1, rr.chance(0.7) ? hex("#3aa0ff") : hex("#ff4a4a"));
      }
    }
  };
  head(img);
  win(img);
  img.frame(wx - 1, wy - 1, ww + 2, wh + 2, mul(body, 0.45));
  const by = wy + wh + 4;
  img.rect(w - 11, by, 8, 7, mul(body, 0.5)).rect(w - 10, by + 1, 6, 2, hex("#7fe0c0")).rect(w - 9, by + 4, 1, 2, hex("#d8d8d8"));
  img.rect(4, by + 1, w - 18, 3, mul(body, 1.5));
  img.rect(4, h - 15, w - 8, 9, mul(body, 0.34)).rect(5, h - 14, w - 10, 1, mul(body, 0.7));
  img.rect(0, h - 3, w, 3, mul(body, 0.36));
  if (r.chance(0.6)) img.rect(5, by + 7, 5, 4, hex("#efe3c0"));
  const e = lit(w, h, (p) => { head(p); win(p); });
  e.rect(w - 10, by + 1, 6, 2, hex("#7fe0c0"));
  return { img, emit: e };
}

/** Paper lantern, shaded round with ribs. */
export function lantern(w: number, h: number, c: RGB, s = ""): Painted {
  const img = new Px(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const body = (p: Px) => {
    p.ellipse(cx, cy, w / 2, h / 2 - 1.5, (x, y) => {
      const d = Math.abs((x + 0.5 - cx) / (w / 2));
      const v = Math.abs((y + 0.5 - cy) / (h / 2));
      const k = 1.18 - d * d * 0.55 - v * v * 0.25 - (y % 3 === 0 ? 0.13 : 0);
      return mul(mix(c, hex("#ffe9a8"), Math.max(0, 0.42 - d * 0.5 - v * 0.2)), k);
    });
    if (s) text(p, "s8", s, Math.round(cx - 4), Math.round(cy - ([...s].length * 9) / 2), hex("#2a0d12"), { vertical: true, gap: 1 });
  };
  body(img);
  const cap = hex("#20161c");
  const cw = Math.max(3, Math.round(w * 0.45));
  img.rect(Math.round(cx - cw / 2), 0, cw, 2, cap).rect(Math.round(cx - cw / 2), h - 2, cw, 2, cap);
  return { img, emit: lit(w, h, body, 0.95) };
}

export function noren(w: number, h: number, c: RGB, s: string, panels = 4): Px {
  const p = new Px(w, h);
  const pw = w / panels;
  const letters = [...s];
  p.rect(0, 0, w, 2, hex("#5a3a22"));
  for (let i = 0; i < panels; i++) {
    const x0 = Math.round(i * pw);
    const x1 = Math.round((i + 1) * pw) - 1;
    for (let x = x0; x < x1; x++) {
      const f = Math.sin(((x - x0) / pw) * Math.PI * 2 + i) * 0.12;
      const bottom = h - 1 - (hash2(i, 3) > 0.5 ? 1 : 0);
      p.rect(x, 2, 1, bottom - 2, (xx, yy) => mul(c, 0.95 + f - (yy > h - 4 ? 0.12 : 0)));
    }
    const ch = letters[i];
    if (ch) text(p, w / panels > 14 ? "s12" : "s8", ch, Math.round((x0 + x1) / 2 - (w / panels > 14 ? 6 : 4)), Math.max(3, Math.round(h / 2 - 5)), hex("#f6ecd8"));
  }
  return p;
}

export function awning(w: number, h: number, a: RGB, b: RGB, stripe = 6): Px {
  const p = new Px(w, h);
  p.rect(0, 0, w, h - 3, (x, y) => mul(Math.floor(x / stripe) % 2 ? a : b, 0.72 + 0.4 * (y / h)));
  for (let x = 0; x < w; x++) {
    const c = Math.floor(x / stripe) % 2 ? a : b;
    const d = Math.abs((x % stripe) - stripe / 2 + 0.5) < stripe / 2 - 0.6 ? 3 : 2;
    p.rect(x, h - 3, 1, d, mul(c, 0.8));
  }
  return p;
}

/** A window with frame, curtain or blinds and an optional warm interior. */
export function windowPane(w: number, h: number, o: { lit?: RGB | null; frame?: RGB; kind?: "curtain" | "blind" | "plain" | "shoji"; seed?: number; sill?: boolean } = {}): Painted {
  const img = new Px(w, h);
  const fr = o.frame ?? hex("#3a4152");
  const s = o.seed ?? 1;
  const glass = (p: Px, on: boolean) => {
    p.rect(1, 1, w - 2, h - 2, (x, y) => {
      if (!on || !o.lit) {
        const k = 0.5 + 0.5 * (1 - y / h) + ((x + y) % 7 === 0 ? 0.35 : 0);
        return mix(hex("#141b2e"), hex("#34466a"), k * 0.6);
      }
      let k = 1.05 - 0.35 * (y / h);
      if (o.kind === "blind") k *= y % 2 ? 0.72 : 1.02;
      if (o.kind === "curtain") {
        const side = Math.min(x, w - 1 - x) / w;
        if (side < 0.28) k *= 0.6 + 0.25 * Math.sin(x * 1.9);
      }
      if (o.kind === "shoji" && (x % 5 === 0 || y % 6 === 0)) k *= 0.45;
      return mul(o.lit, k * (0.94 + 0.1 * hash2(x >> 1, y >> 1, s)));
    });
  };
  glass(img, true);
  img.frame(0, 0, w, h, fr);
  if (w > 9 && o.kind !== "shoji") img.rect(Math.floor(w / 2), 1, 1, h - 2, fr);
  if (o.sill) img.rect(0, h - 1, w, 1, mul(fr, 1.5));
  return { img, emit: o.lit ? lit(w, h, (p) => { glass(p, true); if (w > 9 && o.kind !== "shoji") for (let y = 0; y < h; y++) p.erase(Math.floor(w / 2), y); }, 0.9) : undefined };
}

/** Collects painted parts onto a wall together with their light. */
export class Wall {
  img: Px;
  emit: Px;
  constructor(base: Px) {
    this.img = base.clone();
    this.emit = new Px(base.w, base.h);
  }
  add(p: Painted | Px, x: number, y: number, o: { shadow?: number; dim?: number } = {}) {
    const t = p instanceof Px ? { img: p } : p;
    x = Math.round(x);
    y = Math.round(y);
    if (o.shadow) this.img.rect(x + 1, y + o.shadow, t.img.w, t.img.h, (a, b) => mul(this.img.get(a, b), 0.55));
    this.img.blit(t.img, x, y);
    for (let j = 0; j < t.img.h; j++) for (let i = 0; i < t.img.w; i++) if (t.img.alpha(i, j)) this.emit.erase(x + i, y + j);
    if (t.emit) {
      const e = t.emit;
      e.each((i, j, k) => {
        if (!e.d[k + 3] || !this.emit.inside(x + i, y + j)) return;
        const q = ((y + j) * this.emit.w + x + i) * 4;
        this.emit.d[q] = 255;
        this.emit.d[q + 3] = e.d[k + 3] * (o.dim ?? 1);
      });
    }
    return this;
  }
  rect(x: number, y: number, w: number, h: number, f: Fill) {
    this.img.rect(x, y, w, h, f);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.emit.erase(Math.round(x) + i, Math.round(y) + j);
    return this;
  }
  get painted(): Painted { return { img: this.img, emit: this.emit }; }
}

/** An ordinary Tokyo mid-rise front: floors of windows, ledges, air conditioners, pipes and stains. */
export function facade(w: number, h: number, base: RGB, seed: number, o: { floor?: number; col?: number; litChance?: number; warm?: RGB[]; ac?: number; balcony?: boolean; brick?: RGB[]; margin?: number } = {}): Painted {
  const r = rng(seed);
  const wall = new Wall(o.brick ? brick(w, h, o.brick, seed) : plaster(w, h, base, seed, { stain: 0.8 }));
  const fl = o.floor ?? 26;
  const col = o.col ?? 24;
  const m = o.margin ?? 4;
  const warm = o.warm ?? ramp("#f6cf7c", "#f2b45c", "#e9dcb0", "#cfe0e8", "#f0a24a");
  const cols = Math.max(1, Math.floor((w - m * 2) / col));
  const x0 = Math.round((w - cols * col) / 2);
  for (let y = 5; y + 14 < h; y += fl) {
    wall.rect(0, y + fl - 6, w, 1, (x, yy) => mul(wall.img.get(x, yy), 1.3));
    wall.rect(0, y + fl - 5, w, 1, (x, yy) => mul(wall.img.get(x, yy), 0.55));
    for (let c = 0; c < cols; c++) {
      const ww = Math.round(col * 0.58);
      const hh = Math.round(fl * 0.5);
      const x = x0 + c * col + Math.round((col - ww) / 2);
      const on = r.chance(o.litChance ?? 0.35);
      wall.add(windowPane(ww, hh, { lit: on ? r.pick(warm) : null, kind: r.pick(["curtain", "blind", "plain", "curtain"] as const), seed: seed + c, sill: true }), x, y);
      if (o.balcony) {
        wall.rect(x - 3, y + hh - 2, ww + 6, 1, mul(base, 1.35));
        for (let k = x - 3; k < x + ww + 3; k += 2) wall.rect(k, y + hh - 1, 1, 6, mul(base, 0.5));
        wall.rect(x - 3, y + hh + 5, ww + 6, 2, mul(base, 0.85));
      }
      if (r.chance(o.ac ?? 0.3)) wall.add(acUnit(13, 9, hex("#7f8894")), x + r.int(-2, 4), y + hh + (o.balcony ? -4 : 1), { shadow: 2 });
    }
  }
  const pipes = Math.max(1, Math.round(w / 90));
  for (let k = 0; k < pipes; k++) {
    const x = r.chance(0.5) ? r.int(1, 4) : w - r.int(3, 6);
    wall.rect(x, 0, 2, h, (xx, yy) => mul(base, (xx === x ? 1.05 : 0.6) * (yy % 22 < 2 ? 1.4 : 1)));
  }
  return wall.painted;
}

/** Tiny window grid for far towers. */
export function tower(w: number, h: number, body: RGB, seed: number, o: { warm?: RGB[]; p?: number; sx?: number; sy?: number; band?: boolean } = {}): Painted {
  const r = rng(seed);
  const img = new Px(w, h);
  const e = new Px(w, h);
  img.rect(0, 0, w, h, (x, y) => mul(body, (x < 2 ? 1.25 : x > w - 3 ? 0.75 : 1) * (0.95 + 0.1 * (y / h))));
  const warm = o.warm ?? ramp("#f4d58a", "#e8b868", "#b8d4e8");
  const sx = o.sx ?? 3;
  const sy = o.sy ?? 4;
  for (let y = 4; y < h - 2; y += sy) {
    const rowOn = r.chance(0.75);
    let run = r.chance(0.5);
    for (let x = 3; x < w - 3; x += sx) {
      if (r.chance(0.28)) run = !run;
      const on = rowOn && run && r.chance((o.p ?? 0.5) * 1.6);
      const c = on ? mul(r.pick(warm), r.range(0.55, 1)) : mul(body, 0.72);
      img.rect(x, y, sx - 1, o.band ? 1 : sy - 2, c);
      if (on) e.rect(x, y, sx - 1, o.band ? 1 : sy - 2, WHITE);
    }
  }
  return { img, emit: e };
}

export function poster(w: number, h: number, seed: number, words: string[] = []): Px {
  const r = rng(seed);
  const p = new Px(w, h);
  const pal = r.pick([
    ramp("#e8432f", "#f6e6c0", "#1f2a44"), ramp("#1f6f78", "#f6e6c0", "#e8833a"), ramp("#f0c53a", "#26203a", "#d8432f"),
    ramp("#f3efe2", "#c23a48", "#2a2f4a"), ramp("#2a3f7a", "#f2d0a0", "#e85a6a"),
  ]);
  p.rect(0, 0, w, h, pal[0]);
  const kind = r.int(0, 3);
  if (kind === 0) p.ellipse(w / 2, h * 0.42, w * 0.32, w * 0.32, pal[1]);
  if (kind === 1) for (let i = 0; i < 5; i++) p.rect(0, Math.round(h * 0.2 + i * h * 0.12), w, Math.max(1, Math.round(h * 0.05)), pal[1]);
  if (kind === 2) p.poly([[0, h], [w * 0.5, h * 0.25], [w, h]], pal[2]).ellipse(w * 0.7, h * 0.25, w * 0.14, w * 0.14, pal[1]);
  if (kind === 3) { p.rect(2, Math.round(h * 0.18), w - 4, Math.round(h * 0.45), pal[2]); p.ellipse(w / 2, h * 0.42, w * 0.2, h * 0.14, pal[1]); }
  if (words.length) text(p, "s8", r.pick(words), Math.round(w / 2), Math.max(0, h - 10), kind === 2 ? pal[1] : pal[kind === 3 ? 1 : 2], { align: "center" });
  else p.rect(2, h - 5, w - 4, 1, pal[1]).rect(2, h - 3, Math.round(w * 0.5), 1, pal[1]);
  p.frame(0, 0, w, h, mul(pal[0], 0.6));
  return p;
}

/** Simple dithered vertical gradient. */
export function gradient(w: number, h: number, colors: RGB[], soft = 1): Px {
  const p = new Px(w, h);
  return p.rect(0, 0, w, h, (x, y) => shade(colors, y / (h - 1), x, y, soft));
}

export { WHITE, bayer4 };
