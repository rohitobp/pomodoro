"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/state/persisted";
import { type Prefs, prefs } from "@/state/prefs";
import { clockText, remaining } from "@/timer/core";
import { timer } from "@/timer/service";
import { type AppText, fill } from "@/i18n";

/** The time left, as this person wants to see it. Empty when they would rather not. */
export function timeLeft(how: Prefs["clock"], text: AppText, now = Date.now()) {
  if (how === "off") return "";
  const ms = remaining(timer.get(), now);
  return how === "full" ? clockText(ms) : fill(text.dock.minutes, { n: Math.ceil(ms / 60_000) });
}

/** A small clock. It writes straight into the page, so that nothing else has to be drawn again every second. */
export function Clock({ text, className }: { text: AppText; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const how = useStore(prefs, (p) => p.clock);
  useEffect(() => {
    const put = () => {
      const next = timeLeft(how, text);
      if (ref.current && ref.current.textContent !== next) ref.current.textContent = next;
    };
    put();
    const every = setInterval(put, 250);
    const off = timer.subscribe(put);
    return () => {
      clearInterval(every);
      off();
    };
  }, [how, text]);
  // the time is only known in the browser; screen readers have their own text
  return how === "off" ? null : <strong ref={ref} className={className} aria-hidden="true" data-time="" suppressHydrationWarning />;
}
