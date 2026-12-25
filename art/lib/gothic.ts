import { type RGB, clamp, hex, mix, mul, smooth } from "./color";
import { fbm, hash2 } from "./noise";
import type { Relief, V3 } from "./relief";

/**
 * A stonemason for gothic buildings. Every element is carved into a Relief: it has a depth and the
 * right surface directions, so ledges catch light, reveals stay dark and lamps shape the tracery.
 */
type Glass = { lit?: RGB; group?: string; strength?: number } | "hole";

export class Mason {
  constructor(readonly R: Relief, readonly tones: RGB[], readonly seed = 1) {}

  /** Coursed stone with stains under the ledges. */
  stone = (x: number, y: number): RGB => {
    const course = Math.floor(y / 5);
    const off = course % 2 ? 4 : 0;
    const t = hash2(Math.floor((x + off) / 9), course, this.seed) * 0.5 + fbm(x / 13, y / 24, 3, this.seed + 2) * 0.72 - 0.06;
    const c = this.tones[clamp(Math.floor(t * this.tones.length), 0, this.tones.length - 1)];
    const joint = y % 5 === 0 || (((x + off) % 9) + 9) % 9 === 0;
    // rain has drawn dark streaks down the walls
    const soot = smooth(0.5, 0.74, fbm(x / 3.4, y / 70, 3, this.seed + 12)) * 0.34;
    return mul(c, (joint ? 0.76 : 1) * (0.94 + hash2(x, y, this.seed + 5) * 0.12) * (1 - soot));
  };

  dot(x: number, y: number, z: number, n: V3, id: number, k = 1) {
    this.R.dot(x, y, n[0], n[1], n[2], z, { c: k === 1 ? this.stone : (a, b) => mul(this.stone(a, b), k), spec: 0.08, gloss: 5 }, id);
  }

  punch(x: number, y: number) {
    x = Math.floor(x);
    y = Math.floor(y);
    const { R } = this;
    if (x < 0 || y < 0 || x >= R.w || y >= R.h) return;
    R.a[y * R.w + x] = 0;
    R.z[y * R.w + x] = -1e6;
  }

  /** Upright block with bevelled corners. */
  block(x0: number, x1: number, y0: number, y1: number, z: number, o: { bevel?: number; k?: number } = {}) {
    const id = this.R.newId();
    const b = o.bevel ?? 2;
    for (let y = Math.round(y0); y < y1; y++)
      for (let x = Math.round(x0); x < x1; x++) {
        const l = x - x0;
        const r = x1 - 1 - x;
        const n: V3 = l < b ? [-0.78, 0, 0.62] : r < b ? [0.78, 0, 0.62] : [0, 0, 1];
        this.dot(x, y, z - (l < b ? b - l : r < b ? b - r : 0), n, id, o.k ?? 1);
      }
    return this;
  }

  /** Slender round shaft with a small base and capital. */
  shaft(cx: number, y0: number, y1: number, z: number, w = 3) {
    const id = this.R.newId();
    for (let y = Math.round(y0); y < y1; y++) {
      const end = y < y0 + 3 || y >= y1 - 3;
      const hw = w / 2 + (end ? 1 : 0);
      for (let x = Math.floor(cx - hw); x < cx + hw; x++) { const u = clamp((x + 0.5 - cx) / hw, -1, 1); this.dot(x, y, z + Math.sqrt(1 - u * u) * hw, [u * 0.85, end ? -0.3 : 0, 0.6], id, end ? 1.2 : 1.1); }
    }
    return this;
  }

  /** Projecting moulding: bright on top, dark underneath, with its shadow on the wall below. */
  ledge(x0: number, x1: number, y: number, z: number, h = 4) {
    const id = this.R.newId();
    for (let x = Math.round(x0); x < x1; x++) {
      for (let j = 0; j < h; j++) {
        const t = j / (h - 1);
        this.dot(x, y + j, z + 3 - t * 3, t < 0.3 ? [0, -0.94, 0.34] : t < 0.7 ? [0, -0.1, 1] : [0, 0.72, 0.7], id, t < 0.3 ? 1.2 : t < 0.7 ? 1.05 : 0.7);
      }
    }
    return this;
  }

  /** Distance to the edge of a pointed arch, positive inside, and the way its reveal faces. */
  static arch(cx: number, spring: number, w: number, x: number, y: number): [number, number, number] {
    const s = x < cx ? 1 : -1;
    if (y >= spring) return [w / 2 - Math.abs(x - cx), s, 0];
    const ox = cx + (s * w) / 2;
    const dx = ox - x;
    const dy = spring - y;
    const d = Math.hypot(dx, dy) || 1;
    return [w - d, dx / d, dy / d];
  }

