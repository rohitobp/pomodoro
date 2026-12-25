"use client";
/* eslint-disable @next/next/no-img-element -- small covers that come from Spotify and YouTube */
import { useId, useState, useSyncExternalStore } from "react";
import { fill, href } from "@/i18n";
import { unlink, useAccount } from "@/music/accounts";
import { type Service, deck } from "@/music/deck";
import { tidy } from "@/music/links";
import { useStore } from "@/state/persisted";
import { setSound, sound } from "@/state/sound";
import { Button, Field } from "@/ui/kit";
import { useHere } from "./context";
import { SERVICE_NAMES } from "./Deck";
import kit from "@/ui/kit.module.css";
import s from "./panel.module.css";

const EXAMPLES: Record<Service, string> = { spotify: "https://open.spotify.com/playlist/…", youtube: "https://www.youtube.com/watch?v=…" };

/** The part of the sound panel for music from Spotify or YouTube. */
export function OwnMusic({ service, notice }: { service: Service; notice: string | null }) {
  const { world, locale, text } = useHere();
  const t = text.own;
  const names = { service: SERVICE_NAMES[service] };
  const saved = useStore(sound, (v) => v.links[service]);
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const account = useAccount(service);
  const id = useId();
  const preview = useSyncExternalStore(deck.subscribe, () => !!deck.on?.preview, () => false);
  const play = (raw: string) => {
    const link = tidy(service, raw);
    setWrong(!link);
    if (!link) return;
    setDraft(null);
    setSound({ source: service, links: { ...sound.get().links, [service]: link }, muted: false });
    deck.put(service, link);
  };
  return (
    <>
      {notice && notice in t.result && (
        <p className={s.notice} role="status">
          {t.result[notice as keyof typeof t.result]}
        </p>
      )}
      <form
        className={s.stack}
        onSubmit={(e) => {
          e.preventDefault();
          play(draft ?? saved);
        }}
      >
        <label htmlFor={id}>{fill(t.field, names)}</label>
        <div className={s.put}>
          <Field id={id} value={draft ?? saved} placeholder={EXAMPLES[service]} inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={wrong || undefined} aria-describedby={`${id}-help`} onChange={(e) => (setDraft(e.target.value), setWrong(false))} onFocus={(e) => e.target.select()} />
          <Button primary type="submit" icon="play">
            {t.play}
          </Button>
        </div>
        <p id={`${id}-help`} className={wrong ? s.wrong : s.hint} role={wrong ? "alert" : undefined}>
          {wrong ? t.wrong[service] : t.help[service]}
        </p>
      </form>

      {preview && <p className={s.hint}>{text.deck.preview}</p>}

      {account.can && !account.linked && (
        <div className={s.stack}>
          <a className={kit.button} href={`/api/music/${service}/connect?back=${encodeURIComponent(href(locale, `/${world}`))}`}>
            {fill(t.link, names)}
          </a>
          <p className={s.hint}>{t.linkHint[service]}</p>
        </div>
      )}
      {account.linked && (
        <div className={s.stack}>
          <h3>{t.yours}</h3>
          {account.lists === "failed" ? (
            <p className={s.hint}>{t.trouble}</p>
          ) : account.lists?.length === 0 ? (
            <p className={s.hint}>{t.empty}</p>
          ) : (
            <ul className={s.lists}>
              {account.lists?.map((l) => (
                <li key={l.id}>
                  <button type="button" className={`${kit.button} ${s.list}`} data-on={saved === l.link} aria-pressed={saved === l.link} onClick={() => play(l.link)}>
                    {l.image && <img src={l.image} alt="" width={40} height={40} loading="lazy" />}
                    <span>{l.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Button onClick={() => void unlink(service).then((ok) => ok && deck.on?.service === service && deck.remove())}>{fill(t.unlink, names)}</Button>
        </div>
      )}
      {service === "spotify" && <p className={s.hint}>{t.silence}</p>}
    </>
  );
}
