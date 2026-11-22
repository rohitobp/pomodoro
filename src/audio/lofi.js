// Lofi infinito generado con Web Audio, con varios estilos.
import { getCtx, resumeAudio, bus, buffers, impulse, rand, pick } from './engine.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Progresiones de acordes. b = nota del bajo (MIDI), c = notas del acorde
const P = {
  tokio: [
    [{ b: 41, c: [53, 57, 60, 64] }, { b: 40, c: [52, 55, 59, 62] }, { b: 38, c: [50, 53, 57, 60] }, { b: 36, c: [48, 52, 55, 59] }],
    [{ b: 38, c: [53, 57, 60, 64] }, { b: 43, c: [53, 57, 59, 64] }, { b: 36, c: [52, 55, 59, 62] }, { b: 45, c: [55, 61, 65, 67] }],
    [{ b: 45, c: [55, 60, 64, 67] }, { b: 38, c: [53, 57, 60, 64] }, { b: 43, c: [53, 57, 59, 62] }, { b: 36, c: [52, 55, 59, 64] }],
  ],
  jazz: [
    [{ b: 38, c: [53, 57, 60, 64] }, { b: 43, c: [53, 57, 59, 64] }, { b: 36, c: [52, 55, 59, 62] }, { b: 45, c: [55, 61, 65, 67] }],
    [{ b: 40, c: [52, 55, 59, 62] }, { b: 45, c: [55, 61, 64, 67] }, { b: 38, c: [50, 53, 57, 60] }, { b: 43, c: [53, 59, 62, 65] }],
    [{ b: 41, c: [53, 57, 60, 64] }, { b: 46, c: [50, 53, 56, 60] }, { b: 40, c: [52, 55, 59, 62] }, { b: 45, c: [55, 61, 64, 67] }],
  ],
  triste: [
    [{ b: 45, c: [55, 59, 60, 64] }, { b: 41, c: [53, 57, 60, 64] }, { b: 36, c: [48, 52, 55, 59] }, { b: 43, c: [50, 55, 59, 64] }],
    [{ b: 38, c: [53, 57, 60, 64] }, { b: 45, c: [55, 60, 64, 67] }, { b: 46, c: [53, 57, 58, 62] }, { b: 45, c: [55, 61, 64, 67] }],
  ],
  brillante: [
    [{ b: 36, c: [52, 55, 59, 62] }, { b: 45, c: [55, 59, 60, 64] }, { b: 41, c: [55, 57, 60, 64] }, { b: 43, c: [50, 55, 59, 64] }],
    [{ b: 41, c: [53, 57, 60, 64] }, { b: 43, c: [50, 55, 59, 64] }, { b: 40, c: [52, 55, 59, 62] }, { b: 45, c: [55, 60, 64, 67] }],
  ],
  sueno: [
    [{ b: 36, c: [52, 55, 59, 64] }, { b: 40, c: [52, 55, 59, 62] }, { b: 41, c: [53, 57, 60, 64] }, { b: 41, c: [53, 56, 60, 62] }],
    [{ b: 37, c: [49, 53, 56, 60] }, { b: 36, c: [48, 52, 55, 59] }, { b: 37, c: [49, 53, 56, 60] }, { b: 36, c: [48, 52, 55, 64] }],
  ],
};

export const STYLES = {
  tokio: {
    name: 'Tokio nocturno', jp: '東京の夜', desc: 'Piano eléctrico y beat suave',
    bpm: 72, swing: 0.28, cutoff: 2300, verb: 0.32, progs: P.tokio,
    voice: 'ep', chords: 'block', bass: 'lofi', drums: 'boombap', melody: 0.13,
  },
  cafe: {
    name: 'Café jazz', jp: '喫茶店', desc: 'Acordes jazz, contrabajo y escobillas',
    bpm: 86, swing: 0.33, cutoff: 2800, verb: 0.25, progs: P.jazz,
    voice: 'ep', chords: 'comp', bass: 'walk', drums: 'jazz', melody: 0.1,
  },
  lluvia: {
    name: 'Madrugada', jp: '夜明け前', desc: 'Lento y melancólico, piano',
    bpm: 62, swing: 0.2, cutoff: 1700, verb: 0.5, progs: P.triste,
    voice: 'piano', chords: 'block', bass: 'lofi', drums: 'sparse', melody: 0.2,
  },
  atardecer: {
    name: 'Atardecer chillhop', jp: '夕焼け', desc: 'Más alegre, arpegios y groove',
    bpm: 88, swing: 0.22, cutoff: 3400, verb: 0.25, progs: P.brillante,
    voice: 'pluck', chords: 'arp16', bass: 'lofi', drums: 'chill', melody: 0.08,
  },
  sueno: {
    name: 'Sueño ambient', jp: '夢', desc: 'Sin batería, pads lentos',
    bpm: 58, swing: 0, cutoff: 1500, verb: 0.7, progs: P.sueno,
    voice: 'pad', chords: 'pad', bass: 'long', drums: null, melody: 0.07, melVoice: 'bell',
  },
  piano: {
    name: 'Piano solo', jp: 'ピアノ', desc: 'Solo piano en arpegios',
    bpm: 66, swing: 0.15, cutoff: 3000, verb: 0.45, progs: [...P.triste, ...P.tokio],
    voice: 'piano', chords: 'arp', bass: null, drums: null, melody: 0.15,
  },
};

