import { type Framing, frame } from "./frame";

/** Puts the still poster exactly where the live canvas will draw the same scene. */
export function placeStill(img: HTMLElement, s: Framing, box: { width: number; height: number }, dpr: number) {
  const f = frame(s, Math.round(box.width * dpr), Math.round(box.height * dpr));
  const k = f.scale / dpr;
  img.style.cssText = `left:${-f.x * k}px;top:${-f.y * k}px;width:${s.size[0] * k}px;height:${s.size[1] * k}px`;
}

/** The in-scene clock in CSS pixels, so that a real button can sit on top of it. */
export function clockBox(s: Framing, width: number, height: number, dpr: number) {
  const f = frame(s, Math.round(width * dpr), Math.round(height * dpr));
  const k = f.scale / dpr;
  return { left: (s.clock[0] - f.x) * k, top: (s.clock[1] - f.y) * k, width: s.clock[2] * k, height: s.clock[3] * k };
}
