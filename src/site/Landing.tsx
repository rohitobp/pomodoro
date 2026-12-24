import "@/ui/worlds.css";
import Link from "next/link";
import { WORLDS } from "@/content/worlds";
import { dela, gotisch, mochiy } from "@/fonts/display";
import { grenze, zenMaru } from "@/fonts/text";
import { type Locale, appText, href } from "@/i18n";
import { siteText } from "@/i18n/site";
import { posterScript } from "@/world/poster-script";
import { Breaks } from "./Breaks";
import { Day } from "./Day";
import { Footer, Header } from "./Header";
import { Hero } from "./Hero";
import { Method } from "./Method";
import { Mixer } from "./Mixer";
import { Still } from "./Still";
import { Worlds } from "./Worlds";
import { faqLd, siteLd } from "./structured";
import { JsonLd } from "./JsonLd";
import s from "./landing.module.css";

/* eslint-disable @next/next/no-img-element -- pixel art must not be resampled */

export function Landing({ locale }: { locale: Locale }) {
  const site = siteText[locale];
  const text = appText[locale];
  const fonts = [dela, gotisch, mochiy, grenze, zenMaru].map((f) => f.variable).join(" ");
  return (
    <div className={`${s.landing} ${fonts}`}>
      <a href="#worlds" className="skip-link">
        {site.skip}
      </a>
      <Header locale={locale} site={site} />
      <main>
        <Hero locale={locale} names={text.worlds} title={site.hero.title} text={site.hero.text} pick={site.hero.pick} script={posterScript("tokyo", true)} />
        <Day title={site.day.title} beats={site.day.beats} hint={site.day.hint} />
        <Worlds locale={locale} site={site} />
        <Mixer {...site.mixer} none={text.sound.none} styles={text.styles} ambience={text.ambience} />
        <Breaks {...site.breaks} />

        <section className={s.own}>
          <div className={s.tape} aria-hidden="true">
            <img src="/art/cassette.webp" alt="" width={148} height={96} loading="lazy" />
            <i />
            <i />
          </div>
          <div className={s.ownWords}>
            <h2>{site.own.title}</h2>
            <p>{site.own.text}</p>
            <p className={s.note}>{site.own.note}</p>
          </div>
        </section>

        <Method text={site.method} />

        <section className={s.made}>
          <img src="/art/closeup.webp" alt="" width={112} height={84} loading="lazy" />
          <div>
            <h2>{site.made.title}</h2>
            <p>{site.made.text}</p>
            <Link href={href(locale, "/credits")}>{site.made.link}</Link>
          </div>
        </section>

        <section id="questions" className={s.faq}>
          <h2>{site.faq.title}</h2>
          <div>
            {site.faq.items.map((x) => (
              <details key={x.q}>
                <summary>{x.q}</summary>
                <p>{x.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={s.end}>
          <div className={s.endPicture} aria-hidden="true">
            <Still id="dark-fantasy/knights-rest" />
          </div>
          <h2>{site.end.title}</h2>
          <div className={s.doors}>
            {WORLDS.map((w) => (
              <Link key={w} href={href(locale, `/${w}`)} className={s.door} data-world={w} data-phase="focus">
                {text.worlds[w]}
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer locale={locale} site={site} />
      <JsonLd data={siteLd(locale, site)} />
      <JsonLd data={faqLd(site.faq.items)} />
    </div>
  );
}
