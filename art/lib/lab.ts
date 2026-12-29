/**
 * Runs the real browser engine in headless Chrome so scenes can be photographed
 * at any size, moment and timer state. Used for posters, social images and tests.
 */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import type { Phase, RunState } from "../../src/engine/types";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const ENTRY = `
import { Stage } from "@/engine/stage";
import { loaders } from "@/scenes/registry";
let stage, canvas, timer = { phase: "focus", state: "running", progress: 0.3, done: 2, clock: "17:30" };
window.lab = {
  async open(id, w, h, whole, ui = 0) {
    stage?.dispose(); canvas?.remove();
    canvas = document.createElement("canvas");
    canvas.style.cssText = "width:" + w + "px;height:" + h + "px";
    document.body.append(canvas);
    stage = new Stage(canvas, () => timer, { still: true, whole });
    await stage.ready;
    const mod = (await loaders[id]()).default;
    const img = new Image(); img.src = "/scenes/" + id + "/atlas.webp"; await img.decode();
    stage.resize(w, h, ui); stage.show(mod, img); stage.resize(w, h, ui);
  },
  shot(t, next) { Object.assign(timer, next); stage.snapshot(t); return canvas.toDataURL("image/png"); },
  /** Let a number of frames go by at 30 per second, then photograph the last one. */
  play(frames, next) { Object.assign(timer, next); window.clock ??= 1000; for (let i = 0; i < frames; i++) stage.frame((window.clock += 1000 / 30)); return canvas.toDataURL("image/png"); },
  bench(n) { const a = performance.now(); for (let i = 0; i < n; i++) stage.snapshot(i / 30); const gl = canvas.getContext("webgl2"); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)); return (performance.now() - a) / n; },
};`;
const TYPES: Record<string, string> = { ".webp": "image/webp", ".js": "text/javascript", ".html": "text/html" };

export type ShotTimer = Partial<{ phase: Phase; state: RunState; progress: number; done: number; clock: string }>;

export async function openLab() {
  const out = await build({ stdin: { contents: ENTRY, resolveDir: ROOT, loader: "ts" }, bundle: true, write: false, format: "esm", alias: { "@": join(ROOT, "src") }, logLevel: "error" });
  const js = out.outputFiles[0].text;
  const server = createServer(async (req, res) => {
    const path = new URL(req.url ?? "/", "http://x").pathname;
    try {
      const body = path === "/" ? "<!doctype html><body style='margin:0;background:#000'><script type=module src=/lab.js></script>" : path === "/lab.js" ? js : await readFile(join(ROOT, "public", normalize(path)));
      res.setHeader("content-type", TYPES[path === "/" ? ".html" : extname(path)] ?? "application/octet-stream").end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const { port } = server.address() as { port: number };
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction("window.lab");
  return {
    page,
    /** Photograph a scene; `w` and `h` are device pixels. `whole` ignores framing and shows all of it. For `ui` see frame(). Returns PNG bytes. */
    async shoot(id: string, w: number, h: number, shots: { t: number; timer?: ShotTimer }[], whole = false, ui = 0) {
      await page.evaluate(([i, a, b, c, d]) => (window as never as { lab: { open(i: string, w: number, h: number, whole: boolean, ui: number): Promise<void> } }).lab.open(i, a, b, c, d), [id, w, h, whole, ui] as const);
      const res: Buffer[] = [];
      for (const s of shots) {
        const url = await page.evaluate(([t, x]) => (window as never as { lab: { shot(t: number, x: unknown): string } }).lab.shot(t, x), [s.t, s.timer ?? {}] as const);
        res.push(Buffer.from(url.split(",")[1], "base64"));
      }
      return res;
    },
    /** Let time pass, changing the timer between parts. Returns the last frame of each part. */
    async film(id: string, w: number, h: number, parts: { frames: number; timer?: ShotTimer }[]) {
      await page.evaluate(([i, a, b]) => (window as never as { lab: { open(i: string, w: number, h: number, whole: boolean): Promise<void> } }).lab.open(i, a, b, false), [id, w, h] as const);
      const res: Buffer[] = [];
      for (const p of parts) {
        const url = await page.evaluate(([n, x]) => (window as never as { lab: { play(n: number, x: unknown): string } }).lab.play(n, x), [p.frames, p.timer ?? {}] as const);
        res.push(Buffer.from(url.split(",")[1], "base64"));
      }
      return res;
    },
    bench: (n = 90) => page.evaluate((k) => (window as never as { lab: { bench(n: number): number } }).lab.bench(k), n),
    async close() {
      await browser.close();
      server.close();
    },
  };
}