export class Lofi {
  constructor() {
    this.on = false;
    this.vol = 0.6;
    this.style = STYLES.tokio;
  }

  init() {
    if (this.out) return;
    const ctx = getCtx();
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(bus.music);

    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = this.style.cutoff;
    this.tone.Q.value = 0.5;
    this.tone.connect(this.out);

    this.bus = ctx.createGain();
    this.bus.connect(this.tone);

    this.verb = ctx.createConvolver();
    this.verb.buffer = impulse(3);
    this.verbOut = ctx.createGain();
    this.verbOut.gain.value = this.style.verb;
    this.verb.connect(this.verbOut);
    this.verbOut.connect(this.tone);
  }

  setStyle(id) {
    const st = STYLES[id];
    if (!st) return;
    this.style = st;
    if (!this.out) return;
    const t = getCtx().currentTime;
    this.tone.frequency.setTargetAtTime(st.cutoff, t, 0.8);
    this.verbOut.gain.setTargetAtTime(st.verb, t, 0.8);
  }

  // ── instrumentos ──
  voice(kind, midi, t, dur, vel, send = 0.4) {
    const ctx = getCtx(), f = mtof(midi);
    const det = 9 * Math.sin(t * 2 * Math.PI * 0.35) + rand(-2, 2); // "wow" de cinta
    const g = ctx.createGain();
    const out = (node) => {
      node.connect(this.bus);
      const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(this.verb);
    };
    const osc = (type, freq, start, stop) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = det;
      o.start(start); o.stop(stop); return o;
    };
    const end = t + dur + 1.6;

