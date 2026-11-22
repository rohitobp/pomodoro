import { useMemo, useRef, useState } from 'react';
import { addDays, dayKey, dayStats, fmtDur, fromKey } from '../utils.js';
import { useStored } from '../hooks/useStored.js';
import BarChart from './BarChart.jsx';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WD = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function useStats(hist) {
  return useMemo(() => {
    const now = new Date();
    const todayK = dayKey(now);
    const by = {};
    for (const [k, list] of Object.entries(hist)) by[k] = dayStats(list);
    const get = (k) => by[k] || { poms: 0, focus: 0, rest: 0, work: [] };

    const sumRange = (from) => {
      let poms = 0, focus = 0;
      for (const [k, s] of Object.entries(by)) if (k >= from && k <= todayK) { poms += s.poms; focus += s.focus; }
      return { poms, focus };
    };
    const monday = addDays(now, -((now.getDay() + 6) % 7));
    const week = sumRange(dayKey(monday));
    const month = sumRange(dayKey(new Date(now.getFullYear(), now.getMonth(), 1)));
    const year = sumRange(dayKey(new Date(now.getFullYear(), 0, 1)));
    const total = sumRange('0000-00-00');

    // rachas (días seguidos con al menos un pomodoro)
    const active = Object.keys(by).filter((k) => by[k].poms > 0).sort();
    let best = 0, run = 0, prev = null;
    for (const k of active) {
      run = prev && dayKey(addDays(fromKey(prev), 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
    }
    let streak = 0;
    let d = get(todayK).poms > 0 ? now : addDays(now, -1);
    while (get(dayKey(d)).poms > 0) { streak++; d = addDays(d, -1); }

    let bestDay = null;
    for (const k of active) if (!bestDay || by[k].poms > by[bestDay].poms) bestDay = k;

    const last30 = Array.from({ length: 30 }, (_, i) => {
      const k = dayKey(addDays(now, i - 29));
      return { key: k, value: get(k).poms, focus: get(k).focus };
    });
    const last12 = Array.from({ length: 12 }, (_, i) => {
      const m = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const prefix = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      let poms = 0, focus = 0;
      for (const [k, s] of Object.entries(by)) if (k.startsWith(prefix)) { poms += s.poms; focus += s.focus; }
      return { key: prefix, value: poms, focus, month: m };
    });

    return {
      todayK, get, week, month, year, total, streak, best, bestDay,
      activeDays: active.length,
      avg: active.length ? total.poms / active.length : 0,
      last30, last12,
    };
  }, [hist]);
}

export default function HistoryPanel({ hist, onImport, onExport, backend }) {
  const [tab, setTab] = useStored('hist_tab', 'dias');
  const [collapsed, setCollapsed] = useStored('hist_collapsed', false);
  const st = useStats(hist);
  const fileRef = useRef(null);

  return (
    <section id="history" className={'panel-bg' + (collapsed ? ' collapsed' : '')}>
      <div className="hist-head">
        <h2><span className="jp">記録</span> Historial</h2>
        <div className="quick">
          <span>Hoy <b>{st.get(st.todayK).poms} 🍅</b></span>
          <span>Semana <b>{st.week.poms}</b></span>
          <span>Mes <b>{st.month.poms}</b></span>
          <span>Total <b>{st.total.poms}</b></span>
          {st.streak > 0 && <span>Racha <b>{st.streak} {st.streak === 1 ? 'día' : 'días'}</b></span>}
        </div>
        <div className="seg small hist-tabs">
          {[['dias', 'Días'], ['calendario', 'Calendario'], ['resumen', 'Resumen']].map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => { setTab(id); setCollapsed(false); }}>{label}</button>
          ))}
        </div>
        <div className="hist-actions">
          <button className="chip" onClick={onExport} title="Descargar todo el historial como .json">⬇ JSON</button>
          <button className="chip" onClick={() => fileRef.current?.click()} title="Importar un historial .json (se une al actual)">⬆ Importar</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
          <button className="chip" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Mostrar historial' : 'Ocultar historial'}>
            {collapsed ? '▴' : '▾'}
          </button>
        </div>
      </div>
      {!collapsed && (
        <div className="hist-body">
          {tab === 'dias' && <DaysView hist={hist} st={st} />}
          {tab === 'calendario' && <CalendarView st={st} hist={hist} />}
          {tab === 'resumen' && <SummaryView st={st} backend={backend} />}
        </div>
      )}
    </section>
  );
}

function Tomatoes({ work, max = 24 }) {
  const shown = work.slice(0, max);
  return (
    <div className="d-tomatoes">
      {shown.map((e, i) => (
        <i key={i} className={'t' + (e.completo === false ? ' partial' : '')} title={`${e.hora} · ${e.minutos} min${e.completo === false ? ' (incompleto)' : ''}`} />
      ))}
      {work.length > shown.length && <span className="t-more">+{work.length - shown.length}</span>}
    </div>
  );
}