  /**
   * Pointed opening. `orders` rings step back into the wall, each 3 pixels wide. The middle is
   * glass (with tracery), a hole to the sky, or left to the caller through `fill`.
   */
  arch(cx: number, top: number, bottom: number, w: number, z: number, o: { orders?: number; glass?: Glass; lights?: 1 | 2; fill?: (x: number, y: number, d: number, z: number) => void; step?: number } = {}) {
    const { R } = this;
    const spring = top + w * 0.866;
    const orders = o.orders ?? 1;
    const step = o.step ?? 3;
    const id = R.newId();
    const inner = R.newId();
    const iw = w - orders * step * 2;
    for (let y = Math.floor(top); y < bottom; y++)
      for (let x = Math.floor(cx - w / 2); x <= cx + w / 2; x++) {
        const [d, gx, gy] = Mason.arch(cx, spring, w, x + 0.5, y + 0.5);
        if (d < 0) continue;
        const k = Math.floor(d / step);
        const deep = z - Math.min(k, orders) * 3;
        if (k < orders) {
          const u = d - k * step;
          const n: V3 = u < 1 ? [gx * 0.85, gy * 0.85, 0.5] : u < 2 ? [-gx * 0.3, -gy * 0.3, 0.9] : [0, 0, 1];
          this.dot(x, y, deep + (u < 1 ? -2 : 0), n, id, u < 1 ? 0.62 : u < 2 ? 1.22 : 0.95);
          continue;
        }
        if (o.fill) { o.fill(x, y, d - orders * step, deep - 3); continue; }
        // tracery: two narrow lights under a round eye
        let open = true;
        if (o.lights === 2) {
          const sub = (iw - 1) / 2;
          const side = x + 0.5 < cx ? -1 : 1;
          const c2 = cx + side * (sub / 2 + 0.5);
          const sp = top + orders * step + iw * 0.92;
          const a = Mason.arch(c2, sp, sub, x + 0.5, y + 0.5)[0];
          const eye = iw * 0.2 - Math.hypot(x + 0.5 - cx, y + 0.5 - (sp - iw * 0.42));
          open = a > 0.6 || eye > 0;
        }
        if (!open) { this.dot(x, y, deep - 1, [0, -0.1, 1], inner, 1.1); continue; }
        if (o.glass === "hole") { this.punch(x, y); continue; }
        const g = o.glass;
        const lead = (y - Math.floor(top)) % 5 === 4 || (iw > 9 && o.lights !== 2 && Math.floor(x + 0.5) === Math.floor(cx));
        if (g?.lit) {
          const v = 0.62 + 0.38 * clamp((y - top) / (bottom - top)) + (hash2(x >> 1, y >> 1, this.seed + 8) - 0.5) * 0.24;
          const c = mul(g.lit, lead ? v * 0.45 : v);
          R.dot(x, y, 0, 0, 1, deep - 4, { c, emit: mul(c, g.strength ?? 0.8), group: g.group }, inner);
        } else R.dot(x, y, 0, 0, 1, deep - 4, { c: lead ? hex("#0a0914") : mix(hex("#15142c"), hex("#2c2a52"), hash2(x >> 1, y >> 1, this.seed) * 0.5), spec: 0.5, gloss: 10 }, inner);
      }
    return this;
  }

