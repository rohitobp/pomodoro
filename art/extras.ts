/** Small pictures for the home page: a cassette with turning reels and a very close look at the knight. `npm run extras` */
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { type RGB, bayer4, hex, mix } from "./lib/color";
import { text, textWidth } from "./lib/font";
import { openLab } from "./lib/lab";
import { Px } from "./lib/px";

const DIR = fileURLToPath(new URL("../public/art/", import.meta.url));
await mkdir(DIR, { recursive: true });
const out = (p: Px, file: string) => sharp(Buffer.from(p.d.buffer), { raw: { width: p.w, height: p.h, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(DIR + file);

function cassette() {
  const W = 148;
  const H = 96;
  const p = new Px(W, H);
  const line = hex("#0a0c12");
  const body = [hex("#4a5266"), hex("#363d4f"), hex("#282e3d"), hex("#1c212d")];
  const dither = (a: RGB, b: RGB, t: number) => (x: number, y: number) => (t * 1 > bayer4(x, y) ? b : a);
  p.round(0, 0, W, H, 6, line);
  p.round(1, 1, W - 2, H - 2, 5, (x, y) => (y < 3 ? body[0] : y > H - 5 ? body[3] : dither(body[1], body[2], (y - 6) / H)(x, y)));
  // screws
  for (const [x, y] of [[7, 7], [W - 9, 7], [7, H - 10], [W - 9, H - 10]]) {
    p.ellipse(x + 0.5, y + 0.5, 2.6, 2.6, line);
    p.ellipse(x + 0.5, y + 0.5, 1.6, 1.6, hex("#8d97ab"));
    p.set(x, y, hex("#2a303e"));
    p.set(x + 1, y + 1, hex("#2a303e"));
  }
  // paper label with a stripe for each world
  p.round(13, 10, W - 26, 58, 3, line);
  p.round(14, 11, W - 28, 56, 2, (x, y) => ((x * 7 + y * 13) % 31 === 0 ? hex("#e6dcc4") : hex("#f4ecd8")));
  ["#d13a28", "#e2963a", "#ff8a75"].forEach((c, i) => p.rect(14, 52 + i * 5, W - 28, 5, hex(c)));
  for (const y of [21, 27]) p.rect(20, y, W - 40, 1, hex("#c9bda0"));
  const s = "my focus tape";
  text(p, "s10", s, Math.round((W - textWidth("s10", s)) / 2), 14, hex("#26304a"));
  // window with the two reels behind it
  p.round(30, 31, W - 60, 25, 4, line);
  p.round(31, 32, W - 62, 23, 3, hex("#11151f"));
  const reel = (cx: number, r: number) => p.ellipse(cx, 43.5, r, r, (x, y) => ((Math.hypot(x - cx, y - 43.5) | 0) % 2 ? hex("#3a2a24") : hex("#4a352c")));
  p.rect(31, 32, W - 62, 23, (x, y) => (Math.hypot(x - 48, y - 43.5) < 21 && y > 31 ? hex("#3b2b25") : null));
  reel(48, 11);
  reel(W - 49, 9);
  p.rect(66, 36, W - 132, 15, hex("#1d2433"));
  for (let i = 0; i < 4; i++) p.rect(69 + i * 3, 38, 1, 4, hex("#8d97ab"));
  p.line(33, 34, 41, 34, hex("#5c6885"));
  // the part where the tape comes out
  p.poly([[34, H - 1], [40, H - 20], [W - 40, H - 20], [W - 34, H - 1]], line);
  p.poly([[36, H - 2], [41, H - 19], [W - 41, H - 19], [W - 36, H - 2]], (x, y) => (y === H - 19 ? body[0] : dither(body[2], body[3], 0.5)(x, y)));
  for (const x of [50, 66, W - 70, W - 54]) {
    p.ellipse(x + 1.5, H - 10, 3, 3, line);
    p.ellipse(x + 1.5, H - 9.5, 1.8, 1.8, hex("#0f131c"));
  }
  return p;
}

/** Hub of a reel with six teeth, in six steps of a sixth of a sixth of a turn. */
function hubs() {
  const N = 6;
  const S = 15;
  const p = new Px(S * N, S);
  for (let f = 0; f < N; f++)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const dx = x - 7;
        const dy = y - 7;
        const r = Math.hypot(dx, dy);
        if (r > 7.3) continue;
        const a = ((Math.atan2(dy, dx) / (Math.PI * 2)) * 6 + f / N + 6) % 1;
        const tooth = a < 0.34 && r > 2.6;
        p.set(f * S + x, y, r > 6.3 ? hex("#6b7488") : r > 5 ? hex("#eef1f6") : tooth ? hex("#eef1f6") : hex("#0a0c12"));
        if (r > 6.3 && dy < -3) p.set(f * S + x, y, mix(hex("#6b7488"), hex("#ffffff"), 0.4));
      }
  return p;
}

await out(cassette(), "cassette.webp");
await out(hubs(), "hubs.webp");

const lab = await openLab();
const [scene] = await lab.shoot("dark-fantasy/knights-rest", 800, 520, [{ t: 20, timer: { text: "25:00", phase: "focus", state: "running", progress: 0.2, done: 1 } }], true);
await lab.close();
const size = await sharp(scene).extract({ left: 440, top: 296, width: 112, height: 84 }).webp({ lossless: true, effort: 6 }).toFile(DIR + "closeup.webp");
console.log("public/art", size.size);
