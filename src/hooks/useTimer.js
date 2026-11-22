import { useEffect, useReducer, useRef } from 'react';

const other = (m) => (m === 'trabajo' ? 'descanso' : 'trabajo');

// Temporizador basado en la hora de fin (no se desfasa aunque la pestaña esté en segundo plano)
export function useTimer(mins, { onComplete, onSkip }) {
  const minsRef = useRef(mins);
  minsRef.current = mins;
  const cb = useRef({ onComplete, onSkip });
  cb.current = { onComplete, onSkip };

  const r = useRef(null);
  const [, force] = useReducer((x) => x + 1, 0);

  const fresh = (s) => {
    s.running = false;
    s.startedAt = null;
    s.total = s.remaining = minsRef.current[s.mode] * 60000;
  };
  if (!r.current) {
    r.current = { mode: 'trabajo', flips: 0 };
    fresh(r.current);
  }

  useEffect(() => {
    let lastSec = -1;
    const id = setInterval(() => {
      const s = r.current;
      if (!s.running) return;
      if (Date.now() >= s.endAt) {
        const done = { mode: s.mode, minutes: s.total / 60000, startedAt: s.startedAt };
        s.mode = other(s.mode);
        s.flips++;
        fresh(s);
        cb.current.onComplete?.(done);
        force();
        return;
      }
      // solo se vuelve a pintar cuando cambia el segundo que se ve
      const sec = Math.ceil((s.endAt - Date.now()) / 1000);
      if (sec !== lastSec) { lastSec = sec; force(); }
    }, 200);
    return () => clearInterval(id);
  }, []);

  // si cambian los minutos y la sesión no ha empezado, se actualiza
  useEffect(() => {
    if (!r.current.startedAt) { fresh(r.current); force(); }
  }, [mins.trabajo, mins.descanso]);

  const s = r.current;
  const remaining = s.running ? Math.max(0, s.endAt - Date.now()) : s.remaining;

  return {
    mode: s.mode,
    running: s.running,
    started: !!s.startedAt,
    flips: s.flips,
    total: s.total,
    remaining,
    progress: s.total ? Math.min(1, Math.max(0, 1 - remaining / s.total)) : 0,
    start() {
      if (!s.startedAt) { fresh(s); s.startedAt = new Date(); }
      s.endAt = Date.now() + s.remaining;
      s.running = true;
      force();
    },
    pause() {
      s.remaining = Math.max(0, s.endAt - Date.now());
      s.running = false;
      force();
    },
    reset() { fresh(s); force(); },
    switchTo(m) {
      if (m === s.mode) return;
      s.mode = m;
      s.flips++;
      fresh(s);
      force();
    },
    skip() {
      if (s.startedAt) {
        const left = s.running ? s.endAt - Date.now() : s.remaining;
        const minutes = (s.total - left) / 60000;
        if (minutes >= 1) cb.current.onSkip?.({ mode: s.mode, minutes, startedAt: s.startedAt });
      }
      s.mode = other(s.mode);
      s.flips++;
      fresh(s);
      force();
    },
  };
}
