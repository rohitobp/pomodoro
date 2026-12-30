import { type RGB, hex, mix, mul, ramp } from "./color";
import { text } from "./font";
import { fbm, hash2, rng } from "./noise";
import { type Pt, Px } from "./px";

/** People and vehicles, drawn from simple shapes so every walk cycle and colour can vary. */

export type Look = { coat: RGB; trousers: RGB; skin?: RGB; hair?: RGB; umbrella?: RGB | "clear"; bag?: RGB; skirt?: boolean; shoes?: RGB; hood?: boolean };

/** One frame of someone walking to the right under an umbrella. 64x78, feet at row 74. */
export function walker(look: Look, frame: number, frames = 8): Px {
  const p = new Px(64, 80);
  const t = (frame / frames) * Math.PI * 2;
  const cx = 31;
  const foot = 75;
  const bob = Math.round(Math.abs(Math.sin(t)) * 1.4);
  const hip: Pt = [cx, foot - 26 - bob];
  const neck: Pt = [cx + 1, foot - 46 - bob];
  const skin = look.skin ?? hex("#d9a585");
  const hair = look.hair ?? hex("#1c1826");
  const shoe = look.shoes ?? hex("#15131d");
  const leg = (ph: number, c: RGB) => {
    const swing = Math.sin(t + ph);
    const lift = Math.max(0, Math.cos(t + ph));
    const knee: Pt = [hip[0] + swing * 5 + 1.5, hip[1] + 12 - lift * 1.5];
    const ankle: Pt = [hip[0] + swing * 9 - (swing < 0 ? 1 : 0) - lift * 1.5, foot - 3 - lift * 4];
    p.taper([hip, knee], 6.5, 5, c).taper([knee, ankle], 5, 3.6, c);
    p.rect(Math.round(ankle[0]) - 2, Math.round(ankle[1]) + 1, 6, 2, shoe).rect(Math.round(ankle[0]) - 2, Math.round(ankle[1]), 4, 1, shoe);
  };
  leg(Math.PI, mul(look.trousers, 0.62));
  leg(0, look.trousers);
  // back arm
  p.taper([[neck[0], neck[1] + 4], [neck[0] - 3 - Math.sin(t) * 3, neck[1] + 13], [neck[0] - 2 - Math.sin(t) * 6, neck[1] + 21]], 4.5, 3, mul(look.coat, 0.6));
  if (look.bag) p.round(cx - 11, hip[1] - 10, 9, 11, 2, look.bag).rect(cx - 11, hip[1] - 6, 9, 1, mul(look.bag, 0.65)).line(cx - 4, neck[1] + 2, cx - 8, hip[1] - 10, mul(look.bag, 0.6));
  // coat
  const hem = hip[1] + (look.skirt ? 7 : 5);
  const flare = look.skirt ? 7.5 : 6;
  p.poly([[neck[0] - 5, neck[1] + 2], [neck[0] + 5, neck[1] + 2], [hip[0] + 6, hip[1] - 4], [hip[0] + flare + Math.sin(t) * 1.2, hem], [hip[0] - flare + Math.sin(t) * 1.2, hem], [hip[0] - 6, hip[1] - 4]], (x, y) => {
    const k = 0.8 + ((x - cx + 7) / 14) * 0.45 - (y - neck[1]) * 0.004;
    return mul(look.coat, k * (hash2(x >> 1, y >> 2, 3) > 0.86 ? 0.88 : 1));
  });
  p.line(cx + 1, neck[1] + 5, cx + 1, hem - 1, mul(look.coat, 0.62));
  // head
  const hy = neck[1] - 4;
  p.rect(cx, neck[1] - 1, 3, 4, mul(skin, 0.75));
  if (look.hood) p.ellipse(cx + 1.5, hy, 5.6, 6, look.coat).ellipse(cx + 3.6, hy + 0.5, 3.2, 4, skin);
  else {
    p.ellipse(cx + 1.5, hy, 4.8, 5.4, skin);
    p.ellipse(cx + 0.3, hy - 1.8, 5.3, 4.6, hair);
    p.rect(cx - 5, hy - 2, 4, look.skirt ? 10 : 6, hair);
    p.rect(cx + 4, hy, 1, 1, hex("#241a22"));
  }
  // front arm holds the umbrella
  const hand: Pt = [cx + 8, neck[1] + 9 - bob * 0.3];
  if (look.umbrella) {
    const top = neck[1] - 19;
    p.line(hand[0], hand[1] + 3, hand[0] - 1, top + 2, hex("#c7ccd6"));
    const w = 23;
    const ux = cx + 5;
    const uy = top + 13;
    const clear = look.umbrella === "clear";
    const col = clear ? hex("#b9cfe6") : (look.umbrella as RGB);
    for (let y = 0; y < 14; y++) {
      const half = w * Math.sqrt(Math.max(0, 1 - ((13 - y) / 14) ** 2));
      for (let x = -Math.round(half); x <= Math.round(half); x++) {
        const rib = Math.abs(((x / (half || 1)) * 2.5) % 1) < 0.07;
        const k = 0.72 + 0.5 * ((x / w) * 0.4 + 0.5) - y * 0.018;
        const c = mul(col, (rib ? 0.7 : 1) * k);
        p.set(ux + x, uy - 13 + y, c, clear ? (rib || y === 0 || Math.abs(Math.abs(x) - Math.round(half)) < 1 ? 0.85 : 0.34) : 1);
      }
    }
    // scalloped edge
    for (let k = -2; k <= 2; k++) p.rect(Math.round(ux + k * 9.2) - 3, uy + 1, 7, 1, mul(col, clear ? 1.1 : 0.62), clear ? 0.8 : 1);
    p.rect(ux, uy - 16, 1, 3, hex("#c7ccd6"));
    // wet highlight
    p.line(ux - 14, uy - 5, ux - 6, uy - 11, mix(col, [255, 255, 255], 0.55));
    p.taper([[neck[0] + 2, neck[1] + 5], [cx + 6, neck[1] + 13], hand], 4.6, 3.2, look.coat);
    p.rect(hand[0] - 1, hand[1] - 1, 3, 3, skin);
  } else p.taper([[neck[0] + 1, neck[1] + 5], [neck[0] + 3 + Math.sin(t) * 3, neck[1] + 13], [neck[0] + 4 + Math.sin(t) * 7, neck[1] + 21]], 4.6, 3.2, look.coat);
  return p;
}

