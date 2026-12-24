import { type Rig, Sweeper, hall, hz, pick, rand } from "./rig";

/** Every background sound is synthesised here, so none of it needs a licence. */
export const AMBIENCE_IDS = ["rain", "train", "street", "crowd", "cafe", "library", "keyboard", "fire", "wind", "thunder", "bells", "night", "cicadas", "waves", "chimes", "stream"] as const;
export type AmbienceId = (typeof AMBIENCE_IDS)[number];
export const AMBIENCE_GROUPS: Record<"tokyo" | "dark-fantasy" | "anime", AmbienceId[]> = {
  tokyo: ["rain", "train", "street", "crowd", "cafe", "library", "keyboard"],
  "dark-fantasy": ["fire", "wind", "thunder", "bells", "night"],
  anime: ["cicadas", "waves", "chimes", "stream"],
};

/** Loudness correction so that every slider feels the same. Measured with art/audio.ts. */
const LEVEL: Record<AmbienceId, number> = { rain: 0.53, train: 0.66, street: 0.71, crowd: 2.2, cafe: 3, library: 1.8, keyboard: 3.7, fire: 0.85, wind: 0.72, thunder: 0.8, bells: 1.2, night: 3, cicadas: 1.4, waves: 0.95, chimes: 2.9, stream: 1.7 };

type Repeat = { next: number; min: number; max: number; fn: (t: number) => void };
type Burst = { type?: BiquadFilterType; f?: number; f2?: number; q?: number; dur?: number; g?: number; pan?: number; attack?: number };
type Tone = { f: number; f2?: number; dur?: number; g?: number; type?: OscillatorType; pan?: number; attack?: number };

export class Ambient {
  private out: GainNode;
  private pre: GainNode;
  private repeats: Repeat[] = [];
  private sources: AudioScheduledSourceNode[] = [];
  private t0: number;
  private done = new Sweeper();

