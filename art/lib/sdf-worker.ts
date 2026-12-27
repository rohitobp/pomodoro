import { parentPort, workerData } from "node:worker_threads";
import { type Model, Sculptor } from "./sdf";

const { file, name } = workerData as { file: string; name: string };
const s = new Sculptor(((await import(file)) as Record<string, () => Model>)[name]());
parentPort!.on("message", ({ W, H, y, y1 }: { W: number; H: number; y: number; y1: number }) => parentPort!.postMessage({ y, s: s.rows(W, H, y, y1) }));
parentPort!.postMessage({ y: -1 });
