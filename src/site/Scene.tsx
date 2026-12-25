"use client";
import { useRef } from "react";
import { art, stills } from "@/content/scenes";
import type { TimerSignal } from "@/engine/types";
import type { SceneId } from "@/scenes/registry";
import { useScene } from "@/world/Backdrop";
import { useCalm } from "@/world/hooks";
import { usePlaced } from "./Still";
import s from "./scene.module.css";

/** A live scene as part of a page: poster first, then the moving picture. */
export function Scene({ id, signal, script, first, pace }: { id: SceneId; signal: () => TimerSignal; script?: string; first?: boolean; pace?: number }) {
  const live = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const state = useScene(live, id, signal, useCalm(), { pace });
  usePlaced(poster, id);
  return (
    <div className={s.scene} data-state={state} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- pixel art must not be resampled */}
      <img ref={poster} className={s.poster} src={art(id, "poster.webp")} alt="" width={stills[id].size[0]} height={stills[id].size[1]} fetchPriority={first ? "high" : undefined} loading={first ? undefined : "lazy"} suppressHydrationWarning />
      {script && <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />}
      <div ref={live} className={s.live} />
    </div>
  );
}
