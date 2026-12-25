"use client";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { art, stills } from "@/content/scenes";
import type { World } from "@/content/worlds";
import { clockBox, placeStill } from "@/engine/place";
import type { Stage } from "@/engine/stage";
import type { TimerSignal } from "@/engine/types";
import type { SceneId } from "@/scenes/registry";
import s from "./world.module.css";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Runs the live scene inside a canvas. The engine is only downloaded when this is on the page. */
export function useStage(canvas: RefObject<HTMLCanvasElement | null>, id: SceneId, signal: () => TimerSignal, calm: boolean, pace = 1) {
  const stage = useRef<Stage | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [life, setLife] = useState(0);
  const live = useRef({ signal, calm });
  useEffect(() => {
    live.current = { signal, calm };
    if (stage.current) stage.current.calm = calm;
  });

  // one stage per canvas
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let made: Stage | null = null;
    const size = { w: 0, h: 0 };
    const fit = () => made?.resize(size.w, size.h);
    const ro = new ResizeObserver(([e]) => {
      const exact = e.devicePixelContentBoxSize?.[0];
      size.w = exact?.inlineSize ?? Math.round(e.contentRect.width * devicePixelRatio);
      size.h = exact?.blockSize ?? Math.round(e.contentRect.height * devicePixelRatio);
      fit();
    });
    try {
      ro.observe(el, { box: "device-pixel-content-box" });
    } catch {
      ro.observe(el);
    }
    // nothing is drawn while the scene is scrolled out of sight
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? made?.start() : made?.stop()));
    const move = (e: PointerEvent) => {
      if (made && e.pointerType === "mouse") made.pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
    };
    const restored = () => setLife((n) => n + 1);
    void import("@/engine/stage").then(({ Stage }) => {
      if (gone) return;
      try {
        made = new Stage(el, () => live.current.signal(), { pace, onLost: () => setState("failed") });
      } catch {
        setState("failed");
        return;
      }
      made.calm = live.current.calm;
      stage.current = made;
      fit();
      io.observe(el);
      setLife((n) => n + 1);
    });
    addEventListener("pointermove", move, { passive: true });
    el.addEventListener("webglcontextrestored", restored);
    return () => {
      gone = true;
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", move);
      el.removeEventListener("webglcontextrestored", restored);
      made?.dispose();
      stage.current = null;
    };
  }, [canvas, pace]);

  // load the chosen scene and dissolve into it
  useEffect(() => {
    if (!stage.current) return;
    let old = false;
    void (async () => {
      const image = new Image();
      image.src = art(id, "atlas.webp");
      try {
        const { loaders } = await import("@/scenes/registry");
        const [mod] = await Promise.all([loaders[id](), image.decode()]);
        if (old || !stage.current) return;
        await stage.current.change(mod.default, image);
        if (!old) setState("ready");
      } catch {
        if (!old) setState("failed");
      }
    })();
    return () => {
      old = true;
    };
  }, [id, life]);

  return { stage, state };
}

/** Poster, live canvas and the invisible button over the in-scene clock. */
export function Backdrop({ world, id, script, signal, calm, clockLabel, onClock, note }: { world: World; id: SceneId; script: string; signal: () => TimerSignal; calm: boolean; clockLabel: string; onClock: () => void; note: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { state } = useStage(canvas, id, signal, calm);

  useIsoLayout(() => {
    const img = poster.current;
    const box = img?.parentElement;
    if (!img || !box) return;
    const place = () => {
      const r = box.getBoundingClientRect();
      placeStill(img, stills[id], r, devicePixelRatio);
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
      <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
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
