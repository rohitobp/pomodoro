"use client";
import { AMBIENCE_GROUPS, type AmbienceId } from "@/audio/ambience";
import { STYLE_GROUPS } from "@/audio/styles";
import { type MusicId } from "@/content/scenes";
import { trackById, tracksOf } from "@/content/tracks";
import { WORLDS } from "@/content/worlds";
import { fill } from "@/i18n";
import type { SceneId } from "@/scenes/registry";
import { useStore } from "@/state/persisted";
import { changeMix, mixKey, mixesOf, restoreMix, setAmbience, setShared, setSound, sound } from "@/state/sound";
import { timer } from "@/timer/service";
import { Button, Segments, Slider, Switch } from "@/ui/kit";
import { useHere } from "./context";
import { useNowPlaying } from "./hooks";
import { Panel } from "./Panel";
import kit from "@/ui/kit.module.css";
import s from "./panel.module.css";

export type Part = "focus" | "rest";

export function SoundPanel({ scene, part, onPart, onClose }: { scene: SceneId; part: Part; onPart: (p: Part) => void; onClose: () => void }) {
  const { world, text } = useHere();
  const p = useStore(sound);
  const running = useStore(timer, (t) => t.run === "running");
  const now = trackById(useNowPlaying() ?? "");
  const mix = mixesOf(p, scene)[part];
  // the world you are in comes first; everything else is still there
  const order = [world, ...WORLDS.filter((w) => w !== world)];
  const choose = (music: MusicId) => changeMix(scene, part, { music, volume: mix.volume || 0.6 });
  const chip = (id: MusicId, label: string, title?: string) => (
    <button key={id} type="button" className={`${kit.button} ${s.style}`} data-on={mix.music === id} aria-pressed={mix.music === id} title={title} onClick={() => choose(id)}>
      {label}
    </button>
  );
  const recordings = order.flatMap((w) => tracksOf(w));

  return (
    <Panel name="sound" title={text.sound.title} onClose={onClose}>
      <section className={s.section}>
        <Slider icon={p.muted ? "mute" : "sound"} label={text.sound.volume} value={p.muted ? 0 : p.master} onChange={(master) => setSound({ master, muted: false })} />
        {!running && !p.always && <p className={s.hint}>{text.sound.preview}</p>}
      </section>

      <Segments label={text.sound.part} value={part} onChange={onPart} options={[{ id: "focus", text: text.sound.focus }, { id: "rest", text: text.sound.rest }]} />

      <section className={s.section}>
        <h3>{text.sound.music}</h3>
        <Slider icon="note" label={text.sound.musicVolume} value={mix.music === "none" ? 0 : mix.volume} onChange={(volume) => changeMix(scene, part, { volume })} />
        <div className={s.styles}>
          {chip("none", text.sound.none)}
          {order.flatMap((w) => STYLE_GROUPS[w]).map((id) => chip(`gen:${id}`, text.styles[id]))}
        </div>
        <p className={s.hint}>{text.sound.generated}.</p>
        {recordings.length > 0 && (
          <>
            <h3>{text.sound.recorded}</h3>
            <div className={s.styles}>{recordings.map((t) => chip(`rec:${t.id}`, t.title, t.artist))}</div>
          </>
        )}
        {now && <p className={s.hint}>{fill(text.sound.playing, { title: now.title, artist: now.artist })}</p>}
      </section>

      <section className={s.section}>
        <h3>{text.sound.ambience}</h3>
        <p className={s.hint}>{text.sound.ambienceHint}</p>
        <div className={s.stack}>
          {order.flatMap((w) => AMBIENCE_GROUPS[w]).map((id: AmbienceId) => (
            <Slider key={id} icon={id} label={text.ambience[id]} value={mix.ambience[id] ?? 0} onChange={(v) => setAmbience(scene, part, id, v)} />
          ))}
        </div>
      </section>

      <section className={s.section}>
        <Switch checked={p.shared} onChange={(v) => setShared(scene, v)} hint={text.sound.sharedHint}>
          {text.sound.shared}
        </Switch>
        <Switch checked={p.always} onChange={(always) => setSound({ always })}>
          {text.sound.always}
        </Switch>
        <Switch checked={p.bell} onChange={(bell) => setSound({ bell })}>
          {text.sound.bell}
        </Switch>
        {p.mixes[mixKey(p, scene)] && (
          <Button icon="reset" onClick={() => restoreMix(scene)}>
            {text.sound.restore}
          </Button>
        )}
      </section>
    </Panel>
  );
}
