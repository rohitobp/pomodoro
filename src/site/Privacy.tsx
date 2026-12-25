import "@/ui/worlds.css";
import { connection } from "next/server";
import { Suspense } from "react";
import { askForFaces } from "@/fonts/faces";
import { type Locale, fill } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { siteText } from "@/i18n/site";
import { canLink } from "@/server/music/services";
import { ACCOUNTS, CONTACT_EMAIL } from "@/server/settings";
import { Forget } from "./Forget";
import { Footer, Header } from "./Header";
import s from "./page.module.css";

/** Change this when the text changes. */
const UPDATED = "2026-12-25";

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
        <section className={s.section}>
          <h2>{t.players.title}</h2>
          <div className={s.words}>
            <p>{t.players.text}</p>
            <Links links={t.players.links} />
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

const Links = ({ links }: { links: readonly { text: string; url: string }[] }) => (
  <ul className={s.links}>
    {links.map((x) => (
      <li key={x.url}>
        <a href={x.url}>{x.text}</a>
      </li>
    ))}
  </ul>
);

/** The parts that depend on how the owner has set the site up, read when the page is asked for. */
async function WhenSwitchedOn({ locale }: { locale: Locale }) {
  await connection();
  const t = pagesText[locale].privacy;
  const [before, after] = t.contact.text.split("{email}");
  const google = canLink("youtube");
  return (
    <>
      {(google || canLink("spotify")) && (
        <section className={s.section}>
          <h2>{t.linking.title}</h2>
          <div className={s.words}>
            <p>{t.linking.text}</p>
            {google && <p>{t.linking.google}</p>}
            <Links links={t.linking.links} />
          </div>
        </section>
      )}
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
