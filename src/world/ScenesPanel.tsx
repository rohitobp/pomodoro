"use client";
import Link from "next/link";
import { type Access, canUse } from "@/content/access";
import { art, scenesOf } from "@/content/scenes";
import { WORLDS } from "@/content/worlds";
import { fill, href } from "@/i18n";
import type { SceneId } from "@/scenes/registry";
import { pickScene } from "@/state/prefs";
import { Icon } from "@/ui/icons";
import { useHere } from "./context";
import { Panel } from "./Panel";
import kit from "@/ui/kit.module.css";
import s from "./panel.module.css";

/* eslint-disable @next/next/no-img-element -- small pictures made at the exact size they are shown */

export function ScenesPanel({ current, access, onJoin, onClose }: { current: SceneId; access: Access | null; /** Someone wants a scene that needs an account. */ onJoin: (id: SceneId) => void; onClose: () => void }) {
  const { world, text } = useHere();
  return (
    <Panel name="scenes" title={text.picker.title} onClose={onClose}>
      <ul className={s.scenes}>
        {scenesOf(world).map(({ id, tier }) => {
          const shut = !canUse({ id, tier }, access);
          const joins = shut && tier === "account";
          return (
          <li key={id}>
            <button type="button" className={s.scene} aria-current={id === current || undefined} data-locked={joins || undefined} disabled={shut && !joins} onClick={() => (joins ? onJoin(id) : pickScene(id))}>
              <img src={art(id, "thumb.webp")} alt="" width={480} height={300} loading="lazy" />
              <span>
                <b>{text.scenes[id].name}</b>
                {text.scenes[id].line}
                {id === current && (
                  <em>
                    <Icon name="check" size={12} />
                    {text.picker.current}
                  </em>
                )}
                {shut && (
                  <em>
                    <Icon name="lock" size={12} />
                    {joins ? text.picker.account : text.picker.plus}
                  </em>
                )}
              </span>
            </button>
          </li>
          );
        })}
      </ul>
      <OtherWorlds />
    </Panel>
  );
}

function OtherWorlds() {
  const { world, locale, text } = useHere();
  return (
    <section className={s.section}>
      <h3>{text.picker.other}</h3>
      <div className={s.others}>
        {WORLDS.filter((w) => w !== world).map((w) => (
          <Link key={w} href={href(locale, `/${w}`)} className={s.other}>
            <img src={art(scenesOf(w)[0].id, "thumb.webp")} alt="" width={480} height={300} loading="lazy" />
            {text.worlds[w]}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function WorldsPanel({ onScenes, onClose }: { onScenes: () => void; onClose: () => void }) {
  const { world, locale, text } = useHere();
  return (
    <Panel name="worlds" title={text.bar.worlds} onClose={onClose}>
      {/* on phones there is no room for the scenes in the bar */}
      <button type="button" className={`${kit.button} ${s.toScenes}`} onClick={onScenes}>
        <Icon name="picture" />
        {fill(text.bar.scenesOf, { world: text.worlds[world] })}
      </button>
      <ul className={s.scenes}>
        {WORLDS.map((w) => {
          const id = scenesOf(w)[0].id;
          return (
            <li key={w}>
              <Link href={href(locale, `/${w}`)} className={s.scene} aria-current={w === world || undefined} onClick={w === world ? onClose : undefined}>
                <img src={art(id, "thumb.webp")} alt="" width={480} height={300} loading="lazy" />
                <span>
                  <b>{text.worlds[w]}</b>
                  {scenesOf(w).map((x) => text.scenes[x.id].name).join(", ")}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href={href(locale)} prefetch={false} className={`${kit.button} ${s.toHome}`}>
        {text.bar.home}
      </Link>
    </Panel>
  );
}
