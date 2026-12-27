import sharp from "sharp";
import type { Px } from "./px";

const raw = (p: Px) => sharp(Buffer.from(p.d.buffer, p.d.byteOffset, p.d.byteLength), { raw: { width: p.w, height: p.h, channels: 4 } });

/** Enlarged preview, for looking at while drawing. */
export async function preview(p: Px, file: string, scale = 2) {
  await raw(p).resize(p.w * scale, p.h * scale, { kernel: "nearest" }).flatten({ background: "#0a0a12" }).png().toFile(file);
}

/** WebP for the site: exact for pixel art; paintings lose a little that nobody can see. */
export async function save(p: Px, file: string, painting = false) {
  const { size } = await raw(p).webp(painting ? { quality: 80, alphaQuality: 90, effort: 5, smartSubsample: true } : { lossless: true, effort: 6, exact: false }).toFile(file);
  return size;
}
