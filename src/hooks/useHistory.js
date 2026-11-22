import { useCallback, useEffect, useRef, useState } from 'react';
import { dayKey, hhmm, isDayKey, store } from '../utils.js';

// Historial: { "2026-11-22": [ {tipo, hora, minutos, completo}, ... ] }
// Se guarda siempre en el navegador y, si la web se sirve con server.js,
// también en datos/historial.json del servidor.
export function useHistory() {
  const [hist, setHist] = useState(() => clean(store.get('historial', {})));
  const [backend, setBackend] = useState('local');
  const backendRef = useRef('local');

  useEffect(() => {
    let cancel = false;
    fetch('api/historial', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error('sin servidor');
        return r.json();
      })
      .then((server) => {
        if (cancel) return;
        backendRef.current = 'server';
        setBackend('server');
        setHist((local) => {
          const merged = merge(clean(server), local);
          persist(merged, 'server');
          return merged;
        });
      })
      .catch(() => {});
    return () => { cancel = true; };
  }, []);

  const update = useCallback((fn) => {
    setHist((h) => {
      const next = fn(h);
      persist(next, backendRef.current);
      return next;
    });
  }, []);

  const add = useCallback((tipo, minutos, completo, startedAt) => {
    const d = startedAt || new Date();
    const k = dayKey(d);
    const entry = { tipo, hora: hhmm(d), minutos: Math.max(1, Math.round(minutos)), completo };
    update((h) => ({ ...h, [k]: [...(h[k] || []), entry] }));
  }, [update]);

  const importData = useCallback((obj) => {
    const incoming = clean(obj);
    update((h) => merge(h, incoming));
    return Object.keys(incoming).length;
  }, [update]);

  return { hist, backend, add, importData };
}

function persist(h, backend) {
  store.set('historial', h);
  if (backend === 'server') {
    fetch('api/historial', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(h) })
      .catch(() => {});
  }
}

function clean(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) {
    if (!isDayKey(k) || !Array.isArray(v)) continue;
    const list = v.filter((e) => e && (e.tipo === 'trabajo' || e.tipo === 'descanso'))
      .map((e) => ({ tipo: e.tipo, hora: String(e.hora || '00:00').slice(0, 5), minutos: Number(e.minutos) || 0, completo: e.completo !== false }));
    if (list.length) out[k] = list;
  }
  return out;
}

// une dos historiales sin duplicar sesiones idénticas
function merge(a, b) {
  const out = { ...a };
  for (const [k, list] of Object.entries(b)) {
    const seen = new Set((out[k] || []).map(sig));
    const extra = list.filter((e) => !seen.has(sig(e)));
    if (extra.length) out[k] = [...(out[k] || []), ...extra].sort((x, y) => x.hora.localeCompare(y.hora));
  }
  return out;
}
const sig = (e) => `${e.tipo}|${e.hora}|${e.minutos}|${e.completo}`;
