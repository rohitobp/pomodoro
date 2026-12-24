/** Shared audio plumbing. Works with a live context and with an offline one, so sounds can be measured in tests. */
export type Rig = {
  ctx: BaseAudioContext;
  music: GainNode;
  ambience: GainNode;
  bell: GainNode;
  master: GainNode;
  noise: Record<"white" | "pink" | "brown", AudioBuffer>;
  strings: Map<string, AudioBuffer>;
  halls: Map<string, AudioBuffer>;
};

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function buffer(ctx: BaseAudioContext, seconds: number, fill: (d: Float32Array, sr: number, channel: number) => void, channels = 1) {
  const b = ctx.createBuffer(channels, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let c = 0; c < channels; c++) fill(b.getChannelData(c), ctx.sampleRate, c);
  return b;
}

/** Unplugs notes that have finished, so the browser stops spending time on them. */
export class Sweeper {
  private list: { at: number; node: AudioNode }[] = [];
  add(at: number, ...nodes: AudioNode[]) {
    for (const node of nodes) this.list.push({ at, node });
  }
  sweep(now: number) {
    this.list = this.list.filter((x) => x.at > now || x.node.disconnect());
  }
}

/** Blend the end of a loop into its start so it never clicks. */
function seamless(d: Float32Array, sr: number) {
  const n = Math.floor(sr * 0.08);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    d[i] = d[i] * k + d[d.length - n + i] * (1 - k);
  }
}

export function createRig(ctx: BaseAudioContext): Rig {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 14;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.006;
  limiter.release.value = 0.22;
  limiter.connect(ctx.destination);
  const master = ctx.createGain();
  master.connect(limiter);
  const bus = (v: number) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(master);
    return g;
  };
  return {
    ctx,
    master,
    music: bus(1),
    ambience: bus(1),
    bell: bus(0.6),
    noise: {
      white: buffer(ctx, 3, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }),
      pink: buffer(ctx, 9, (d, sr) => {
        let a = 0, b = 0, c = 0;
        for (let i = 0; i < d.length; i++) {
          const w = Math.random() * 2 - 1;
          a = 0.99765 * a + w * 0.099046;
          b = 0.963 * b + w * 0.2965164;
          c = 0.57 * c + w * 1.0526913;
          d[i] = (a + b + c + w * 0.1848) * 0.12;
        }
        seamless(d, sr);
      }),
      brown: buffer(ctx, 9, (d, sr) => {
        let last = 0;
        for (let i = 0; i < d.length; i++) {
          last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
          d[i] = last * 3.5;
        }
        seamless(d, sr);
      }),
    },
    strings: new Map(),
    halls: new Map(),
  };
}

/** Reverb of a room: noise that dies away, losing its high notes first. */
export function hall(r: Rig, seconds: number, dark: number): AudioBuffer {
  const key = `${seconds}:${dark}`;
  let b = r.halls.get(key);
  if (!b) {
    b = buffer(r.ctx, seconds, (d, sr) => {
      let low = 0;
      const early = Math.floor(sr * 0.018);
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        const a = Math.min(0.96, dark + t * (1 - dark) * 0.85);
        low = low * a + (Math.random() * 2 - 1) * (1 - a);
        d[i] = low * (1 - t) ** 2.6 * Math.min(1, i / early);
      }
      let e = 0;
      for (const v of d) e += v * v;
      const k = 1 / Math.sqrt(e || 1);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }, 2);
    r.halls.set(key, b);
  }
  return b;
}

/** Plucked string (Karplus-Strong), rendered once per note and reused. */
export function string(r: Rig, midi: number, o: { bright: number; ring: number; body?: number }): AudioBuffer {
  const key = `${midi}:${o.bright}:${o.ring}`;
  let b = r.strings.get(key);
  if (!b) {
    b = buffer(r.ctx, Math.min(4.5, o.ring * 1.4), (d, sr) => {
      const period = sr / hz(midi);
      const n = Math.floor(period);
      const frac = period - n;
      const line = new Float32Array(n + 1);
      let last = 0;
      for (let i = 0; i <= n; i++) {
        last = last * (1 - o.bright) + (Math.random() * 2 - 1) * o.bright;
        line[i] = last;
      }
      // plucked away from the middle, which thins out some overtones like on a real instrument
      const p = Math.floor(n * 0.17);
      const copy = line.slice();
      for (let i = 0; i <= n; i++) line[i] = copy[i] - copy[(i + p) % (n + 1)] * 0.8;
      const loss = 0.001 ** (1 / (hz(midi) * o.ring));
      let at = 0;
      let peak = 0;
      for (let i = 0; i < d.length; i++) {
        const a = line[at];
        const c = line[(at + 1) % (n + 1)];
        d[i] = a + (c - a) * frac;
        line[at] = loss * (0.5 * a + 0.5 * c);
        at = (at + 1) % (n + 1);
        peak = Math.max(peak, Math.abs(d[i]));
      }
      const fade = Math.floor(sr * 0.05);
      for (let i = 0; i < d.length; i++) d[i] = (d[i] / (peak || 1)) * Math.min(1, (d.length - i) / fade);
    });
    r.strings.set(key, b);
  }
  return b;
}

/** Soft bells at the end of a session. Each world has its own. */
export function chime(r: Rig, world: "tokyo" | "dark-fantasy" | "anime", kind: "focus" | "break", when = 0) {
  const { ctx } = r;
  const t0 = Math.max(ctx.currentTime, when) + 0.05;
  const note = (f: number, d: number, g: number, len: number, partials: readonly (readonly [number, number])[]) => {
    for (const [k, a] of partials) {
      const o = ctx.createOscillator();
      o.frequency.value = f * k;
      const v = ctx.createGain();
      v.gain.setValueAtTime(0, t0 + d);
      v.gain.linearRampToValueAtTime(g * a, t0 + d + 0.008);
      v.gain.exponentialRampToValueAtTime(0.0001, t0 + d + len / Math.sqrt(k));
      o.connect(v).connect(r.bell);
      o.start(t0 + d);
      o.stop(t0 + d + len + 0.1);
    }
  };
  if (world === "tokyo") {
    // rising or falling like the melody of a station platform
    const m = [[1, 1], [2, 0.32], [3, 0.1]] as const;
    const tune = kind === "focus" ? [76, 79, 84, 88, 86, 84] : [88, 84, 79, 81, 79, 76];
    tune.forEach((n, i) => note(hz(n), i * 0.24, 0.2, 1.5, m));
  } else if (world === "dark-fantasy") {
    const bell = [[0.5, 0.5], [1, 1], [1.19, 0.5], [1.5, 0.32], [2, 0.42], [2.74, 0.2], [3.76, 0.1]] as const;
    (kind === "focus" ? [50, 50, 57] : [57, 53, 50]).forEach((n, i) => note(hz(n), i * 1.35, 0.26, 5.5, bell));
  } else {
    const glass = [[1, 1], [2.76, 0.3], [5.4, 0.12]] as const;
    (kind === "focus" ? [84, 88, 91, 96] : [91, 88, 86, 84]).forEach((n, i) => note(hz(n), i * 0.17, 0.16, 2.2, glass));
  }
}
