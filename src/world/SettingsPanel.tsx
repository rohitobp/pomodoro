"use client";
import Link from "next/link";
import { useState } from "react";
import { href } from "@/i18n";
import { useWho } from "@/state/me";
import { useStore } from "@/state/persisted";
import { prefs, setPrefs } from "@/state/prefs";
import { LIMITS, PRESETS } from "@/timer/core";
import { actions, lengths, timer } from "@/timer/service";
import { LanguageSelect } from "@/ui/LanguageSelect";
import { Button, Segments, Stepper, Switch } from "@/ui/kit";
import { useHere } from "./context";
import { DockSettings } from "./DockSettings";
import { Panel } from "./Panel";
import s from "./panel.module.css";

export function SettingsPanel({ moving, onTour, onClose }: { moving: boolean; onTour: () => void; onClose: () => void }) {
  const { world, locale, text } = useHere();
  const t = text.settings;
  const len = useStore(lengths);
  const p = useStore(prefs);
  const busy = useStore(timer, (v) => v.startedAt !== null);
  const who = useWho();
  const [denied, setDenied] = useState(false);
  const preset = PRESETS.find((x) => x.focus === len.focus && x.short === len.short && x.long === len.long)?.id ?? "";

  const notify = async (on: boolean) => {
    if (!on) return setPrefs({ notify: false });
    const answer = "Notification" in window ? await Notification.requestPermission() : "denied";
    setDenied(answer !== "granted");
    setPrefs({ notify: answer === "granted" });
  };

  return (
    <Panel name="settings" title={t.title} onClose={onClose}>
      <section className={s.section}>
        <h3>{t.preset}</h3>
        <Segments label={t.preset} value={preset} onChange={(id) => { const { focus, short, long } = PRESETS.find((x) => x.id === id)!; actions.lengths({ focus, short, long }); }} options={PRESETS.map((x) => ({ id: x.id as string, text: t[x.id] }))} />
        <div className={s.lengths}>
          {(["focus", "short", "long", "rounds"] as const).map((k) => (
            <div key={k} className={s.length}>
              <span>{t[k]}</span>
              <Stepper label={k === "rounds" ? t.rounds : `${t[k]}, ${t.lengths.toLowerCase()}`} value={len[k]} min={LIMITS[k][0]} max={LIMITS[k][1]} step={k === "rounds" ? 1 : 5} less={t.less} more={t.more} onChange={(v) => actions.lengths({ [k]: v })} />
            </div>
          ))}
        </div>
        {busy && <p className={s.hint}>{t.running}</p>}
      </section>

      <section className={s.section}>
        <Switch checked={len.autoBreak} onChange={(autoBreak) => actions.lengths({ autoBreak })}>{t.autoBreak}</Switch>
        <Switch checked={len.autoFocus} onChange={(autoFocus) => actions.lengths({ autoFocus })}>{t.autoFocus}</Switch>
        <Switch checked={p.notify} onChange={(v) => void notify(v)} hint={denied ? t.notifyDenied : t.notifyHint}>{t.notify}</Switch>
        <Switch checked={p.hide} onChange={(hide) => setPrefs({ hide })} hint={t.hideHint}>{t.hide}</Switch>
        <Switch checked={p.awake} onChange={(awake) => setPrefs({ awake })}>{t.awake}</Switch>
        {who === "in" && <Switch checked={p.level} onChange={(level) => setPrefs({ level })} hint={text.level.showHint}>{text.level.show}</Switch>}
      </section>

      <section className={s.section}>
        <h3>{t.clock}</h3>
        <Segments label={t.clock} value={p.clock} onChange={(clock) => setPrefs({ clock })} options={(['full', 'minutes', 'off'] as const).map((id) => ({ id, text: t.clocks[id] }))} />
        <p className={s.hint}>{t.clockHint}</p>
      </section>

      <DockSettings wanted={moving} />

      <section className={s.section}>
        <h3>{t.motion}</h3>
        <Segments label={t.motion} value={p.motion} onChange={(motion) => setPrefs({ motion })} options={[{ id: "auto", text: t.motionAuto }, { id: "on", text: t.motionOn }, { id: "off", text: t.motionOff }]} />
        <p className={s.hint}>{t.motionHint}</p>
      </section>

      <section className={s.section}>
        <Switch checked={p.keys} onChange={(keys) => setPrefs({ keys })}>{t.keys}</Switch>
        {p.keys && (
          <dl className={s.keys}>
            {(Object.keys(t.keyList) as (keyof typeof t.keyList)[]).map((k) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k in t.keyNames ? t.keyNames[k as keyof typeof t.keyNames] : k.toUpperCase()}</dt>
                <dd>{t.keyList[k]}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <section className={s.section}>
        <h3>{text.bar.language}</h3>
        <LanguageSelect locale={locale} path={`/${world}`} label={text.bar.language} />
      </section>
      <Button icon="compass" onClick={onTour}>{text.tour.again}</Button>
      <p className={s.links}>
        <Link href={href(locale)} prefetch={false}>{text.bar.home}</Link>
        <Link href={href(locale, "/credits")} prefetch={false}>{t.licences}</Link>
        <Link href={href(locale, "/privacy")} prefetch={false}>{t.privacy}</Link>
      </p>
    </Panel>
  );
}
