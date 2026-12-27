"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { type AppText, fill } from "@/i18n";
import { useStore } from "@/state/persisted";
import { log } from "@/timer/service";
import { type Bar, RANGES, type Range, statsOf, ticks } from "@/timer/stats";
import { Segments } from "@/ui/kit";
import { useHere } from "./context";
import { Panel } from "./Panel";
import s from "./stats.module.css";

/** 75 → "1 h 15 min" */
function length(minutes: number, text: AppText["stats"]) {
  const all = Math.round(minutes);
  const [h, m] = [Math.floor(all / 60), all % 60];
  return h && m ? fill(text.hm, { h, m }) : h ? fill(text.h, { h }) : fill(text.m, { m });
}

/** Changes when a new hour begins, so that a panel left open does not stay in yesterday. */
const HOUR = 3_600_000;
const useHour = () =>
  useSyncExternalStore(
    (tell) => {
      const every = setInterval(tell, 30_000);
      return () => clearInterval(every);
    },
    () => Math.floor(Date.now() / HOUR),
    () => 0,
  );

const NAMES: Record<Range, Intl.DateTimeFormatOptions> = {
  day: { hour: "2-digit", minute: "2-digit" },
  week: { weekday: "long", day: "numeric", month: "long" },
  month: { weekday: "long", day: "numeric", month: "long" },
  year: { month: "long", year: "numeric" },
};

/** What has been worked today, this week, this month and this year. */
export function StatsPanel({ onClose }: { onClose: () => void }) {
  const { locale, text } = useHere();
  const t = text.stats;
  const [range, setRange] = useState<Range>("day");
  const entries = useStore(log);
  useHour();
  // eslint-disable-next-line react-hooks/purity -- useHour draws this again when the hour changes
  const now = Date.now();
  const st = statsOf(entries, range, now);
  const name = (b: Bar) => {
    const f = new Intl.DateTimeFormat(locale, NAMES[range]);
    return range === "day" ? `${f.format(b.from)} – ${f.format(b.to)}` : f.format(b.from);
  };
  const short = (b: Bar, i: number) => {
    if (range === "day") return i % 6 ? "" : new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(b.from);
    if (range === "month") return i % 7 ? "" : String(i + 1);
    return new Intl.DateTimeFormat(locale, range === "week" ? { weekday: "short" } : { month: "narrow" }).format(b.from);
  };
  const sessions = (n: number) => (n === 1 ? t.one : fill(t.sessions, { n }));

  return (
    <Panel name="stats" title={t.title} onClose={onClose}>
      <Segments label={t.range} value={range} onChange={setRange} options={RANGES.map((id) => ({ id, text: t.ranges[id] }))} />
      <div className={s.total}>
        <strong>{length(st.minutes, t)}</strong>
        <span>{sessions(st.sessions)}</span>
      </div>
      <Chart key={range} bars={st.bars} now={now} name={name} short={short} say={(b) => [length(b.minutes, t), sessions(b.sessions)]} label={fill(t.label, { range: t.ranges[range], total: length(st.minutes, t) })} hint={t.keys} text={t} />
      {st.best ? (
        <dl className={s.facts}>
          <div>
            <dt>{t.best[range]}</dt>
            <dd>
              {name(st.best)}, {length(st.best.minutes, t)}
            </dd>
          </div>
          {range !== "day" && (
            <div>
              <dt>{t.average}</dt>
              <dd>{length(st.minutes / Math.max(1, st.days), t)}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className={s.empty}>{t.empty}</p>
      )}
      <table className="sr-only">
        <caption>{t.table}</caption>
        <thead>
          <tr>
            <th scope="col">{t.when}</th>
            <th scope="col">{t.time}</th>
            <th scope="col">{t.count}</th>
          </tr>
        </thead>
        <tbody>
          {st.bars.filter((b) => b.minutes > 0).map((b) => (
            <tr key={b.from}>
              <th scope="row">{name(b)}</th>
              <td>{length(b.minutes, t)}</td>
              <td>{b.sessions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

type ChartProps = { bars: Bar[]; now: number; name: (b: Bar) => string; short: (b: Bar, i: number) => string; say: (b: Bar) => string[]; label: string; hint: string; text: AppText["stats"] };

/** One bar for each hour, day or month. Pointing, touching or the arrow keys say what is in it. */
function Chart({ bars, now, name, short, say, label, hint, text }: ChartProps) {
  const [on, setOn] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const marks = ticks(Math.max(...bars.map((b) => b.minutes)));
  const top = marks[marks.length - 1];
  const today = bars.findIndex((b) => now >= b.from && now < b.to);
  const point = (x: number) => {
    const r = plot.current!.getBoundingClientRect();
    setOn(Math.min(bars.length - 1, Math.max(0, Math.floor(((x - r.left) / r.width) * bars.length))));
  };
  const keys = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: (on ?? today - 1) + 1, ArrowLeft: (on ?? today + 1) - 1, Home: 0, End: bars.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setOn(Math.min(bars.length - 1, Math.max(0, to)));
  };
  // there is nothing to say about what has not come yet
  const b = on === null || bars[on].from > now ? null : bars[on];
  return (
    <div className={s.chart} role="group" aria-label={`${label} ${hint}`} tabIndex={0} onKeyDown={keys} onBlur={() => setOn(null)}>
      <div className={s.scale} aria-hidden="true">
        {marks.map((m) => (
          <span key={m} style={{ bottom: `${(m / top) * 100}%` }}>
            {length(m, text)}
          </span>
        ))}
      </div>
      <div ref={plot} className={s.plot} data-many={bars.length > 20 || undefined} onPointerMove={(e) => point(e.clientX)} onPointerDown={(e) => point(e.clientX)} onPointerLeave={(e) => e.pointerType === "mouse" && setOn(null)}>
        {marks.map((m) => (
          <i key={m} className={s.line} style={{ bottom: `${(m / top) * 100}%` }} />
        ))}
        {bars.map((x, i) => (
          <span key={x.from} className={s.slot} data-on={(b && i === on) || undefined}>
            {x.minutes > 0 && <b style={{ height: `max(3px, ${(x.minutes / top) * 100}%)` }} />}
          </span>
        ))}
        {b && (
          <div className={s.tip} style={{ "--at": (on! + 0.5) / bars.length } as React.CSSProperties} role="status">
            <strong>{say(b).join(", ")}</strong>
            <span>{name(b)}</span>
          </div>
        )}
      </div>
      <div className={s.names} aria-hidden="true">
        {bars.map((x, i) => (
          <span key={x.from} data-now={i === today || undefined}>
            {short(x, i)}
          </span>
        ))}
      </div>
    </div>
  );
}
