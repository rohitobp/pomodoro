"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useRef, useState } from "react";
import type { TimerSignal } from "@/engine/types";
import { clockText } from "@/timer/core";
import { Scene } from "./Scene";
import s from "./day.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const END = 0.8;
/** Share of the session at which each line of text takes over. */
const CUES = [0, 0.38, 0.76, 1];
/** One whole session, moved by the scroll of the page. */
export function Day({ title, beats, hint }: { title: string; beats: readonly { at: string; text: string }[]; hint: string }) {
  const root = useRef<HTMLElement>(null);
  const p = useRef(0);
  const [beat, setBeat] = useState(0);
  const signal = useCallback((): TimerSignal => {
    const v = p.current;
    if (v < END) {
      const k = v / END;
      return { phase: "focus", state: "running", progress: k, done: 0, clock: clockText((1 - k) * 1_500_000) };
    }
    const k = (v - END) / (1 - END);
    return { phase: "short", state: "running", progress: k * 0.4, done: 1, clock: clockText((1 - k * 0.4) * 300_000) };
  }, []);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress }) => {
          p.current = progress;
          root.current?.style.setProperty("--p", progress.toFixed(4));
          setBeat(CUES.findLastIndex((x) => progress >= x * END));
        },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={s.day}>
      <div className={s.stick}>
        <Scene id="anime/sunset-rooftop" signal={signal} pace={3.5} />
        <div className={s.words}>
          <h2>{title}</h2>
          <ol className={s.beats}>
            {beats.map((b, i) => (
              <li key={b.at} data-on={i === beat || undefined}>
                {b.text}
              </li>
            ))}
          </ol>
        </div>
        <div className={s.rail} aria-hidden="true">
          <i />
          <b />
        </div>
        <p className={s.hint}>{hint}</p>
      </div>
    </section>
  );
}
