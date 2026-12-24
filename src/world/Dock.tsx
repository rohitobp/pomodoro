"use client";
import { useSyncExternalStore } from "react";
import { useStore } from "@/state/persisted";
import { following } from "@/timer/core";
import { actions, lengths, task, timer } from "@/timer/service";
import { fill } from "@/i18n";
import { Icon } from "@/ui/icons";
import { Button, IconButton } from "@/ui/kit";
import { useHere } from "./context";
import { Tracker, sessionNumber } from "./Trackers";
import s from "./dock.module.css";

/** Clock time at which the phase ends. Only known in the browser. */
function useUntil(endsAt: number | null, locale: string) {
  return useSyncExternalStore(
    () => () => {},
    () => (endsAt ? new Date(endsAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : ""),
    () => "",
  );
}

/** One low row at the foot of the scene, so that the scene stays the main thing. */
export function Dock() {
  const { world, locale, text } = useHere();
  const t = useStore(timer);
  const len = useStore(lengths);
  const doing = useStore(task);
  const next = following(t, len);
  const nextName = text.phases[next.phase].toLowerCase();
  const running = t.run === "running";
  const until = useUntil(running ? t.endsAt : null, locale);
  const mood = t.run === "paused" ? "paused" : t.phase !== "focus" ? "rest" : running ? "focus" : "idle";

  return (
    <section className={s.dock} aria-label={text.dock.label}>
      <div className={s.inner}>
        <div className={s.name}>
          {world === "tokyo" && (
            <span className={s.code} aria-hidden="true">
              <b>{t.phase === "focus" ? "F" : t.phase === "short" ? "B" : "L"}</b>
              {sessionNumber(t, len)}
            </span>
          )}
          <div className={s.words}>
            <h2>{text.phases[t.phase]}</h2>
            {world === "anime" && <p className={s.line}>{text.lines.anime[mood]}</p>}
            <input className={s.task} value={doing} maxLength={120} placeholder={text.dock.task} aria-label={text.dock.task} autoComplete="off" enterKeyHint="done" onChange={(e) => task.set(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          </div>
        </div>
        <div className={s.tracker}>
          <Tracker t={t} len={len} />
        </div>
        <p className={s.when}>
          <strong>{running && until ? fill(text.dock.until, { time: until }) : fill(text.dock.minutes, { n: Math.round(t.total / 60_000) })}</strong>
          <span>{fill(text.dock.next, { next: nextName, n: len[next.phase] })}</span>
        </p>
        <div className={s.controls}>
          <IconButton icon="reset" label={text.dock.reset} disabled={t.run === "idle"} onClick={actions.reset} />
          <Button primary className={s.go} onClick={actions.toggle}>
            <Icon name={running ? "pause" : "play"} />
            {running ? text.dock.pause : t.run === "paused" ? text.dock.resume : text.dock.start}
          </Button>
          <IconButton icon="skip" label={fill(text.dock.skip, { next: text.phases[t.phase === "focus" ? "short" : "focus"].toLowerCase() })} onClick={actions.skip} />
        </div>
      </div>
    </section>
  );
}
