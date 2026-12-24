"use client";
import { useEffect, useState } from "react";
import type { AmbienceId } from "@/audio/ambience";
import { player } from "@/audio/player";
import type { StyleId } from "@/audio/styles";
import type { Mix } from "@/content/scenes";
import { Icon } from "@/ui/icons";
import { Button } from "@/ui/kit";
import kit from "@/ui/kit.module.css";
import s from "./mixer.module.css";

const FADERS = ["rain", "train", "cafe", "fire", "wind", "night", "waves", "chimes"] as const satisfies readonly AmbienceId[];
const MUSIC = ["tokyo-night", "kissaten", "hearth", "cathedral", "sunset", "garden"] as const satisfies readonly StyleId[];
const START: Mix = { music: "gen:tokyo-night", volume: 0.6, ambience: { rain: 0.6, cafe: 0.25 } };

type Props = { title: string; text: string; on: string; off: string; music: string; sounds: string; none: string; styles: Record<StyleId, string>; ambience: Record<AmbienceId, string> };

/** The real sound engine of the timer, on the table. */
export function Mixer({ title, text, on, off, music, sounds, none, styles, ambience }: Props) {
  const [playing, setPlaying] = useState(false);
  const [mix, setMix] = useState<Mix>(START);
  useEffect(() => {
    player.want({ on: playing, mix, master: 0.8, muted: false, external: false });
  }, [playing, mix]);
  useEffect(() => () => player.want({ on: false, mix: START, master: 0.8, muted: false, external: false }), []);
  const change = (next: Mix) => {
    setMix(next);
    // touching the desk is a clear sign that you want to hear it
    if (!playing) toggle(next);
  };
  const toggle = (m = mix) => {
    const now = !playing;
    // inside the click, because browsers only allow sound from there
    player.want({ on: now, mix: m, master: 0.8, muted: false, external: false });
    player.wake();
    setPlaying(now);
  };

  return (
    <section id="sound" className={s.mixer} data-world="tokyo" data-phase="focus">
      <div className={s.words}>
        <h2>{title}</h2>
        <p>{text}</p>
        <Button primary className={s.play} onClick={() => toggle()}>
          <Icon name={playing ? "pause" : "play"} />
          {playing ? off : on}
        </Button>
      </div>
      <div className={s.desk} data-on={playing || undefined}>
        <fieldset className={s.faders}>
          <legend>{sounds}</legend>
          {FADERS.map((id) => {
            const v = mix.ambience[id] ?? 0;
            return (
              <div key={id} className={s.fader} style={{ "--v": v } as React.CSSProperties} data-live={v > 0 || undefined}>
                <span className={s.slot}>
                  <i className={s.level} />
                  <i className={s.cap} />
                  <input type="range" min={0} max={100} value={Math.round(v * 100)} aria-label={ambience[id]} onChange={(e) => change({ ...mix, ambience: { ...mix.ambience, [id]: Number(e.target.value) / 100 } })} />
                </span>
                <Icon name={id} size={32} />
                <span className={s.name}>{ambience[id]}</span>
              </div>
            );
          })}
        </fieldset>
        <fieldset className={s.music}>
          <legend>{music}</legend>
          {(["none", ...MUSIC] as const).map((id) => {
            const value = id === "none" ? "none" : (`gen:${id}` as const);
            return (
              <button key={id} type="button" className={`${kit.button} ${s.chip}`} aria-pressed={mix.music === value} data-on={mix.music === value} onClick={() => change({ ...mix, music: value })}>
                {id === "none" ? none : styles[id]}
              </button>
            );
          })}
        </fieldset>
      </div>
    </section>
  );
}
