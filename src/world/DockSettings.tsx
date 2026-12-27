"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/state/persisted";
import { DOCK, prefs, setDock } from "@/state/prefs";
import { Button, Segments } from "@/ui/kit";
import { useHere } from "./context";
import s from "./panel.module.css";

const PARTS = [0, 0.5, 1];

/** The shape of the timer controls and nine places to put them. `wanted`: the person came here from the handle. */
export function DockSettings({ wanted }: { wanted: boolean }) {
  const { text } = useHere();
  const t = text.settings;
  const dock = useStore(prefs, (p) => p.dock);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    const list = el?.parentElement;
    // only the panel scrolls: scrollIntoView would drag the scene along
    if (wanted && el && list) list.scrollTop += el.getBoundingClientRect().top - list.getBoundingClientRect().top;
  }, [wanted]);
  const moved = dock.shape !== DOCK.shape || dock.x !== DOCK.x || dock.y !== DOCK.y;
  return (
    <section ref={root} className={s.section}>
      <h3>{text.dock.label}</h3>
      <div className={s.shape}>
        <Segments label={t.shape} value={dock.shape} onChange={(shape) => setDock({ shape })} options={[{ id: "bar", text: t.bar }, { id: "card", text: t.card }]} />
      </div>
      <div className={s.spots} role="group" aria-label={t.place} data-shape={dock.shape}>
        {PARTS.flatMap((y, row) =>
          PARTS.map((x, col) => (
            <button key={`${x} ${y}`} type="button" className={s.spot} data-side={x === 0.5 ? undefined : ""} aria-label={t.places[row * 3 + col]} title={t.places[row * 3 + col]} aria-pressed={dock.y === y && (dock.x === x || (dock.shape === "bar" && x === 0.5))} onClick={() => setDock({ x, y })}>
              <i />
            </button>
          )),
        )}
      </div>
      <p className={s.hint}>{t.placeHint}</p>
      {moved && (
        <Button icon="reset" onClick={() => setDock(DOCK)}>
          {t.placeReset}
        </Button>
      )}
    </section>
  );
}
