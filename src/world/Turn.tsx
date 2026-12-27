"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { type RefObject, useRef } from "react";
import type { World } from "@/content/worlds";
import type { Phase } from "@/engine/types";
import { fill } from "@/i18n";
import { Tomato } from "@/ui/Tomato";
import { useHere } from "./context";
import * as led from "./led";
import s from "./turn.module.css";

gsap.registerPlugin(useGSAP);

/** One phase has given way to another. `waits`: the new one starts when the person says so. */
export type TurnEvent = { at: number; phase: Phase; minutes: number; waits: boolean };
type Words = { title: string; line: string };

/** Someone who comes back to the page later than this does not need the announcement any more. */
const STALE = 60_000;

/** Each world announces the change in its own way, for about four seconds and without covering the clock. */
export function Turn({ turn, calm, dock, onDone }: { turn: TurnEvent; calm: boolean; dock: RefObject<HTMLElement | null>; onDone: () => void }) {
  const { world, text } = useHere();
  const root = useRef<HTMLDivElement>(null);
  const t = text.turn;
  const time = turn.minutes === 1 ? t.one : fill(t.time, { n: turn.minutes });
  const say = t[world][turn.phase !== "focus" ? "rest" : turn.waits ? "wait" : "focus"];
  const words = { title: fill(say.title, { phase: text.phases[turn.phase] }), line: fill(say.line, { time }) };

  useGSAP(
    () => {
      const el = root.current!;
      place(el, dock.current);
      // the browser stops the animation in a hidden page, so it plays when the person comes back
      const tl = gsap.timeline({ onUpdate: () => void (tl.time() < 0.2 && Date.now() - turn.at > STALE && onDone()), onComplete: onDone });
      tl.set(el, { autoAlpha: 1 });
      if (calm) tl.set({}, {}, 4.5);
      else MOVES[world](tl, el, words, turn.phase);
    },
    { scope: root },
  );

  const Look = calm ? Plain : LOOKS[world];
  return (
    <div ref={root} className={s.turn} aria-hidden="true">
      <Look {...words} />
    </div>
  );
}

/** Puts it in the largest free part of the view: under the clock or, in the scenes where it hangs low, above it. */
function place(el: HTMLElement, dock: HTMLElement | null) {
  const view = el.parentElement!.getBoundingClientRect();
  const clock = el.parentElement!.querySelector("[data-clock]")?.getBoundingClientRect();
  const d = dock?.getBoundingClientRect();
  const mid = (r: DOMRect) => (r.top + r.bottom) / 2;
  // the controls can be anywhere; off to one side they are not in the way
  const inWay = !!d && d.left < view.left + view.width / 2 && d.right > view.left + view.width / 2;
  const below = !d || !clock || mid(d) > mid(clock);
  // some scenes write the name of the phase right under the time
  const under = { from: clock ? clock.bottom - view.top + clock.height * 0.4 : view.height * 0.4, to: (inWay && below ? d.top : view.bottom) - view.top };
  const over = { from: inWay && !below ? d.bottom - view.top : 64, to: clock ? clock.top - view.top : 0 };
  const h = el.offsetHeight;
  const room = under.to - under.from >= h + 24 || under.to - under.from >= over.to - over.from ? under : over;
  el.style.top = `${Math.round((room.from + room.to - h) / 2)}px`;
}

/** Without movement: the same words, still. */
const Plain = ({ title, line }: Words) => (
  <div className={s.plain}>
    <p>{title}</p>
    <span>{line}</span>
  </div>
);

/** The sign over a platform, made of lamps. */
const Sign = (_: Words) => (
  <div className={s.sign}>
    <canvas />
  </div>
);

/** A verse on a dark band, with embers going up. */
const Verse = ({ title, line }: Words) => (
  <div className={s.fantasy}>
    <div className={s.band} />
    {Array.from({ length: 16 }, (_, i) => (
      <i key={i} className={s.ember} />
    ))}
    <div className={s.verses}>
      <p className={s.verse}>
        <span className={s.echo}>{title}</span>
        {title}
      </p>
      <i className={s.rule} />
      <p className={s.oath}>{line}</p>
    </div>
  </div>
);

/** The little card that anime shows put before and after the adverts. */
const Card = ({ title, line }: Words) => (
  <div className={s.anime}>
    <i className={s.sweep} />
    <i className={s.sweep} />
    <i className={s.sweep} />
    <div className={s.card}>
      <span className={s.tomato}>
        <Tomato size={64} />
      </span>
      <div>
        <p className={s.shout}>
          {[...title].map((ch, i) => (
            <span key={i} className={s.letter}>
              {ch}
            </span>
          ))}
        </p>
        <p className={s.small}>{line}</p>
      </div>
    </div>
  </div>
);

const LOOKS: Record<World, (w: Words) => React.ReactNode> = { tokyo: Sign, "dark-fantasy": Verse, anime: Card };

