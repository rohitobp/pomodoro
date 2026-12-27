"use client";
import { type Locale, href } from "@/i18n";
import { Icon } from "./icons";
import kit from "./kit.module.css";

const NAMES: Record<Locale, string> = { en: "English", es: "Español" };

/** Each language is its own document, so choosing one loads the page again in that language. */
export function LanguageSelect({ locale, path, label, className = "" }: { locale: Locale; path: `/${string}`; label: string; className?: string }) {
  return (
    <span className={`${kit.select} ${className}`} data-language="">
      <Icon name="globe" size={18} />
      {/* the browser may remember the last choice when somebody comes back, so the value always follows the page */}
      <select value={locale} aria-label={label} title={label} autoComplete="off" onChange={(e) => location.assign(href(e.target.value as Locale, path))}>
        {(Object.keys(NAMES) as Locale[]).map((l) => (
          <option key={l} value={l} lang={l}>
            {NAMES[l]}
          </option>
        ))}
      </select>
      <Icon name="down" size={12} />
    </span>
  );
}
