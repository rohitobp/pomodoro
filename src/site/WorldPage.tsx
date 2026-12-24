import "@/ui/worlds.css";
import type { World } from "@/content/worlds";
import { type Locale, appText } from "@/i18n";
import { WorldApp } from "@/world/WorldApp";
import { posterScript } from "@/world/poster-script";

export function WorldPage({ world, locale }: { world: World; locale: Locale }) {
  return (
    <main>
      <WorldApp world={world} locale={locale} text={appText[locale]} script={posterScript(world)} about={appText[locale].bar.about} />
      <section id="about" style={{ minHeight: "60vh" }} />
    </main>
  );
}
