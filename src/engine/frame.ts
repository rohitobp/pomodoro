/** Where a scene sits on the screen. Shared by the live canvas, the still poster and the clock button. */
export type Framing = {
  size: readonly [number, number];
  /** x, y, w, h of the in-scene clock */
  clock: readonly [number, number, number, number];
  /** Scene point in the middle of a wide screen */
  look: readonly [number, number];
  /** Same for tall screens */
  tall: readonly [number, number];
};
export type Placed = { scale: number; x: number; y: number; w: number; h: number };

/**
 * `dw` and `dh` are device pixels. Returns the whole-number zoom and the visible part of the scene.
 * It is also printed into the page as a small script (see world/poster-script.ts), so it must stay self-contained.
 */
export function frame(f: Framing, dw: number, dh: number): Placed {
  const W = f.size[0], H = f.size[1], c = f.clock;
  let s = Math.max(1, Math.round(dh / 360));
  while (s > 1 && dw / s < 232) s--;
  while (dw / s > W - 20 || dh / s > H - 6) s++;
  const w = Math.ceil(dw / s), h = Math.ceil(dh / s);
  // slide from the wide framing towards the clock as the screen gets narrower
  const cx = c[0] + c[2] / 2;
  const narrow = Math.min(1, Math.max(0, (560 - w) / 240));
  const isTall = h > w * 1.05;
  const tx = isTall ? f.tall[0] : f.look[0] + (cx - f.look[0]) * narrow;
  const ty = isTall ? f.tall[1] : f.look[1];
  // the clock must never be cut off
  const pad = Math.max(6, Math.min(16, (w - c[2]) / 2));
  let x = Math.min(tx - w / 2, c[0] - pad);
  x = Math.max(x, c[0] + c[2] + pad - w);
  const top = Math.max(4, Math.min(16, (h - c[3]) / 2));
  const y = Math.max(Math.min(ty - h / 2, c[1] - top), c[1] + c[3] + top - h);
  return { scale: s, x: Math.round(Math.min(W - 10 - w, Math.max(10, x))), y: Math.round(Math.min(H - 3 - h, Math.max(3, y))), w, h };
}
