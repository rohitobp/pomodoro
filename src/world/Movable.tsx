"use client";
import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject, useEffect, useRef } from "react";
import { useStore } from "@/state/persisted";
import { SHAPES, prefs, reshapeDock, setDock } from "@/state/prefs";
import { Icon } from "@/ui/icons";
import { useHere } from "./context";
import s from "./movable.module.css";

/** Closer than this to an edge or to the middle, it goes there. */
const SNAP = 14;
const STEP = 24;

const style = (x: number, y: number) => ({ "--x": x, "--y": y }) as CSSProperties;
const put = (el: HTMLElement, x: number, y: number) => {
  el.style.setProperty("--x", String(x));
  el.style.setProperty("--y", String(y));
};

/** How far it can go on this screen: its corner with everything at 0 and with everything at 1. */
function reach(el: HTMLElement) {
  const { x, y } = prefs.get().dock;
  put(el, 0, 0);
  const a = el.getBoundingClientRect();
  put(el, 1, 1);
  const b = el.getBoundingClientRect();
  put(el, x, y);
  return { left: a.left, top: a.top, wide: b.left - a.left, high: b.top - a.top };
}

/** From a place on the screen to a part of the free space. Where there is no room to move, nothing changes. */
function part(at: number, from: number, room: number, now: number, snap: boolean) {
  if (room < 4) return now;
  const v = Math.min(1, Math.max(0, (at - from) / room));
  const near = snap && [0, 0.5, 1].find((p) => Math.abs(p - v) * room < SNAP);
  return typeof near === "number" ? near : Math.round(v * 1000) / 1000;
}

type Drag = { id: number; x: number; y: number; left: number; top: number; free: ReturnType<typeof reach> | null; at: { x: number; y: number } };

/** Holds the controls of the timer and lets the person put them anywhere: by the handle, or by any empty part with a mouse. */
export function Movable({ box, onSettings, children }: { box: RefObject<HTMLDivElement | null>; onSettings: () => void; children: ReactNode }) {
  const { text } = useHere();
  const { shape, x, y } = useStore(prefs, (p) => p.dock);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    const on = e.target as Element;
    if (e.button !== 0 || !e.isPrimary) return;
    // with a finger only the handle moves it, because the page scrolls under the rest
    if (!on.closest("[data-grip]") && (e.pointerType !== "mouse" || on.closest("button, input, a, label"))) return;
    const r = box.current!.getBoundingClientRect();
    dragged.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, free: null, at: { x, y } };
    // on the whole window, because a quick pull leaves the controls behind before they start to follow
    stop.current?.();
    const up = (u: PointerEvent) => end(u, true);
    const cancel = (u: PointerEvent) => end(u, false);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    stop.current = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
    };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    const el = box.current!;
    if (!d || d.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    if (!d.free) {
      if (Math.hypot(dx, dy) < 5) return;
      d.free = reach(el);
      dragged.current = true;
      el.toggleAttribute("data-moving", true);
    }
    d.at = { x: part(d.left + dx, d.free.left, d.free.wide, x, true), y: part(d.top + dy, d.free.top, d.free.high, y, true) };
    put(el, d.at.x, d.at.y);
  };
  const end = (e: PointerEvent, keep: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    stop.current?.();
    if (!d.free) return;
    box.current!.toggleAttribute("data-moving", false);
    if (keep) setDock(d.at);
    else put(box.current!, x, y);
    // the click that ends a drag comes right after this
    setTimeout(() => (dragged.current = false));
  };
  const click = (e: MouseEvent) => {
    if (dragged.current) return e.preventDefault();
    onSettings();
  };
  const arrows = (e: KeyboardEvent) => {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!go) return;
    e.preventDefault();
    const free = reach(box.current!);
    setDock({ x: part(free.left + x * free.wide + go[0] * STEP, free.left, free.wide, x, false), y: part(free.top + y * free.high + go[1] * STEP, free.top, free.high, y, false) });
  };

  return (
    // a script puts it in its place before React runs
    <div ref={box} className={s.place} data-dock={shape} style={style(x, y)} suppressHydrationWarning onPointerDown={down}>
      {children}
      <div className={s.tab} data-tab="">
        <button type="button" className={s.grip} data-grip="" title={text.dock.move} aria-label={text.dock.move} onClick={click} onKeyDown={arrows}>
          <Icon name="grip" />
        </button>
        <div className={s.shapes} role="group" aria-label={text.settings.shape}>
          {SHAPES.map((id) => (
            <button key={id} type="button" data-shape={id} title={text.settings[id]} aria-label={text.settings[id]} aria-pressed={shape === id} onClick={() => reshapeDock(id)}>
              <Icon name={id} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