/** Boxy night taxi seen from the side, facing right. `turn` rotates the wheels. */
/** Drives to the right; with `left` it faces the other way and the lettering still reads correctly. */
export function taxi(body: RGB, turn: number, o: { left?: boolean; stripe?: RGB } = {}): Px {
  let p = new Px(206, 70);
  const dark = mul(body, 0.55);
  const glass = ramp("#10172a", "#1c2a48", "#34507c", "#7fa3cc");
  // body silhouette
  p.poly([[4, 42], [6, 31], [24, 28], [44, 27], [60, 10], [68, 8], [126, 8], [136, 11], [156, 28], [188, 31], [200, 36], [202, 46], [200, 54], [6, 54], [3, 50]], (x, y) => {
    const band = y < 27 ? 1.05 : y < 33 ? 1.22 : y < 41 ? 0.98 : 0.74;
    return mul(body, band + (hash2(x, y, 9) > 0.965 ? 0.18 : 0));
  });
  p.poly([[6, 49], [200, 49], [200, 56], [8, 56]], mul(body, 0.38));
  // windows
  const pane = (pts: Pt[]) => p.poly(pts, (x, y) => glass[Math.min(3, Math.max(0, Math.floor(((x - y * 1.3) % 34) / 34 * 2 + (28 - y) / 12)))]);
  pane([[49, 27], [63, 12], [69, 11], [92, 11], [92, 27]]);
  pane([[96, 11], [125, 11], [133, 13], [149, 27], [96, 27]]);
  p.rect(92, 10, 4, 18, dark).line(48, 27, 62, 11, mul(body, 1.3)).line(134, 12, 151, 28, mul(body, 1.3));
  // driver
  p.ellipse(113, 20, 4, 5, hex("#0b0f1c")).poly([[104, 27], [108, 23], [119, 23], [122, 27]], hex("#0b0f1c"));
  p.rect(112, 14, 5, 2, hex("#2c3450"));
  // doors, handles, stripe
  p.line(94, 28, 94, 48, dark).line(52, 29, 56, 48, dark).line(142, 29, 140, 48, dark);
  p.rect(82, 34, 6, 1, hex("#dfe5ee")).rect(130, 34, 6, 1, hex("#dfe5ee"));
  if (o.stripe) p.rect(8, 37, 192, 3, o.stripe);
  p.rect(6, 28, 194, 1, mul(body, 1.5));
  // lights and bumpers
  p.rect(195, 35, 6, 6, hex("#fff3cc")).rect(194, 34, 1, 8, dark).rect(196, 42, 5, 2, hex("#ff9d3c"));
  p.rect(3, 34, 5, 8, hex("#ff3b36")).rect(4, 35, 2, 3, hex("#ffb0a0"));
  p.rect(1, 45, 12, 4, hex("#a8b0bf")).rect(1, 48, 12, 1, hex("#4e5566")).rect(190, 45, 14, 4, hex("#a8b0bf")).rect(190, 48, 14, 1, hex("#4e5566"));
  p.rect(153, 24, 6, 4, dark);
  // roof lamp
  p.round(86, 1, 24, 8, 2, hex("#fff2c8")).frame(86, 8, 24, 1, hex("#7a6a40"));
  // wheels
  for (const wx of [40, 164]) {
    p.ellipse(wx, 53, 15.5, 14, hex("#07080f"));
    p.ellipse(wx, 56, 12, 12, hex("#14151f")).ellipse(wx, 56, 8, 8, hex("#8f97a6")).ellipse(wx, 56, 6.6, 6.6, hex("#4c5364"));
    for (let k = 0; k < 5; k++) {
      const a = turn + (k * Math.PI * 2) / 5;
      p.line(wx, 56, wx + Math.cos(a) * 6.5, 56 + Math.sin(a) * 6.5, hex("#c3cad6"));
    }
    p.ellipse(wx, 56, 2, 2, hex("#dfe5ee"));
  }
  if (o.left) p = new Px(p.w, p.h).blit(p, 0, 0, { flipX: true });
  const at = (x: number) => (o.left ? p.w - x : x);
  text(p, "s8", "TAXI", at(98), 0, hex("#5a3410"), { align: "center" });
  text(p, "s8", "よるタク", at(116), 39, mix(body, [255, 255, 255], 0.75), { align: "center" });
  return p;
}

