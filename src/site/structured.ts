import { art, scenesOf } from "@/content/scenes";
import { SITE_NAME, SITE_URL } from "@/content/site";
import type { World } from "@/content/worlds";
import { type Locale, appText, href } from "@/i18n";
import type { SiteText } from "@/i18n/site";

const app = (locale: Locale) => ({
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  inLanguage: locale,
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
});

export const siteLd = (locale: Locale, site: SiteText) => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: SITE_NAME, url: SITE_URL, inLanguage: ["en", "es"] },
    { "@type": "WebApplication", name: SITE_NAME, url: SITE_URL + href(locale), description: site.meta.home.description, image: SITE_URL + art("tokyo/konbini", "social.jpg"), ...app(locale) },
  ],
});

export const worldLd = (locale: Locale, site: SiteText, world: World) => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebApplication", name: site.about[world].title, url: SITE_URL + href(locale, `/${world}`), description: site.meta[world].description, image: scenesOf(world).map((s) => SITE_URL + art(s.id, "social.jpg")), isPartOf: { "@id": `${SITE_URL}/#site` }, ...app(locale) },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL + href(locale) },
        { "@type": "ListItem", position: 2, name: appText[locale].worlds[world], item: SITE_URL + href(locale, `/${world}`) },
      ],
    },
  ],
});

export const faqLd = (items: readonly { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
});
