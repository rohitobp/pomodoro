import { type Framing, type Placed, frame } from "./frame";

/** For panels with a pointed top: shows as much of the scene as fits and keeps what matters below the narrow part. */
export function frameArch(f: Framing, dw: number, dh: number): Placed {
  const [W, H] = f.size;
  const [cx, cy, cw] = f.keep;
  const fill = Math.max(dw / (W - 20), dh / (H - 6));
  const scale = f.smooth ? fill : Math.max(1, Math.ceil(fill));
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
  img.style.cssText = `left:${-f.x * k}px;top:${-f.y * k}px;width:${s.size[0] * k}px;height:${s.size[1] * k}px;image-rendering:${s.smooth ? "auto" : "pixelated"}`;
}

