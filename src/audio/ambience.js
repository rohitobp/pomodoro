// Sonidos de ambiente sintetizados. Cada uno se puede mezclar con su propio volumen.
// Si existe public/ambiente/<id>.mp3 se usa esa grabación en lugar del sintetizado.
import { getCtx, bus, buffers, rand, pick } from './engine.js';

export const SOUNDS = [
  { id: 'lluvia', name: 'Lluvia', jp: '雨' },
  { id: 'tren', name: 'Tren', jp: '電車' },
  { id: 'gente', name: 'Gente andando', jp: '人混み' },
  { id: 'biblioteca', name: 'Biblioteca', jp: '図書館' },
  { id: 'calle', name: 'Calle', jp: '街' },
  { id: 'cafe', name: 'Cafetería', jp: '喫茶店' },
  { id: 'teclado', name: 'Teclado', jp: 'タイピング' },
];

// ── piezas básicas ──
// el sonido que se está construyendo: sus fuentes en bucle se guardan para pararlas luego
let building = null;
function loopNoise(kind) {
  const ctx = getCtx();
  const s = ctx.createBufferSource();
  s.buffer = buffers[kind];
  s.loop = true;
  s.start(0, Math.random() * (s.buffer.duration - 0.1));
  if (building) building.sources.push(s);
  return s;
}
function filt(type, f, q = 0.7) {
  const n = getCtx().createBiquadFilter();
  n.type = type; n.frequency.value = f; n.Q.value = q;
  return n;
}
function amp(v) { const g = getCtx().createGain(); g.gain.value = v; return g; }
function panner(p) { const n = getCtx().createStereoPanner(); n.pan.value = p; return n; }
function chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

// golpe corto de ruido filtrado
function burst(dest, t, { type = 'bandpass', f = 1000, q = 1, dur = 0.05, g = 0.1, pan = 0, attack = 0.002, f2 }) {
  const ctx = getCtx();
  const s = ctx.createBufferSource(); s.buffer = buffers.white;
  const fl = filt(type, f, q);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const gg = ctx.createGain();
  gg.gain.setValueAtTime(0, t);
  gg.gain.linearRampToValueAtTime(g, t + attack);
  gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  chain(s, fl, gg, panner(pan), dest);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}

// tono corto
function tone(dest, t, { f, f2, dur = 0.2, g = 0.05, type = 'sine', pan = 0, attack = 0.004 }) {
  const ctx = getCtx();
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const gg = ctx.createGain();
  gg.gain.setValueAtTime(0, t);
  gg.gain.linearRampToValueAtTime(g, t + attack);
  gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  chain(o, gg, panner(pan), dest);
  o.start(t); o.stop(t + dur + 0.05);
}

// murmullo de voces: ruido con formantes que "habla" a ritmo de sílabas
function murmur(self, dest, voices, lo, hi, level) {
  const ctx = getCtx();
  for (let i = 0; i < voices; i++) {
    const src = loopNoise('white');
    const f = rand(lo, hi);
    const vg = amp(0);
    const p = panner(rand(-0.8, 0.8));
    src.connect(filt('bandpass', f, 3)).connect(vg);
    const f2 = amp(0.5);
    src.connect(filt('bandpass', f * rand(2.2, 3), 4)).connect(f2).connect(vg);
    chain(vg, p, dest);
    let talking = Math.random() < 0.6;
    self.every(110, 260, (t) => {
      if (Math.random() < 0.04) talking = !talking;
      const v = talking && Math.random() > 0.2 ? rand(0.3, 1) * level : 0;
      vg.gain.linearRampToValueAtTime(v, t + 0.08);
    });
  }
}

// pasos de una persona que cruza de lado a lado
function walker(dest, t0, { level = 1, soft = false } = {}) {
  const dir = Math.random() < 0.5 ? -1 : 1;
  const period = rand(0.46, 0.6);
  const steps = Math.floor(rand(8, 18));
  const tone0 = rand(500, 900);
  for (let i = 0; i < steps; i++) {
    const k = i / (steps - 1);
    const pan = -dir * 0.9 + dir * 1.8 * k;
    const env = Math.sin(Math.PI * k) * level;
    const t = t0 + i * period + rand(-0.015, 0.015);
    burst(dest, t, { type: 'lowpass', f: tone0, dur: soft ? 0.06 : 0.08, g: 0.35 * env, pan });
    burst(dest, t + 0.035, { type: 'highpass', f: soft ? 1800 : 2600, dur: 0.025, g: (soft ? 0.05 : 0.1) * env, pan });
  }
}

