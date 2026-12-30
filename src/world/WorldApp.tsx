"use client";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { player } from "@/audio/player";
import { FREE, canUse } from "@/content/access";
import { sceneById, scenesOf } from "@/content/scenes";
import type { World } from "@/content/worlds";
import { type AppText, type Locale, fill } from "@/i18n";
import { askMe, signed, useAccess } from "@/state/me";
import { useStore } from "@/state/persisted";
import { pickScene, prefs } from "@/state/prefs";
import { setSound, sound } from "@/state/sound";
import { remaining } from "@/timer/core";
import type { SceneId } from "@/scenes/registry";
import { actions, onFinish, runClock, signal, timer, where } from "@/timer/service";
import { useVisits } from "@/level/visit";
import { AccountPanel, type Return, type Tab } from "./Account";
import { Backdrop } from "./Backdrop";
import { Clock, timeLeft } from "./Clock";
import { Provide } from "./context";
import { Dock } from "./Dock";
import { useCalm, useFullscreen, useHotkeys, useIdle, useSound, useWakeLock } from "./hooks";
import { LevelPanel } from "./LevelPanel";
import { Movable } from "./Movable";
import { ProfilePanel } from "./ProfilePanel";
import { ScenesPanel, WorldsPanel } from "./ScenesPanel";
import { SettingsPanel } from "./SettingsPanel";
import { type Part, SoundPanel } from "./SoundPanel";
import { StatsPanel } from "./StatsPanel";
import { type PanelName, TopBar } from "./TopBar";
import { Tour, toured } from "./Tour";
import type { TurnEvent } from "./Turn";
import s from "./world.module.css";

const Turn = dynamic(() => import("./Turn").then((m) => m.Turn));

