"use client";
import { type CSSProperties, useRef } from "react";
import { type TimerState, type TimerSettings } from "@/timer/core";
import { Icon, trace } from "@/ui/icons";
import { fill } from "@/i18n";
import { useHere } from "./context";
import { useProgress } from "./hooks";
import s from "./trackers.module.css";

type Props = { t: TimerState; len: TimerSettings };

/** Which focus session of the cycle this is, starting at 1. */
export const sessionNumber = (t: TimerState, len: TimerSettings) => Math.min(len.rounds, t.phase === "focus" ? t.round + 1 : Math.max(1, t.round));

/** The cycle, told in the language of each world. */
export function Tracker(p: Props) {
  const { world, text } = useHere();
  const Kind = { tokyo: Line, "dark-fantasy": Candles, anime: Paws }[world];
  return (
    <div role="img" aria-label={fill(text.dock.session, { n: sessionNumber(p.t, p.len), total: p.len.rounds })}>
      <Kind {...p} />
    </div>
  );
}

const TRAIN = "...#######...|..#########..|.###########.|.#ooooooooo#.|.#ooooooooo#.|.###########.|.###########.|.#ww#####ww#.|.###########.|..#########..|...##...##...";

/** Tokyo: a metro line. The train moves to the next station as the session goes on. */
function Line({ t, len }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useProgress(ref);
  const n = len.rounds * 2;
  const at = t.phase === "focus" ? t.round * 2 : t.phase === "short" ? Math.max(1, t.round * 2 - 1) : n - 1;
  return (
    <div ref={ref} className={s.line} style={{ "--n": n, "--at": Math.min(at, n - 1) } as CSSProperties} data-dense={n > 12 || undefined}>
      <span className={s.rail} />
      <span className={s.ridden} />
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={s.stop} style={{ "--i": i } as CSSProperties} data-kind={i === n - 1 ? "long" : i % 2 ? "short" : "focus"} data-state={i < at ? "done" : i === at ? "now" : "next"} />
      ))}
      <svg className={s.train} width="26" height="22" viewBox="0 0 13 11" shapeRendering="crispEdges" aria-hidden="true">
        <path d={trace(TRAIN).d} fill="var(--phase)" />
        <path d={trace(TRAIN, "o").d} fill="#dff3ff" />
        <path d={trace(TRAIN, "w").d} fill="#fff4c2" />
      </svg>
    </div>
  );
}

const FLAMES = ["...#...|...#...|..##...|..###..|.#oo##.|.#ooo#.|..#o#..", ".......|....#..|...##..|..###..|.##oo#.|.#ooo#.|..#o#..", "..#....|..#....|..##...|..###..|.##oo#.|.#ooo#.|..#o#.."];

/** Dark Fantasy: one candle per session. It burns down while you focus. */
function Candles({ t, len }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useProgress(ref);
  const done = t.round;
  return (
    <div ref={ref} className={s.candles} data-dense={len.rounds > 8 || undefined}>
      {Array.from({ length: len.rounds }, (_, i) => (
        <span key={i} className={s.candle} data-state={i < done ? "done" : i === done && t.phase === "focus" ? (t.run === "idle" ? "ready" : "now") : "next"}>
          <span className={s.flame} aria-hidden="true">
            {FLAMES.map((f, k) => (
              <svg key={k} width="14" height="14" viewBox="0 0 7 7" shapeRendering="crispEdges">
                <path d={trace(f).d} fill="#e8842c" />
                <path d={trace(f, "o").d} fill="#ffe08a" />
              </svg>
            ))}
          </span>
          <span className={s.wax} />
        </span>
      ))}
    </div>
  );
}

/** Anime: the cat leaves a paw print for each session. */
function Paws({ t, len }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useProgress(ref);
  return (
    <div ref={ref} className={s.paws} data-dense={len.rounds > 8 || undefined}>
      {Array.from({ length: len.rounds }, (_, i) => {
        const state = i < t.round ? "done" : i === t.round && t.phase === "focus" ? "now" : "next";
        return (
          <span key={i} className={s.paw} data-state={state}>
            <Icon name="paw" size={24} />
            {state !== "next" && <Icon name="paw" size={24} className={s.ink} />}
          </span>
        );
      })}
    </div>
  );
}