// ── generadores ──
const GEN = {
  lluvia(self, o) {
    chain(loopNoise('brown'), filt('lowpass', 1400), amp(0.55), o);
    chain(loopNoise('white'), filt('highpass', 5000), amp(0.035), o);
    chain(loopNoise('pink'), filt('bandpass', 2500, 0.5), amp(0.12), o);
    self.every(30, 220, (t) => tone(o, t, { f: rand(2500, 5500), f2: rand(1200, 2000), dur: 0.035, g: rand(0.005, 0.025), pan: rand(-1, 1) }));
  },

  tren(self, o) {
    const rumble = amp(0.9);
    chain(loopNoise('brown'), filt('lowpass', 170), rumble, o);
    chain(loopNoise('pink'), filt('bandpass', 700, 0.8), amp(0.06), o);
    self.every(900, 2000, (t) => rumble.gain.linearRampToValueAtTime(rand(0.65, 1), t + 0.8));
    const clack = (t, v) => {
      burst(o, t, { f: 1800, q: 1.5, dur: 0.06, g: 0.3 * v });
      tone(o, t, { f: 75, f2: 48, dur: 0.18, g: 0.45 * v });
    };
    // traqueteo de las ruedas: ta-tan ... ta-tan
    self.every(1850, 1950, (t) => {
      clack(t, 1); clack(t + 0.13, 0.8);
      clack(t + 0.95, 0.9); clack(t + 1.08, 0.7);
    });
    // aviso de estación de vez en cuando
    self.every(50000, 110000, (t) => {
      [[659, 0], [523, 0.45], [659, 1.2], [523, 1.65]].forEach(([f, d]) => tone(o, t + d, { f, dur: 1, g: 0.04 }));
    });
  },

  gente(self, o) {
    murmur(self, o, 6, 300, 850, 0.11);
    chain(loopNoise('pink'), filt('bandpass', 500, 0.4), amp(0.05), o);
    self.every(700, 2600, (t) => walker(o, t, { level: rand(0.5, 1) }));
  },

  biblioteca(self, o) {
    chain(loopNoise('brown'), filt('lowpass', 260), amp(0.3), o);
    const hum = getCtx().createOscillator(); hum.frequency.value = 120; hum.start();
    chain(hum, amp(0.004), o); self.sources.push(hum);
    let tick = false;
    self.every(1000, 1000, (t) => { tick = !tick; burst(o, t, { type: 'bandpass', f: tick ? 2600 : 2100, q: 4, dur: 0.02, g: 0.025, pan: 0.6 }); });
    // pasar página
    self.every(6000, 16000, (t) => {
      const pan = rand(-0.7, 0.7);
      burst(o, t, { f: 1200, f2: 3800, q: 0.9, dur: 0.45, g: 0.09, attack: 0.15, pan });
      burst(o, t + 0.4, { type: 'lowpass', f: 900, dur: 0.06, g: 0.06, pan });
    });
    // lápiz escribiendo
    self.every(5000, 13000, (t) => {
      const pan = rand(-0.6, 0.6);
      let tt = t;
      for (let i = 0, n = Math.floor(rand(6, 18)); i < n; i++) {
        tt += rand(0.06, 0.14);
        burst(o, tt, { type: 'highpass', f: 3500, dur: rand(0.03, 0.07), g: rand(0.012, 0.025), attack: 0.01, pan });
      }
    });
    self.every(20000, 45000, (t) => walker(o, t, { level: 0.35, soft: true }));
  },

  calle(self, o) {
    chain(loopNoise('brown'), filt('lowpass', 380), amp(0.5), o);
    // coches que pasan
    self.every(2500, 8000, (t) => {
      const ctx = getCtx();
      const dur = rand(2.5, 4.5), dir = Math.random() < 0.5 ? -1 : 1, peak = rand(0.2, 0.4);
      const s = ctx.createBufferSource(); s.buffer = buffers.pink; s.loop = true;
      const lp = filt('lowpass', 300);
      lp.frequency.setValueAtTime(300, t);
      lp.frequency.linearRampToValueAtTime(rand(1200, 1800), t + dur / 2);
      lp.frequency.linearRampToValueAtTime(300, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + dur / 2);
      g.gain.linearRampToValueAtTime(0, t + dur);
      const p = ctx.createStereoPanner();
      p.pan.setValueAtTime(-dir, t); p.pan.linearRampToValueAtTime(dir, t + dur);
      chain(s, lp, g, p, o);
      s.start(t, Math.random() * 4); s.stop(t + dur + 0.1);
    });
    // señal sonora del paso de peatones (pi-yo, pi-yo)
    self.every(40000, 75000, (t) => {
      for (let i = 0; i < 16; i++) {
        const tt = t + i * 0.5;
        tone(o, tt, { f: 2900, f2: 2300, dur: 0.09, g: 0.03, pan: 0.4 });
        tone(o, tt + 0.15, { f: 2600, f2: 2050, dur: 0.1, g: 0.025, pan: 0.4 });
      }
    });
    // timbre de bici
    self.every(25000, 60000, (t) => {
      const pan = rand(-0.8, 0.8);
      [0, 0.18].forEach((d) => { tone(o, t + d, { f: 3150, dur: 0.6, g: 0.025, pan }); tone(o, t + d, { f: 4400, dur: 0.4, g: 0.012, pan }); });
    });
    // claxon lejano
    self.every(60000, 130000, (t) => {
      const lp = chain(filt('lowpass', 900), o);
      tone(lp, t, { f: 330, dur: 0.4, g: 0.02, type: 'square' });
      tone(lp, t, { f: 415, dur: 0.4, g: 0.015, type: 'square' });
    });
    self.every(1500, 4000, (t) => walker(o, t, { level: rand(0.25, 0.5) }));
  },

  cafe(self, o) {
    murmur(self, o, 5, 380, 1000, 0.08);
    chain(loopNoise('brown'), filt('lowpass', 300), amp(0.18), o);
    const clink = (t, g) => {
      const f = rand(3000, 5200), pan = rand(-0.8, 0.8);
      tone(o, t, { f, dur: 0.35, g, pan }); tone(o, t, { f: f * 2.7, dur: 0.15, g: g * 0.4, pan });
    };
    self.every(2000, 7000, (t) => { clink(t, rand(0.015, 0.03)); if (Math.random() < 0.3) clink(t + rand(0.1, 0.3), 0.012); });
    // cucharilla removiendo
    self.every(15000, 35000, (t) => { for (let i = 0; i < 7; i++) tone(o, t + i * 0.13, { f: rand(5000, 6000), dur: 0.08, g: 0.008, pan: 0.3 }); });
    // cafetera
    self.every(40000, 90000, (t) => {
      const ctx = getCtx();
      const s = loopNoise('white');
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.6);
      g.gain.setValueAtTime(0.05, t + 4); g.gain.linearRampToValueAtTime(0, t + 4.8);
      chain(s, filt('highpass', 3000), g, panner(-0.5), o);
      s.stop(t + 5);
    });
  },

  teclado(self, o) {
    chain(loopNoise('brown'), filt('lowpass', 200), amp(0.12), o);
    const key = (t, space) => {
      if (space) {
        burst(o, t, { f: 1100, q: 1, dur: 0.06, g: 0.1, pan: 0.05 });
      } else {
        const pan = rand(-0.25, 0.25);
        burst(o, t, { f: rand(3000, 4500), q: 2, dur: 0.025, g: rand(0.06, 0.12), pan });
        burst(o, t, { type: 'lowpass', f: 600, dur: 0.03, g: 0.05, pan });
      }
    };
    const run = () => {
      if (!self.alive) return;
      const ctx = getCtx();
      if (ctx.state !== 'running') { self.timers.add(setTimeout(run, 1000)); return; }
      let t = ctx.currentTime + 0.05;
      const n = Math.floor(rand(8, 40));
      for (let i = 0; i < n; i++) {
        t += Math.random() < 0.08 ? rand(0.25, 0.5) : rand(0.07, 0.17);
        key(t, Math.random() < 0.15);
      }
      const wait = (t - ctx.currentTime) * 1000 + rand(1200, 5000);
      self.timers.add(setTimeout(run, wait));
    };
    run();
  },
};

