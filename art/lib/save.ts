import sharp from "sharp";
import type { Px } from "./px";

const raw = (p: Px) => sharp(Buffer.from(p.d.buffer, p.d.byteOffset, p.d.byteLength), { raw: { width: p.w, height: p.h, channels: 4 } });

/** Enlarged preview, for looking at while drawing. */
export async function preview(p: Px, file: string, scale = 2) {
  await raw(p).resize(p.w * scale, p.h * scale, { kernel: "nearest" }).flatten({ background: "#0a0a12" }).png().toFile(file);
}

/** WebP for the site, without losing anything. */
export async function save(p: Px, file: string) {
  const { size } = await raw(p).webp({ lossless: true, effort: 6, exact: false }).toFile(file);
  return size;
}