    if (kind === 'ep') {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.015);
      g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.9);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.22, t); g2.gain.exponentialRampToValueAtTime(0.01, t + 0.35);
      osc('sine', f, t, end).connect(g);
      osc('triangle', f * 2, t, end).connect(g2); g2.connect(g);
    } else if (kind === 'piano') {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel * 1.2, t + 0.005);
      g.gain.exponentialRampToValueAtTime(vel * 0.4, t + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.6) + 1.2);
      osc('sine', f, t, end).connect(g);
      const h2 = ctx.createGain(); h2.gain.setValueAtTime(0.35, t); h2.gain.exponentialRampToValueAtTime(0.02, t + 0.6);
      osc('sine', f * 2, t, end).connect(h2); h2.connect(g);
      const h3 = ctx.createGain(); h3.gain.setValueAtTime(0.15, t); h3.gain.exponentialRampToValueAtTime(0.005, t + 0.3);
      osc('triangle', f * 3, t, end).connect(h3); h3.connect(g);
    } else if (kind === 'pad') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.3;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 1.2);
      g.gain.setValueAtTime(vel, t + dur);
      g.gain.linearRampToValueAtTime(0, t + dur + 1.5);
      osc('sawtooth', f, t, end).connect(lp);
      const o2 = osc('sawtooth', f, t, end); o2.detune.value = det + 8; o2.connect(lp);
      lp.connect(g);
    } else if (kind === 'pluck') {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc('triangle', f, t, t + 0.5).connect(g);
      const sq = ctx.createGain(); sq.gain.value = 0.15;
      osc('square', f, t, t + 0.5).connect(sq); sq.connect(g);
    } else if (kind === 'bell') {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
      osc('sine', f, t, t + 2.6).connect(g);
      const p = ctx.createGain(); p.gain.value = 0.25;
      osc('sine', f * 2.76, t, t + 2.6).connect(p); p.connect(g);
    }
    out(g);
  }

  bass(midi, t, dur, vel = 0.3) {
    const ctx = getCtx();
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noiseHit(t, { type, f, q = 0.7, g, dur, verb = 0, direct = false }) {
    const ctx = getCtx();
    const n = ctx.createBufferSource(); n.buffer = buffers.white;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(g, t);
    gg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(fl); fl.connect(gg); gg.connect(direct ? this.out : this.bus);
    if (verb) { const s = ctx.createGain(); s.gain.value = verb; gg.connect(s); s.connect(this.verb); }
    n.start(t, Math.random() * 1.5); n.stop(t + dur + 0.05);
  }

  kick(t, v = 1) {
    const ctx = getCtx();
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(125, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.85 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g); g.connect(this.bus);
    o.start(t); o.stop(t + 0.4);
  }

  snare(t, v = 1) {
    this.noiseHit(t, { type: 'bandpass', f: 1800, g: 0.26 * v, dur: 0.2, verb: 0.3 });
    const ctx = getCtx();
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 185;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.12);
  }

  hat(t, v = 1, open = false) {
    this.noiseHit(t, { type: 'highpass', f: 7000, g: 0.06 * v, dur: open ? 0.25 : 0.05, direct: true });
  }

  // ── secuenciador ──
  get sixteenth() { return 60 / this.style.bpm / 4; }

  step(s, t) {
    const st = this.style;
    const prog = st.progs[this.prog % st.progs.length];
    const ch = prog[this.bar % prog.length];
    const next = prog[(this.bar + 1) % prog.length];
    const beat = this.sixteenth * 4;
    const r = Math.random;
    const chord = (dur, vel, from = 0) => ch.c.slice(from).forEach((m, i) => this.voice(st.voice, m, t + i * 0.025 + r() * 0.01, dur, vel));

    // acordes
    switch (st.chords) {
      case 'block':
        if (s === 0) chord(beat * 3.6, 0.065);
        if (s === 10 && r() < 0.55) chord(beat * 1.4, 0.035, 1);
        break;
      case 'comp':
        if (s === 0) chord(beat * 1.2, 0.055);
        if (s === 6 && r() < 0.7) chord(beat * 0.5, 0.04, 1);
        if (s === 12 && r() < 0.45) chord(beat * 0.6, 0.035, 1);
        break;
      case 'pad':
        if (s === 0) ch.c.forEach((m) => this.voice('pad', m, t, beat * 3.8, 0.035, 0.6));
        break;
      case 'arp': {
        const seq = [ch.b + 12, ch.c[0], ch.c[1], ch.c[2], ch.c[3], ch.c[2], ch.c[1], ch.c[0]];
        if (s === 0) this.voice('piano', ch.b, t, beat * 3.5, 0.06);
        if (s % 2 === 0) this.voice('piano', seq[s / 2], t, beat * 1.5, 0.05 + r() * 0.015);
        break;
      }
      case 'arp16':
        if (s === 0) chord(beat * 3.5, 0.025);
        if (r() < 0.65) this.voice('pluck', pick(ch.c) + (r() < 0.3 ? 12 : 0), t, 0.3, 0.035 + r() * 0.015, 0.3);
        break;
      default:
    }

    // bajo
    if (st.bass === 'lofi') {
      if (s === 0) this.bass(ch.b, t, beat * 1.8);
      if (s === 8 && r() < 0.75) this.bass(ch.b + (r() < 0.3 ? 7 : 0), t, beat * 1.2);
    } else if (st.bass === 'walk' && s % 4 === 0) {
      const low = (m) => { let x = m; while (x - 12 >= ch.b) x -= 12; return x; };
      const seq = [ch.b, low(ch.c[1]), ch.b + 7, next.b + (r() < 0.5 ? 1 : -1)];
      this.bass(seq[s / 4], t, beat * 0.9, 0.26);
    } else if (st.bass === 'long' && s === 0) {
      this.bass(ch.b, t, beat * 4, 0.22);
    }

    // batería
    const drumsOn = st.drums && this.bar >= 2 && this.bar % 16 < 14;
    if (drumsOn) {
      switch (st.drums) {
        case 'boombap':
          if (s === 0 || s === 10 || (s === 7 && r() < 0.3)) this.kick(t, s === 0 ? 1 : 0.75);
          if (s === 4 || s === 12) this.snare(t, 0.9 + r() * 0.2);
          if (s % 2 === 0) this.hat(t, 0.6 + r() * 0.5); else if (r() < 0.12) this.hat(t, 0.35);
          break;
        case 'jazz':
          if ([0, 4, 7, 8, 12, 15].includes(s)) this.noiseHit(t, { type: 'highpass', f: 5000, g: 0.035 + r() * 0.015, dur: 0.35, direct: true });
          if (s === 4 || s === 12) this.noiseHit(t, { type: 'bandpass', f: 2500, q: 0.5, g: 0.06, dur: 0.3, verb: 0.2 });
          if ((s === 0 || s === 8) && r() < 0.8) this.kick(t, 0.4);
          break;
        case 'sparse':
          if (s === 0 || (s === 9 && r() < 0.4)) this.kick(t, 0.8);
          if (s === 8) this.noiseHit(t, { type: 'bandpass', f: 3200, q: 2, g: 0.12, dur: 0.05, verb: 0.4 });
          if (s % 4 === 2) this.hat(t, 0.4);
          break;
        case 'chill':
          if (s === 0 || (s === 3 && r() < 0.5) || s === 10) this.kick(t, s === 0 ? 1 : 0.8);
          if (s === 4 || s === 12) this.snare(t, 1);
          this.hat(t, s % 4 === 0 ? 0.8 : s % 2 === 0 ? 0.55 : 0.3, s === 14 && r() < 0.3);
          break;
        default:
      }
    } else if (st.drums && this.bar >= 2 && s % 4 === 0) {
      this.hat(t, 0.4);
    }

    // melodía suelta
    if (st.melody && s % 2 === 0 && s !== 0 && r() < st.melody) {
      const v = st.melVoice || (st.voice === 'pad' ? 'bell' : st.voice);
      this.voice(v, pick(ch.c) + (v === 'bell' ? 24 : 12), t, beat * 0.9, 0.045, 0.8);
    }
  }

  tick() {
    const ctx = getCtx();
    const ahead = document.hidden ? 1.5 : 0.2;
    while (this.next < ctx.currentTime + ahead) {
      const swing = this.pos % 2 === 1 ? this.sixteenth * this.style.swing : 0;
      this.step(this.pos, this.next + swing + Math.random() * 0.006);
      this.next += this.sixteenth;
      this.pos = (this.pos + 1) % 16;
      if (this.pos === 0) {
        this.bar++;
        if (this.bar % 8 === 0 && Math.random() < 0.6) this.prog = Math.floor(Math.random() * this.style.progs.length);
      }
    }
  }

  start() {
    const ctx = resumeAudio();
    this.init();
    if (this.on) return;
    this.on = true;
    this.out.gain.cancelScheduledValues(ctx.currentTime);
    this.out.gain.setTargetAtTime(this.vol, ctx.currentTime, 0.6);
    this.next = ctx.currentTime + 0.1;
    this.pos = 0;
    this.bar = 0;
    this.prog = Math.floor(Math.random() * this.style.progs.length);
    this.timer = setInterval(() => this.tick(), 25);
  }

  // suena el estilo indicado; si ya sonaba otro, hace un fundido entre ambos
  play(id) {
    if (!STYLES[id]) id = 'tokio';
    if (!this.on) { this.setStyle(id); this.start(); return; }
    if (STYLES[id] === this.style) return;
    const ctx = getCtx();
    this.out.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    clearTimeout(this.swT);
    this.swT = setTimeout(() => {
      if (!this.on) return;
      this.setStyle(id);
      this.next = getCtx().currentTime + 0.05;
      this.pos = 0;
      this.bar = 0;
      this.prog = Math.floor(Math.random() * this.style.progs.length);
      this.out.gain.setTargetAtTime(this.vol, getCtx().currentTime, 0.6);
    }, 900);
  }

  stop() {
    clearTimeout(this.swT);
    if (!this.on) return;
    this.on = false;
    clearInterval(this.timer);
    const t = getCtx().currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0, t, 0.25);
  }

  setVolume(v) {
    this.vol = v;
    if (this.on && this.out) this.out.gain.setTargetAtTime(v, getCtx().currentTime, 0.1);
  }
}

// Reproductor de canciones propias (public/musica/lista.json)
export class Playlist {
  constructor() {
    this.files = [];
    this.idx = 0;
    this.on = false;
    this.audio = new Audio();
    this.audio.addEventListener('ended', () => this.next());
  }
  async load() {
    try {
      const r = await fetch('musica/lista.json', { cache: 'no-store' });
      const list = await r.json();
      if (Array.isArray(list)) this.files = list.filter((f) => typeof f === 'string').map((f) => 'musica/' + encodeURIComponent(f)).sort(() => Math.random() - 0.5);
    } catch { /* sin lista */ }
    return this.files.length;
  }
  play() {
    if (!this.files.length) return;
    this.on = true;
    const f = this.files[this.idx];
    if (!this.audio.src.endsWith(f)) this.audio.src = f;
    this.audio.play().catch(() => {});
  }
  next() { this.idx = (this.idx + 1) % this.files.length; this.play(); }
  stop() { this.on = false; this.audio.pause(); }
  setVolume(v) { this.audio.volume = v; }
}
