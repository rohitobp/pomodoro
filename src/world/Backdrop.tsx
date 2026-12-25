"use client";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { art, stills } from "@/content/scenes";
import type { World } from "@/content/worlds";
import { frame } from "@/engine/frame";
import { clockBox, placeStill } from "@/engine/place";
import { Screen } from "@/engine/screen";
import type { News } from "@/engine/show";
import type { TimerSignal } from "@/engine/types";
import type { SceneId } from "@/scenes/registry";
import s from "./world.module.css";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Plays a scene inside `host` and says how it is going. The code that draws is only downloaded when this is on the page. */
export function useScene(host: RefObject<HTMLElement | null>, id: SceneId, signal: () => TimerSignal, calm: boolean, { pace = 1, ui = false } = {}) {
  const screen = useRef<Screen | null>(null);
  const [state, setState] = useState<"loading" | News>("loading");
  const latest = useRef(signal);
  useEffect(() => {
    latest.current = signal;
  });
  useEffect(() => {
    if (!host.current) return;
    const made = (screen.current = new Screen(host.current, { pace, ui, signal: () => latest.current(), tell: setState }));
    return () => {
      made.end();
      // Next keeps the page you leave for a while; its poster is there again if you come back
      setState("loading");
    };
  }, [host, pace, ui]);
  useEffect(() => screen.current?.order("calm", calm), [calm, pace, ui]);
  useEffect(() => screen.current?.order("scene", id, new URL(art(id, "atlas.webp"), location.href).href), [id, pace, ui]);
  return state;
}

/** Poster, live canvas and the invisible button over the in-scene clock. */
export function Backdrop({ world, id, signal, calm, clockLabel, onClock, note }: { world: World; id: SceneId; signal: () => TimerSignal; calm: boolean; clockLabel: string; onClock: () => void; note: string }) {
  const live = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const state = useScene(live, id, signal, calm, { ui: true });

  useIsoLayout(() => {
    const img = poster.current;
    const box = img?.parentElement;
    if (!img || !box) return;
    const place = () => {
      const r = box.getBoundingClientRect();
      placeStill(img, stills[id], r, devicePixelRatio, (f, w, h) => frame(f, w, h, devicePixelRatio));
      const c = clockBox(stills[id], r.width, r.height, devicePixelRatio);
      if (button.current) button.current.style.cssText = `left:${c.left}px;top:${c.top}px;width:${c.width}px;height:${c.height}px;--h:${c.height}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [id]);

  return (
    <div className={s.backdrop} data-state={state}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pixel art must not be resampled, and a script places it before React runs */}
      <img ref={poster} className={s.poster} src={art(id, "poster.webp")} alt="" width={stills[id].size[0]} height={stills[id].size[1]} fetchPriority="high" decoding="async" suppressHydrationWarning />
      <div ref={live} className={s.live} aria-hidden="true" />
      <button ref={button} type="button" className={s.clock} data-clock="" aria-label={clockLabel} onClick={onClock} data-world={world}>
        {state === "failed" && <StillClock signal={signal} />}
      </button>
      {state === "failed" && <p className={s.note}>{note}</p>}
    </div>
  );
}

/** Without WebGL the time is written over the still picture. */
function StillClock({ signal }: { signal: () => TimerSignal }) {
  const [text, setText] = useState(() => signal().text);
  useEffect(() => {
    const every = setInterval(() => setText(signal().text), 500);
    return () => clearInterval(every);
  }, [signal]);
  return <span className={s.stillClock}>{text}</span>;
}
