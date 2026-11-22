import { useRef } from 'react';
import { fmtTime } from '../utils.js';

const PRESETS = [[25, 5], [50, 10], [90, 15]];
const VIEWS = [
  { id: 'digital', label: 'Digital' },
  { id: 'arena', label: 'Reloj de arena' },
  { id: 'ambos', label: 'Los dos' },
];

export default function TimerTab({ timer, settings, setSettings, onStart, toast, today }) {
  const armed = useRef(0);
  const setMin = (k, v) => setSettings((s) => ({ ...s, [k]: Math.min(180, Math.max(1, Math.round(Number(v) || 1))) }));

  const switchMode = (m) => {
    if (m === timer.mode) return;
    if (timer.started && Date.now() - armed.current > 4000) {
      armed.current = Date.now();
      toast('Hay una sesión en marcha. Pulsa otra vez para descartarla y cambiar');
      return;
    }
    armed.current = 0;
    timer.switchTo(m);
  };

  const sandOnly = settings.vista === 'arena';
  const left = Math.ceil(timer.remaining / 60000);

  return (
    <div className="tab-body">
      <div className="seg">
        <button className={timer.mode === 'trabajo' ? 'on' : ''} onClick={() => switchMode('trabajo')}><span className="jp">集中</span>Trabajo</button>
        <button className={timer.mode === 'descanso' ? 'on' : ''} onClick={() => switchMode('descanso')}><span className="jp">休憩</span>Descanso</button>
      </div>

      {sandOnly
        ? <div className="card-time small">{timer.started ? `quedan ~${left} min` : `${left} min`}</div>
        : <div className="card-time">{fmtTime(timer.remaining)}</div>}

      <div className="mins">
        {[['trabajo', 'Trabajo'], ['descanso', 'Descanso']].map(([k, label]) => (
          <div className="row" key={k}>
            <label htmlFor={'in-' + k}>{label}</label>
            <div className="stepper">
              <button onClick={() => setMin(k, settings[k] - 1)} aria-label={`Menos minutos de ${label}`}>−</button>
              <input id={'in-' + k} type="number" min="1" max="180" value={settings[k]}
                onChange={(e) => setSettings((s) => ({ ...s, [k]: e.target.value }))}
                onBlur={(e) => setMin(k, e.target.value)} />
              <button onClick={() => setMin(k, settings[k] + 1)} aria-label={`Más minutos de ${label}`}>+</button>
            </div>
            <span className="unit">min</span>
          </div>
        ))}
        <div className="presets">
          {PRESETS.map(([w, b]) => (
            <button key={w} onClick={() => setSettings((s) => ({ ...s, trabajo: w, descanso: b }))}>{w} / {b}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field-label">Cómo ver el tiempo</span>
        <div className="seg small">
          {VIEWS.map((v) => (
            <button key={v.id} className={settings.vista === v.id ? 'on' : ''} onClick={() => setSettings((s) => ({ ...s, vista: v.id }))}>{v.label}</button>
          ))}
        </div>
      </div>

      <div className="ctrls">
        <button className="primary" onClick={() => (timer.running ? timer.pause() : onStart())}>
          {timer.running ? '⏸ Pausa' : timer.started ? '▶ Seguir' : '▶ Empezar'}
        </button>
        <button className="icon" title="Reiniciar" aria-label="Reiniciar" onClick={timer.reset}>↺</button>
        <button className="icon" title="Saltar al siguiente" aria-label="Saltar al siguiente" onClick={timer.skip}>⏭</button>
      </div>

      <div className="today-line">{today}</div>
    </div>
  );
}
