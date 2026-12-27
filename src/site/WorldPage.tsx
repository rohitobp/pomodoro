import "@/ui/worlds.css";
import Link from "next/link";
import { AMBIENCE_GROUPS } from "@/audio/ambience";
import { STYLE_GROUPS } from "@/audio/styles";
import { scenesOf } from "@/content/scenes";
import { WORLDS, type World } from "@/content/worlds";
import { askForFaces } from "@/fonts/faces";
import { type Locale, appText, fill, href } from "@/i18n";
import { siteText } from "@/i18n/site";
import { WorldApp } from "@/world/WorldApp";
import { posterScript } from "@/world/poster-script";
import { Footer } from "./Header";
import { JsonLd } from "./JsonLd";
import { Needs } from "./Needs";
import { Still } from "./Still";
import { faqLd, worldLd } from "./structured";
import s from "./about.module.css";

/** The timer fills the screen; what there is to read about the world comes after it. */
export function WorldPage({ world, locale }: { world: World; locale: Locale }) {
  askForFaces(world);
  const text = appText[locale];
  const site = siteText[locale];
  const about = site.about[world];
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  // inside a sentence the names start in lower case, except the city
  const lower = (x: string) => (/^Tok[iy]o/.test(x) ? x : x.charAt(0).toLocaleLowerCase(locale) + x.slice(1));
  return (
    <>
      <main>
        <WorldApp world={world} locale={locale} text={text} script={posterScript(world)} about={text.bar.about} />
        <div id="about" className={s.about} data-world={world} data-phase="focus">
          <header className={s.intro}>
            <h1>{about.title}</h1>
            <p>{about.lead}</p>
          </header>

          <section className={s.scenes}>
            <h2 className="sr-only">{site.about.scenes}</h2>
            {scenesOf(world).map((x, i) => (
              <article key={x.id} className={s.scene} data-small={i > 2 || undefined}>
                <a href={`${href(locale, `/${world}`)}?scene=${x.slug}`} className={s.picture} tabIndex={-1} aria-hidden="true">
                  <Still id={x.id} />
                </a>
                <div>
                  <h3>{text.scenes[x.id].name}</h3>
                  {x.tier !== "free" && <Needs id={x.id} text={site.about.needs} />}
                  <ul>
                    {site.facts[x.id].map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <a href={`${href(locale, `/${world}`)}?scene=${x.slug}`} className={s.link}>
                    {site.about.open}
                  </a>
                </div>
              </article>
            ))}
          </section>

          <div className={s.pair}>
            <section>
              <h2>{site.about.sound}</h2>
              <p>
                {fill(site.about.soundText, {
                  styles: list.format(STYLE_GROUPS[world].map((k) => lower(text.styles[k]))),
                  sounds: list.format(AMBIENCE_GROUPS[world].map((k) => lower(text.ambience[k]))),
                })}
              </p>
            </section>
            <section>
              <h2>{site.about.questions}</h2>
              <dl className={s.faq}>
                {about.faq.map((x) => (
                  <div key={x.q}>
                    <dt>{x.q}</dt>
                    <dd>{x.a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <nav className={s.others} aria-label={site.about.others}>
            {WORLDS.filter((w) => w !== world).map((w) => (
              <Link key={w} href={href(locale, `/${w}`)}>
                <Still id={scenesOf(w)[0].id} />
                <span>{text.worlds[w]}</span>
              </Link>
            ))}
          </nav>
        </div>
      </main>
      <div className={s.foot}>
        <Footer locale={locale} site={site} path={`/${world}`} />
      </div>
      <JsonLd data={worldLd(locale, site, world)} />
      <JsonLd data={faqLd(about.faq)} />
    </>
  );
}
