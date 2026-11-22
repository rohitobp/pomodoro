import { STYLES } from '../audio/lofi.js';
import { SOUNDS } from '../audio/ambience.js';

// Cada modo (trabajo / descanso) tiene su propio estilo de música y su mezcla de ambiente.
export default function SoundTab({ settings, setSettings, editing, setEditing, preview, setPreview, running, hasFiles }) {
  const prof = settings.sonido[editing];
  const styles = Object.entries(STYLES);
  if (hasFiles) styles.push(['archivos', { name: 'Mis canciones', jp: 'マイ曲', desc: 'Tu carpeta musica/' }]);

  const setProf = (patch) => setSettings((s) => ({
    ...s, sonido: { ...s.sonido, [editing]: { ...s.sonido[editing], ...patch } },
  }));
  const setAmb = (id, v) => setProf({ ambient: { ...prof.ambient, [id]: v } });
  const anyAmb = Object.values(prof.ambient).some((v) => v > 0);
  const previewing = preview === editing;

  return (
    <div className="tab-body">
      <div className="field">
        <span className="field-label">Sonido para</span>
        <div className="seg">
          <button className={editing === 'trabajo' ? 'on' : ''} onClick={() => setEditing('trabajo')}><span className="jp">集中</span>Trabajo</button>
          <button className={editing === 'descanso' ? 'on' : ''} onClick={() => setEditing('descanso')}><span className="jp">休憩</span>Descanso</button>
        </div>
      </div>

      <div className="hint">
        <span>Suena solo con el temporizador en marcha. Al pausar, se para.</span>
        {!running && (
          <button className={'chip' + (previewing ? ' on' : '')} onClick={() => setPreview(previewing ? null : editing)}>
            {previewing ? '■ Parar' : '▶ Escuchar'}
          </button>
        )}
      </div>

      <section className="sound-sec">
        <div className="sec-head">
          <h3><span className="jp">音楽</span> Música</h3>
          <button className={'chip' + (settings.musicOn ? ' on' : '')} onClick={() => setSettings((s) => ({ ...s, musicOn: !s.musicOn }))}>
            {settings.musicOn ? 'Activada' : 'Desactivada'}
          </button>
        </div>
        <input type="range" min="0" max="100" value={Math.round(settings.musicVol * 100)} aria-label="Volumen de la música"
          onChange={(e) => setSettings((s) => ({ ...s, musicVol: e.target.value / 100 }))} />
        <div className={'styles' + (settings.musicOn ? '' : ' off')}>
          {styles.map(([id, st]) => (
            <button key={id} className={'style' + (prof.estilo === id ? ' on' : '')} onClick={() => setProf({ estilo: id })}>
              <span className="st-name">{st.name}</span>
              <span className="st-jp">{st.jp}</span>
              <span className="st-desc">{st.desc}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="sound-sec">
        <div className="sec-head">
          <h3><span className="jp">環境音</span> Ambiente</h3>
          {anyAmb && (
            <button className="chip" onClick={() => setProf({ ambient: Object.fromEntries(SOUNDS.map((x) => [x.id, 0])) })}>Quitar todo</button>
          )}
        </div>
        <div className="amb-list">
          {SOUNDS.map((snd) => {
            const v = prof.ambient[snd.id] || 0;
            return (
              <div key={snd.id} className={'amb' + (v > 0 ? ' on' : '')}>
                <button className="amb-name" onClick={() => setAmb(snd.id, v > 0 ? 0 : 0.5)} aria-pressed={v > 0}>
                  <span>{snd.name}</span><span className="amb-jp">{snd.jp}</span>
                </button>
                <input type="range" min="0" max="100" value={Math.round(v * 100)} aria-label={`Volumen de ${snd.name}`}
                  onChange={(e) => setAmb(snd.id, e.target.value / 100)} />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