export function WorldApp({ world, locale, text, script }: { world: World; locale: Locale; text: AppText; script: string }) {
  const p = useStore(prefs);
  const run = useStore(timer, (t) => t.run);
  const phase = useStore(timer, (t) => t.phase);
  const access = useAccess();
  const open = (id: SceneId) => canUse(sceneById(id)!, access);
  const scene = open(p.scenes[world]) ? p.scenes[world] : (scenesOf(world).find((x) => open(x.id)) ?? scenesOf(world)[0]).id;
  const [panel, setPanel] = useState<PanelName | null>(null);
  const [part, setPart] = useState<Part>("focus");
  /** The settings were opened from the handle of the controls. */
  const [moving, setMoving] = useState(false);
  const [back, setBack] = useState<Return | null>(null);
  const [tab, setTab] = useState<Tab>("join");
  /** A scene that someone without an account asked for. It opens when they come in. */
  const [want, setWant] = useState<SceneId | null>(null);
  const [turn, setTurn] = useState<TurnEvent | null>(null);
  /** The step of the tour on screen. */
  const [tour, setTour] = useState<number | null>(null);
  const view = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const running = run === "running";
  const idle = useIdle(running && p.hide && !panel && tour === null);
  const calm = useCalm();
  const full = useFullscreen();
  const here = useMemo(() => ({ world, locale, text }), [world, locale, text]);

  // Next keeps the page in the document, hidden, after leaving it: the mark goes, so that the next page can scroll
  useLayoutEffect(() => {
    const el = view.current!;
    el.dataset.onscreen = "";
    return () => void delete el.dataset.onscreen;
  }, []);
  useEffect(() => runClock(), []);
  useEffect(() => where.set(scene), [scene]);
  useEffect(() => onFinish(({ next }) => setTurn({ at: Date.now(), phase: next.phase, minutes: Math.round(next.total / 60_000), waits: next.run !== "running" })), []);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    // links such as /tokyo?scene=konbini open that scene
    const wanted = sceneById(`${world}/${query.get("scene")}`);
    if (wanted) pickScene(wanted.id);
    if (wanted?.tier === "account")
      void askMe().then((m) => {
        if (!m?.accounts || canUse(wanted, m.user ? m.access : FREE)) return;
        setWant(wanted.id);
        setTab("join");
        setPanel("account");
      });
    // back from signing in elsewhere, or from the link in an email
    const kind = query.get("account");
    if (kind) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows the whole address
      setBack({ kind, token: query.get("token"), error: query.get("error") });
      setPanel(kind === "in" || kind === "profile" ? "profile" : "account");
      history.replaceState(null, "", location.pathname);
    }
    if (kind === "in") void import("@/state/sync").then((m) => m.arrive()).then(() => wanted && pickScene(wanted.id));
    else if (signed.get()) void import("@/state/sync").then((m) => m.begin());
  }, [world]);

  // a scene that is not open any more gives way to the one on screen, so that it is not the first picture next time
  const lost = access !== null && !open(p.scenes[world]);
  useEffect(() => {
    if (lost) pickScene(scene);
  }, [lost, scene]);

  useEffect(() => {
    if (toured.get()) return;
    // once, when the scene has had time to appear, and never in the middle of something
    const wait = setTimeout(() => {
      if (timer.get().run !== "idle" || location.search.includes("account=") || document.querySelector('[role="dialog"]')) return;
      toured.set(true);
      setTour(0);
    }, 1200);
    return () => clearTimeout(wait);
  }, []);

  useSound(scene, world, panel === "sound" ? part : null);
  useWakeLock(running && p.awake);
  useTitle(text, locale);
  useVisits();
  const said = useFinish(text);

  const show = (name: PanelName) => {
    if (name === "sound") {
      setPart(timer.get().phase === "focus" ? "focus" : "rest");
      player.wake();
    }
    setBack(null);
    setMoving(false);
    setWant(null);
    // the profile button closes whatever was opened from it
    setPanel((now) => (now === name || (name === "profile" && (now === "level" || now === "account")) ? null : name));
  };
  const go = (name: PanelName) => {
    setBack(null);
    setMoving(false);
    setPanel(name);
  };
  const toAccount = (to: Tab, id: SceneId | null = null) => {
    setTab(to);
    setWant(id);
    go("account");
  };
  const inside = () => {
    if (want) pickScene(want);
    setWant(null);
    go("profile");
  };
  const arrange = () => {
    setBack(null);
    setMoving(true);
    setPanel("settings");
  };
  const close = () => {
    if (!panel) setTour(null);
    setPanel(null);
  };
  useHotkeys({ " ": actions.toggle, r: actions.reset, s: actions.skip, m: () => setSound({ muted: !sound.get().muted }), f: full.toggle, Escape: close }, p.keys);

  return (
    <Provide value={here}>
      <div ref={view} className={s.view} data-world={world} data-phase={phase} data-run={run} data-onscreen="" data-hidden={idle || undefined} data-open={panel ?? undefined}>
        <Backdrop id={scene} signal={signal} calm={calm} note={text.fallback} />
        <div className={s.shadeTop} />
        <div className={s.shadeBottom} />
        {turn && <Turn key={turn.at} turn={turn} calm={calm} dock={foot} onDone={() => setTurn(null)} />}
        <div className={s.top}>
          <TopBar open={panel} quiet={tour !== null} onOpen={show} />
        </div>
        <Movable box={foot} onSettings={arrange}>
          <Dock />
        </Movable>
        {panel && (
          <div className={s.side} key={panel}>
            {panel === "sound" && <SoundPanel scene={scene} part={part} onPart={setPart} onClose={close} />}
            {panel === "scenes" && <ScenesPanel current={scene} access={access} onJoin={(id) => toAccount("join", id)} onClose={close} />}
            {panel === "stats" && <StatsPanel onClose={close} />}
            {panel === "level" && <LevelPanel onBack={() => go("profile")} onClose={close} />}
            {panel === "profile" && <ProfilePanel onGo={go} onAccount={toAccount} onClose={close} />}
            {panel === "account" && <AccountPanel tab={tab} back={back} scene={want && want.split("/")[1]} onIn={inside} onBack={() => go("profile")} onClose={close} />}
            {panel === "settings" && <SettingsPanel moving={moving} onTour={() => { setPanel(null); setTour(0); }} onClose={close} />}
            {panel === "worlds" && <WorldsPanel onScenes={() => go("scenes")} onClose={close} />}
          </div>
        )}
        {/* it steps aside while a panel is open and goes on afterwards */}
        {tour !== null && !panel && <Tour step={tour} onStep={setTour} onEnd={() => setTour(null)} />}
        {/* what is left of the clock when the controls are hidden */}
        <Clock text={text} className={s.mini} />
        <TimeLeft text={text} />
        <p role="status" className="sr-only">
          {said}
        </p>
        {/* last, so that the controls are already there the first time the browser paints */}
        <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />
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

/** Shows the time left in the browser tab while a session is under way, in the way chosen for the clock. */
function useTitle(text: AppText, locale: Locale) {
  useEffect(() => {
    const own = document.title;
    let mine = "";
    const put = () => {
      const t = timer.get();
      const next = t.run === "idle" ? own : `${timeLeft(prefs.get().clock, text)} ${text.phases[t.phase]}`.trim();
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
