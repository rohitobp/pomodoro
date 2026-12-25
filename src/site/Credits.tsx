import { LICENCES, software, works } from "@/content/licences";
import { WORLDS } from "@/content/worlds";
import { askForFaces } from "@/fonts/faces";
import { type Locale, appText } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { siteText } from "@/i18n/site";
import { Footer, Header } from "./Header";
import s from "./page.module.css";

export function Credits({ locale }: { locale: Locale }) {
  askForFaces("text");
  const t = pagesText[locale].credits;
  const site = siteText[locale];
  const uses = t.fonts.use as Record<string, string>;
  return (
    <div className={s.page}>
      <Header locale={locale} site={site} path="/credits" />
      <main className={s.main}>
        <header className={s.intro}>
          <h1>{t.title}</h1>
          <p>{t.lead}</p>
        </header>
        <section className={s.section}>
          <h2>{t.own.title}</h2>
          <div className={s.words}>
            <p>{t.own.art}</p>
            <p>{t.own.music}</p>
          </div>
        </section>
        <section className={s.section}>
          <h2>{t.music.title}</h2>
          <div className={s.words}>
            <p>{t.music.text}</p>
            {WORLDS.map((w) => (
              <table key={w} className={s.table}>
                <caption>{appText[locale].worlds[w]}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.music.song}</th>
                    <th scope="col">{t.music.artist}</th>
                    <th scope="col">{t.music.source}</th>
                    <th scope="col">{t.music.licence}</th>
                  </tr>
                </thead>
                <tbody>
                  {works
                    .filter((x) => x.kind === "music" && x.world === w)
                    .map((x) => (
                      <tr key={x.id}>
                        <th scope="row">{x.title}</th>
                        <td data-label={t.music.artist}>{x.author}</td>
                        <td data-label={t.music.source}>
                          <a href={x.source}>{x.from}</a>
                        </td>
                        <td data-label={t.music.licence}>
                          <a href={LICENCES[x.licence].url}>{LICENCES[x.licence].name}</a>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            ))}
          </div>
        </section>
        <section className={s.section}>
          <h2>{t.fonts.title}</h2>
          <div className={s.words}>
            <p>{t.fonts.text}</p>
            <ul className={s.list}>
              {works
                .filter((x) => x.kind === "font")
                .map((x) => (
                  <li key={x.id}>
                    <a href={x.source}>{x.title}</a>
                    <span>{x.author}</span>
                    <span>{uses[x.use ?? ""]}</span>
                  </li>
                ))}
            </ul>
          </div>
        </section>
        <section className={s.section}>
          <h2>{t.software.title}</h2>
          <div className={s.words}>
            <p>{t.software.text}</p>
            <ul className={s.list}>
              {software.map((x) => (
                <li key={x.name}>
                  <a href={x.source}>{x.name}</a>
                  <span>{x.author}</span>
                  <span>{x.licence}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className={s.section}>
          <h2>{t.others.title}</h2>
          <div className={s.words}>
            <p>{t.others.text}</p>
          </div>
        </section>
      </main>
      <Footer locale={locale} site={site} path="/credits" />
    </div>
  );
}
