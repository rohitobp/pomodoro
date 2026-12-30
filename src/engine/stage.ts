import { Batch, FRAG, VERT } from "./batch";
import { type Framing, type Placed, frame } from "./frame";
import { built, program, release } from "./gl";
import type { LiveScene, SceneCtx, SceneModule, TimerSignal, View } from "./types";

const BLIT_V = `#version 300 es
layout(location=0) in vec2 corner;
out vec2 uv;
void main() { uv = vec2(corner.x, 1.0 - corner.y); gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0); }`;

/** Enlarges the frame, without softening it, and applies the final colour grade. */
const BLIT_F = `#version 300 es
precision highp float;
uniform sampler2D frame;
uniform vec2 screen;
uniform float scale;
uniform vec3 tint;
uniform vec3 flash;
uniform float sat;
uniform float vig;
uniform float cover;
uniform vec3 ink;
in vec2 uv;
out vec4 frag;
float rnd(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  ivec2 p = ivec2(floor(uv * screen / scale));
  vec3 c = texelFetch(frame, p, 0).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, sat) * tint + flash * (0.35 + l);
  vec2 q = uv - 0.5;
  c *= 1.0 - vig * smoothstep(0.32, 0.86, length(q * vec2(1.0, 0.92)));
  // scene changes: blocks of ink fill the picture in a loose sweep, then clear again
  if (cover > 0.0) {
    vec2 cell = floor(vec2(p) / 8.0);
    float at = rnd(cell) * 0.55 + (cell.x * 8.0 * scale / screen.x) * 0.45;
    if (at < cover * 1.02) c = ink;
  }
  frag = vec4(c, 1.0);
}`;

export type StageOptions = {
  fps?: number;
  /** Only draws when asked to. For posters, social images and tests. */
  still?: boolean;
  /** Shows the entire scene at one pixel per pixel instead of framing it. */
  whole?: boolean;
  /** How quickly the scenery follows the timer. 1 is a calm change of a few seconds. */
  pace?: number;
  onLost?: () => void;
};

export const framing = (m: SceneModule): Framing => ({
  size: m.meta.size,
  rows: m.meta.rows,
  keep: [m.keep.x, m.keep.y, m.keep.w, m.keep.h],
  look: [m.look.x, m.look.y],
  tall: m.lookTall ? [m.lookTall.x, m.lookTall.y] : [m.keep.x + m.keep.w / 2, m.look.y],
});

/** Owns the canvas: loads a scene, runs its clock and presents each frame. */
export class Stage {
  private gl: WebGL2RenderingContext;
  private blit: WebGLProgram;
  private paint: WebGLProgram;
  private bu: Record<string, WebGLUniformLocation | null> = {};
  private quad: WebGLBuffer;
  private vao: WebGLVertexArrayObject;
  private fbo: WebGLFramebuffer;
  private fboTex: WebGLTexture;
  private batch?: Batch;
  private live?: LiveScene;
  private mod?: SceneModule;
  private raf = 0;
  private last = 0;
  private world = 0;
  private speed = 1;
  private rest = 0;
  private arc = 0;
  /** 0 = scene visible, 1 = covered by ink */
  private cover = 0;
  private pending?: { mod: SceneModule; image: TexImageSource; done: () => void };
  private sat = 1;
  private view: View = { w: 1, h: 1, x: 0, y: 0, foot: 0, side: 0 };
  private scale = 1;
  private ui = 0;
  private dead = false;
  /** Keeps the scenery still for people who prefer less motion; the timer goes on. */
  calm = false;
  /** Wait for this before the first scene. It rejects if the graphics card cannot draw it. */
  readonly ready: Promise<void>;

