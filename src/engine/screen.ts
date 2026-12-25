import type { News, Player } from "./show";
import type { TimerSignal } from "./types";

type Call = { [K in keyof Player]: [K, ...Parameters<Player[K]>] }[keyof Player];
export type Order = [n: number, "open", canvas: OffscreenCanvas, pace: number] | [n: number, ...call: Call];
export type Reply = [n: number, news: News];

/** One worker draws every scene of the page. `null` when this browser cannot do it or the worker broke. */
let worker: Worker | null | undefined;
let count = 0;
const waiting = new Map<number, (news: News | "gone") => void>();

function hire(): Worker | null {
  if (worker !== undefined) return worker;
  worker = null;
  if (typeof Worker !== "function" || !("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return null;
  try {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "scenes" });
  } catch {
    return null;
  }
  worker.onmessage = ({ data: [n, news] }: MessageEvent<Reply>) => waiting.get(n)?.(news);
  worker.onerror = () => {
    worker = null;
    for (const tell of [...waiting.values()]) tell("gone");
  };
  return worker;
}

/** `ui`: whether the controls of the timer are on top of the scene. */
type Options = { pace: number; ui: boolean; signal: () => TimerSignal; tell: (news: News) => void };

/**
 * A canvas with a scene on it. The drawing happens in a worker, so that starting the graphics card,
 * which can take more than half a second in a browser that has just been opened, never holds up the
 * page. Where that is not possible the same code runs in the page itself.
 */
export class Screen {
  private canvas?: HTMLCanvasElement;
  private send: (call: Call) => void = () => {};
  /** The last order of each kind, for a second player to pick up where the first one left off. */
  private orders = new Map<Call[0], Call>();
  private leave = () => {};
  private raf = 0;
  private last = 0;
  private sent?: TimerSignal;
  private moved?: [number, number];
  private ended = false;

  private sizes = new ResizeObserver(([e]) => {
    const exact = e.devicePixelContentBoxSize?.[0];
    this.order("size", exact?.inlineSize ?? Math.round(e.contentRect.width * devicePixelRatio), exact?.blockSize ?? Math.round(e.contentRect.height * devicePixelRatio), this.opt.ui ? devicePixelRatio : 0);
  });
  private sight = new IntersectionObserver(([e]) => {
    this.order("run", e.isIntersecting);
    cancelAnimationFrame(this.raf);
    if (e.isIntersecting) this.watch(performance.now());
  });

  constructor(private host: HTMLElement, private opt: Options) {
    this.order("signal", (this.sent = opt.signal()));
    this.mount(hire());
    this.sight.observe(host);
    addEventListener("pointermove", this.move, { passive: true });
  }

  /** The scenes only need to hear from the timer when what they show changes. */
  private watch = (t: number) => {
    this.raf = requestAnimationFrame(this.watch);
    if (t - this.last < 28) return;
    this.last = t;
    if (this.moved) this.order("point", ...this.moved);
    this.moved = undefined;
    const now = this.opt.signal();
    const old = this.sent;
    if (old && old.text === now.text && old.phase === now.phase && old.state === now.state && old.done === now.done) return;
    this.order("signal", (this.sent = now));
  };

  private move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") this.moved = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
  };

  order(...call: Call) {
    if (this.ended) return;
    this.orders.set(call[0], call);
    this.send(call);
  }

  private mount(away: Worker | null) {
    this.canvas?.remove();
    const canvas = (this.canvas = document.createElement("canvas"));
    this.host.append(canvas);
    this.sizes.disconnect();
    try {
      this.sizes.observe(canvas, { box: "device-pixel-content-box" });
    } catch {
      this.sizes.observe(canvas);
    }
    if (away) this.playAway(away, canvas);
    else void this.playHere(canvas);
  }

  private playAway(away: Worker, canvas: HTMLCanvasElement) {
    const n = ++count;
    const free = canvas.transferControlToOffscreen();
    let shown = false;
    this.leave = () => void waiting.delete(n);
    waiting.set(n, (news) => {
      // if it never worked there, it gets a second chance in the page
      if (news === "gone" || (news === "failed" && !shown)) {
        if (news === "failed") this.send(["end"]);
        this.leave();
        this.mount(null);
        return;
      }
      shown = true;
      this.opt.tell(news);
    });
    away.postMessage([n, "open", free, this.opt.pace] satisfies Order, [free]);
    this.send = (call) => away.postMessage([n, ...call] satisfies Order);
    this.orders.forEach(this.send);
  }

  private async playHere(canvas: HTMLCanvasElement) {
    this.leave = () => {};
    this.send = () => {};
    try {
      const { Show } = await import("./show");
      if (this.ended) return;
      const show = new Show(canvas, this.opt.pace, this.opt.tell);
      this.send = ([call, ...rest]) => (show[call] as (...args: unknown[]) => void)(...rest);
      this.orders.forEach(this.send);
    } catch {
      if (!this.ended) this.opt.tell("failed");
    }
  }

  end() {
    this.order("end");
    this.ended = true;
    this.leave();
    this.sizes.disconnect();
    this.sight.disconnect();
    cancelAnimationFrame(this.raf);
    removeEventListener("pointermove", this.move);
    this.canvas?.remove();
  }
}
