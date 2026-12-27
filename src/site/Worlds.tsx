import Link from "next/link";
import type { CSSProperties } from "react";
import { type SceneInfo, scenesOf } from "@/content/scenes";
import type { World } from "@/content/worlds";
import { type Locale, appText, href } from "@/i18n";
import type { SiteText } from "@/i18n/site";
import { Drift } from "./Drift";
import { Still } from "./Still";
import s from "./worlds.module.css";

type Props = { locale: Locale; site: SiteText };
const link = (locale: Locale, x: SceneInfo) => ({ pathname: href(locale, `/${x.world}`), query: { scene: x.slug } });

/** A pointed gothic arch as a CSS shape: two arcs that meet at the top, then straight sides. */
const ARCH = (() => {
  const rise = 30; // percent of the height taken by the arch
  const side = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * (Math.PI / 3);
    // each side is an arc whose centre lies on the opposite foot
    return [100 - 100 * Math.cos(a), rise * (1 - Math.sin(a) / Math.sin(Math.PI / 3))] as const;
  });
  const put = (x: number, y: number) => `${+x.toFixed(2)}% ${+y.toFixed(2)}%`;
  return `polygon(${[...side.map(([x, y]) => put(x, y)), ...side.slice(0, -1).reverse().map(([x, y]) => put(100 - x, y)), "100% 100%", "0 100%"].join(", ")})`;
})();

function Shot({ locale, scene, arch }: { locale: Locale; scene: SceneInfo; arch?: boolean }) {
  return (
    <Link href={link(locale, scene)} className={s.shot}>
      <span className={s.frame}>
        <span className={s.glass}>
          <Still id={scene.id} arch={arch} />
        </span>
      </span>
      <span className={s.caption}>{appText[locale].scenes[scene.id].name}</span>
    </Link>
  );
}

function Head({ world, locale, site }: Props & { world: World }) {
  return (
    <header className={s.head}>
      <h3>{appText[locale].worlds[world]}</h3>
      <p>{site.worlds[world].line}</p>
      <Link href={href(locale, `/${world}`)} className={s.go}>
        {site.worlds[world].open}
      </Link>
    </header>
  );
}

/** Each world shows its scenes in its own medium: train windows, an altarpiece and a manga page. */
export function Worlds({ locale, site }: Props) {
  return (
    <section id="worlds" className={s.worlds}>
      <h2 className={s.title}>{site.worlds.title}</h2>

      <div className={s.train}>
        <Head world="tokyo" locale={locale} site={site} />
        {/* two trains that pass each other */}
        {[0, 3].map((i) => (
          <Drift key={i} className={s.car} from={i ? -3 : 9} to={i ? 9 : -3}>
            <div className={s.windows} data-line={i || undefined}>
              {scenesOf("tokyo").slice(i, i ? undefined : 3).map((x) => (
                <Shot key={x.id} locale={locale} scene={x} />
              ))}
            </div>
          </Drift>
        ))}
      </div>

      <div className={s.altar}>
        <Head world="dark-fantasy" locale={locale} site={site} />
        <div className={s.arches} style={{ "--arch": ARCH } as CSSProperties}>
          {scenesOf("dark-fantasy").slice(0, 3).map((x) => (
            <Shot key={x.id} locale={locale} scene={x} arch />
          ))}
        </div>
        {/* the low painted panels at the foot of an altarpiece */}
        <div className={s.foot}>
          {scenesOf("dark-fantasy").slice(3).map((x) => (
            <Shot key={x.id} locale={locale} scene={x} />
          ))}
        </div>
      </div>

      <div className={s.manga}>
        <Head world="anime" locale={locale} site={site} />
        <div className={s.page}>
          {scenesOf("anime").map((x) => (
            <Shot key={x.id} locale={locale} scene={x} />
          ))}
        </div>
      </div>
    </section>
  );
}