  constructor(readonly rig: Rig, readonly id: AmbienceId, dest: AudioNode = rig.ambience) {
    const { ctx } = rig;
    this.t0 = ctx.currentTime;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);
    this.pre = ctx.createGain();
    this.pre.gain.value = LEVEL[id];
    this.pre.connect(this.out);
    BUILD[id](this, this.pre);
  }

  volume(v: number, fade = 0.15) {
    const { currentTime } = this.rig.ctx;
    this.out.gain.cancelScheduledValues(currentTime);
    this.out.gain.setTargetAtTime(v, currentTime, fade);
  }

  /** Schedule every event up to `until`. */
  fill(until: number) {
    const now = this.rig.ctx.currentTime;
    this.done.sweep(now);
    for (const r of this.repeats)
      while (r.next < until) {
        // after a pause, skip what would have sounded meanwhile
        if (r.next >= now - 0.05) r.fn(Math.max(r.next, now + 0.005));
        r.next = Math.max(r.next, now - 0.05) + rand(r.min, r.max);
      }
  }

  stop(fade = 0.5) {
    this.volume(0, fade);
    this.repeats = [];
    setTimeout(() => {
      for (const s of this.sources) s.stop();
      this.out.disconnect();
    }, fade * 6000 + 200);
  }

  // ── building blocks ──
  every(min: number, max: number, fn: (t: number) => void, first = rand(0, Math.min(max, 3))) {
    this.repeats.push({ next: this.t0 + 0.05 + first, min, max, fn });
  }
  gain(v: number) {
    const g = this.rig.ctx.createGain();
    g.gain.value = v;
    return g;
  }
  filter(type: BiquadFilterType, f: number, q = 0.7) {
    const n = this.rig.ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    return n;
  }
  pan(p: number) {
    const n = this.rig.ctx.createStereoPanner();
    n.pan.value = Math.max(-1, Math.min(1, p));
    return n;
  }
  loop(buffer: AudioBuffer, rate = 1) {
    const s = this.rig.ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = rate;
    s.start(0, rand(0, buffer.duration * 0.9));
    this.sources.push(s);
    return s;
  }
  noise(kind: keyof Rig["noise"]) {
    return this.loop(this.rig.noise[kind]);
  }
  /** The same noise twice with a time offset, one per ear: wide, but still full in mono. */
  wide(kind: keyof Rig["noise"], ...nodes: (() => AudioNode)[]) {
    const m = this.gain(1);
    for (const p of [-0.75, 0.75]) chain(this.noise(kind), ...nodes.map((f) => f()), this.pan(p), m);
    return m;
  }
  room(seconds: number, dark: number, level: number, dest: AudioNode) {
    const c = this.rig.ctx.createConvolver();
    c.normalize = false;
    c.buffer = hall(this.rig, seconds, dark);
    const input = this.gain(1);
    input.connect(dest);
    chain(input, c, this.gain(level), dest);
    return input;
  }
  /** Long texture rendered once: `fill` writes both channels. */
  texture(key: string, seconds: number, fill: (put: (at: number, pan: number, len: number, f: (t: number) => number) => void) => void) {
    const { ctx, strings } = this.rig;
    let b = strings.get(key);
    if (!b) {
      b = ctx.createBuffer(2, Math.floor(seconds * ctx.sampleRate), ctx.sampleRate);
      const l = b.getChannelData(0);
      const r = b.getChannelData(1);
      const sr = ctx.sampleRate;
      fill((at, pan, len, f) => {
        const i0 = Math.floor(at * sr);
        const n = Math.floor(len * sr);
        const gl = Math.cos(((pan + 1) * Math.PI) / 4);
        const gr = Math.sin(((pan + 1) * Math.PI) / 4);
        // wraps around the end, so the loop has no seam
        for (let i = 0; i < n; i++) {
          const v = f(i / sr);
          const k = (i0 + i) % l.length;
          l[k] += v * gl;
          r[k] += v * gr;
        }
      });
      strings.set(key, b);
    }
    return this.loop(b);
  }
  burst(dest: AudioNode, t: number, { type = "bandpass", f = 1000, f2, q = 1, dur = 0.05, g = 0.1, pan = 0, attack = 0.002 }: Burst) {
    const { ctx, noise } = this.rig;
    const s = ctx.createBufferSource();
    s.buffer = noise.white;
    const fl = this.filter(type, f, q);
    if (f2) {
      fl.frequency.setValueAtTime(f, t);
      fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    }
    const v = ctx.createGain();
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + attack);
    v.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.005));
    const p = this.pan(pan);
    chain(s, fl, v, p, dest);
    this.done.add(t + dur + 0.1, p);
    s.start(t, rand(0, 1.8));
    s.stop(t + dur + 0.05);
  }
  tone(dest: AudioNode, t: number, { f, f2, dur = 0.2, g = 0.05, type = "sine", pan = 0, attack = 0.004 }: Tone) {
    const { ctx } = this.rig;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const v = ctx.createGain();
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + attack);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = this.pan(pan);
    chain(o, v, p, dest);
    this.done.add(t + dur + 0.1, p);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  /** Something that swells and fades, such as a gust, a wave or a passing car. */
  swell(dest: AudioNode, t: number, o: { kind: keyof Rig["noise"]; up: number; down: number; g: number; f: [number, number, number]; type?: BiquadFilterType; q?: number; pan?: [number, number] }) {
    const { ctx, noise } = this.rig;
    const end = t + o.up + o.down;
    const s = ctx.createBufferSource();
    s.buffer = noise[o.kind];
    s.loop = true;
    const fl = this.filter(o.type ?? "lowpass", o.f[0], o.q ?? 0.5);
    fl.frequency.setValueAtTime(o.f[0], t);
    fl.frequency.exponentialRampToValueAtTime(o.f[1], t + o.up);
    fl.frequency.exponentialRampToValueAtTime(o.f[2], end);
    const v = ctx.createGain();
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(o.g * 0.45, t + o.up * 0.65);
    v.gain.linearRampToValueAtTime(o.g, t + o.up);
    v.gain.linearRampToValueAtTime(o.g * 0.4, t + o.up + o.down * 0.4);
    v.gain.linearRampToValueAtTime(0, end);
    const p = this.pan(o.pan?.[0] ?? 0);
    if (o.pan) {
      p.pan.setValueAtTime(o.pan[0], t);
      p.pan.linearRampToValueAtTime(o.pan[1], end);
    }
    chain(s, fl, v, p, dest);
    this.done.add(end + 0.2, p);
    s.start(t, rand(0, 6));
    s.stop(end + 0.1);
  }
  /** Voices you cannot make out: noise through vowel filters, talking in syllables. */
  murmur(dest: AudioNode, voices: number, lo: number, hi: number, level: number) {
    for (let i = 0; i < voices; i++) {
      const src = this.noise("white");
      const f = rand(lo, hi);
      const v = this.gain(0);
      chain(src, this.filter("bandpass", f, 3), v);
      chain(src, this.filter("bandpass", f * rand(2.2, 3), 4), this.gain(0.5), v);
      chain(v, this.pan(rand(-0.8, 0.8)), dest);
      let talking = Math.random() < 0.6;
      this.every(0.11, 0.26, (t) => {
        if (Math.random() < 0.04) talking = !talking;
        v.gain.linearRampToValueAtTime(talking && Math.random() > 0.2 ? rand(0.3, 1) * level : 0, t + 0.08);
      });
    }
  }
  /** Someone walks past from one side to the other. */
  walker(dest: AudioNode, t0: number, level: number, soft = false) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const pace = rand(0.46, 0.6);
    const steps = Math.floor(rand(8, 18));
    const f = rand(500, 900);
    for (let i = 0; i < steps; i++) {
      const k = i / (steps - 1);
      const pan = dir * (1.8 * k - 0.9);
      const v = Math.sin(Math.PI * k) * level + 0.002;
      const t = t0 + i * pace + rand(0, 0.03);
      this.burst(dest, t, { type: "lowpass", f, dur: soft ? 0.06 : 0.08, g: 0.35 * v, pan });
      this.burst(dest, t + 0.035, { type: "highpass", f: soft ? 1800 : 2600, dur: 0.025, g: (soft ? 0.05 : 0.1) * v, pan });
    }
  }
}

