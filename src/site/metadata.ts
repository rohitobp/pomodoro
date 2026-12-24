import type { Metadata, Viewport } from "next";
import { art, scenesOf } from "@/content/scenes";
import { SITE_NAME, SITE_URL } from "@/content/site";
import type { World } from "@/content/worlds";
import { type Locale, appText, fill, href } from "@/i18n";
import { siteText } from "@/i18n/site";

type Page = "home" | World | "credits" | "privacy";
export const pathOf = (p: Page): `/${string}` => (p === "home" ? "/" : `/${p}`);

/** Title, description, addresses in both languages and the social image of a page. */
export function metadataFor(page: Page, locale: Locale): Metadata {
  const { title, description } = siteText[locale].meta[page];
  const path = pathOf(page);
  const full = `${title} | ${SITE_NAME}`;
  const world: World = page === "dark-fantasy" || page === "anime" ? page : "tokyo";
  const scene = scenesOf(world)[0].id;
  const image = { url: art(scene, "social.jpg"), width: 1200, height: 630, alt: fill(siteText[locale].meta.socialAlt, { scene: appText[locale].scenes[scene].name }) };
  return {
    metadataBase: new URL(SITE_URL),
    title: full,
    description,
    applicationName: SITE_NAME,
    alternates: { canonical: href(locale, path), languages: { en: href("en", path), es: href("es", path), "x-default": href("en", path) } },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: href(locale, path), locale: locale === "en" ? "en_US" : "es_ES", alternateLocale: locale === "en" ? "es_ES" : "en_US", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

const COLORS: Record<World, string> = { tokyo: "#12161d", "dark-fantasy": "#15110e", anime: "#1d2a52" };
export const viewportFor = (page: Page): Viewport => ({ themeColor: page in COLORS ? COLORS[page as World] : "#0b0e14", colorScheme: "dark", viewportFit: "cover", width: "device-width", initialScale: 1 });
