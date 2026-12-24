import { Batch, compile } from "./batch";
import type { LiveScene, SceneCtx, SceneModule, TimerSignal, View } from "./types";

const BLIT_V = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() { uv = vec2(corner.x, 1.0 - corner.y); gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0); }`;

/** Enlarges the small frame by a whole number and applies the final colour grade. */
const BLIT_F = `#version 300 es
precision highp float;
uniform sampler2D frame;
uniform vec2 screen;
uniform float scale;
uniform vec3 tint;
uniform vec3 flash;
uniform float sat;
uniform float vig;
uniform float fade;
in vec2 uv;
out vec4 frag;
void main() {
  ivec2 p = ivec2(floor(uv * screen / scale));
  vec3 c = texelFetch(frame, p, 0).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, sat) * tint + flash * (0.35 + l);
  vec2 q = uv - 0.5;
  c *= 1.0 - vig * smoothstep(0.32, 0.86, length(q * vec2(1.0, 0.92)));
  frag = vec4(c * fade, 1.0);
}`;

export type StageOptions = { fps?: number; still?: boolean; onLost?: () => void };

/** Largest whole-number scale that shows a comfortable part of the scene. */
export function fit(dw: number, dh: number, W: number, H: number) {
  let s = Math.max(1, Math.round(dh / 360));
  const roomW = W - 20;
  const roomH = H - 6;
  while (s > 1 && dw / s < 232) s--;
  while (dw / s > roomW || dh / s > roomH) s++;
  return { scale: s, w: Math.ceil(dw / s), h: Math.ceil(dh / s) };
}

/** Owns the canvas: loads a scene, runs its clock and presents each frame. */
export class Stage {
  private gl: WebGL2RenderingContext;
  private blit: WebGLProgram;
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
  private fade = 0;
  private sat = 1;
  private px = 0;
  private py = 0;
  private view: View = { w: 1, h: 1, x: 0, y: 0, sx: 0, sy: 0 };
  private scale = 1;
  private dead = false;
  /** Pointer position, -1..1 from the centre of the screen. */
  pointer = { x: 0, y: 0 };

  constructor(readonly canvas: HTMLCanvasElement, readonly signal: () => TimerSignal, private opt: StageOptions = {}) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) throw new Error("no-webgl2");
    this.gl = gl;
    this.blit = compile(gl, BLIT_V, BLIT_F);
    for (const n of ["frame", "screen", "scale", "tint", "flash", "sat", "vig", "fade"]) this.bu[n] = gl.getUniformLocation(this.blit, n);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.blit, "corner");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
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

  /** Resize to the exact number of device pixels the canvas covers. */
  resize(dw: number, dh: number) {
    if (dw < 1 || dh < 1) return;
    if (this.canvas.width !== dw || this.canvas.height !== dh) {
      this.canvas.width = dw;
      this.canvas.height = dh;
    }
    this.layout();
    if (this.opt.still) this.frame(this.last || 1);
  }

  private layout() {
    const m = this.mod;
    if (!m) return;
    const { gl } = this;
    const [W, H] = m.meta.size;
    const f = fit(this.canvas.width, this.canvas.height, W, H);
    this.scale = f.scale;
    const tall = f.h > f.w * 1.05;
    // slide from the wide framing towards the clock as the screen gets narrower
    const clock = { x: m.clock.x + m.clock.w / 2, y: m.clock.y + m.clock.h / 2 };
    const narrow = Math.min(1, Math.max(0, (560 - f.w) / 240));
    const target = tall ? (m.lookTall ?? { x: clock.x, y: m.look.y }) : { x: m.look.x + (clock.x - m.look.x) * narrow, y: m.look.y };
    let x = target.x - f.w / 2;
    // the clock must never be cut off
    const pad = Math.max(6, Math.min(16, (f.w - m.clock.w) / 2));
    x = Math.min(x, m.clock.x - pad);
    x = Math.max(x, m.clock.x + m.clock.w + pad - f.w);
    const v = this.view;
    v.w = f.w;
    v.h = f.h;
    v.x = Math.round(Math.min(W - 10 - f.w, Math.max(10, x)));
    v.y = Math.round(Math.min(H - 3 - f.h, Math.max(3, target.y - f.h / 2)));
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
  }

  /** Where the in-scene clock is on the page, in CSS pixels. */
  clockRect() {
    if (!this.mod) return null;
    const k = this.scale / (this.canvas.width / (this.canvas.clientWidth || 1));
    const c = this.mod.clock;
    return { x: (c.x - this.view.x) * k, y: (c.y - this.view.y) * k, w: c.w * k, h: c.h * k };
  }

  show(mod: SceneModule, image: TexImageSource) {
    this.batch?.dispose();
    this.mod = mod;
    this.batch = new Batch(this.gl, mod.meta, image);
    this.live = mod.create(this.batch);
    this.fade = this.opt.still ? 1 : 0;
    this.rest = this.signal().phase === "focus" ? 0 : 1;
    this.layout();
    if (this.opt.still) this.frame(1);
    else this.start();
  }

  start() {
    if (this.raf || this.dead || this.opt.still) return;
    this.last = 0;
    const gap = 1000 / (this.opt.fps ?? 30) - 4;
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      if (this.last && now - this.last < gap) return;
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
    this.fade = 1;
    this.rest = this.signal().phase === "focus" ? 0 : 1;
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
    // the world slows down and drains of colour while the timer is paused
    this.speed = ease(this.speed, timer.state === "paused" ? 0.12 : 1, 2.5);
    this.sat = ease(this.sat, timer.state === "paused" ? 0.45 : 1, 2.5);
    this.rest = ease(this.rest, timer.phase === "focus" ? 0 : 1, 1.2);
    this.fade = Math.min(1, this.fade + dt * 1.6);
    this.px = ease(this.px, this.pointer.x, 3);
    this.py = ease(this.py, this.pointer.y, 3);
    view.sx = this.px * 5;
    view.sy = this.py * 2;
    const step = dt * this.speed;
    this.world += step;

    const ctx: SceneCtx = { t: this.world, dt: step, view, timer, rest: this.rest };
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
    gl.uniform1f(this.bu.fade, this.fade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  dispose() {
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
  }
}