class AmbientSound {
  constructor(id) {
    this.id = id;
    this.vol = 0;
    this.alive = false;
    this.timers = new Set();
    this.sources = [];
  }

  every(min, max, fn) {
    const loop = () => {
      if (!this.alive) return;
      // con el audio en pausa (aún sin clic) no se acumulan sonidos
      if (getCtx().state === 'running') fn(getCtx().currentTime + 0.05);
      this.timers.add(setTimeout(loop, rand(min, max)));
    };
    this.timers.add(setTimeout(loop, rand(0, Math.min(max, 3000))));
  }

  async start() {
    if (this.alive) return;
    const ctx = getCtx();
    this.alive = true;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(bus.ambient);
    this.out.gain.setTargetAtTime(this.vol, ctx.currentTime, 0.8);

    const file = await recording(this.id);
    if (!this.alive) return;
    if (file) {
      this.audio = new Audio(file);
      this.audio.loop = true;
      ctx.createMediaElementSource(this.audio).connect(this.out);
      this.audio.play().catch(() => {});
    } else {
      building = this;
      try { GEN[this.id](this, this.out); } finally { building = null; }
    }
  }

  stop() {
    if (!this.alive) return;
    this.alive = false;
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    const ctx = getCtx();
    const out = this.out, sources = this.sources, audio = this.audio;
    this.sources = [];
    this.audio = null;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => {
      sources.forEach((s) => { try { s.stop(); } catch { /* ya parado */ } });
      if (audio) audio.pause();
      out.disconnect();
    }, 1500);
  }

  setVolume(v) {
    this.vol = v;
    if (v > 0 && !this.alive) this.start();
    else if (v === 0 && this.alive) this.stop();
    else if (this.alive) this.out.gain.setTargetAtTime(v, getCtx().currentTime, 0.15);
  }
}

const recCache = {};
function recording(id) {
  if (!(id in recCache)) {
    const url = `ambiente/${id}.mp3`;
    recCache[id] = fetch(url, { method: 'HEAD' })
      .then((r) => (r.ok && (r.headers.get('content-type') || '').startsWith('audio') ? url : null))
      .catch(() => null);
  }
  return recCache[id];
}

export class Ambience {
  constructor() {
    this.sounds = Object.fromEntries(SOUNDS.map((s) => [s.id, new AmbientSound(s.id)]));
  }
  set(id, vol) { this.sounds[id]?.setVolume(vol); }
}
