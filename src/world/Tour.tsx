"use client";
import { useEffect, useRef } from "react";
import { fill } from "@/i18n";
import { useWho } from "@/state/me";
import { persisted, useStore } from "@/state/persisted";
import { lengths } from "@/timer/service";
import { Button } from "@/ui/kit";
import { useHere } from "./context";
import s from "./tour.module.css";

/** Whether the tour has been offered in this browser. It only comes by itself once. */
export const toured = persisted<boolean>("toured", false, (raw) => raw === true);

/** What each step points at. The words are in the same order in the dictionary. */
const STEPS = [
  { id: "dock", at: "[data-dock], [data-tab]" },
  { id: "scenes", at: '[data-panel="scenes"]', or: '[data-panel="worlds"]' },
  { id: "sound", at: '[data-panel="sound"], [data-mute]' },
  { id: "stats", at: '[data-panel="stats"]' },
  { id: "settings", at: '[data-panel="settings"]' },
  { id: "profile", at: '[data-panel="profile"]' },
] as const satisfies readonly { id: string; at: string; or?: string }[];

type Box = { left: number; top: number; right: number; bottom: number };
const GAP = 16;
const EDGE = 12;

/** Next to what it explains, on the first side where it fits whole. */
function beside(at: Box, w: number, h: number, W: number, H: number) {
  const x = Math.min(W - EDGE - w, Math.max(EDGE, (at.left + at.right - w) / 2));
  const y = Math.min(H - EDGE - h, Math.max(EDGE, (at.top + at.bottom - h) / 2));
  const sides = [
    [x, at.bottom + GAP],
    [x, at.top - GAP - h],
    [at.left - GAP - w, y],
    [at.right + GAP, y],
  ];
  return sides.find(([l, t]) => l >= EDGE && t >= EDGE && l + w <= W - EDGE && t + h <= H - EDGE) ?? [x, H - EDGE - h];
}

/** Six short steps over the real screen. Nothing is blocked: everything it points at can be tried straight away. */
export function Tour({ step, onStep, onEnd }: { step: number; onStep: (n: number) => void; onEnd: () => void }) {
  const { text } = useHere();
  const t = text.tour;
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const len = useStore(lengths);
  // a site without accounts has no profile
  const who = useWho();
  const steps = STEPS.filter((x) => x.id !== "profile" || who === "in" || who === "out");
  const words = (id: (typeof STEPS)[number]["id"]) => (id === "profile" && who === "in" ? t.steps.member : t.steps[id]);
  const now = steps[Math.min(step, steps.length - 1)];
  const { id, at } = now;
  // where to look when the first thing is not in the bar of a small screen
  const or = "or" in now ? now.or : null;

  useEffect(() => {
    // the controls can be dragged and the window resized meanwhile, so it keeps looking
    let frame = 0;
    let before = "";
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const view = ring.current!.parentElement!;
      const o = view.getBoundingClientRect();
      const seen = (q: string) => [...view.querySelectorAll(q)].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      const first = seen(at);
      const boxes = first.length || !or ? first : seen(or);
      const [w, h] = [card.current!.offsetWidth, card.current!.offsetHeight];
      const found = boxes.length > 0;
      const box: Box = found
        ? { left: Math.min(...boxes.map((r) => r.left)) - o.left - 6, top: Math.min(...boxes.map((r) => r.top)) - o.top - 6, right: Math.max(...boxes.map((r) => r.right)) - o.left + 6, bottom: Math.max(...boxes.map((r) => r.bottom)) - o.top + 6 }
        : { left: o.width / 2, right: o.width / 2, top: o.height / 2, bottom: o.height / 2 };
      const [x, y] = beside(box, w, h, o.width, o.height);
      const now = [box.left, box.top, box.right, box.bottom, x, y].map(Math.round).join();
      if (now === before) return;
      before = now;
      ring.current!.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.right - box.left}px;height:${box.bottom - box.top}px;visibility:visible`;
      card.current!.style.cssText = `left:${Math.round(x)}px;top:${Math.round(y)}px;visibility:visible`;
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [at, or]);

  const last = step >= steps.length - 1;
  return (
    <>
      <div ref={ring} className={s.ring} aria-hidden="true" />
      <div ref={card} className={s.card} role="dialog" aria-label={t.title}>
        <div aria-live="polite">
          <p className={s.count}>{fill(t.count, { n: step + 1, total: steps.length })}</p>
          <h2>{words(id).title}</h2>
          <p>{fill(words(id).text, { focus: len.focus, short: len.short })}</p>
        </div>
        <div className={s.buttons}>
          {!last && (
            <button type="button" className={s.skip} onClick={onEnd}>
              {t.skip}
            </button>
          )}
          {step > 0 && <Button onClick={() => onStep(step - 1)}>{t.back}</Button>}
          <Button primary onClick={() => (last ? onEnd() : onStep(step + 1))}>
            {last ? t.done : t.next}
          </Button>
        </div>
      </div>
    </>
  );
}
