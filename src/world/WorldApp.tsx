"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { player } from "@/audio/player";
import { sceneById } from "@/content/scenes";
import type { World } from "@/content/worlds";
import { type AppText, type Locale, fill } from "@/i18n";
import { deck } from "@/music/deck";
import { useStore } from "@/state/persisted";
import { pickScene, prefs } from "@/state/prefs";
import { setSound, sound } from "@/state/sound";
import { clockText, remaining } from "@/timer/core";
import { actions, onFinish, runClock, signal, timer, where } from "@/timer/service";
import { Backdrop } from "./Backdrop";
import { Provide } from "./context";
import { Dock } from "./Dock";
import { useCalm, useFullscreen, useHotkeys, useIdle, useSound, useWakeLock } from "./hooks";
import { ScenesPanel, WorldsPanel } from "./ScenesPanel";
import { SettingsPanel } from "./SettingsPanel";
import { type Part, SoundPanel } from "./SoundPanel";
import { type PanelName, TopBar } from "./TopBar";
import { useStand } from "./stand";
import s from "./world.module.css";

export function WorldApp({ world, locale, text, script, about }: { world: World; locale: Locale; text: AppText; script: string; about: string }) {
  const p = useStore(prefs);
  const run = useStore(timer, (t) => t.run);
  const phase = useStore(timer, (t) => t.phase);
  const scene = p.scenes[world];
  const [panel, setPanel] = useState<PanelName | null>(null);
  const [part, setPart] = useState<Part>("focus");
  const [notice, setNotice] = useState<string | null>(null);
  const view = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const running = run === "running";
  const playing = useSyncExternalStore(deck.subscribe, () => deck.on?.service, () => undefined);
  const idle = useIdle(running && p.hide && !panel);
  const calm = useCalm();
  const full = useFullscreen();
  const here = useMemo(() => ({ world, locale, text }), [world, locale, text]);

  useEffect(() => runClock(), []);
  useEffect(() => where.set(scene), [scene]);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    // links such as /tokyo?scene=konbini open that scene
    const wanted = sceneById(`${world}/${query.get("scene")}`);
    if (wanted) pickScene(wanted.id);
    // back from giving permission at Spotify or Google
    const music = query.get("music");
    if (!music) return;
    if (music === "spotify" || music === "youtube") setSound({ source: music });
    else if (sound.get().source === "app") setSound({ source: "spotify" });
    setNotice(music);
    setPanel("sound");
    history.replaceState(null, "", location.pathname);
  }, [world]);

  useSound(scene, world, panel === "sound" ? part : null);
  useStand(view, foot, world, phase, idle, !!panel);
  useWakeLock(running && p.awake);
  useTitle(text, locale);
  const said = useFinish(text);

  const open = (name: PanelName) => {
    if (name === "sound") {
      setPart(timer.get().phase === "focus" ? "focus" : "rest");
      player.wake();
    }
    setNotice(null);
    setPanel((now) => (now === name ? null : name));
  };
  const close = () => setPanel(null);
  useHotkeys({ " ": actions.toggle, r: actions.reset, s: actions.skip, m: () => setSound({ muted: !sound.get().muted }), f: full.toggle, Escape: close }, p.keys);

  return (
    <Provide value={here}>
      <div ref={view} className={s.view} data-world={world} data-phase={phase} data-run={run} data-hidden={idle || undefined} data-open={panel ?? undefined} data-deck={playing}>
        <Backdrop world={world} id={scene} script={script} signal={signal} calm={calm} onClock={actions.toggle} clockLabel={running ? text.dock.pause : text.dock.start} note={text.fallback} />
        <div className={s.shadeTop} />
        <div className={s.shadeBottom} />
        <div className={s.top}>
          <TopBar open={panel} onOpen={open} />
        </div>
        <div ref={foot} className={s.bottom}>
          <Dock />
        </div>
        {panel && (
          <div className={s.side} key={panel}>
            {panel === "sound" && <SoundPanel scene={scene} part={part} notice={notice} onPart={setPart} onClose={close} />}
            {panel === "scenes" && <ScenesPanel current={scene} onClose={close} />}
            {panel === "settings" && <SettingsPanel onClose={close} />}
            {panel === "worlds" && <WorldsPanel onClose={close} />}
          </div>
        )}
        <a href="#about" className={s.about}>
          {about}
        </a>
        <TimeLeft text={text} />
        <p role="status" className="sr-only">
          {said}
        </p>
      </div>
    </Provide>
  );
}

/** The time for screen readers. It can be read at any moment but does not speak by itself every second. */
function TimeLeft({ text }: { text: AppText }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const put = () => {
      const ms = remaining(timer.get(), Date.now());
      const sec = Math.ceil(ms / 1000);
      if (ref.current) ref.current.textContent = fill(text.dock.left, { m: Math.floor(sec / 60), s: sec % 60 });
    };
    put();
    const every = setInterval(put, 1000);
    return () => clearInterval(every);
  }, [text]);
  return <p ref={ref} role="timer" className="sr-only" />;
}

/** Shows the time left in the browser tab while a session is under way. */
function useTitle(text: AppText, locale: Locale) {
  useEffect(() => {
    const own = document.title;
    let mine = "";
    const put = () => {
      const t = timer.get();
      const next = t.run === "idle" ? own : `${clockText(remaining(t, Date.now()))} ${text.phases[t.phase]}`;
      if (next === mine) return;
      mine = next;
      document.title = next;
    };
    put();
    const every = setInterval(put, 500);
    const off = timer.subscribe(put);
    return () => {
      clearInterval(every);
      off();
      if (document.title === mine) document.title = own;
    };
  }, [text, locale]);
}

/** Says what happened when a phase ends: to screen readers, and as a notification if you are elsewhere. */
function useFinish(text: AppText) {
  const [said, setSaid] = useState("");
  useEffect(
    () =>
      onFinish(({ finished, next }) => {
        setSaid(fill(text.finish.said, { done: text.phases[finished.phase], next: text.phases[next.phase] }));
        if (!prefs.get().notify || !("Notification" in window) || Notification.permission !== "granted" || document.hasFocus()) return;
        const title = finished.phase === "focus" ? text.finish.focus : text.finish.rest;
        try {
          const n = new Notification(title, { icon: "/icon-192.png", tag: "pomodoro" });
          n.onclick = () => {
            window.focus();
            n.close();
          };
        } catch {
          // Android only allows this from a service worker
          void navigator.serviceWorker?.ready.then((r) => r.showNotification(title, { icon: "/icon-192.png", tag: "pomodoro" }));
        }
      }),
    [text],
  );
  return said;
}
