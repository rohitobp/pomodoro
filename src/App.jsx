import { useCallback, useEffect, useRef, useState } from 'react';
import Scene from './scene/Scene.jsx';
import TimerTab from './components/TimerTab.jsx';
import SoundTab from './components/SoundTab.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import { useTimer } from './hooks/useTimer.js';
import { useHistory } from './hooks/useHistory.js';
import { useStored } from './hooks/useStored.js';
import { Lofi, Playlist } from './audio/lofi.js';
import { Ambience, SOUNDS } from './audio/ambience.js';
import { chime, resumeAudio } from './audio/engine.js';
import { dayKey, dayStats, fmtDur, fmtTime } from './utils.js';

const MODES = {
  trabajo: { jp: '集中', es: 'TRABAJO', label: 'Trabajo' },
  descanso: { jp: '休憩', es: 'DESCANSO', label: 'Descanso' },
};

const silence = () => Object.fromEntries(SOUNDS.map((s) => [s.id, 0]));
const DEFAULTS = {
  trabajo: 25,
  descanso: 5,
  vista: 'ambos',
  musicOn: true,
  musicVol: 0.6,
  // sonido distinto para cada modo
  sonido: {
    trabajo: { estilo: 'tokio', ambient: { ...silence(), lluvia: 0.35 } },
    descanso: { estilo: 'cafe', ambient: { ...silence(), cafe: 0.4 } },
  },
};

// controladores de audio (uno para toda la app)
const lofi = new Lofi();
const playlist = new Playlist();
const ambience = new Ambience();

