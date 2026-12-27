import "@/ui/worlds.css";
import type { World } from "@/content/worlds";
import { askForFaces } from "@/fonts/faces";
import { type Locale, appText } from "@/i18n";
import { siteText } from "@/i18n/site";
import { WorldApp } from "@/world/WorldApp";
import { posterScript } from "@/world/poster-script";
import { JsonLd } from "./JsonLd";
import { worldLd } from "./structured";

/** Nothing but the timer and its scene. What there is to read about the site is on the home page. */
export function WorldPage({ world, locale }: { world: World; locale: Locale }) {
  askForFaces(world);
  const site = siteText[locale];
  return (
    <main>
      <header className="sr-only">
        <h1>{site.about[world].title}</h1>
        <p>{site.about[world].lead}</p>
      </header>
      <WorldApp world={world} locale={locale} text={appText[locale]} script={posterScript(world)} />
      <JsonLd data={worldLd(locale, site, world)} />
    </main>
  );
}
