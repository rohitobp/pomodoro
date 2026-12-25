import { type SceneId, loaders } from "@/scenes/registry";
import { picture, release } from "./gl";
import { Stage } from "./stage";
import type { TimerSignal } from "./types";

export type News = "ready" | "failed";

/** What a page can ask of a scene. It is all plain data, so it can be sent to a worker. */
export interface Player {
  signal(now: TimerSignal): void;
  /** `atlas` is the full address of the picture. */
  scene(id: SceneId, atlas: string): void;
  /** Size of the canvas in pixels of the screen. For `ui` see frame(). */
  size(w: number, h: number, ui: number): void;
  /** Nothing is drawn while the scene is out of sight. */
  run(on: boolean): void;
  calm(on: boolean): void;
  /** Pointer position, -1 to 1 from the centre of the window. */
  point(x: number, y: number): void;
  end(): void;
}

/** Plays scenes on a canvas: gets their code and their picture, and starts over if the browser takes the graphics card away and gives it back. */
export class Show implements Player {
  private stage?: Stage;
  private opening: Promise<void>;
  private now: TimerSignal = { text: "", phase: "focus", state: "idle", progress: 0, done: 0 };
  private box: [w: number, h: number, ui: number] = [0, 0, 0];
  private on = true;
  private still = false;
  private want?: [SceneId, string];
  /** Goes up with each order for a scene, so that an old one that arrives late is ignored. */
  private turn = 0;

  constructor(private canvas: HTMLCanvasElement | OffscreenCanvas, private pace: number, private tell: (news: News) => void) {
    canvas.addEventListener("webglcontextrestored", this.again);
    this.opening = this.open();
  }

  private open(): Promise<void> {
    const opening = (async () => {
      const stage = (this.stage = new Stage(this.canvas, () => this.now, { pace: this.pace, onLost: () => this.tell("failed") }));
      stage.calm = this.still;
      stage.resize(...this.box);
      await stage.ready;
    })();
    // whoever asks for a scene hears about it
    opening.catch(() => {});
    return opening;
  }

  private again = () => {
    this.stage?.dispose();
    this.opening = this.open();
    if (this.want) void this.scene(...this.want);
  };

  signal(now: TimerSignal) {
    this.now = now;
  }

  async scene(id: SceneId, atlas: string) {
    const turn = ++this.turn;
    this.want = [id, atlas];
    try {
      const [mod, image] = await Promise.all([loaders[id](), picture(atlas), this.opening]);
      if (turn !== this.turn || !this.stage) return release(image);
      await this.stage.change(mod.default, image);
      if (turn !== this.turn) return;
      if (!this.on) this.stage.stop();
      this.tell("ready");
    } catch {
      if (turn === this.turn) this.tell("failed");
    }
  }

  size(...box: [w: number, h: number, ui: number]) {
    this.box = box;
    this.stage?.resize(...box);
  }

  run(on: boolean) {
    this.on = on;
    if (on) this.stage?.start();
    else this.stage?.stop();
  }

  calm(on: boolean) {
    this.still = on;
    if (this.stage) this.stage.calm = on;
  }

  point(x: number, y: number) {
    if (this.stage) this.stage.pointer = { x, y };
  }

  end() {
    this.turn++;
    this.canvas.removeEventListener("webglcontextrestored", this.again);
    this.stage?.dispose(true);
    this.stage = undefined;
  }
}