  /** Steep roof with fish-scale stone, crockets along its edges and a cross on the tip. */
  spire(cx: number, base: number, w: number, h: number, z: number, o: { crockets?: number; finial?: number; vents?: boolean } = {}) {
    const id = this.R.newId();
    const tip = base - h;
    for (let y = Math.floor(tip); y < base; y++) {
      const hw = ((y - tip) / h) * (w / 2) + 0.6;
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
        const u = (x + 0.5 - cx) / hw;
        if (Math.abs(u) > 1) continue;
        const edge = Math.abs(Math.abs(u) - 0.42) < 0.8 / hw;
        const n: V3 = u < -0.42 ? [-0.8, -0.2, 0.56] : u > 0.42 ? [0.8, -0.2, 0.56] : [0, -0.28, 0.96];
        const scale = (y + (Math.floor((x - cx + 40) / 3) % 2) * 2) % 4 === 0;
        this.dot(x, y, z + (1 - Math.abs(u)) * hw * 0.8, edge ? [0, -0.3, 0.95] : n, id, edge ? 1.25 : scale ? 0.72 : 1);
      }
    }
    const every = o.crockets ?? 6;
    for (let y = tip + every; y < base - 1; y += every) {
      const hw = ((y - tip) / h) * (w / 2);
      for (const s of [-1, 1]) {
        const x = cx + s * (hw + 0.8);
        this.dot(x, y, z + 2, [s * 0.5, -0.7, 0.5], id, 1.25);
        this.dot(x + s, y - 1, z + 2, [s * 0.5, -0.8, 0.3], id, 1.35);
        if (w > 20) this.dot(x + s, y, z + 2, [s * 0.7, 0.2, 0.6], id, 0.9);
      }
    }
    const f = o.finial ?? 0;
    for (let k = 0; k < f + 2; k++) this.dot(cx - 0.5, tip - k, z + 3, [0, -0.4, 0.9], id, 1.3);
    if (f > 4) for (const s of [-2, -1, 1, 2]) this.dot(cx - 0.5 + s, tip - f + 2, z + 3, [0, -0.6, 0.8], id, 1.3);
    if (o.vents) for (const v of [0.42, 0.66]) { const y = tip + h * v; for (let j = 0; j < 6; j++) for (let i = -1; i <= 1; i++) if (j > 1 || i === 0) this.R.dot(cx + i - 0.5, y + j, 0, 0, 1, z + 20, { c: hex("#0c0a18") }, id); }
    return this;
  }

  /** Slim turret: shaft, small gable and spirelet. */
  pinnacle(cx: number, base: number, w: number, h: number, z: number) {
    const shaft = h * 0.42;
    this.block(cx - w / 2, cx + w / 2, base - shaft, base, z, { bevel: 1 });
    this.ledge(cx - w / 2 - 1, cx + w / 2 + 1, Math.round(base - shaft - 1), z, 3);
    this.spire(cx, base - shaft, w * 0.92, h * 0.58, z, { crockets: 4, finial: 2 });
    if (w > 5) for (let j = 0; j < shaft * 0.6; j++) this.R.dot(cx - 0.5, base - shaft + 4 + j, 0, 0, 1, z + 0.5, { c: hex("#1d1930") }, this.R.newId());
    return this;
  }

  /** Steep gable with a trefoil, crockets and a raised rim. */
  gable(cx: number, base: number, w: number, h: number, z: number, o: { eye?: number } = {}) {
    const id = this.R.newId();
    const tip = base - h;
    const slope = Math.hypot(h, w / 2);
    for (let y = Math.floor(tip); y < base; y++) {
      const hw = ((y - tip) / h) * (w / 2);
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
        const s = x + 0.5 < cx ? -1 : 1;
        const d = ((hw - Math.abs(x + 0.5 - cx)) * h) / slope;
        if (d < 0) continue;
        if (d < 1.4) this.dot(x, y, z + 2, [s * 0.55, -0.75, 0.4], id, 1.35);
        else if (d < 3) this.dot(x, y, z + 1.4, [s * 0.1, 0.1, 1], id, 1.1);
        else if (d < 4) this.dot(x, y, z - 2, [-s * 0.5, 0.5, 0.6], id, 0.55);
        else this.dot(x, y, z - 1.5, [0, 0, 1], id, 0.88);
      }
    }
    for (let k = 1; k * 5 < slope; k++) for (const s of [-1, 1]) { const t = (k * 5) / slope; const x = cx + s * t * (w / 2); const y = tip + t * h; this.dot(x, y - 2, z + 2, [s * 0.4, -0.8, 0.4], id, 1.35); this.dot(x + s, y - 3, z + 2, [s * 0.5, -0.8, 0.3], id, 1.45); }
    for (let k = 0; k < 5; k++) this.dot(cx - 0.5, tip - k, z + 2, [0, -0.5, 0.8], id, 1.4);
    this.dot(cx - 1.5, tip - 3, z + 2, [0, -0.5, 0.8], id, 1.4);
    this.dot(cx + 0.5, tip - 3, z + 2, [0, -0.5, 0.8], id, 1.4);
    if (o.eye) this.foil(cx, base - h * 0.4, o.eye, z - 3, 3);
    return this;
  }

  /** Round opening made of lobes. */
  foil(cx: number, cy: number, r: number, z: number, lobes: number, c: RGB = hex("#141024")) {
    const id = this.R.newId();
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        let on = false;
        for (let k = 0; k < lobes; k++) { const a = (k / lobes) * Math.PI * 2 - Math.PI / 2; if (Math.hypot(dx - Math.cos(a) * r * 0.45, dy - Math.sin(a) * r * 0.45) < r * 0.5) on = true; }
        if (on) this.R.dot(x, y, 0, 0, 1, z, { c }, id);
      }
    return this;
  }

  /** Robed stone figure standing on a corbel. */
  statue(cx: number, foot: number, h: number, z: number) {
    const id = this.R.newId();
    for (let j = 0; j < h; j++) {
      const t = j / h;
      const hw = t < 0.2 ? h * 0.085 + 0.4 : t < 0.3 ? h * 0.13 : h * (0.13 + 0.05 * Math.sin((t - 0.3) * 4)) + 0.2;
      for (let x = Math.floor(cx - hw); x < cx + hw; x++) {
        const u = clamp((x + 0.5 - cx) / hw, -1, 1);
        const fold = Math.sin(u * 9 + t * 5) * 0.35;
        this.dot(x, foot - h + j, z + Math.sqrt(1 - u * u) * hw, [u * 0.8 + (t > 0.3 ? fold : 0), t < 0.12 ? -0.6 : -0.05, 0.7], id, 1.25);
      }
    }
    return this;
  }

  /** Row of narrow niches with a figure in each. */
  gallery(x0: number, x1: number, y0: number, y1: number, n: number, z: number) {
    const w = (x1 - x0) / n;
    this.block(x0, x1, y0, y1, z, { bevel: 0 });
    for (let k = 0; k < n; k++) {
      const cx = x0 + (k + 0.5) * w;
      this.arch(cx, y0 + 1, y1 - 1, w - 1.5, z, { orders: 0, fill: (x, y, _d, zz) => this.R.dot(x, y, 0, 0, 1, zz - 4, { c: hex("#1a1630") }, 0) });
      this.statue(cx, y1 - 2, (y1 - y0) * 0.72, z - 2);
    }
    return this;
  }
}
