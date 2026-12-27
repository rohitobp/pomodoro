import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Px } from "./px";
import { preview, save } from "./save";

/** [x, y, w, h] inside the atlas, then the position of the image in the scene. */
export type Frame = [number, number, number, number, number, number];

/** Collects every image of a scene and packs them into one texture. */
export class SceneArt {
  private items = new Map<string, { img: Px; x: number; y: number }>();

  /** `rows`: it is a painting, and a screen shows about this much of its height. */
  constructor(readonly id: string, readonly w: number, readonly h: number, readonly rows?: number) {}

  /** Full-size layers are cropped to what is visible; sprites keep their own size. */
  add(name: string, img: Px, o: { x?: number; y?: number; trim?: boolean } = {}) {
    if (o.trim === false) this.items.set(name, { img, x: o.x ?? 0, y: o.y ?? 0 });
    else {
      const b = img.bounds();
      this.items.set(name, { img: img.crop(b.x, b.y, b.w, b.h), x: (o.x ?? 0) + b.x, y: (o.y ?? 0) + b.y });
    }
    return this;
  }

  /** Animation frames share one size so they line up. */
  frames(name: string, list: Px[]) {
    list.forEach((img, i) => this.add(`${name}${i}`, img, { trim: false }));
    return this;
  }

  get(name: string) {
    return this.items.get(name)!;
  }

  async write(root: string, metaDir: string) {
    const list = [...this.items].sort((a, b) => b[1].img.h - a[1].img.h || b[1].img.w - a[1].img.w);
    const area = list.reduce((s, [, i]) => s + (i.img.w + 1) * (i.img.h + 1), 0);
    const W = Math.min(4096, Math.max(...list.map(([, i]) => i.img.w + 1), Math.ceil(Math.sqrt(area * 1.12) / 64) * 64));
    // skyline packing: keep the height reached in every column
    const sky = new Int32Array(W);
    const frames: Record<string, Frame> = {};
    const at = new Map<string, [number, number]>();
    let H = 0;
    for (const [name, it] of list) {
      const iw = it.img.w + 1;
      const ih = it.img.h + 1;
      let bx = 0;
      let by = Infinity;
      for (let x = 0; x + iw <= W; ) {
        let y = 0;
        let next = x + 1;
        for (let k = x; k < x + iw; k++) {
          if (sky[k] <= y) continue;
          y = sky[k];
          next = k + 1;
        }
        if (y < by) {
          by = y;
          bx = x;
        }
        if (y === 0) break;
        x = Math.max(x + 1, Math.min(next, x + 8));
      }
      sky.fill(by + ih, bx, bx + iw);
      H = Math.max(H, by + ih);
      at.set(name, [bx, by]);
      frames[name] = [bx, by, it.img.w, it.img.h, it.x, it.y];
    }
    if (H > 4096) throw new Error(`${this.id}: atlas is ${W}x${H}, over 4096`);
    const sheet = new Px(W, H);
    for (const [name, it] of list) {
      const [x, y] = at.get(name)!;
      for (let j = 0; j < it.img.h; j++) sheet.d.set(it.img.d.subarray(j * it.img.w * 4, (j + 1) * it.img.w * 4), ((y + j) * W + x) * 4);
    }
    // invisible pixels carry no colour: smaller file
    for (let i = 0; i < sheet.d.length; i += 4) if (!sheet.d[i + 3]) sheet.d[i] = sheet.d[i + 1] = sheet.d[i + 2] = 0;
    const dir = join(root, this.id);
    mkdirSync(dir, { recursive: true });
    mkdirSync(join(metaDir, this.id.split("/")[0]), { recursive: true });
    const bytes = await save(sheet, join(dir, "atlas.webp"), !!this.rows);
    writeFileSync(join(metaDir, `${this.id}.json`), JSON.stringify({ size: [this.w, this.h], ...(this.rows && { rows: this.rows, smooth: true }), atlas: [W, H], frames }) + "\n");
    return { W, H, bytes, count: list.length };
  }

  async sheet(file: string, names: string[], scale = 4) {
    const imgs = names.map((n) => this.items.get(n)!.img);
    const w = imgs.reduce((s, i) => s + i.w + 4, 4);
    const h = Math.max(...imgs.map((i) => i.h)) + 8;
    const p = new Px(w, h);
    p.rect(0, 0, w, h, [44, 48, 70]);
    let x = 4;
    for (const i of imgs) { p.blit(i, x, 4); x += i.w + 4; }
    await preview(p, file, scale);
  }
}

/** Store a baked scene under the names the engine expects. */
export function addBaked(art: SceneArt, b: import("./bake").Baked) {
  for (const [name, l] of Object.entries(b.layers)) {
    art.add(name, l.base);
    for (const [g, p] of Object.entries(l.groups)) if (p.bounds().w > 1) art.add(`${name}+${g}`, p);
    if (l.refl) art.add(`${name}~`, l.refl);
    for (const [g, p] of Object.entries(l.reflGroups)) if (p.bounds().w > 1) art.add(`${name}~${g}`, p);
  }
  for (const [g, p] of Object.entries(b.glow)) art.add(`glow+${g}`, p);
}

/** Clock digits: d0..d9 and dcolon. */
export function addDigits(art: SceneArt, digits: Px[], prefix = "d") {
  digits.forEach((p, i) => art.add(i < 10 ? `${prefix}${i}` : `${prefix}colon`, p, { trim: false }));
}
