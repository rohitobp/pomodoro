import { type DrawOpts, Fx, type SceneMeta, type View } from "./types";

const STRIDE = 16;
const MAX = 6000;

/** Draws every sprite of a scene. */
export const VERT = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 dst;
layout(location=2) in vec4 src;
layout(location=3) in vec4 col;
layout(location=4) in vec4 fx;
uniform vec2 view;
flat out vec4 vSrc;
flat out vec4 vCol;
flat out vec4 vFx;
flat out vec2 vFlip;
flat out vec2 vSize;
out vec2 vAt;
out vec2 vPos;
void main() {
  vSrc = vec4(src.xy, abs(src.zw));
  vFlip = vec2(src.z < 0.0 ? 1.0 : 0.0, src.w < 0.0 ? 1.0 : 0.0);
  vCol = col;
  vFx = fx;
  vSize = dst.zw;
  vAt = corner * dst.zw;
  vPos = dst.xy + corner * dst.zw;
  gl_Position = vec4(vPos / view * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D atlas;
uniform float time;
uniform vec2 origin;
uniform float soft;
flat in vec4 vSrc;
flat in vec4 vCol;
flat in vec4 vFx;
flat in vec2 vFlip;
flat in vec2 vSize;
in vec2 vAt;
in vec2 vPos;
out vec4 frag;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/** The colour between four pixels of the atlas, already multiplied by its opacity. Outside the image there is nothing. */
vec4 between(vec2 p) {
  vec2 at = p - 0.5, i = floor(at), f = at - i;
  vec4 sum = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(k & 1, k >> 1), q = i + o;
    float w = abs(1.0 - o.x - f.x) * abs(1.0 - o.y - f.y);
    if (w < 0.004 || q.x < 0.0 || q.y < 0.0 || q.x >= vSrc.z || q.y >= vSrc.w) continue;
    vec4 t = texelFetch(atlas, ivec2(vSrc.xy + mix(q, vSrc.zw - 1.0 - q, vFlip)), 0);
    sum += vec4(t.rgb * t.a, t.a) * w;
  }
  return sum;
}
void main() {
  vec4 c;
  if (soft > 0.5 && vSrc.z >= 0.5) {
    vec2 q = vAt * vSrc.zw / vSize;
    int fx = int(vFx.x + 0.5);
    float gain = 1.0;
    if (fx == 2) {
      float k = vFx.z > 0.0 ? 1.0 - q.y / vSrc.w : q.y / vSrc.w;
      float x = q.x;
      q.x -= (sin(time * 0.8 + x * 0.013 + vFx.w) * 0.6 + sin(time * 1.9 + x * 0.041 + q.y * 0.02 + vFx.w) * 0.3 + sin(time * 3.7 + x * 0.09) * 0.1) * vFx.y * k * k;
    } else if (fx == 3) gain = 0.5 + 0.5 * sin(time * vFx.y * (0.6 + hash(floor(q / 6.0)) * 1.6) + hash(floor(q / 6.0).yx) * 6.283);
    else if (fx == 4) q.x = mod(q.x + vFx.y, vSrc.z);
    else if (fx == 7) {
      float s = 1.0 / max(vFx.w, 1.0), t = time * vFx.z;
      q += vFx.y * vec2(sin(q.y * s + t) + 0.5 * sin(q.x * s * 1.7 - t * 1.3), 0.7 * sin(q.x * s * 0.9 + t * 0.8) + 0.4 * sin(q.y * s * 2.1 + t * 1.6));
      q = clamp(q, vec2(0.5), vSrc.zw - 0.5);
    }
    c = between(q);
    if (c.a < 0.004) discard;
    float a = abs(vCol.a);
    frag = vec4(c.rgb * gain * vCol.rgb * a, vCol.a < 0.0 ? 0.0 : c.a * a);
    return;
  }
  if (vSrc.z < 0.5) {
    c = vec4(1.0);
  } else {
    vec2 q = floor(vAt);
    int fx = int(vFx.x + 0.5);
    float gain = 1.0;
    if (fx == 1) {
      float row = floor(vPos.y) + origin.y;
      float d = clamp((row - vFx.z) / 120.0, 0.0, 1.0);
      float s = sin(row * 0.83 + time * 1.7) + 0.6 * sin(row * 0.37 - time * 1.1) + 0.5 * sin(row * 2.1 + time * 2.6);
      q.x += floor(s * vFx.y * (0.25 + d) + 0.5);
      q.y += floor(sin(row * 0.6 + time * 1.3) * vFx.y * 0.35 * d + 0.5);
    } else if (fx == 2) {
      float k = vFx.z > 0.0 ? 1.0 - q.y / vSrc.w : q.y / vSrc.w;
      float gust = sin(time * 0.9 + q.x * 0.035 + vFx.w) * 0.65 + sin(time * 2.1 + q.x * 0.11 + q.y * 0.07 + vFx.w) * 0.35;
      q.x -= floor(gust * vFx.y * k * k + 0.5);
    } else if (fx == 3) {
      gain = 0.55 + 0.45 * sin(time * vFx.y * (0.6 + hash(q) * 1.6) + hash(q.yx) * 6.283);
    } else if (fx == 4) {
      q.x = mod(q.x + floor(vFx.y), vSrc.z);
    } else if (fx == 5) {
      float n = hash(vec2(floor(q.x / 3.0) + floor(time * vFx.y * (0.5 + hash(vec2(q.y, 1.0)))), q.y));
      if (n < vFx.z) discard;
    } else if (fx == 6) {
      vec2 m = q + 0.5 - (vSrc.z + 8.0) * 0.5;
      float cs = cos(vFx.y), sn = sin(vFx.y);
      vec2 f = vec2(m.x * cs + m.y * sn, m.y * cs - m.x * sn);
      if (abs(vFx.z) > 0.001) {
        float side = sign(vFx.z), R = 1.0 / abs(vFx.z);
        f.y *= side;
        f = vec2(atan(f.x, R - f.y) * R, (R - length(vec2(f.x, R - f.y))) * side);
      }
      float back = clamp(0.5 - f.x / vSrc.z, 0.0, 1.0);
      f.y -= sin(back * 4.6 - vFx.w) * vSrc.z * 0.075 * back * back;
      q = floor(vSrc.zw * 0.5 + f);
    }
    if (q.x < 0.0 || q.y < 0.0 || q.x >= vSrc.z || q.y >= vSrc.w) discard;
    q = mix(q, vSrc.zw - 1.0 - q, vFlip);
    c = texelFetch(atlas, ivec2(vSrc.xy + q), 0);
    c.rgb *= gain;
    if (c.a < 0.004) discard;
  }
  float a = abs(vCol.a);
  frag = vCol.a < 0.0 ? vec4(c.rgb * vCol.rgb * a * c.a, 0.0) : vec4(c.rgb * vCol.rgb, 1.0) * c.a * a;
}`;

/** Collects sprites and rectangles for a frame and draws them in one call, back to front. */
export class Batch {
  private data = new Float32Array(MAX * STRIDE);
  private n = 0;
  private vao: WebGLVertexArrayObject;
  private buf: WebGLBuffer;
  private quad: WebGLBuffer;
  private u: Record<"view" | "atlas" | "time" | "origin" | "soft", WebGLUniformLocation | null>;
  private tex: WebGLTexture;
  view: View = { w: 1, h: 1, x: 0, y: 0 };

  /** `prog` is VERT and FRAG, already built. It belongs to the stage, which uses it for every scene. */
  constructor(private gl: WebGL2RenderingContext, private prog: WebGLProgram, readonly meta: SceneMeta, image: TexImageSource) {
    this.u = { view: gl.getUniformLocation(prog, "view"), atlas: gl.getUniformLocation(prog, "atlas"), time: gl.getUniformLocation(prog, "time"), origin: gl.getUniformLocation(prog, "origin"), soft: gl.getUniformLocation(prog, "soft") };
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.bindVertexArray(null);
    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }

  has(name: string) {
    return name in this.meta.frames;
  }

  private push(x: number, y: number, w: number, h: number, sx: number, sy: number, sw: number, sh: number, r: number, g: number, b: number, a: number, fx: number, p1: number, p2: number, p3: number) {
    if (this.n >= MAX || x >= this.view.w || y >= this.view.h || x + w <= 0 || y + h <= 0) return;
    const d = this.data;
    let i = this.n++ * STRIDE;
    d[i++] = x; d[i++] = y; d[i++] = w; d[i++] = h;
    d[i++] = sx; d[i++] = sy; d[i++] = sw; d[i++] = sh;
    d[i++] = r; d[i++] = g; d[i++] = b; d[i++] = a;
    d[i++] = fx; d[i++] = p1; d[i++] = p2; d[i] = p3;
  }

  /** Scene to screen position. */
  sx(x: number) { return this.meta.smooth ? x - this.view.x : Math.floor(x - this.view.x); }
  sy(y: number) { return this.meta.smooth ? y - this.view.y : Math.floor(y - this.view.y); }

  /** Draw an image of the atlas at its own place in the scene, optionally moved by (dx, dy). */
  layer(name: string, o: DrawOpts = {}, dx = 0, dy = 0) {
    const f = this.meta.frames[name];
    if (f) this.image(f, this.sx(f[4] + dx), this.sy(f[5] + dy), o);
  }

  /** Draw a sprite with its top-left at a scene position. */
  sprite(name: string, x: number, y: number, o: DrawOpts = {}) {
    const f = this.meta.frames[name];
    if (f) this.image(f, this.sx(x), this.sy(y), o);
  }

  /** Draw a piece of a sprite: `u`, `v`, `w`, `h` are in pixels of the image. Doors use it to slide into a wall. */
  part(name: string, x: number, y: number, u: number, v: number, w: number, h: number, o: DrawOpts = {}) {
    const f = this.meta.frames[name];
    if (f && w > 0 && h > 0) this.image([f[0] + u, f[1] + v, w, h], this.sx(x), this.sy(y), o);
  }

  /** Repeat an image sideways across the whole view, moved by `offset` pixels. */
  loop(name: string, y: number, offset: number, o: DrawOpts = {}) {
    const f = this.meta.frames[name];
    if (!f) return;
    const shift = offset + this.view.x;
    const w = f[2];
    let x = -((((this.meta.smooth ? shift : Math.floor(shift)) % w) + w) % w);
    for (; x < this.view.w; x += w) this.image(f, x, this.sy(y), o);
  }

  private image(f: readonly number[], x: number, y: number, o: DrawOpts) {
    const a = o.a ?? 1;
    if (a <= 0.003) return;
    const t = o.tint;
    if (o.fx === Fx.Swim) o = { ...o, w: f[2] + 8, h: f[2] + 8 };
    this.push(x, y, o.w ?? f[2], o.h ?? f[3], f[0], f[1], o.flipX ? -f[2] : f[2], o.flipY ? -f[3] : f[3], t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1, o.add ? -a : a, o.fx ?? Fx.None, o.p1 ?? 0, o.p2 ?? 0, o.p3 ?? 0);
  }

  /** Plain rectangle at a scene position. Colour channels are 0..1. */
  rect(x: number, y: number, w: number, h: number, r: number, g: number, b: number, a = 1, add = false) {
    this.push(this.sx(x), this.sy(y), w, h, 0, 0, 0, 0, r, g, b, add ? -a : a, 0, 0, 0, 0);
  }

  /** Plain rectangle in screen art pixels (weather). */
  dot(x: number, y: number, w: number, h: number, r: number, g: number, b: number, a = 1, add = false) {
    this.push(Math.floor(x), Math.floor(y), w, h, 0, 0, 0, 0, r, g, b, add ? -a : a, 0, 0, 0, 0);
  }

  begin(view: View) {
    this.view = view;
    this.n = 0;
  }

  flush(time: number) {
    const { gl } = this;
    if (!this.n) return;
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.n * STRIDE));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(this.u.atlas, 0);
    gl.uniform2f(this.u.view, this.view.w, this.view.h);
    gl.uniform2f(this.u.origin, this.view.x, this.view.y);
    gl.uniform1f(this.u.time, time % 3600);
    gl.uniform1f(this.u.soft, this.meta.smooth ? 1 : 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindVertexArray(null);
    this.n = 0;
  }

  dispose() {
    const { gl } = this;
    gl.deleteTexture(this.tex);
    gl.deleteBuffer(this.buf);
    gl.deleteBuffer(this.quad);
    gl.deleteVertexArray(this.vao);
  }
}
