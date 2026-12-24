import { type Rig, Sweeper, hall, hz, pick, rand, string } from "./rig";
import { type Chord, STYLES, type Style, type StyleId, type Voice } from "./styles";

type Note = { step: number; degree: number; len: number };

/** Endless music, composed while it plays. */
export class Generator {
  private out: GainNode;
  private tone: BiquadFilterNode;
  private bus: GainNode;
  private verb?: ConvolverNode;
  private send: GainNode;
  private wet: GainNode;
  private style: Style;
  private next = 0;
  private pos = 0;
  private bar = 0;
  private prog = 0;
  private motif: Note[][] = [];
  private hiss?: AudioBufferSourceNode;
  private done = new Sweeper();

  constructor(private rig: Rig, readonly id: StyleId, dest: AudioNode = rig.music) {
    const { ctx } = rig;
    this.style = STYLES[id];
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);
    this.tone = ctx.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.frequency.value = this.style.cutoff;
    this.tone.Q.value = 0.4;
    this.tone.connect(this.out);
    this.bus = ctx.createGain();
    this.bus.gain.value = this.style.level;
    this.bus.connect(this.tone);
    this.send = ctx.createGain();
    this.send.gain.value = this.style.level;
    this.wet = ctx.createGain();
    this.wet.gain.value = this.style.room[0] * 1.3;
    this.wet.connect(this.tone);
    this.verb = ctx.createConvolver();
    this.verb.normalize = false;
    this.verb.buffer = hall(rig, this.style.room[1], this.style.room[2]);
    this.send.connect(this.verb).connect(this.wet);
  }

  // ── instruments ──
  private env(t: number, points: [number, number][], curve: "lin" | "exp" = "exp") {
    const g = this.rig.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    points.forEach(([dt, v], i) => (i === 0 || curve === "lin" ? g.gain.linearRampToValueAtTime(Math.max(0.0001, v), t + dt) : g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v), t + dt)));
    return g;
  }

  private osc(type: OscillatorType, f: number, t: number, end: number, detune = 0) {
    const o = this.rig.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    o.start(t);
    o.stop(end);
    return o;
  }

  private to(node: AudioNode, end: number, pan: number, send: number) {
    const { ctx } = this.rig;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(p).connect(this.bus);
    this.done.add(end + 0.1, p);
    if (send > 0) {
      const s = ctx.createGain();
      s.gain.value = send;
      p.connect(s).connect(this.send);
      this.done.add(end + 0.1, s);
    }
  }

  private level(v: number) {
    const g = this.rig.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  play(kind: Voice, midi: number, t: number, dur: number, vel: number, pan = 0, send = 0.5) {
    const { ctx } = this.rig;
    const f = hz(midi);
    // slow drift in pitch, like a tired tape machine
    const drift = this.style.crackle ? 8 * Math.sin(t * 2.2) + rand(-2, 2) : rand(-2, 2);
    const mix = (g: GainNode, parts: [OscillatorType, number, number, number?][], end: number) => parts.forEach(([type, k, a, d]) => this.osc(type, f * k, t, end, drift + (d ?? 0)).connect(this.level(a)).connect(g));
    switch (kind) {
      case "ep": {
        const end = t + dur + 1;
        const g = this.env(t, [[0.012, vel], [0.7, vel * 0.36], [dur + 0.9, 0.0001]]);
        mix(g, [["sine", 1, 1], ["sine", 2, 0.12]], end);
        const tine = this.env(t, [[0.004, vel * 0.3], [0.32, vel * 0.012], [0.5, 0.0001]]);
        mix(tine, [["triangle", 4, 1]], t + 0.6);
        tine.connect(g);
        this.to(tine, t + 0.6, pan, 0.3);
        return this.to(g, end, pan + 0.18 * Math.sin(t * 5), send);
      }
      case "piano": {
        const end = t + Math.max(dur, 0.6) + 1.3;
        const g = this.env(t, [[0.005, vel * 1.25], [0.38, vel * 0.42], [Math.max(dur, 0.6) + 1.2, 0.0001]]);
        mix(g, [["sine", 1, 1], ["sine", 1.001, 0.4, 3], ["sine", 2.002, 0.26]], end);
        const high = this.env(t, [[0.003, vel * 0.2], [0.26, vel * 0.01], [0.4, 0.0001]]);
        mix(high, [["triangle", 3.01, 1], ["sine", 5.03, 0.4]], t + 0.5);
        this.to(high, t + 0.5, pan, send * 0.6);
        return this.to(g, end, pan, send);
      }
      case "pad": {
        const end = t + dur + 2;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(520, t);
        lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.5);
        lp.frequency.linearRampToValueAtTime(600, end);
        const g = this.env(t, [[1.3, vel], [dur, vel], [dur + 1.8, 0]], "lin");
        for (const d of [-9, 7]) this.osc("sawtooth", f, t, end, d + drift).connect(lp);
        lp.connect(g);
        return this.to(g, end, pan, send);
      }
      case "strings": {
        const end = t + dur + 2.4;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 1300;
        const g = this.env(t, [[1.7, vel], [dur, vel * 0.9], [dur + 2.2, 0]], "lin");
        for (const d of [-11, 0, 10]) this.osc("sawtooth", f, t, end, d).connect(lp);
        lp.connect(g);
        return this.to(g, end, pan, send);
      }
      case "organ": {
        const end = t + dur + 1.2;
        const g = this.env(t, [[0.35, vel], [dur, vel], [dur + 1, 0]], "lin");
        mix(g, [["sine", 0.5, 0.5], ["sine", 1, 1], ["sine", 2, 0.55, 2], ["sine", 3, 0.24], ["sine", 4, 0.22, -3], ["sine", 6, 0.07]], end);
        return this.to(g, end, pan, send);
      }
      case "choir": {
        const end = t + dur + 1.8;
        const g = this.env(t, [[0.7, vel], [dur, vel * 0.85], [dur + 1.6, 0]], "lin");
        const vib = this.osc("sine", 4.6, t, end);
        const depth = this.level(7);
        vib.connect(depth);
        for (const d of [-14, 3, 12]) {
          const o = this.osc("sawtooth", f, t, end, d);
          depth.connect(o.detune);
          // vowel "ah"
          for (const [ff, q, a] of [[640, 5, 1], [1080, 7, 0.5], [2500, 9, 0.12]] as const) {
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = ff;
            bp.Q.value = q;
            o.connect(bp).connect(this.level(a * 0.8)).connect(g);
          }
        }
        return this.to(g, end, pan, send);
      }
      case "flute": {
        const end = t + dur + 0.5;
        const g = this.env(t, [[0.09, vel], [dur * 0.8, vel * 0.8], [dur + 0.35, 0]], "lin");
        const o = this.osc("sine", f, t, end);
        const vib = this.osc("sine", 5.1, t, end);
        const depth = ctx.createGain();
        depth.gain.setValueAtTime(0, t);
        depth.gain.linearRampToValueAtTime(14, t + Math.min(dur, 0.8));
        vib.connect(depth).connect(o.detune);
        o.detune.setValueAtTime(-45, t);
        o.detune.linearRampToValueAtTime(0, t + 0.09);
        o.connect(g);
        this.osc("sine", f * 2, t, end).connect(this.level(0.14)).connect(g);
        const air = ctx.createBufferSource();
        air.buffer = this.rig.noise.pink;
        air.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = f * 2;
        bp.Q.value = 2.4;
        air.connect(bp).connect(this.level(0.28)).connect(g);
        air.start(t, rand(0, 6));
        air.stop(end);
        return this.to(g, end, pan, send);
      }
      case "pluck": {
        const g = this.env(t, [[0.004, vel], [0.45, 0.0001]]);
        mix(g, [["triangle", 1, 1], ["square", 1, 0.12]], t + 0.5);
        return this.to(g, t + 0.5, pan, send * 0.7);
      }
      case "bell":
      case "box": {
        const long = kind === "bell" ? 2.6 : 1.7;
        const g = this.env(t, [[0.003, vel], [long, 0.0001]]);
        mix(g, kind === "bell" ? [["sine", 1, 1], ["sine", 2.76, 0.22]] : [["sine", 1, 1], ["sine", 3.01, 0.3], ["sine", 5.9, 0.12]], t + long + 0.05);
        return this.to(g, t + long + 0.05, pan, send);
      }
      case "lute":
      case "koto":
      case "harp": {
        const spec = { lute: { bright: 0.42, ring: 2 }, koto: { bright: 0.72, ring: 2.4 }, harp: { bright: 0.3, ring: 3 } }[kind];
        const s = ctx.createBufferSource();
        s.buffer = string(this.rig, midi, spec);
        const g = this.level(vel * (kind === "koto" ? 1.7 : 2));
        if (kind === "koto") {
          // the left hand presses the string just after the pluck
          s.detune.setValueAtTime(0, t);
          if (Math.random() < 0.3) {
            s.detune.setValueAtTime(-90, t);
            s.detune.linearRampToValueAtTime(0, t + 0.14);
          }
        }
        s.connect(g);
        s.start(t);
        return this.to(g, t + s.buffer.duration + 0.2, pan, send);
      }
    }
  }

  private low(midi: number, t: number, dur: number, vel: number) {
    const g = this.env(t, [[0.02, vel], [dur, 0.0001]]);
    this.osc("sine", hz(midi), t, t + dur + 0.05).connect(g);
    // overtones, so the bass line is still there on small speakers
    this.osc("triangle", hz(midi) * 2, t, t + dur + 0.05).connect(this.level(0.22)).connect(g);
    this.osc("sine", hz(midi) * 3, t, t + dur + 0.05).connect(this.level(0.07)).connect(g);
    g.connect(this.bus);
    this.done.add(t + dur + 0.2, g);
  }

  private hit(t: number, o: { type: BiquadFilterType; f: number; q?: number; g: number; dur: number; send?: number; pan?: number }) {
    const { ctx, noise } = this.rig;
    const n = ctx.createBufferSource();
    n.buffer = noise.white;
    const fl = ctx.createBiquadFilter();
    fl.type = o.type;
    fl.frequency.value = o.f;
    fl.Q.value = o.q ?? 0.7;
    const g = this.env(t, [[0.001, o.g], [o.dur, 0.0001]]);
    n.connect(fl).connect(g);
    this.to(g, t + o.dur + 0.05, o.pan ?? 0, o.send ?? 0);
    n.start(t, rand(0, 2.5));
    n.stop(t + o.dur + 0.05);
  }

  private drum(t: number, f0: number, f1: number, dur: number, v: number, send = 0) {
    const o = this.rig.ctx.createOscillator();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.35);
    const g = this.env(t, [[0.003, v], [dur, 0.0001]]);
    o.connect(g);
    this.to(g, t + dur + 0.05, 0, send);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private kick = (t: number, v = 1) => this.drum(t, 135, 50, 0.32, 0.36 * v);
  private snare(t: number, v = 1) {
    this.hit(t, { type: "bandpass", f: 1800, g: 0.24 * v, dur: 0.19, send: 0.3 });
    this.drum(t, 200, 170, 0.11, 0.1 * v);
  }
  private hat = (t: number, v = 1, open = false) => this.hit(t, { type: "highpass", f: 7200, g: 0.055 * v, dur: open ? 0.24 : 0.045, pan: 0.2 });

  // ── composing ──
  private get sixteenth() {
    return 60 / this.style.bpm / 4;
  }

  /** Two short phrases that come back with small changes, so the tune is something you can recognise. */
  private compose() {
    const busy = this.style.lead?.busy ?? 0;
    this.motif = [0, 1].map(() => {
      const list: Note[] = [];
      let degree = Math.floor(rand(1, 5));
      for (let s = Math.random() < 0.5 ? 0 : 2; s < 28; ) {
        const len = pick([2, 2, 3, 4, 4, 6]);
        if (Math.random() < busy * 1.7) list.push({ step: s, degree, len });
        degree += pick([-2, -1, -1, 0, 1, 1, 2]);
        degree = Math.max(0, Math.min(8, degree));
        s += len;
      }
      return list;
    });
  }

  private lead(s: number, t: number, chord: Chord) {
    const l = this.style.lead;
    if (!l || this.bar < 2) return;
    const slot = Math.floor(this.bar / 2) % 4;
    // phrase, phrase, answer, rest
    if (slot === 3 && Math.random() < 0.75) return;
    const at = (this.bar % 2) * 16 + s;
    const n = this.motif[slot === 2 ? 1 : 0].find((x) => x.step === at);
    if (!n || Math.random() < 0.12) return;
    const notes: number[] = [];
    for (let m = l.low; m <= l.high; m++) if (l.scale.includes(m % 12)) notes.push(m);
    let k = Math.min(notes.length - 1, n.degree + (Math.random() < 0.1 ? 1 : 0));
    // keep clear of notes a half step away from the chord
    const inChord = (m: number) => chord.c.some((x) => (x - m) % 12 === 0);
    const clashes = (m: number) => !inChord(m) && (inChord(m + 1) || inChord(m - 1));
    for (let i = 0; i < notes.length && clashes(notes[k]); i++) k = (k + 1) % notes.length;
    const midi = notes[k];
    const soft = { flute: 0.05, choir: 0.075, koto: 0.05, bell: 0.032, box: 0.034, ep: 0.052, piano: 0.05 } as Partial<Record<Voice, number>>;
    this.play(l.voice, midi, t, n.len * this.sixteenth * 0.95, (soft[l.voice] ?? 0.045) * rand(0.8, 1.1), 0.16, 0.8);
  }

  private step(s: number, t: number) {
    const st = this.style;
    const prog = st.progs[this.prog % st.progs.length];
    const ch = prog[this.bar % prog.length];
    const next = prog[(this.bar + 1) % prog.length];
    const beat = this.sixteenth * 4;
    const r = Math.random;
    const chord = (dur: number, vel: number, from = 0) => ch.c.slice(from).forEach((m, i, a) => this.play(st.voice, m, t + i * 0.024 + r() * 0.01, dur, vel, (i / Math.max(1, a.length - 1) - 0.5) * 1.1));

    switch (st.chords) {
      case "block":
        if (s === 0) chord(beat * 3.6, 0.062);
        if (s === 10 && r() < 0.55) chord(beat * 1.4, 0.034, 1);
        break;
      case "comp":
        if (s === 0) chord(beat * 1.2, 0.05);
        if (s === 6 && r() < 0.7) chord(beat * 0.5, 0.036, 1);
        if (s === 12 && r() < 0.45) chord(beat * 0.6, 0.032, 1);
        break;
      case "pad":
        if (s === 0) ch.c.forEach((m, i) => this.play(st.voice, m, t, beat * 3.9, st.voice === "organ" ? 0.03 : 0.032, (i - 1.5) * 0.45, 0.7));
        break;
      case "arp": {
        const seq = [ch.b + 12, ch.c[0], ch.c[1], ch.c[2], ch.c[3], ch.c[2], ch.c[1], ch.c[0]];
        const up = st.voice === "box" ? 24 : 0;
        if (s === 0 && st.voice === "piano") this.play("piano", ch.b, t, beat * 3.5, 0.055);
        if (s % 2 === 0) this.play(st.voice, seq[s / 2] + up, t, beat * 1.5, (st.voice === "box" ? 0.026 : 0.046) + r() * 0.012, (s / 8 - 1) * 0.35);
        break;
      }
      case "arp16":
        if (s === 0) chord(beat * 3.5, 0.05);
        if (r() < 0.62) this.play("pluck", pick(ch.c) + (r() < 0.3 ? 12 : 0), t, 0.3, 0.062 + r() * 0.03, rand(-0.8, 0.8), 0.45);
        break;
      case "roll": {
        // a lute pattern: thumb on the low strings, fingers above
        const seq = [ch.c[0], ch.c[2], ch.c[1], ch.c[3], ch.c[0] + 7, ch.c[2], ch.c[1], ch.c[3]];
        if (s % 2 === 0 && (s !== 14 || r() < 0.6)) this.play(st.voice, seq[s / 2], t + r() * 0.012, beat, (s % 8 === 0 ? 0.06 : 0.042) + r() * 0.01, -0.15);
        break;
      }
      case "sparse":
        if (s === 0) ch.c.slice(0, 3).forEach((m, i) => this.play(st.voice, m, t + i * 0.055, beat * 2, 0.045, -0.2 + i * 0.1));
        if (s === 8 && r() < 0.5) this.play(st.voice, ch.c[3], t, beat, 0.034, 0.1);
        if (s === 14 && r() < 0.25) for (let i = 0; i < 4; i++) this.play(st.voice, ch.c[i], t + i * 0.09, beat, 0.024, 0);
        break;
    }

    if (st.bed && s === 0 && this.bar % 2 === 0) for (const m of [ch.c[0], ch.c[2]]) this.play(st.bed, m, t, beat * 7.6, 0.011, m % 2 ? 0.4 : -0.4, 0.7);

    if (st.bass === "lofi") {
      if (s === 0) this.low(ch.b, t, beat * 1.8, 0.14);
      if (s === 8 && r() < 0.75) this.low(ch.b + (r() < 0.3 ? 7 : 0), t, beat * 1.2, 0.125);
    } else if (st.bass === "walk" && s % 4 === 0) {
      const down = (m: number) => { while (m - 12 >= ch.b) m -= 12; return m; };
      this.low([ch.b, down(ch.c[1]), ch.b + 7, next.b + (r() < 0.5 ? 1 : -1)][s / 4], t, beat * 0.9, 0.13);
    } else if (st.bass === "long" && s === 0) this.low(ch.b, t, beat * 4, 0.09);
    else if (st.bass === "drone" && s === 0) {
      const g = this.env(t, [[0.8, 0.034], [beat * 3.6, 0.034], [beat * 4.4, 0]], "lin");
      this.osc("sine", hz(ch.b), t, t + beat * 4.5).connect(g);
      this.osc("sine", hz(ch.b + 7), t, t + beat * 4.5).connect(this.level(0.35)).connect(g);
      g.connect(this.bus);
      this.done.add(t + beat * 4.6, g);
    }

    const on = this.bar >= 2 && this.bar % 16 < 14;
    if (st.drums && !on && this.bar >= 2 && s % 4 === 0 && st.drums !== "frame" && st.drums !== "drops") this.hat(t, 0.4);
    if (st.drums && on)
      switch (st.drums) {
        case "boombap":
          if (s === 0 || s === 10 || (s === 7 && r() < 0.3)) this.kick(t, s === 0 ? 1 : 0.75);
          if (s === 4 || s === 12) this.snare(t, 0.9 + r() * 0.2);
          if (s % 2 === 0) this.hat(t, 0.6 + r() * 0.5);
          else if (r() < 0.12) this.hat(t, 0.35);
          break;
        case "jazz":
          if ([0, 4, 7, 8, 12, 15].includes(s)) this.hit(t, { type: "highpass", f: 5200, g: 0.03 + r() * 0.014, dur: 0.34, pan: 0.25 });
          if (s === 4 || s === 12) this.hit(t, { type: "bandpass", f: 2500, q: 0.5, g: 0.055, dur: 0.3, send: 0.2 });
          if ((s === 0 || s === 8) && r() < 0.8) this.kick(t, 0.36);
          break;
        case "sparse":
          if (s === 0 || (s === 9 && r() < 0.4)) this.kick(t, 0.75);
          if (s === 8) this.hit(t, { type: "bandpass", f: 3200, q: 2, g: 0.11, dur: 0.05, send: 0.5 });
          if (s % 4 === 2) this.hat(t, 0.4);
          break;
        case "chill":
          if (s === 0 || (s === 3 && r() < 0.5) || s === 10) this.kick(t, s === 0 ? 1 : 0.8);
          if (s === 4 || s === 12) this.snare(t, 0.95);
          this.hat(t, s % 4 === 0 ? 0.8 : s % 2 === 0 ? 0.55 : 0.3, s === 14 && r() < 0.3);
          break;
        case "pulse":
          if (s % 4 === 0) this.kick(t, 0.62);
          if (s % 4 === 2) this.hat(t, 0.8, s === 10);
          if (s === 4 || s === 12) this.hit(t, { type: "bandpass", f: 1500, q: 0.8, g: 0.1, dur: 0.12, send: 0.35 });
          break;
        case "frame":
          if (s === 0) this.drum(t, 98, 62, 0.7, 0.42, 0.5);
          if (s === 6 && r() < 0.55) this.drum(t, 128, 88, 0.32, 0.16, 0.5);
          if (s === 10 && r() < 0.8) this.drum(t, 110, 72, 0.5, 0.24, 0.5);
          if (s % 4 === 2 && r() < 0.35) this.hit(t, { type: "bandpass", f: 4200, q: 1.4, g: 0.018, dur: 0.09, send: 0.4, pan: -0.3 });
          break;
        case "drops":
          if (r() < 0.05) {
            const f = rand(900, 1700);
            const o = this.rig.ctx.createOscillator();
            o.frequency.setValueAtTime(f, t);
            o.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.06);
            const g = this.env(t, [[0.004, 0.02], [0.12, 0.0001]]);
            o.connect(g);
            this.to(g, t + 0.2, rand(-0.7, 0.7), 1.2);
            o.start(t);
            o.stop(t + 0.2);
          }
          if (s === 0 && this.bar % 4 === 0) this.drum(t, 86, 58, 0.9, 0.2, 0.7);
          break;
      }
    this.lead(s, t, ch);
  }

  /** Schedule everything up to `until`. */
  fill(until: number) {
    // if the browser held us up, go on from now instead of playing everything at once
    const now = this.rig.ctx.currentTime;
    this.done.sweep(now);
    if (this.next < now) this.next = now + 0.05;
    while (this.next < until) {
      const swing = this.pos % 2 ? this.sixteenth * this.style.swing : 0;
      this.step(this.pos, this.next + swing + Math.random() * 0.006);
      this.next += this.sixteenth;
      this.pos = (this.pos + 1) % 16;
      if (this.pos === 0) {
        this.bar++;
        if (this.bar % 8 === 0) {
          if (Math.random() < 0.6) this.prog = Math.floor(Math.random() * this.style.progs.length);
          this.compose();
        }
      }
    }
  }

  start() {
    const { ctx, noise } = this.rig;
    const t = ctx.currentTime;
    this.next = t + 0.12;
    this.prog = Math.floor(Math.random() * this.style.progs.length);
    this.compose();
    if (this.style.crackle) {
      // dust on the record: only the sharpest peaks of the noise survive the gate
      const s = ctx.createBufferSource();
      const src = noise.white.getChannelData(0);
      const b = ctx.createBuffer(1, src.length, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() < 0.00012 ? rand(-1, 1) : 0;
      s.buffer = b;
      s.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2600;
      bp.Q.value = 0.6;
      s.connect(bp).connect(this.level(0.16 * this.style.crackle)).connect(this.out);
      s.start();
      this.hiss = s;
    }
  }

  volume(v: number, fade = 0.12) {
    this.out.gain.cancelScheduledValues(this.rig.ctx.currentTime);
    this.out.gain.setTargetAtTime(v, this.rig.ctx.currentTime, fade);
  }

  stop(fade = 0.5) {
    this.volume(0, fade);
    setTimeout(() => {
      this.hiss?.stop();
      this.out.disconnect();
      this.bus.disconnect();
      this.wet.disconnect();
      this.verb?.disconnect();
    }, fade * 6000 + 500);
  }
}
