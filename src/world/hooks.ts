"use client";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { player } from "@/audio/player";
import { deck } from "@/music/deck";
import { tidy } from "@/music/links";
import type { Mix } from "@/content/scenes";
import type { World } from "@/content/worlds";
import type { SceneId } from "@/scenes/registry";
import { useStore } from "@/state/persisted";
import { prefs } from "@/state/prefs";
import { mixesOf, sound } from "@/state/sound";
import { progress } from "@/timer/core";
import { actions, onFinish, timer } from "@/timer/service";

const REDUCE = "(prefers-reduced-motion: reduce)";
export function useMedia(query: string, server = false) {
  return useSyncExternalStore(
    (fn) => {
      const m = matchMedia(query);
      m.addEventListener("change", fn);
      return () => m.removeEventListener("change", fn);
    },
    () => matchMedia(query).matches,
    () => server,
  );
}

/** Whether the scenery should stand still, from the setting of the site or of the device. */
export function useCalm() {
  const motion = useStore(prefs, (p) => p.motion);
  const reduce = useMedia(REDUCE);
  return motion === "off" || (motion === "auto" && reduce);
}

/** Keeps a CSS variable --p between 0 and 1 in step with the session, without re-rendering. */
export function useProgress(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const put = () => ref.current?.style.setProperty("--p", progress(timer.get(), Date.now()).toFixed(4));
    put();
    const every = setInterval(put, 1000);
    const off = timer.subscribe(put);
    return () => {
      clearInterval(every);
      off();
    };
  }, [ref]);
}

/** True after a while without touching anything. */
export function useIdle(on: boolean, ms = 4000) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!on) return;
    let timeout: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(timeout);
      timeout = setTimeout(() => setIdle(true), ms);
    };
    wake();
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "focusin"] as const;
    for (const e of events) addEventListener(e, wake, { passive: true });
    return () => {
      clearTimeout(timeout);
      for (const e of events) removeEventListener(e, wake);
      setIdle(false);
    };
  }, [on, ms]);
  return on && idle;
}

export type Keys = Partial<Record<" " | "r" | "s" | "m" | "f" | "Escape", () => void>>;
export function useHotkeys(keys: Keys, letters: boolean) {
  const live = useRef(keys);
  useEffect(() => {
    live.current = keys;
  });
  useEffect(() => {
    let pointed = false;
    const point = () => {
      pointed = true;
    };
    const down = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key.startsWith("Arrow")) pointed = false;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const key = (e.key.length === 1 ? e.key.toLowerCase() : e.key) as keyof Keys;
      const fn = live.current[key];
      if (!fn) return;
      if (key !== "Escape") {
        if (!letters) return;
        const el = e.target instanceof Element ? e.target : null;
        // typing, or a control that already uses the key
        if (el?.closest('input:not([type="range"]):not([type="radio"]):not([type="checkbox"]), textarea, select, [contenteditable="true"]')) return;
        if (key === " ") {
          if (scrollY > innerHeight * 0.6) return;
          const control = el?.closest<HTMLElement>("button, a, summary, input");
          // the space bar presses the button that has the focus, but after a click with the mouse it is meant for the timer
          if (control && (!pointed || control.matches("input"))) return;
          control?.blur();
        }
        e.preventDefault();
      }
      fn();
    };
    addEventListener("keydown", down);
    addEventListener("pointerdown", point, true);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("pointerdown", point, true);
    };
  }, [letters]);
}

/** Keeps the screen on while a session runs. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== "visible" || over) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (over) void lock.release();
      } catch {
        // refused, for example on low battery
      }
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [on]);
}

let leaving: ReturnType<typeof setTimeout> | undefined;
/** Tells the player what this page wants to hear. `audition` is the part of the cycle being edited in the sound panel. */
export function useSound(scene: SceneId, world: World, audition: "focus" | "rest" | null) {
  const s = useStore(sound);
  const run = useStore(timer, (t) => t.run);
  const phase = useStore(timer, (t) => t.phase);
  const part = audition ?? (phase === "focus" ? "focus" : "rest");
  const mix: Mix = mixesOf(s, scene)[part];
  // Spotify does not allow its music to be mixed with other sounds, so ours rest while its player is there
  const alone = s.source === "spotify" && !!tidy("spotify", s.links.spotify);
  const on = !alone && (run === "running" || s.always || audition !== null);
  useEffect(() => {
    clearTimeout(leaving);
    player.want({ on, mix, master: s.master, muted: s.muted, external: s.source !== "app" });
  }, [on, mix, s.master, s.muted, s.source]);

  useEffect(() => {
    // the first click or key press on the page is what allows a browser to play sound
    const wake = () => player.wake();
    addEventListener("pointerdown", wake);
    addEventListener("keydown", wake);
    const off = onFinish(async ({ finished }) => {
      const p = sound.get();
      if (!p.bell || p.muted) return;
      const brief = deck.on?.service === "spotify";
      await deck.makeRoom();
      player.ring(world, finished.phase === "focus" ? "break" : "focus", brief);
      setTimeout(() => deck.giveBack(), brief ? 5200 : 3600);
    });
    return () => {
      removeEventListener("pointerdown", wake);
      removeEventListener("keydown", wake);
      off();
      // moving to another world replaces the mix at once; anywhere else it fades out
      leaving = setTimeout(() => {
        const p = sound.get();
        player.want({ on: false, mix: { music: "none", volume: 0, ambience: {} }, master: p.master, muted: p.muted, external: false });
      }, 700);
    };
  }, [world]);
}

export const useBlocked = () => useSyncExternalStore(player.subscribe, () => player.blocked, () => false);
export const useNowPlaying = () => useSyncExternalStore(player.subscribe, () => player.track, () => null);

export function useFullscreen() {
  const on = useSyncExternalStore(
    (fn) => {
      document.addEventListener("fullscreenchange", fn);
      return () => document.removeEventListener("fullscreenchange", fn);
    },
    () => !!document.fullscreenElement,
    () => false,
  );
  const possible = useSyncExternalStore(() => () => {}, () => document.fullscreenEnabled, () => true);
  const toggle = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" })).catch(() => {});
  return { on, possible, toggle };
}

export { actions };
