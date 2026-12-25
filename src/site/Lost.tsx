"use client";
import { useEffect, useSyncExternalStore } from "react";
import { WORLDS, type World } from "@/content/worlds";
import { type Locale, href } from "@/i18n";
import { Still } from "./Still";
import s from "./page.module.css";

type Texts = { title: string; text: string; home: string; worlds: Record<World, string> };
const spanish = () => location.pathname === "/es" || location.pathname.startsWith("/es/");

export function Lost({ texts }: { texts: Record<Locale, Texts> }) {
  const locale: Locale = useSyncExternalStore(() => () => {}, () => (spanish() ? "es" : "en"), () => "en");
  const t = texts[locale];
  useEffect(() => void (document.documentElement.lang = locale), [locale]);
  return (
    <main className={s.lost}>
      <div className={s.lostPicture} aria-hidden="true">
        <Still id="tokyo/konbini" />
      </div>
      <h1>{t.title}</h1>
      <p>{t.text}</p>
      {/* plain links: this page is its own document, so every way out is a full load */}
      <nav>
        {WORLDS.map((w) => (
          <a key={w} href={href(locale, `/${w}`)}>
            {t.worlds[w]}
          </a>
        ))}
        <a href={href(locale)}>{t.home}</a>
      </nav>
    </main>
  );
}
