"use client";
/* eslint-disable @next/next/no-img-element -- covers come from Spotify at the size they are shown */
import { type CSSProperties, useEffect, useRef, useSyncExternalStore } from "react";
import { SITE_NAME } from "@/content/site";
import { type AppText, type Locale, appText, fill } from "@/i18n";
import { playsWithAccount } from "@/music/accounts";
import { type On, type Service, deck } from "@/music/deck";
import { tidy } from "@/music/links";
import { openSpotify } from "@/music/spotify";
import { openSpotifyAccount } from "@/music/spotify-account";
import { openYoutube } from "@/music/youtube";
import { useStore } from "@/state/persisted";
import { setSound, sound } from "@/state/sound";
import { timer } from "@/timer/service";
import { Button, IconButton } from "@/ui/kit";
import { stand } from "./stand";
import s from "./deck.module.css";

export const SERVICE_NAMES: Record<Service, string> = { spotify: "Spotify", youtube: "YouTube" };

let leaving: ReturnType<typeof setTimeout> | undefined;

/** The player of Spotify or YouTube. It stays in sight while it plays, also when the controls hide. */
export function Deck({ locale }: { locale: Locale }) {
  const text = appText[locale];
  const here = useSyncExternalStore(stand.subscribe, stand.get, () => null);
  const on = useSyncExternalStore(deck.subscribe, () => deck.on, () => null);
  const { source, links, always, master, muted } = useStore(sound);
  const lift = useRef<HTMLElement>(null);

  useTimerLeads();
  useEffect(() => deck.loudness(muted ? 0 : master), [master, muted, on?.turn]);
  useEffect(() => {
    if (always) deck.release("timer");
  }, [always]);
  useEffect(() => {
    if (deck.on && deck.on.service !== source) deck.remove();
  }, [source]);
  useEffect(() => {
    clearTimeout(leaving);
    // leaving the worlds takes the music with you nowhere, so it stops
    return () => void (leaving = setTimeout(() => deck.remove(), 0));
  }, []);

  const link = source === "app" ? null : tidy(source, links[source]);
  const shown = !!here && !!link;
  const { dock = 0, hidden = false } = here ?? {};
  // the label of the anime dock sticks out above it
  const gap = here?.world === "anime" ? 30 : 10;
  useEffect(() => {
    // above the timer while the timer is in sight, in the corner when you read on
    const put = () => {
      const by = hidden || scrollY > innerHeight * 0.4 ? 0 : dock + gap + scrollY;
      lift.current?.style.setProperty("--lift", `${by}px`);
      lift.current?.toggleAttribute("data-riding", scrollY > 0 && by > 0);
    };
    put();
    addEventListener("scroll", put, { passive: true });
    return () => removeEventListener("scroll", put);
  }, [dock, gap, hidden, shown]);

  if (!shown || source === "app") return null;
  const names = { service: SERVICE_NAMES[source] };
  return (
    <section ref={lift} className={s.deck} data-world={here.world} data-phase={here.phase} data-service={source} data-open={here.open || undefined} data-on={on?.state} aria-label={fill(text.deck.label, names)} style={{ fontFamily: here.font || undefined } as CSSProperties}>
      {on ? (
        <Player on={on} locale={locale} text={text.deck} />
      ) : (
        <Button icon="play" onClick={() => deck.put(source, link)}>
          {fill(text.deck.play, names)}
        </Button>
      )}
      <IconButton icon="close" label={text.deck.close} className={s.close} onClick={() => setSound({ source: "app" })} />
    </section>
  );
}

function Player({ on, locale, text }: { on: On; locale: Locale; text: AppText["deck"] }) {
  const host = useRef<HTMLDivElement>(null);
  const { service, link, turn, state, problem, track } = on;
  const names = { service: SERVICE_NAMES[service] };
  const title = fill(text.label, names);
  useEffect(() => {
    const el = host.current!;
    let over = false;
    let undo: (() => void) | undefined;
    void (async () => {
      const mine = service === "spotify" && (await playsWithAccount());
      if (over) return;
      undo = deck.connect(turn, (report) => {
        if (service === "youtube") return openYoutube(el, link, locale, title, report);
        return mine ? openSpotifyAccount(link, SITE_NAME, report, () => deck.put("spotify", link)) : openSpotify(el, link, 152, report);
      });
    })();
    return () => {
      over = true;
      undo?.();
    };
  }, [service, link, turn, locale, title]);
  return (
    <div className={s.player}>
      <div className={s.screen} hidden={state === "failed"}>
        {state === "loading" && <p className={s.opening}>{fill(text.opening, names)}</p>}
        <div ref={host} className={s.host} />
        {track && (
          <div className={s.track}>
            {/* the cover is shown as Spotify asks: whole, unchanged and leading to the song */}
            <a href={track.link} target="_blank" rel="noopener">
              {track.cover && <img src={track.cover} alt="" width={96} height={96} />}
            </a>
            <p>
              <a href={track.link} target="_blank" rel="noopener">
                {track.title}
              </a>
              <span>{track.artists}</span>
              <span>{names.service}</span>
            </p>
            <div className={s.buttons}>
              <IconButton icon="skip" className={s.back} label={text.previous} onClick={deck.previous} />
              <IconButton icon={state === "playing" ? "pause" : "play"} label={state === "playing" ? text.pause : text.resume} onClick={deck.toggle} />
              <IconButton icon="skip" label={text.next} onClick={deck.next} />
            </div>
          </div>
        )}
      </div>
      {state === "failed" && (
        <div className={s.failed} role="alert">
          <p>{problem === "offline" ? fill(text.offline, names) : problem === "account" ? text.account : text.missing[service]}</p>
          <Button onClick={() => deck.put(service, link)}>{text.again}</Button>
        </div>
      )}
      {on.preview && state !== "failed" && <p className={s.note}>{text.preview}</p>}
    </div>
  );
}

/** The music starts and stops with the timer, like the sounds of the site. */
function useTimerLeads() {
  useEffect(() => {
    let was = timer.get().run;
    return timer.subscribe(() => {
      const { run } = timer.get();
      if (run === was) return;
      was = run;
      const p = sound.get();
      if (run !== "running") return void (!p.always && deck.hold("timer"));
      if (deck.on) return deck.release("timer");
      const link = p.source === "app" ? null : tidy(p.source, p.links[p.source]);
      // only in the tab where someone pressed start
      if (link && p.source !== "app" && !document.hidden && navigator.userActivation?.hasBeenActive !== false) deck.put(p.source, link);
    });
  }, []);
}
