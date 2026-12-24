"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type World, isWorld } from "@/content/worlds";
import { type Locale, fill, href } from "@/i18n";
import { useStore } from "@/state/persisted";
import { clockText, remaining } from "@/timer/core";
import { runClock, timer, where } from "@/timer/service";
import s from "./chrome.module.css";

/** If a session is under way, a link back to it with the time that is left. */
export function Running({ locale, text, worlds }: { locale: Locale; text: { back: string; paused: string }; worlds: Record<World, string> }) {
  const run = useStore(timer, (t) => t.run);
  const place = useStore(where).split("/")[0];
  const [time, setTime] = useState("");
  useEffect(() => runClock(), []);
  useEffect(() => {
    if (run === "idle") return;
    const put = () => setTime(clockText(remaining(timer.get(), Date.now())));
    put();
    const every = setInterval(put, 500);
    return () => clearInterval(every);
  }, [run]);
  if (run === "idle" || !isWorld(place) || !time) return null;
  return (
    <Link href={href(locale, `/${place}`)} className={s.running}>
      {fill(run === "paused" ? text.paused : text.back, { time, world: worlds[place] })}
    </Link>
  );
}
