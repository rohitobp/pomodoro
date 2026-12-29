/** A small picture for the home page: a very close look at the knight. `npm run extras` */
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { openLab } from "./lib/lab";

const DIR = fileURLToPath(new URL("../public/art/", import.meta.url));
await mkdir(DIR, { recursive: true });

const lab = await openLab();
const [scene] = await lab.shoot("dark-fantasy/knights-rest", 800, 520, [{ t: 20, timer: { phase: "focus", state: "running", progress: 0.2, done: 1, clock: "" } }], true);
await lab.close();
const size = await sharp(scene).extract({ left: 290, top: 162, width: 112, height: 84 }).webp({ lossless: true, effort: 6 }).toFile(DIR + "closeup.webp");
console.log("public/art", size.size);
