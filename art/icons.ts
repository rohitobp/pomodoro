/** Icons of the site, all from the same pixel tomato. `npm run icons` */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { Tomato } from "../src/ui/Tomato";

const at = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const svg = (size: number) => renderToStaticMarkup(Tomato({ size })).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
const fruit = (size: number) => sharp(Buffer.from(svg(16)), { density: 72 }).resize(size, size, { kernel: "nearest" }).png().toBuffer();
/** On a dark tile, with the margin that phones cut into circles and squircles. */
async function tile(size: number, share: number) {
  const inner = Math.floor((size * share) / 16) * 16;
  return sharp({ create: { width: size, height: size, channels: 4, background: "#12161d" } }).composite([{ input: await fruit(inner) }]).png({ compressionLevel: 9 }).toBuffer();
}
/** .ico container with PNG images inside. */
async function ico(sizes: number[]) {
  const images = await Promise.all(sizes.map(fruit));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  images.forEach((img, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(sizes[i], e);
    head.writeUInt8(sizes[i], e + 1);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(img.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += img.length;
  });
  return Buffer.concat([head, ...images]);
}
await writeFile(at("src/app/favicon.ico"), await ico([16, 32, 48]));
await writeFile(at("src/app/icon.svg"), svg(32));
await writeFile(at("src/app/apple-icon.png"), await tile(180, 0.72));
await writeFile(at("public/icon-192.png"), await tile(192, 0.84));
await writeFile(at("public/icon-512.png"), await tile(512, 0.84));
await writeFile(at("public/icon-maskable.png"), await tile(512, 0.6));
console.log("icons written");
