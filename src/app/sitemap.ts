import type { MetadataRoute } from "next";
import { art, scenesOf } from "@/content/scenes";
import { SITE_URL } from "@/content/site";
import { WORLDS, isWorld } from "@/content/worlds";
import { LOCALES, href } from "@/i18n";
import { pathOf } from "@/site/metadata";

/** Every page in both languages, each pointing to its translation. */
export default function sitemap(): MetadataRoute.Sitemap {
  return (["home", ...WORLDS, "credits", "privacy"] as const).flatMap((page) => {
    const path = pathOf(page);
    const languages = Object.fromEntries(LOCALES.map((l) => [l, SITE_URL + href(l, path)]));
    const images = isWorld(page) ? scenesOf(page).map((s) => SITE_URL + art(s.id, "social.jpg")) : undefined;
    return LOCALES.map((l) => ({ url: SITE_URL + href(l, path), alternates: { languages }, priority: page === "home" ? 1 : isWorld(page) ? 0.9 : 0.3, ...(images ? { images } : {}) }));
  });
}
