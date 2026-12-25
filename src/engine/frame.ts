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
 * `dw` and `dh` are device pixels. Returns the zoom and the visible part of the scene. The zoom is a whole
 * number, so that every pixel of the art has the same size, unless the clock would not fit that way.
 * With the controls of the timer on top, `ui` is the device pixels in a CSS pixel; the clock then stays clear of them.
 * It is also printed into the page as a small script (see world/poster-script.ts), so it must stay self-contained.
 */
export function frame(f: Framing, dw: number, dh: number, ui = 0): Placed {
  const W = f.size[0], H = f.size[1], c = f.clock;
  let s = Math.max(1, Math.round(dh / 360));
  while (s > 1 && dw / s < 232) s--;
  while (dw / s > W - 20 || dh / s > H - 6) s++;
  // very tall and narrow: the zoom that reaches the bottom would cut the clock at the sides
  if (dw / s < c[2] + 14) s = Math.max(dw / (W - 20), dh / (H - 6));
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
  const free = Math.max(4, Math.min(16, (h - c[3]) / 2));
  // the bar above, and the panel below, which is taller on phones and lower on phones held sideways
  const top = Math.max(free, (62 * ui) / s);
  const foot = Math.max(free, ((dw < 656 * ui ? 204 : dh < 480 * ui ? 94 : 116) * ui) / s);
  const y = Math.min(Math.max(ty - h / 2, c[1] + c[3] + foot - h), c[1] - top);
  return { scale: s, x: Math.round(Math.min(W - 10 - w, Math.max(10, x))), y: Math.round(Math.min(H - 3 - h, Math.max(3, y))), w, h };
}