/** Cat sitting with its back to us; the tail sweeps over a few frames. */
export function sittingCat(c: RGB, rim: RGB, frame: number, frames = 8): Px {
  const p = new Px(46, 44);
  const s = Math.sin((frame / frames) * Math.PI * 2);
  p.taper([[24, 38], [33, 40], [38, 38 - s * 1.5], [42 + s, 32 - s * 4]], 4.4, 2.2, c);
  p.poly([[11, 42], [10, 33], [13, 24], [16, 18], [25, 18], [28, 24], [31, 33], [30, 42]], c);
  p.ellipse(20.5, 35, 10.5, 8, c);
  p.ellipse(20.5, 14, 8, 7, c);
  const twitch = frame === 2 ? 1 : 0;
  p.poly([[13, 11], [12.5, 2], [19, 8]], c).poly([[28, 11], [28.5 + twitch, 2 + twitch], [22, 8]], c);
  p.rim(-1, 0, (q) => mix(q, rim, 0.35)).rim(0, -1, (q) => mix(q, rim, 0.8));
  return p;
}

/**
 * Fur for that cat, which sits with its back to us: light on its head and shoulders, the line of its haunches and
 * the marks of its coat. `from` is the side the light comes from.
 */
export function furred(cat: Px, o: { coat: "tabby" | "patches" | "plain"; mark: RGB; from?: -1 | 1; k?: number }): Px {
  const { from = -1, k: deep = 1 } = o, old = cat.clone(), half = (y: number) => (y < 24 ? 4.5 + (y - 18) * 0.55 : 7.6 + (y - 24) * 0.3);
  return cat.map((c, x, y) => {
    let k = 1, q = c;
    const dx = x + 0.5 - 20.5, edge = !old.alpha(x - 1, y) || !old.alpha(x + 1, y) || !old.alpha(x, y - 1), tail = x > 31 && y > 22;
    if (tail) { k = (!old.alpha(x, y + 1) ? 0.74 : 1.02); if (o.coat === "tabby" && Math.floor((x + y * 0.4) / 2.4) % 2) q = mix(c, o.mark, 0.7); }
    else if (y < 8 && Math.abs(dx) > 2.6) k = edge ? 1.04 : 0.8;
    else if (y < 20) {
      const u = dx / 8, v = (y - 14) / 7;
      k = 1.05 + u * from * 0.13 - v * 0.12 - (v > 0.55 ? 0.14 : 0);
      if (o.coat === "tabby" && y > 7 && y < 13 && (Math.abs(dx) < 0.8 || Math.abs(Math.abs(dx) - 2.9) < 0.7)) q = mix(c, o.mark, 0.75);
      if (o.coat === "tabby" && y > 13 && y < 18 && Math.abs(dx) > 4.4 && y % 3 === 0) q = mix(c, o.mark, 0.6);
    } else {
      const u = dx / half(y);
      k = 1.05 + u * from * 0.17 - ((y - 20) / 24) * 0.12 - (y < 22 ? 0.12 : 0);
      if (o.coat === "tabby") { const way = (y + Math.abs(dx) ** 1.45 * 0.34) % 5; const n = Math.floor((y + Math.abs(dx) ** 1.45 * 0.34) / 5), from = 0.3 + hash2(n, dx > 0 ? 1 : 2, 6) * 0.26; if (Math.abs(dx) < 1.3 ? y < 38 : way < 1.7 && Math.abs(u) > from && Math.abs(u) < 0.96) q = mix(c, o.mark, Math.abs(dx) < 1.3 ? 0.42 : 0.62); }
      // haunches
      for (const s of [-1, 1]) { const d = Math.hypot((dx - s * 6.6) / 5.6, (y - 37) / 7.2); if (dx * s > 0.6 && y > 29 && d < 1.14) k *= d > 1 ? 0.82 : d > 0.82 ? 1.08 : 1; }
      if (Math.abs(dx) < 1 && y > 35) k *= 0.76;
      if (y > 40) k *= 0.84;
    }
    if (o.coat === "patches" && fbm(x / 8, y / 8, 2, 5) > 0.6) q = mix(q, o.mark, 0.85);
    // single hairs
    k += (hash2(x, y >> 1, 7) - 0.5) * 0.1 + (hash2(x >> 1, y, 9) > 0.9 ? 0.07 : 0);
    return mul(q, edge ? 1 + (k - 1) * 0.4 : 1 + (k - 1) * deep);
  });
}

/** Small ring that spreads where a raindrop lands. */
export function ripple(step: number, c: RGB): Px {
  const w = 5 + step * 6;
  const h = 3 + step * 2;
  const p = new Px(27, 11);
  p.ellipse(13.5, 5.5, w / 2, h / 2, c);
  const q = new Px(27, 11).ellipse(13.5, 5.5, Math.max(0.5, w / 2 - 1), Math.max(0.5, h / 2 - 1), c);
  return p.each((x, y, i) => { if (q.d[i + 3] && step > 0) p.d[i + 3] = 0; });
}

export function crowd(seed: number): Look[] {
  const r = rng(seed);
  const coats = ramp("#3a4a6e", "#6e3a4a", "#4a5a4a", "#8a6a4a", "#2f3440", "#7a4f6a");
  return Array.from({ length: 6 }, (_, i) => ({ coat: coats[i], trousers: r.pick(ramp("#20243a", "#2e2a34", "#3a3f52")), umbrella: r.pick([hex("#c8323c"), "clear", hex("#2f6f9a"), "clear", hex("#e0b040")] as const), bag: r.chance(0.5) ? hex("#6a4430") : undefined }));
}
