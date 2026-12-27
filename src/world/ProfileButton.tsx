"use client";
import { useEffect, useState } from "react";
import { type AppText, fill } from "@/i18n";
import { type News, newsSince } from "@/level/news";
import { now, told, useJourney, visits } from "@/level/store";
import { titleName, wearing } from "@/level/titles";
import { useMe, useWho } from "@/state/me";
import { useStore } from "@/state/persisted";
import { prefs } from "@/state/prefs";
import { dayKey } from "@/timer/log";
import { timer } from "@/timer/service";
import { Icon } from "@/ui/icons";
import kit from "@/ui/kit.module.css";
import { useHere } from "./context";
import s from "./profile.module.css";

/** The announcement of a new phase comes first. */
const AFTER_TURN = 5200;
const SHOWN = 7000;

function say(n: News, text: AppText, world: keyof AppText["level"]["ranks"]) {
  const t = text.level;
  if (n.kind === "feat") return [fill(t.newFeat, { title: t.feats[n.id].name })];
  if (n.kind === "daily") return [n.days > 1 ? fill(t.dailyRow, { n: n.points, days: n.days }) : fill(t.daily, { n: n.points })];
  return [fill(t.short, { n: n.level }), ...(n.rank === null ? [] : [fill(t.newTitle, { title: t.ranks[world][n.rank] })])];
}

/** The way to everything that belongs to the person. With an account it also carries the level and, never while someone is focusing, says what is new. */
export function ProfileButton({ open, quiet, onOpen }: { open: boolean; quiet: boolean; onOpen: () => void }) {
  const { text } = useHere();
  const who = useWho();
  if (who === "off") return null;
  if (who === "in") return <Member open={open} quiet={quiet} onOpen={onOpen} />;
  return (
    <span className={s.place} data-unknown={who === null || undefined}>
      <button type="button" className={`${kit.button} ${s.button}`} aria-expanded={open} aria-label={text.account.signIn} title={text.account.signIn} onClick={onOpen} data-panel="profile">
        <Icon name="user" />
        <span className={s.word}>{text.account.signIn}</span>
      </button>
    </span>
  );
}

function Member({ open, quiet, onOpen }: { open: boolean; quiet: boolean; onOpen: () => void }) {
  const { world, text } = useHere();
  const me = useMe();
  const j = useJourney();
  const { title: chosen, level: shown } = useStore(prefs);
  const free = useStore(timer, (t) => t.phase !== "focus" || t.run !== "running") && !quiet && shown;
  const news = useNews(free);
  const label = shown ? `${text.profile.title}. ${fill(text.level.badge, { n: j.level, title: titleName(wearing(chosen, j, world), text) })}` : text.profile.title;
  return (
    <span className={s.place}>
      <button type="button" className={`${kit.button} ${s.button}`} data-in="" aria-expanded={open} aria-label={label} title={label} onClick={onOpen} data-panel="profile">
        <span className={s.letter}>{me?.accounts && me.user ? me.user.email[0].toUpperCase() : <Icon name="user" size={18} />}</span>
        {shown && (
          <b className={s.number}>
            {j.level}
            <i style={{ "--done": j.into / j.need } as React.CSSProperties} />
          </b>
        )}
      </button>
      <span aria-live="polite" className={s.live}>
        {news && free && !open && (
          <span key={JSON.stringify(news)} className={s.news}>
            {say(news, text, world).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
        )}
      </span>
    </span>
  );
}

/** One piece of news at a time. What has been shown in this browser is not shown again. */
function useNews(free: boolean): News | null {
  const [queue, setQueue] = useState<News[]>([]);
  const j = useJourney();
  const here = useStore(visits, (v) => v.length > 0);
  useEffect(() => {
    if (!free || !here) return;
    const wait = setTimeout(() => {
      const r = newsSince(told.get(), now(), dayKey(Date.now()));
      told.set(r.told);
      if (r.news.length) setQueue((q) => [...q, ...r.news]);
    }, timer.get().run === "running" ? AFTER_TURN : 1500);
    return () => clearTimeout(wait);
  }, [free, here, j]);
  const first = queue[0];
  useEffect(() => {
    if (!first) return;
    const next = setTimeout(() => setQueue((q) => q.slice(1)), SHOWN);
    return () => clearTimeout(next);
  }, [first]);
  return first ?? null;
}
