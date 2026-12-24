import { parentPort, workerData } from "node:worker_threads";
import { Tracer, type Quality, type World } from "./rt";

type Job = { layer: string; y0: number; y1: number };
const { world, quality } = workerData as { world: World; quality: Quality };
const tracer = new Tracer(world, quality);

parentPort!.on("message", (job: Job) => {
  const s = tracer.strip(job.layer, job.y0, job.y1);
  const buffers = [s.rgb, s.a, s.id, s.depth, s.nrm, s.emit, s.refl, s.wet, ...s.groups, ...s.emitGroups, ...s.reflGroups].map((b) => b.buffer as ArrayBuffer);
  parentPort!.postMessage({ job, strip: s, groups: tracer.groups }, buffers);
});
parentPort!.postMessage({ ready: true });
