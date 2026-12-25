import { type Framing, type Placed, frame } from "./frame";

/** For panels with a pointed top: shows as much of the scene as fits and keeps the clock below the narrow part. */
export function frameArch(f: Framing, dw: number, dh: number): Placed {
  const [W, H] = f.size;
  const [cx, cy, cw] = f.clock;
  const scale = Math.max(1, Math.ceil(dw / (W - 20)), Math.ceil(dh / (H - 6)));
  const w = Math.ceil(dw / scale);
  const h = Math.ceil(dh / scale);
  const mid = cx + cw / 2;
  const x = mid + (f.tall[0] - mid) * 0.4 - w / 2;
  const y = Math.min(f.tall[1] - h / 2, cy - h * 0.24);
  return { scale, x: Math.round(Math.min(W - 10 - w, Math.max(10, x))), y: Math.round(Math.min(H - 3 - h, Math.max(3, y))), w, h };
}

/** Puts the still poster exactly where the live canvas will draw the same scene. */
export function placeStill(img: HTMLElement, s: Framing, box: { width: number; height: number }, dpr: number, how: (f: Framing, dw: number, dh: number) => Placed = frame) {
  const f = how(s, Math.round(box.width * dpr), Math.round(box.height * dpr));
  const k = f.scale / dpr;
  img.style.cssText = `left:${-f.x * k}px;top:${-f.y * k}px;width:${s.size[0] * k}px;height:${s.size[1] * k}px`;
}

/** The in-scene clock under the controls of the timer, in CSS pixels, so that a real button can sit on top of it. */
export function clockBox(s: Framing, width: number, height: number, dpr: number) {
  const f = frame(s, Math.round(width * dpr), Math.round(height * dpr), dpr);
  const k = f.scale / dpr;
  return { left: (s.clock[0] - f.x) * k, top: (s.clock[1] - f.y) * k, width: s.clock[2] * k, height: s.clock[3] * k };
}