type Move = (tl: gsap.core.Timeline, root: HTMLElement, words: Words, phase: Phase) => void;
const random = gsap.utils.random;

const LAMPS = { focus: ["集中", "#ff6a4d"], short: ["休憩", "#46e08f"], long: ["長い休憩", "#6db4ff"] } as const;
/** Two rows of coloured dots come in from the right. A line that is too long for the sign goes past without stopping. */
const sign: Move = (tl, root, { title, line }, phase) => {
  const el = root.querySelector<HTMLElement>(`.${s.sign}`)!;
  const canvas = root.querySelector("canvas")!;
  const c = canvas.getContext("2d")!;
  const wide = el.clientWidth;
  const dot = Math.max(3, Math.min(8, Math.round((wide / 320) * devicePixelRatio))) / devicePixelRatio;
  const cols = Math.ceil(wide / dot);
  const rows = led.ROW * 2 + 5;
  el.style.setProperty("--dot", `${dot}px`);
  canvas.width = cols;
  canvas.height = rows;
  canvas.style.width = `${cols * dot}px`;
  canvas.style.height = `${rows * dot}px`;

  const [kanji, color] = LAMPS[phase];
  const top = `${kanji} ${title}`;
  // bold when there is room for it
  const thick = led.width(top, 2) <= cols - 8 ? 2 : 1;
  const w = led.width(line);
  const middle = (width: number) => Math.round((cols - width) / 2);
  const at = { top: cols, line: cols };
  const paint = () => {
    c.fillStyle = "#1c1a18";
    c.fillRect(0, 0, cols, rows);
    led.write(c, top, Math.round(at.top), 2, color, thick);
    led.write(c, line, Math.round(at.line), led.ROW + 3, "#ffb733");
  };
  paint();
  tl.fromTo(el, { clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.28, ease: "power2.out" });
  tl.to(at, { top: middle(led.width(top, thick)), duration: 0.8, ease: "power2.out", onUpdate: paint }, 0.15);
  if (w <= cols - 8) tl.to(at, { line: middle(w), duration: 1.1, ease: "power2.out", onUpdate: paint }, 0.35).to({}, { duration: 2.3 });
  else tl.to(at, { line: -w, duration: (cols + w) / 72, ease: "none", onUpdate: paint }, 0.35);
  tl.to(el, { clipPath: "inset(50% 0% 50% 0%)", duration: 0.24, ease: "power2.in" });
};

const verse: Move = (tl) => {
  tl.from(`.${s.band}`, { autoAlpha: 0, scaleY: 0.5, duration: 0.6, ease: "power2.out" })
    .from(`.${s.verse}`, { autoAlpha: 0, duration: 0.9, ease: "power1.out" }, 0.25)
    .fromTo(`.${s.verse}`, { scale: 0.97 }, { scale: 1.05, duration: 4, ease: "power1.out" }, 0.25)
    .fromTo(`.${s.echo}`, { scale: 1, autoAlpha: 0.5 }, { scale: 1.3, autoAlpha: 0, duration: 1.6, ease: "power2.out" }, 0.7)
    .from(`.${s.rule}`, { scaleX: 0, duration: 1.2, ease: "power3.out" }, 0.5)
    .from(`.${s.oath}`, { autoAlpha: 0, duration: 0.8 }, 1)
    .fromTo(`.${s.ember}`, { x: () => `${random(-46, 46)}vw`, y: () => random(20, 70), autoAlpha: 0 }, { keyframes: { autoAlpha: [0, 1, 0.7, 0] }, y: () => random(-60, -130), duration: () => random(1.6, 2.8), stagger: 0.09, ease: "power1.out" }, 0.4)
    .to(`.${s.band}, .${s.verses}`, { autoAlpha: 0, duration: 0.7, ease: "power1.in" }, 4);
};

const card: Move = (tl) => {
  tl.fromTo(`.${s.sweep}`, { xPercent: -104 }, { xPercent: 0, duration: 0.55, ease: "power3.inOut", stagger: 0.08 })
    .from(`.${s.tomato}`, { x: "-60vw", rotation: -540, duration: 0.8, ease: "power2.out" }, 0.4)
    .from(`.${s.letter}`, { y: 46, scale: 0, rotation: () => random(-25, 25), duration: 0.5, ease: "back.out(2.6)", stagger: 0.035 }, 0.55)
    .from(`.${s.small}`, { autoAlpha: 0, y: 12, duration: 0.35 }, 1.15)
    .to(`.${s.tomato}`, { y: -20, rotation: 14, duration: 0.24, ease: "power2.out", yoyo: true, repeat: 3 }, 1.7)
    .to(`.${s.card}`, { x: "110vw", duration: 0.5, ease: "power3.in" }, 3.9)
    .to(`.${s.sweep}`, { xPercent: 104, duration: 0.5, ease: "power3.in", stagger: { each: 0.07, from: "end" } }, 4);
};

const MOVES: Record<World, Move> = { tokyo: sign, "dark-fantasy": verse, anime: card };