function DaysView({ hist, st }) {
  const yest = dayKey(addDays(new Date(), -1));
  const keys = Object.keys(hist).filter((k) => hist[k]?.length);
  if (!keys.includes(st.todayK)) keys.push(st.todayK);
  keys.sort().reverse();
  const now = new Date();
  return (
    <div className="days">
      {keys.map((k) => {
        const s = st.get(k);
        const date = fromKey(k);
        const name = k === st.todayK ? '今日 Hoy' : k === yest ? 'Ayer' : date.toLocaleDateString('es-ES', { weekday: 'long' });
        const label = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
        return (
          <div key={k} className={'day' + (k === st.todayK ? ' today' : '')}>
            <div className="d-top"><span className="d-name">{name}</span><span className="d-date">{label}</span></div>
            <div className="d-big">{s.poms}<small>pomodoros</small></div>
            {s.work.length ? (
              <>
                <Tomatoes work={s.work} />
                <div className="d-meta">⏱ {fmtDur(s.focus)} enfoque{s.rest ? ` · ☕ ${fmtDur(s.rest)}` : ''}</div>
              </>
            ) : <div className="d-empty">Aún nada hoy. ¡A por el primero!</div>}
          </div>
        );
      })}
    </div>
  );
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const level = (p) => (p === 0 ? 0 : p <= 2 ? 1 : p <= 4 ? 2 : p <= 7 ? 3 : 4);

function CalendarView({ st, hist }) {
  const [offset, setOffset] = useState(0);
  const [sel, setSel] = useState(st.todayK);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => dayKey(new Date(first.getFullYear(), first.getMonth(), i + 1)))];
  const prefix = dayKey(first).slice(0, 7);
  let mPoms = 0, mFocus = 0, mDays = 0;
  for (const k of Object.keys(hist)) if (k.startsWith(prefix)) { const s = st.get(k); mPoms += s.poms; mFocus += s.focus; if (s.poms) mDays++; }
  const s = st.get(sel);
  const selDate = fromKey(sel);

  return (
    <div className="cal">
      <div className="cal-grid-wrap">
        <div className="cal-nav">
          <button className="chip" onClick={() => setOffset(offset - 1)} aria-label="Mes anterior">◀</button>
          <span className="cal-month">{MONTHS[first.getMonth()]} {first.getFullYear()}</span>
          <button className="chip" onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label="Mes siguiente">▶</button>
        </div>
        <div className="cal-grid">
          {WD.map((w) => <span key={w} className="cal-wd">{w}</span>)}
          {cells.map((k, i) => {
            if (!k) return <span key={'e' + i} />;
            const p = st.get(k).poms;
            const future = k > st.todayK;
            return (
              <button key={k} disabled={future}
                className={`cal-day l${level(p)}${k === st.todayK ? ' today' : ''}${k === sel ? ' sel' : ''}`}
                title={`${fromKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}: ${p} pomodoros`}
                onClick={() => setSel(k)}>
                <span className="cd-n">{Number(k.slice(8))}</span>
                {p > 0 && <span className="cd-p">{p}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="cal-side">
        <div className="cal-month-sum">
          <b>{mPoms} 🍅</b> en {MONTHS[first.getMonth()]} · {fmtDur(mFocus)} · {mDays} {mDays === 1 ? 'día activo' : 'días activos'}
        </div>
        <div className="cal-detail">
          <div className="cd-title">{cap(selDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</div>
          {(hist[sel] || []).length ? (
            <>
              <div className="cd-sum">{s.poms} pomodoros · {fmtDur(s.focus)} enfoque{s.rest ? ` · ${fmtDur(s.rest)} descanso` : ''}</div>
              <ul className="sessions">
                {hist[sel].map((e, i) => (
                  <li key={i} className={e.tipo}>
                    <span className="ss-h">{e.hora}</span>
                    <span>{e.tipo === 'trabajo' ? '🍅 Trabajo' : '☕ Descanso'}</span>
                    <span className="ss-m">{e.minutos} min{e.completo === false ? ' · incompleto' : ''}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <div className="d-empty">Sin sesiones este día.</div>}
        </div>
      </div>
    </div>
  );
}

function SummaryView({ st, backend }) {
  const [range, setRange] = useStored('hist_range', '30');
  const data = range === '30'
    ? st.last30.map((d) => ({ ...d, label: fromKey(d.key).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) }))
    : st.last12.map((d) => ({ ...d, label: d.month.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }) }));
  const tiles = [
    ['Hoy', `${st.get(st.todayK).poms}`, fmtDur(st.get(st.todayK).focus)],
    ['Esta semana', `${st.week.poms}`, fmtDur(st.week.focus)],
    ['Este mes', `${st.month.poms}`, fmtDur(st.month.focus)],
    ['Este año', `${st.year.poms}`, fmtDur(st.year.focus)],
    ['Total', `${st.total.poms}`, fmtDur(st.total.focus)],
    ['Racha actual', `${st.streak}`, st.streak === 1 ? 'día' : 'días'],
    ['Mejor racha', `${st.best}`, st.best === 1 ? 'día' : 'días'],
    ['Mejor día', st.bestDay ? `${st.get(st.bestDay).poms}` : '—', st.bestDay ? fromKey(st.bestDay).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : 'aún no hay'],
    ['Media', st.avg ? st.avg.toFixed(1) : '0', `por día activo (${st.activeDays})`],
  ];
  return (
    <div className="summary">
      <div className="chart-box">
        <div className="chart-head">
          <span className="chart-title">Pomodoros por {range === '30' ? 'día · últimos 30 días' : 'mes · últimos 12 meses'}</span>
          <div className="seg small">
            <button className={range === '30' ? 'on' : ''} onClick={() => setRange('30')}>30 días</button>
            <button className={range === '12' ? 'on' : ''} onClick={() => setRange('12')}>12 meses</button>
          </div>
        </div>
        <BarChart data={data} />
      </div>
      <div className="tiles">
        {tiles.map(([label, value, sub]) => (
          <div key={label} className="tile">
            <span className="tile-label">{label}</span>
            <span className="tile-value">{value}</span>
            <span className="tile-sub">{sub}</span>
          </div>
        ))}
      </div>
      <p className="where">
        {backend === 'server' ? 'Guardado en el servidor (datos/historial.json) y en este navegador.' : 'Guardado en este navegador. Usa ⬇ JSON para hacer copia o llevarlo a otro dispositivo.'}
      </p>
    </div>
  );
}
