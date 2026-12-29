"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { art, scenesOf } from "@/content/scenes";
import { WORLDS, type World } from "@/content/worlds";
import type { TimerSignal } from "@/engine/types";
import { type Locale, href } from "@/i18n";
import { clockText } from "@/timer/core";
import { signal as real, timer } from "@/timer/service";
import { Tomato } from "@/ui/Tomato";
import { Scene } from "./Scene";
import s from "./hero.module.css";

gsap.registerPlugin(useGSAP);

type Props = { locale: Locale; names: Record<World, string>; title: string; text: string; pick: string; script: string };

/** The three worlds are the headline. Pointing at one brings its scene to the screen. */
export function Hero({ locale, names, title, text, pick, script }: Props) {
  const root = useRef<HTMLElement>(null);
  const [world, setWorld] = useState<World>("tokyo");
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);

  // the session in the picture is running: your own session if you have one, otherwise a fresh 25 minutes
  const born = useRef(0);
  const signal = useCallback((): TimerSignal => {
    if (timer.get().run !== "idle") return real();
    born.current ||= Date.now();
    const gone = (Date.now() - born.current) % 1_500_000;
    return { phase: "focus", state: "running", progress: gone / 1_500_000, done: 0, clock: clockText(1_500_000 - gone) };
  }, []);

  // fetch the other two scenes once the page is quiet, so that the change is immediate
  useEffect(() => {
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia("(hover: none)").matches) return;
    const later = setTimeout(() => WORLDS.forEach((w) => (new Image().src = art(scenesOf(w)[0].id, "atlas.webp"))), 2500);
    return () => clearTimeout(later);
  }, []);
  useEffect(() => () => clearTimeout(wait.current), []);

  const show = (w: World, delay = 0) => {
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setWorld(w), delay);
  };

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(`.${s.name}`, { x: -40, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, clearProps: "all" });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={s.hero} data-show={world} data-lang={locale}>
      <div className={s.words}>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      <nav className={s.names} aria-label={pick}>
        {WORLDS.map((w) => (
          <Link key={w} href={href(locale, `/${w}`)} className={s.name} data-name={w} data-on={w === world || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && show(w, 90)} onFocus={() => show(w)}>
            {names[w]}
          </Link>
        ))}
        <span className={s.cursor} aria-hidden="true">
          <Tomato size={32} />
        </span>
      </nav>
      <div className={s.window}>
        <Scene id={scenesOf(world)[0].id} signal={signal} script={script} first />
      </div>
    </section>
  );
}
