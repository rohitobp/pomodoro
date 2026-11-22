// Contexto de audio compartido: un bus para la música, otro para el ambiente
// y otro para los efectos (la campanita). Todo se genera en el navegador.

let ctx = null;
export const bus = {};
export const buffers = {};

export function getCtx() {
  if (ctx) return ctx;
  ctx = new (window.AudioContext || window.webkitAudioContext)();

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 3;
  comp.connect(ctx.destination);

  bus.music = ctx.createGain();
  bus.music.connect(comp);
  bus.ambient = ctx.createGain();
  bus.ambient.connect(comp);
  bus.sfx = ctx.createGain();
  bus.sfx.gain.value = 0.55;
  bus.sfx.connect(comp);

  const sr = ctx.sampleRate;
  const make = (sec, fill) => {
    const b = ctx.createBuffer(1, Math.floor(sr * sec), sr);
    fill(b.getChannelData(0));
    return b;
  };
  buffers.white = make(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  buffers.brown = make(6, (d) => {
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    fadeEdges(d, sr);
  });
  buffers.pink = make(6, (d) => {
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
    }
    fadeEdges(d, sr);
  });
  return ctx;
}

// suaviza el empalme del bucle para que no haga "clic"
function fadeEdges(d, sr) {
  const n = Math.floor(sr * 0.05);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    d[i] = d[i] * k + d[d.length - n + i] * (1 - k);
  }
}

export function resumeAudio() {
  const c = getCtx();
  if (c.state !== 'running') c.resume();
  return c;
}

export function impulse(sec) {
  const c = getCtx(), len = Math.floor(c.sampleRate * sec);
  const b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return b;
}

// Campanita suave al terminar una sesión
export function chime() {
  const c = resumeAudio();
  const t = c.currentTime + 0.05;
  [[880, 0], [1318.5, 0.18], [1760, 0.36], [1318.5, 0.9]].forEach(([f, d]) => {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t + d);
    g.gain.linearRampToValueAtTime(0.22, t + d + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.8);
    o.connect(g); g.connect(bus.sfx);
    o.start(t + d); o.stop(t + d + 1.9);
  });
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
