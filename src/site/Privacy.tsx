import "@/ui/worlds.css";
import { type Locale, fill } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { siteText } from "@/i18n/site";
import { Forget } from "./Forget";
import { Footer, Header } from "./Header";
import s from "./page.module.css";

/** Change this when the text changes. */
const UPDATED = "2026-12-25";

export function Privacy({ locale, accounts, email }: { locale: Locale; accounts: boolean; email?: string }) {
  const t = pagesText[locale].privacy;
  const site = siteText[locale];
  const [before, after] = t.contact.text.split("{email}");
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
            <ul className={s.links}>
              {t.players.links.map((x) => (
                <li key={x.url}>
                  <a href={x.url}>{x.text}</a>
                </li>
              ))}
            </ul>
          </div>
        </section>
        {accounts && (
          <section className={s.section}>
            <h2>{t.account.title}</h2>
            <div className={s.words}>
              <p>{t.account.text}</p>
            </div>
          </section>
        )}
        {email && (
          <section className={s.section}>
            <h2>{t.contact.title}</h2>
            <div className={s.words}>
              <p>
                {before}
                <a href={`mailto:${email}`}>{email}</a>
                {after}
              </p>
            </div>
          </section>
        )}
        <p className={s.date}>{fill(t.updated, { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED)) })}</p>
      </main>
      <Footer locale={locale} site={site} path="/privacy" />
    </div>
  );
}
