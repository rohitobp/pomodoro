import "@/ui/worlds.css";
import { connection } from "next/server";
import { Suspense } from "react";
import { askForFaces } from "@/fonts/faces";
import { type Locale, fill } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { siteText } from "@/i18n/site";
import { ACCOUNTS, CONTACT_EMAIL } from "@/server/settings";
import { Forget } from "./Forget";
import { Footer, Header } from "./Header";
import s from "./page.module.css";

/** Change this when the text changes. */
const UPDATED = "2026-12-27";

export function Privacy({ locale }: { locale: Locale }) {
  askForFaces("text");
  const t = pagesText[locale].privacy;
  const site = siteText[locale];
  return (
    <div className={s.page}>
      <Header locale={locale} site={site} path="/privacy" />
      <main className={s.main}>
        <header className={s.intro}>
          <h1>{t.title}</h1>
          <p>{t.lead}</p>
        </header>
        <section className={s.section}>
          <h2>{t.device.title}</h2>
          <div className={s.words}>
            <p>{t.device.text}</p>
            <Forget text={t.device} />
          </div>
        </section>
        <section className={s.section}>
          <h2>{t.server.title}</h2>
          <div className={s.words}>
            <p>{t.server.text}</p>
          </div>
        </section>
        <Suspense>
          <WhenSwitchedOn locale={locale} />
        </Suspense>
        <p className={s.date}>{fill(t.updated, { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED)) })}</p>
      </main>
      <Footer locale={locale} site={site} path="/privacy" />
    </div>
  );
}

/** The parts that depend on how the owner has set the site up, read when the page is asked for. */
async function WhenSwitchedOn({ locale }: { locale: Locale }) {
  await connection();
  const t = pagesText[locale].privacy;
  const [before, after] = t.contact.text.split("{email}");
  return (
    <>
      {ACCOUNTS && (
        <section className={s.section}>
          <h2>{t.account.title}</h2>
          <div className={s.words}>
            <p>{t.account.text}</p>
          </div>
        </section>
      )}
      {CONTACT_EMAIL && (
        <section className={s.section}>
          <h2>{t.contact.title}</h2>
          <div className={s.words}>
            <p>
              {before}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              {after}
            </p>
          </div>
        </section>
      )}
    </>
  );
}