function chain(...n: AudioNode[]) {
  for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]);
  return n[n.length - 1];
}

const TAU = Math.PI * 2;

const BUILD: Record<AmbienceId, (a: Ambient, o: AudioNode) => void> = {
  rain(a, o) {
    chain(a.wide("pink", () => a.filter("highpass", 900), () => a.filter("lowpass", 7500)), a.gain(0.5), o);
    chain(a.wide("brown", () => a.filter("lowpass", 420)), a.gain(0.3), o);
    // single drops on the pavement and on the awning
    const drops = a.texture("rain", 11, (put) => {
      for (let i = 0; i < 900; i++) {
        const f = rand(1400, 5600);
        const g = 0.09 * Math.random() ** 3 + 0.006;
        const k = rand(110, 340);
        put(rand(0, 11), rand(-1, 1), 0.04, (t) => Math.sin(TAU * f * t * (1 - t * 4)) * Math.exp(-t * k) * g * Math.min(1, t * 6000));
      }
      for (let i = 0; i < 26; i++) {
        const f = rand(420, 900);
        const g = rand(0.02, 0.06);
        put(rand(0, 11), rand(-0.8, 0.8), 0.12, (t) => Math.sin(TAU * f * t * (1 + t * 2)) * Math.exp(-t * 42) * g * Math.min(1, t * 2500));
      }
    });
    chain(drops, a.gain(1.1), o);
    const gust = a.gain(0.12);
    chain(a.noise("white"), a.filter("bandpass", 3400, 0.5), gust, o);
    a.every(1.5, 4, (t) => gust.gain.linearRampToValueAtTime(rand(0.03, 0.14), t + 1.4));
  },

  train(a, o) {
    const rumble = a.gain(0.6);
    chain(a.wide("brown", () => a.filter("lowpass", 210)), rumble, o);
    chain(a.wide("pink", () => a.filter("bandpass", 620, 0.6)), a.gain(0.4), o);
    a.every(0.9, 2, (t) => rumble.gain.linearRampToValueAtTime(rand(0.42, 0.66), t + 0.8));
    const clack = (t: number, v: number) => {
      a.burst(o, t, { f: 1500, q: 1.3, dur: 0.07, g: 0.22 * v });
      a.tone(o, t, { f: 75, f2: 48, dur: 0.18, g: 0.4 * v });
    };
    a.every(1.85, 1.95, (t) => {
      clack(t, 1);
      clack(t + 0.13, 0.8);
      clack(t + 0.95, 0.9);
      clack(t + 1.08, 0.7);
    });
    // the chime before a station
    a.every(50, 110, (t) => [[659, 0], [523, 0.45], [659, 1.2], [523, 1.65]].forEach(([f, d]) => a.tone(o, t + d, { f, dur: 1, g: 0.035 })), rand(24, 60));
  },

  street(a, o) {
    chain(a.wide("brown", () => a.filter("lowpass", 380)), a.gain(0.5), o);
    a.every(2.5, 8, (t) => {
      const d = Math.random() < 0.5 ? -1 : 1;
      a.swell(o, t, { kind: "pink", up: rand(1.2, 2.2), down: rand(1.3, 2.4), g: rand(0.5, 1), f: [300, rand(1200, 1800), 300], pan: [-d, d] });
    }, 0.2);
    // the bird call of the crossing
    a.every(40, 75, (t) => {
      for (let i = 0; i < 16; i++) {
        a.tone(o, t + i * 0.5, { f: 2900, f2: 2300, dur: 0.09, g: 0.022, pan: 0.4 });
        a.tone(o, t + i * 0.5 + 0.15, { f: 2600, f2: 2050, dur: 0.1, g: 0.018, pan: 0.4 });
      }
    }, rand(9, 20));
    a.every(25, 60, (t) => {
      const pan = rand(-0.8, 0.8);
      for (const d of [0, 0.18]) {
        a.tone(o, t + d, { f: 3150, dur: 0.6, g: 0.02, pan });
        a.tone(o, t + d, { f: 4400, dur: 0.4, g: 0.01, pan });
      }
    }, rand(12, 40));
    a.every(1.5, 4, (t) => a.walker(o, t, rand(0.25, 0.5)));
  },

  crowd(a, o) {
    a.murmur(o, 7, 300, 850, 0.12);
    chain(a.wide("pink", () => a.filter("bandpass", 500, 0.4)), a.gain(0.16), o);
    a.every(0.7, 2.6, (t) => a.walker(o, t, rand(0.5, 1)), 0.1);
  },

  cafe(a, o) {
    a.murmur(o, 6, 380, 1000, 0.09);
    chain(a.wide("brown", () => a.filter("lowpass", 300)), a.gain(0.09), o);
    const clink = (t: number, g: number) => {
      const f = rand(3000, 5200);
      const pan = rand(-0.8, 0.8);
      a.tone(o, t, { f, dur: 0.35, g, pan });
      a.tone(o, t, { f: f * 2.7, dur: 0.15, g: g * 0.4, pan });
    };
    a.every(2, 7, (t) => {
      clink(t, rand(0.012, 0.026));
      if (Math.random() < 0.3) clink(t + rand(0.1, 0.3), 0.01);
    });
    a.every(15, 35, (t) => { for (let i = 0; i < 7; i++) a.tone(o, t + i * 0.13, { f: rand(5000, 6000), dur: 0.08, g: 0.007, pan: 0.3 }); });
    a.every(40, 90, (t) => a.swell(o, t, { kind: "white", up: 0.9, down: 4, g: 0.05, f: [2600, 3400, 2800], type: "highpass", pan: [-0.5, -0.5] }), rand(14, 40));
  },

  library(a, o) {
    chain(a.wide("brown", () => a.filter("lowpass", 260)), a.gain(0.12), o);
    chain(a.wide("pink", () => a.filter("bandpass", 700, 0.4)), a.gain(0.04), o);
    let tick = false;
    a.every(1, 1, (t) => {
      tick = !tick;
      a.burst(o, t, { f: tick ? 2600 : 2100, q: 4, dur: 0.02, g: 0.05, pan: 0.6 });
    });
    a.every(6, 16, (t) => {
      const pan = rand(-0.7, 0.7);
      a.burst(o, t, { f: 1200, f2: 3800, q: 0.9, dur: 0.45, g: 0.13, attack: 0.15, pan });
      a.burst(o, t + 0.4, { type: "lowpass", f: 900, dur: 0.06, g: 0.08, pan });
    });
    a.every(5, 13, (t) => {
      const pan = rand(-0.6, 0.6);
      let at = t;
      for (let i = 0, n = Math.floor(rand(6, 18)); i < n; i++) {
        at += rand(0.06, 0.14);
        a.burst(o, at, { type: "highpass", f: 3500, dur: rand(0.03, 0.07), g: rand(0.02, 0.04), attack: 0.01, pan });
      }
    });
    a.every(20, 45, (t) => a.walker(o, t, 0.4, true));
  },

  keyboard(a, o) {
    chain(a.noise("brown"), a.filter("lowpass", 200), a.gain(0.05), o);
    const key = (t: number, space: boolean) => {
      const pan = space ? 0.05 : rand(-0.25, 0.25);
      if (space) a.burst(o, t, { f: 1100, dur: 0.06, g: 0.2, pan });
      else {
        a.burst(o, t, { f: rand(3000, 4500), q: 2, dur: 0.025, g: rand(0.12, 0.24), pan });
        a.burst(o, t, { type: "lowpass", f: 600, dur: 0.03, g: 0.1, pan });
      }
      // the key coming back up
      a.burst(o, t + rand(0.06, 0.1), { f: rand(4200, 5600), q: 2, dur: 0.012, g: 0.035, pan });
    };
    // typing comes in bursts, with pauses to think
    let left = 20;
    a.every(0.07, 0.17, (t) => {
      if (left-- <= 0) {
        if (left < -rand(8, 40)) left = Math.floor(rand(8, 44));
        return;
      }
      if (Math.random() > 0.08) key(t, Math.random() < 0.15);
    }, 0.1);
  },

  fire(a, o) {
    const roar = a.gain(0.4);
    chain(a.wide("brown", () => a.filter("lowpass", 240), () => a.filter("highpass", 45)), roar, o);
    a.every(0.12, 0.4, (t) => roar.gain.linearRampToValueAtTime(rand(0.24, 0.56), t + 0.12));
    chain(a.wide("pink", () => a.filter("bandpass", 1100, 0.4)), a.gain(0.2), o);
    // crackling wood comes in little volleys
    const wood = a.texture("fire", 17, (put) => {
      for (let v = 0; v < 62; v++) {
        const at = rand(0, 17);
        const pan = rand(-0.6, 0.6);
        const n = Math.floor(rand(1, 9));
        for (let i = 0, t0 = at; i < n; i++) {
          t0 += rand(0.008, 0.09);
          const f = rand(900, 5200);
          const g = 0.42 * Math.random() ** 2.6 + 0.02;
          const k = rand(260, 900);
          let hold = 0;
          put(t0 % 17, pan + rand(-0.15, 0.15), 0.02, (t) => {
            hold = hold * 0.5 + (Math.random() * 2 - 1) * 0.5;
            return (Math.sin(TAU * f * t) * 0.6 + hold) * Math.exp(-t * k) * g;
          });
        }
      }
      for (let i = 0; i < 7; i++) {
        const f = rand(150, 260);
        put(rand(0, 17), rand(-0.4, 0.4), 0.09, (t) => (Math.sin(TAU * f * t) * 0.5 + (Math.random() - 0.5) * 0.7) * Math.exp(-t * 60) * 0.3);
      }
    });
    chain(wood, a.gain(1.5), o);
    // sap hissing in a log
    a.every(7, 18, (t) => a.swell(o, t, { kind: "white", up: rand(0.2, 0.6), down: rand(0.5, 1.6), g: 0.03, f: [3000, 4600, 3600], type: "bandpass", q: 1.4, pan: [0.3, 0.2] }));
  },

  wind(a, o) {
    // three bands that open and close on their own, plus a whistle in the strongest gusts
    for (const [f, q, g, p] of [[240, 0.8, 1, 0], [520, 1.6, 0.75, -0.55], [830, 2.4, 0.5, 0.6]] as const) {
      const bp = a.filter("bandpass", f, q);
      const v = a.gain(g * 0.5);
      chain(a.noise("pink"), bp, v, a.pan(p), o);
      a.every(1.6, 4.2, (t) => {
        const s = Math.random() ** 1.5;
        const d = rand(1.2, 2.6);
        bp.frequency.linearRampToValueAtTime(f * (0.75 + s * 0.8), t + d);
        v.gain.linearRampToValueAtTime(g * (0.22 + s * 1.1), t + d);
      });
    }
    chain(a.wide("brown", () => a.filter("lowpass", 160)), a.gain(0.4), o);
    a.every(9, 24, (t) => {
      const f = rand(900, 1500);
      a.swell(o, t, { kind: "white", up: rand(1.4, 2.6), down: rand(1.6, 3), g: 0.06, f: [f * 0.82, f, f * 0.78], type: "bandpass", q: 22, pan: [rand(-0.6, 0.6), rand(-0.6, 0.6)] });
    });
  },

  thunder(a, o) {
    chain(a.wide("brown", () => a.filter("lowpass", 130)), a.gain(0.3), o);
    const far = a.room(5, 0.75, 0.9, o);
    a.every(14, 38, (t) => {
      const near = Math.random() ** 1.6;
      const pan = rand(-0.5, 0.5);
      if (near > 0.45) for (let i = 0, at = t; i < 6; i++, at += rand(0.02, 0.1)) a.burst(far, at, { type: "bandpass", f: rand(700, 2200), q: 0.5, dur: rand(0.07, 0.24), g: 0.24 * near, pan });
      // the roll: several rumbles on top of each other
      for (let i = 0, n = Math.floor(rand(4, 8)), at = t + 0.05; i < n; i++, at += rand(0.25, 0.9))
        a.swell(far, at, { kind: "brown", up: rand(0.08, 0.5), down: rand(1.4, 3.4), g: (0.8 - i * 0.07) * (0.5 + near * 0.6), f: [150, 240 + near * 420, 80], pan: [pan, pan * -0.4] });
    }, 0.6);
  },

  bells(a, o) {
    chain(a.wide("pink", () => a.filter("bandpass", 340, 0.7)), a.gain(0.1), o);
    const tower = a.room(6, 0.62, 1.5, o);
    const lp = a.filter("lowpass", 2100, 0.4);
    lp.connect(tower);
    // hum, prime, minor third, fifth, octave and upper partials of a cast bell
    const partials = [[0.5, 0.55, 9], [1, 0.8, 6.5], [1.19, 0.6, 5], [1.5, 0.3, 3.6], [2, 0.75, 3.2], [2.52, 0.2, 2], [2.98, 0.22, 1.6], [4.1, 0.12, 1]] as const;
    const toll = (t: number, midi: number, v: number, pan: number) => {
      for (const [k, g, d] of partials) a.tone(lp, t, { f: hz(midi) * k * rand(0.999, 1.001), dur: d, g: 0.05 * g * v, pan, attack: 0.006 });
      a.burst(lp, t, { f: 1500, q: 0.8, dur: 0.05, g: 0.05 * v, pan });
    };
    a.every(19, 36, (t) => {
      const big = Math.random() < 0.6;
      const n = Math.floor(rand(2, 5));
      for (let i = 0; i < n; i++) {
        toll(t + i * 3.1, big ? 50 : 57, 1 - i * 0.12, -0.2);
        if (!big && Math.random() < 0.6) toll(t + i * 3.1 + 1.5, 53, 0.6, 0.3);
      }
    }, 0.3);
  },

  night(a, o) {
    chain(a.wide("pink", () => a.filter("bandpass", 420, 0.5)), a.gain(0.1), o);
    // each cricket keeps its own pitch, place and rhythm
    for (let i = 0; i < 6; i++) {
      const f = rand(3900, 5100);
      const pan = rand(-1, 1);
      const far = rand(0.25, 1);
      const gap = rand(0.36, 0.62);
      let singing = Math.random() < 0.7;
      a.every(gap, gap * 1.03, (t) => {
        if (Math.random() < 0.05) singing = !singing;
        if (!singing) return;
        for (let k = 0; k < 3; k++) a.tone(o, t + k * 0.034, { f: f * 1.01, f2: f, dur: 0.03, g: 0.03 * far, pan, attack: 0.008 });
      });
    }
    // a deeper, continuous trill further away
    const trill = a.gain(0);
    const o1 = a.rig.ctx.createOscillator();
    o1.frequency.value = 2850;
    const am = a.rig.ctx.createOscillator();
    am.frequency.value = 27;
    const depth = a.gain(0.006);
    am.connect(depth).connect(trill.gain);
    trill.gain.value = 0.006;
    chain(o1, trill, a.pan(-0.6), o);
    o1.start();
    am.start();
    // an owl now and then
    const wood = a.room(3.4, 0.6, 0.9, o);
    a.every(22, 60, (t) => {
      const pan = rand(-0.7, 0.7);
      const f = rand(330, 390);
      [[0, 0.5], [0.95, 0.16], [1.2, 0.18], [1.5, 0.7]].forEach(([d, len]) => a.tone(wood, t + d, { f: f * 1.03, f2: f * 0.94, dur: len, g: 0.05, pan, attack: 0.07 }));
    }, rand(5, 14));
  },

  cicadas(a, o) {
    // the steady "jiii" of summer trees
    for (const [f, rate, p, g] of [[4700, 88, -0.35, 0.42], [6100, 113, 0.5, 0.42]] as const) {
      const v = a.gain(g * 0.3);
      const am = a.rig.ctx.createOscillator();
      am.type = "triangle";
      am.frequency.value = rate;
      const depth = a.gain(g * 0.3);
      am.connect(depth).connect(v.gain);
      am.start();
      chain(a.noise("white"), a.filter("bandpass", f, 7), a.filter("highpass", 2500), v, a.pan(p), o);
      const slow = [v.gain, depth.gain];
      a.every(3, 7, (t) => {
        const k = g * rand(0.12, 0.4);
        for (const s of slow) s.linearRampToValueAtTime(k, t + 2.4);
      });
    }
    // the evening cicada: "kana-kana-kana", falling at the end
    const hill = a.room(2.6, 0.35, 0.8, o);
    a.every(6, 15, (t) => {
      const pan = rand(-0.9, 0.9);
      const f = rand(3900, 4400);
      const n = Math.floor(rand(22, 38));
      const v = rand(0.35, 1);
      for (let i = 0, at = t; i < n; i++) {
        const k = i / n;
        const rise = Math.min(1, k * 5) * (1 - k) ** 0.7;
        a.tone(hill, at, { f: f * (1 - k * 0.07), f2: f * (0.9 - k * 0.07), dur: 0.085, g: 0.045 * v * rise + 0.0005, pan, attack: 0.012 });
        at += 0.098 + k * 0.05;
      }
    }, 0.5);
  },

  waves(a, o) {
    chain(a.wide("brown", () => a.filter("lowpass", 230)), a.gain(0.35), o);
    chain(a.wide("pink", () => a.filter("bandpass", 1600, 0.4)), a.gain(0.05), o);
    a.every(5.5, 9, (t) => {
      const g = rand(0.55, 1);
      const p = rand(-0.5, 0.5);
      const up = rand(2.4, 3.8);
      a.swell(o, t, { kind: "pink", up, down: rand(3.4, 5), g: 0.95 * g, f: [260, 2600, 420], pan: [p, -p] });
      // foam running back over the sand
      a.swell(o, t + up * 0.92, { kind: "white", up: 0.5, down: rand(3, 4.6), g: 0.1 * g, f: [2200, 5200, 3800], type: "bandpass", q: 0.5, pan: [p, -p * 1.6] });
    }, 0);
    // gulls, far out
    a.every(26, 70, (t) => {
      const pan = rand(-0.9, 0.9);
      for (let i = 0, n = Math.floor(rand(2, 5)), at = t; i < n; i++, at += rand(0.32, 0.5)) {
        a.tone(o, at, { f: rand(1150, 1300), f2: rand(820, 930), dur: 0.28, g: 0.014, type: "triangle", pan, attack: 0.05 });
        a.tone(o, at, { f: rand(2350, 2600), f2: rand(1660, 1860), dur: 0.24, g: 0.007, type: "triangle", pan, attack: 0.05 });
      }
    }, rand(8, 20));
  },

  chimes(a, o) {
    const breeze = a.gain(0.1);
    chain(a.wide("pink", () => a.filter("bandpass", 620, 0.6)), breeze, o);
    const porch = a.room(2.4, 0.3, 0.55, o);
    const glass = [2637, 2960, 3520, 3951, 4699].map((f) => ({ f, pan: rand(-0.7, 0.7) }));
    const ting = (t: number, v: number) => {
      const { f, pan } = pick(glass);
      const d = rand(1.2, 2.2);
      a.tone(porch, t, { f, dur: d, g: 0.034 * v, pan, attack: 0.002 });
      a.tone(porch, t, { f: f * 1.006, dur: d * 0.8, g: 0.015 * v, pan, attack: 0.002 });
      a.tone(porch, t, { f: f * 2.71, dur: d * 0.3, g: 0.01 * v, pan, attack: 0.001 });
    };
    // the wind comes first, then the glass answers
    a.every(3.5, 9, (t) => {
      const s = rand(0.3, 1);
      breeze.gain.linearRampToValueAtTime(0.08 + s * 0.3, t + 1);
      breeze.gain.linearRampToValueAtTime(0.07, t + 3.2);
      for (let i = 0, n = Math.floor(1 + s * 6), at = t + 0.5; i < n; i++, at += rand(0.09, 0.6)) ting(at, rand(0.35, 1) * s);
    }, 0);
  },

  stream(a, o) {
    chain(a.wide("pink", () => a.filter("bandpass", 1300, 0.5)), a.gain(0.13), o);
    chain(a.wide("brown", () => a.filter("lowpass", 340)), a.gain(0.12), o);
    // thousands of small bubbles, each one rising in pitch as it reaches the surface
    const water = a.texture("stream", 13, (put) => {
      for (let i = 0; i < 1500; i++) {
        const f = 320 * 2 ** (Math.random() ** 0.8 * 2.4);
        const rise = rand(1.5, 7);
        const k = rand(26, 80);
        const g = 0.075 * Math.random() ** 2.2 + 0.004;
        put(rand(0, 13), rand(-0.85, 0.85), 0.09, (t) => Math.sin(TAU * f * t * (1 + rise * t)) * Math.exp(-t * k) * g * Math.min(1, t * 700));
      }
    });
    chain(water, a.gain(1), o);
    // bamboo fountain: it fills, tips over and knocks on the stone
    const garden = a.room(2, 0.45, 0.5, o);
    a.every(17, 31, (t) => {
      a.tone(garden, t, { f: 610, f2: 540, dur: 0.12, g: 0.13, pan: 0.45, attack: 0.001 });
      a.tone(garden, t, { f: 1490, f2: 1400, dur: 0.05, g: 0.06, pan: 0.45, attack: 0.001 });
      a.burst(garden, t, { f: 1800, q: 1.2, dur: 0.02, g: 0.1, pan: 0.45 });
      a.tone(garden, t + 0.21, { f: 600, f2: 540, dur: 0.08, g: 0.03, pan: 0.45, attack: 0.001 });
    }, 4);
  },
};
