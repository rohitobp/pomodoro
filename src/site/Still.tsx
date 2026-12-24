"use client";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { type SceneFile, art, stills } from "@/content/scenes";
import { frame } from "@/engine/frame";
import { frameArch, placeStill } from "@/engine/place";
import type { SceneId } from "@/scenes/registry";
import s from "./scene.module.css";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Frames a picture of a scene the way the live engine would: whole-number zoom, clock in view. */
export function usePlaced(ref: RefObject<HTMLImageElement | null>, id: SceneId, arch = false) {
  useIsoLayout(() => {
    const img = ref.current;
    const box = img?.parentElement;
    if (!img || !box) return;
    const place = () => {
      const { clientWidth: width, clientHeight: height } = box;
      if (width && height) placeStill(img, stills[id], { width, height }, devicePixelRatio, arch ? frameArch : frame);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [ref, id, arch]);
}

/** A picture of a scene. The parent decides the shape and has to be positioned. */
export function Still({ id, file = "poster.webp", arch }: { id: SceneId; file?: SceneFile; arch?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  usePlaced(ref, id, arch);
  // eslint-disable-next-line @next/next/no-img-element -- pixel art must not be resampled
  return <img ref={ref} className={s.poster} src={art(id, file)} alt="" width={stills[id].size[0]} height={stills[id].size[1]} loading="lazy" />;
}