export default function App() {
  const [settings, setSettings] = useStored('ajustes-v3', DEFAULTS);
  const [panelTab, setPanelTab] = useStored('panel_tab', 'timer');
  const [hasFiles, setHasFiles] = useState(false);
  const [preview, setPreview] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);
  const history = useHistory();

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 3800);
  }, []);

  const mins = { trabajo: Number(settings.trabajo) || 1, descanso: Number(settings.descanso) || 1 };

  const timer = useTimer(mins, {
    onComplete: ({ mode, minutes, startedAt }) => {
      history.add(mode, minutes, true, startedAt);
      chime();
      if (mode === 'trabajo') {
        notify('¡Pomodoro completado! 🍅', `Elige tu descanso (${mins.descanso} min) y dale a ▶`);
        toast('¡Pomodoro completado! 🍅 お疲れさま');
      } else {
        notify('Descanso terminado ☕', `¿Otro de ${mins.trabajo} min?`);
        toast('Descanso terminado · ¡vamos! 頑張って');
      }
    },
    onSkip: ({ mode, minutes, startedAt }) => history.add(mode, minutes, false, startedAt),
  });
  const [editing, setEditing] = useState(timer.mode);
  useEffect(() => { setEditing(timer.mode); }, [timer.mode]);

  // ── audio: suena el perfil del modo actual, y solo con el temporizador en marcha ──
  const active = timer.running ? timer.mode : preview;
  const prof = active ? settings.sonido[active] : null;
  const estilo = prof && settings.musicOn ? prof.estilo : null;

  useEffect(() => { playlist.load().then((n) => setHasFiles(n > 0)); }, []);
  useEffect(() => {
    if (!estilo) { lofi.stop(); playlist.stop(); return; }
    resumeAudio();
    if (estilo === 'archivos' && hasFiles) { lofi.stop(); playlist.play(); }
    else { playlist.stop(); lofi.play(estilo); }
  }, [estilo, hasFiles]);
  useEffect(() => { lofi.setVolume(settings.musicVol); playlist.setVolume(settings.musicVol); }, [settings.musicVol]);

  const ambKey = prof ? JSON.stringify(prof.ambient) : '';
  useEffect(() => {
    for (const s of SOUNDS) ambience.set(s.id, prof ? prof.ambient[s.id] || 0 : 0);
  }, [ambKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // el navegador solo deja sonar audio tras un clic
  useEffect(() => {
    const wake = () => resumeAudio();
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => { window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); };
  }, []);

  const onStart = () => {
    resumeAudio();
    setPreview(null);
    timer.start();
    try {
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    } catch { /* no disponible */ }
  };

  // espacio = empezar / pausar
  const keyRef = useRef(null);
  keyRef.current = () => (timer.running ? timer.pause() : onStart());
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' || /INPUT|SELECT|BUTTON|TEXTAREA/.test(document.activeElement?.tagName)) return;
      e.preventDefault();
      keyRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('m-trabajo', timer.mode === 'trabajo');
    document.body.classList.toggle('m-descanso', timer.mode === 'descanso');
    document.body.classList.toggle('running', timer.running);
  }, [timer.mode, timer.running]);

  const modeInfo = MODES[timer.mode];
  const timeText = fmtTime(timer.remaining);
  useEffect(() => {
    document.title = timer.started
      ? (settings.vista === 'arena' ? `⏳ ${modeInfo.label}` : `${timeText} · ${modeInfo.label}`)
      : 'Pomodoro de Tokio';
  }, [timer.started, timeText, modeInfo.label, settings.vista]);

  const info = timer.running ? (estilo ? '♪ música sonando…' : 'en marcha…') : timer.started ? '⏸ en pausa' : 'pulsa ▶ para empezar';
  const t = dayStats(history.hist[dayKey(new Date())]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(history.hist, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `historial-pomodoro-${dayKey(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importJson = async (file) => {
    try {
      const n = history.importData(JSON.parse(await file.text()));
      toast(n ? `Historial importado: ${n} ${n === 1 ? 'día' : 'días'}` : 'Ese archivo no tiene sesiones válidas');
    } catch {
      toast('No se pudo leer el archivo. ¿Es un .json exportado desde aquí?');
    }
  };

  return (
    <>
      <Scene
        mode={timer.mode} timeText={timeText} modeInfo={modeInfo} progress={timer.progress} info={info}
        view={settings.vista} running={timer.running} flips={timer.flips}
      />
      <div className="ui">
        <header className="brand panel-bg">
          <span className="jp">ポモドーロ事務所</span>
          <span className="sub">Pomodoro · Oficina de Tokio</span>
        </header>

        {/* barra compacta que se queda arriba en el móvil */}
        <div className="mobile-bar panel-bg">
          <span className="mb-mode"><span className="jp">{modeInfo.jp}</span> {modeInfo.label}</span>
          <span className="mb-time">
            {settings.vista === 'arena' ? `${Math.round(timer.progress * 100)}%` : timeText}
          </span>
          <button className="mb-btn" onClick={() => (timer.running ? timer.pause() : onStart())}>
            {timer.running ? '⏸ Pausa' : timer.started ? '▶ Seguir' : '▶ Empezar'}
          </button>
        </div>

        <aside id="panel" className="panel-bg">
          <div className="seg panel-tabs">
            <button className={panelTab === 'timer' ? 'on' : ''} onClick={() => setPanelTab('timer')}>⏱ Temporizador</button>
            <button className={panelTab === 'sound' ? 'on' : ''} onClick={() => setPanelTab('sound')}>♪ Sonido</button>
          </div>
          {panelTab === 'timer'
            ? <TimerTab timer={timer} settings={settings} setSettings={setSettings} onStart={onStart} toast={toast}
                today={<>Hoy: <b>{t.poms} 🍅</b> · <b>{fmtDur(t.focus)}</b> de enfoque</>} />
            : <SoundTab settings={settings} setSettings={setSettings} editing={editing} setEditing={setEditing}
                preview={preview} setPreview={setPreview} running={timer.running} hasFiles={hasFiles} />}
        </aside>

        <HistoryPanel hist={history.hist} backend={history.backend} onExport={exportJson} onImport={importJson} />

        <div id="toast" className={toastMsg ? 'show' : ''} role="status">{toastMsg}</div>
      </div>
    </>
  );
}

function notify(title, body) {
  try {
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
  } catch { /* no disponible */ }
}
