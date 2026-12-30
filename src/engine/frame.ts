/** Where a scene sits on the screen. Shared by the live canvas and the still poster. */
export type Framing = {
  size: readonly [number, number];
  /** Rows of the scene on a screen, more or less; 360 if missing */
  rows?: number;
  /** x, y, w, h of what is never cut off */
  keep: readonly [number, number, number, number];
  /** Scene point in the middle of a wide screen */
  look: readonly [number, number];
  /** Same for tall screens */
  tall: readonly [number, number];
};
export type Placed = { scale: number; x: number; y: number; w: number; h: number; /** Rows at the bottom that the controls of the timer cover. */ foot?: number };

/**
 * `dw` and `dh` are device pixels. Returns the zoom and the visible part of the scene. The zoom is a whole
 * number, so that every pixel of the art has the same size, unless what matters would not fit that way.
 * With the controls of the timer on top, `ui` is the device pixels in a CSS pixel; that part then stays clear of them.
 * It is also printed into the page as a small script (see world/poster-script.ts), so it must stay self-contained.
 */
export function frame(f: Framing, dw: number, dh: number, ui = 0): Placed {
  const W = f.size[0], H = f.size[1], c = f.keep, rows = f.rows || 360;
  const fill = Math.max(dw / (W - 20), dh / (H - 6));
  let s = Math.max(1, Math.round(dh / rows));
  while (s > 1 && dw / s < rows * 0.645) s--;
  while (dw / s > W - 20 || dh / s > H - 6) s++;
  // how much the controls cover in each of their shapes, with the tabs on their edge: phones, phones on their
  // side, tablets and wide screens (see dock.module.css). The frame and letters of Dark Fantasy take more room
  const phone = dw < 656 * ui, low = !phone && dh <= 480 * ui;
  const panel = (phone ? (rows < 300 ? 243 : 204) : low ? 145 : dw < 1033 * ui ? 205 : 116) * ui;
  const room = dh - panel - 62 * ui;
  // the smallest ones: go further away until what matters fits between the bar and the panel
  if (phone || low) s = Math.max(fill, Math.min(s, room / c[3]));
  // or come closer if it would otherwise be behind the panel at the end of the scene, as long as it still fits
  const behind = () => ui > 0 && (c[1] + c[3] - (H - 3 - dh / s)) * s > dh - panel;
  const most = Math.min(dw / (c[2] + 14), room / c[3]);
  while (behind() && s + 1 <= most) s++;
  if (behind()) s = Math.max(s, most);
  // very tall and narrow: the zoom that reaches the bottom would cut it at the sides
  if (dw / s < c[2] + 14) s = fill;
  const w = Math.ceil(dw / s), h = Math.ceil(dh / s);
  // slide from the wide framing towards that part as the screen gets narrower
  const cx = c[0] + c[2] / 2;
  const narrow = Math.min(1, Math.max(0, (rows * 1.556 - w) / (rows * 0.667)));
  const isTall = h > w * 1.05;
  const tx = isTall ? f.tall[0] : f.look[0] + (cx - f.look[0]) * narrow;
  const ty = isTall ? f.tall[1] : f.look[1];
  // what is kept must never be cut off
  const pad = Math.max(6, Math.min(16, (w - c[2]) / 2));
  let x = Math.min(tx - w / 2, c[0] - pad);
  x = Math.max(x, c[0] + c[2] + pad - w);
  const free = Math.max(4, Math.min(16, (h - c[3]) / 2));
  // the bar above, and the panel below, which is taller on phones and lower on phones held sideways
  const top = Math.max(free, (62 * ui) / s);
  const foot = Math.max(free, panel / s);
  const y = Math.min(Math.max(ty - h / 2, c[1] + c[3] + foot - h), c[1] - top);
  return { scale: s, x: Math.round(Math.min(W - 10 - w, Math.max(10, x))), y: Math.round(Math.min(H - 3 - h, Math.max(3, y))), w, h, foot: panel / s };
}