  constructor(readonly canvas: HTMLCanvasElement | OffscreenCanvas, readonly signal: () => TimerSignal, private opt: StageOptions = {}) {
    const gl = (canvas as HTMLCanvasElement).getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) throw new Error("no-webgl2");
    this.gl = gl;
    this.blit = program(gl, BLIT_V, BLIT_F);
    this.paint = program(gl, VERT, FRAG);
    this.ready = built(gl, [this.blit, this.paint]).then(() => {
      for (const n of ["frame", "screen", "scale", "tint", "flash", "sat", "vig", "cover", "ink"]) this.bu[n] = gl.getUniformLocation(this.blit, n);
    });
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.fbo = gl.createFramebuffer()!;
    this.fboTex = gl.createTexture()!;
    canvas.addEventListener("webglcontextlost", this.lost);
  }

  private lost = (e: Event) => {
    e.preventDefault();
    this.stop();
    this.opt.onLost?.();
  };

  /** Resize to the exact number of device pixels the canvas covers. For `ui` see frame(). */
  resize(dw: number, dh: number, ui = 0) {
    if (dw < 1 || dh < 1) return;
    this.ui = ui;
    if (this.canvas.width !== dw || this.canvas.height !== dh) {
      this.canvas.width = dw;
      this.canvas.height = dh;
    }
    this.layout();
    // a canvas goes blank when its size changes, so it is painted again at once
    this.frame(this.last || 1);
  }

  private layout() {
    const m = this.mod;
    if (!m) return;
    const { gl } = this;
    const [W, H] = m.meta.size;
    const f: Placed = this.opt.whole ? { scale: 1, x: 0, y: 0, w: W, h: H } : frame(framing(m), this.canvas.width, this.canvas.height, this.ui);
    this.scale = f.scale;
    const v = this.view;
    v.w = f.w;
    v.h = f.h;
    v.x = f.x;
    v.y = f.y;
    v.foot = f.foot ?? 0;
    // the bar of the controls: see [data-dock] in the styles
    v.side = Math.min(560 * this.ui, this.canvas.width / 2 - 16 * this.ui) / f.scale;
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
  }

  show(mod: SceneModule, image: TexImageSource) {
    this.batch?.dispose();
    this.mod = mod;
    this.batch = new Batch(this.gl, this.paint, mod.meta, image);
    release(image);
    this.live = mod.create(this.batch);
    this.settle();
    this.layout();
    if (this.opt.still) this.frame(1);
    else this.start();
  }

  private goal = (t: TimerSignal) => (t.phase !== "focus" ? 1 : t.state === "idle" ? 0 : t.progress);
  /** Go to the state of the timer at once, without easing. */
  private settle() {
    const t = this.signal();
    this.rest = t.phase === "focus" ? 0 : 1;
    this.arc = this.goal(t);
  }

  /** Swap to another scene behind a pixel dissolve. */
  change(mod: SceneModule, image: TexImageSource): Promise<void> {
    if (!this.live || !this.raf || this.calm) {
      this.show(mod, image);
      return Promise.resolve();
    }
    if (this.pending) {
      release(this.pending.image);
      this.pending.done();
    }
    return new Promise((done) => (this.pending = { mod, image, done }));
  }

  start() {
    if (this.raf || this.dead || this.opt.still) return;
    this.last = 0;
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      if (this.last && now - this.last < 1000 / (this.calm && !this.cover ? 4 : (this.opt.fps ?? 30)) - 4) return;
      this.frame(now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Draw one frame at an exact scene time. Used for posters and tests. */
  snapshot(seconds: number) {
    this.world = seconds;
    this.cover = 0;
    this.settle();
    this.last = 0;
    this.frame(1, true);
  }

  private frame(now: number, exact = false) {
    const { gl, batch, live, view } = this;
    if (!batch || !live) return;
    const dt = exact ? 0 : this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 30;
    this.last = now;
    const timer = this.signal();
    const ease = (from: number, to: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
    // while the timer is paused the world loses its colour and comes to a stop, within half a second
    const paused = timer.state === "paused";
    this.speed = this.calm ? 0 : ease(this.speed, paused ? 0 : 1, paused ? 8 : 2.5);
    if (paused && this.speed < 0.03) this.speed = 0;
    const colour = paused ? 0.45 : 1;
    this.sat = ease(this.sat, colour, paused ? 5 : 2.5);
    if (Math.abs(this.sat - colour) < 0.01) this.sat = colour;
    // what the timer decides stops as well, also for people who see no other movement
    const pace = (this.opt.pace ?? 1) * (paused && !this.calm ? this.speed : 1);
    this.rest = ease(this.rest, timer.phase === "focus" ? 0 : 1, 1.2 * pace);
    this.arc = ease(this.arc, this.goal(timer), 1.4 * pace);
    if (this.pending) {
      this.cover = Math.min(1, this.cover + dt * 2.6);
      if (this.cover === 1) {
        const { mod, image, done } = this.pending;
        this.pending = undefined;
        this.show(mod, image);
        done();
        return;
      }
    } else if (this.cover) this.cover = Math.max(0, this.cover - dt * 1.9);
    const step = dt * this.speed;
    this.world += step;

    const ctx: SceneCtx = { t: this.world, dt: step, photo: exact || this.calm, view, timer, rest: this.rest, arc: this.arc };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, view.w, view.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    batch.begin(view);
    live.draw(ctx);
    batch.flush(this.world);

    const g = live.grade?.(ctx) ?? {};
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(this.blit);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.uniform1i(this.bu.frame, 0);
    gl.uniform2f(this.bu.screen, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.bu.scale, this.scale);
    gl.uniform3fv(this.bu.tint, g.tint ?? [1, 1, 1]);
    gl.uniform3fv(this.bu.flash, g.flash ?? [0, 0, 0]);
    gl.uniform1f(this.bu.sat, (g.saturation ?? 1) * this.sat);
    gl.uniform1f(this.bu.vig, g.vignette ?? 0.32);
    gl.uniform1f(this.bu.cover, this.cover);
    gl.uniform3f(this.bu.ink, 0.035, 0.043, 0.07);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  /** `forGood` also gives the graphics memory back at once; the canvas cannot be used again. */
  dispose(forGood = false) {
    this.dead = true;
    this.stop();
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    this.batch?.dispose();
    const { gl } = this;
    gl.deleteFramebuffer(this.fbo);
    gl.deleteTexture(this.fboTex);
    gl.deleteBuffer(this.quad);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.blit);
    gl.deleteProgram(this.paint);
    if (forGood) gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
