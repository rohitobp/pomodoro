export const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fromKey = (k) => new Date(k + 'T12:00:00');
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export const fmtDur = (min) => {
  min = Math.round(min);
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h ${pad(m)}m` : `${m}m`;
};

export const fmtTime = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};

export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
};

// estadísticas de un día
export function dayStats(entries = []) {
  const work = entries.filter((e) => e.tipo === 'trabajo');
  return {
    work,
    poms: work.filter((e) => e.completo !== false).length,
    focus: work.reduce((a, e) => a + (Number(e.minutos) || 0), 0),
    rest: entries.filter((e) => e.tipo === 'descanso').reduce((a, e) => a + (Number(e.minutos) || 0), 0),
  };
}

export const isDayKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
