import Link from "next/link";
import { SITE_NAME } from "@/content/site";
import { type Locale, appText, href } from "@/i18n";
import type { SiteText } from "@/i18n/site";
import { Tomato } from "@/ui/Tomato";
import { Running } from "./Running";
import { Who } from "./Who";
import s from "./chrome.module.css";

/** Top of every page except the worlds, which have their own bar. */
export function Header({ locale, site, path = "/" }: { locale: Locale; site: SiteText; path?: `/${string}` }) {
  const other: Locale = locale === "en" ? "es" : "en";
  const home = href(locale);
  return (
    <header className={s.header}>
      <Link href={home} className={s.brand}>
        <Tomato size={32} />
        {SITE_NAME}
      </Link>
      <nav className={s.nav} aria-label={site.nav.label}>
        <Running locale={locale} text={site.nav} worlds={appText[locale].worlds} />
        <a href={`${home}#worlds`}>{site.nav.worlds}</a>
        <a href={`${home}#sound`}>{site.nav.sound}</a>
        <a href={`${home}#method`}>{site.nav.method}</a>
        <a href={`${home}#questions`}>{site.nav.questions}</a>
        <Who locale={locale} text={site.nav} />
        {/* a full page load: each language is its own document */}
        <a href={href(other, path)} hrefLang={other} lang={other} className={s.language}>
          {site.footer.language}
        </a>
      </nav>
    </header>
  );
}

export function Footer({ locale, site, path = "/" }: { locale: Locale; site: SiteText; path?: `/${string}` }) {
  const other: Locale = locale === "en" ? "es" : "en";
  const text = appText[locale];
  return (
    <footer className={s.footer}>
      <div className={s.columns}>
        <Link href={href(locale)} className={s.brand}>
          <Tomato size={32} />
          {SITE_NAME}
        </Link>
        <div>
          <h2>{site.footer.worlds}</h2>
          <ul>
            {(["tokyo", "dark-fantasy", "anime"] as const).map((w) => (
              <li key={w}>
                <Link href={href(locale, `/${w}`)}>{text.worlds[w]}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>{site.footer.site}</h2>
          <ul>
            <li>
              <Link href={href(locale, "/credits")}>{site.footer.licences}</Link>
            </li>
            <li>
              <Link href={href(locale, "/privacy")}>{site.footer.privacy}</Link>
            </li>
            <li>
              <a href={href(other, path)} hrefLang={other} lang={other}>
                {site.footer.language}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p>{site.footer.art.replace("{name}", SITE_NAME)}</p>
    </footer>
  );
}
