"use client";
import { type CSSProperties, useState } from "react";
import type { SiteText } from "@/i18n/site";
import { PRESETS } from "@/timer/core";
import { Segments } from "@/ui/kit";
import s from "./method.module.css";

const fillIn = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

/** A whole cycle drawn to scale. */
export function Method({ text }: { text: SiteText["method"] }) {
  const [id, setId] = useState<(typeof PRESETS)[number]["id"]>("classic");
  const p = PRESETS.find((x) => x.id === id)!;
  const parts = Array.from({ length: 8 }, (_, i) => (i === 7 ? { kind: "long", min: p.long } : i % 2 ? { kind: "short", min: p.short } : { kind: "focus", min: p.focus })) as { kind: "focus" | "short" | "long"; min: number }[];
  const total = parts.reduce((n, x) => n + x.min, 0);
  const time = fillIn(text.hours, { h: Math.floor(total / 60), m: total % 60 });
  return (
    <section id="method" className={s.method} data-world="tokyo" data-phase="focus">
      <h2>{text.title}</h2>
      <ol className={s.steps}>
        {text.steps.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <div className={s.cycle}>
        <div className={s.bar} aria-hidden="true">
          {parts.map((x, i) => (
            <span key={i} data-kind={x.kind} style={{ "--min": x.min } as CSSProperties}>
              {x.min}
            </span>
          ))}
        </div>
        <ul className={s.key}>
          <li data-kind="focus">{text.focus}</li>
          <li data-kind="short">{text.short}</li>
          <li data-kind="long">{text.long}</li>
        </ul>
        <div className={s.choose}>
          <Segments label={text.choose} value={id} onChange={setId} options={PRESETS.map((x) => ({ id: x.id, text: `${x.focus} / ${x.short}` }))} />
          <p role="status">
            <strong>{fillIn(text.total, { time })}</strong> {text.more}
          </p>
        </div>
      </div>
    </section>
  );
}
