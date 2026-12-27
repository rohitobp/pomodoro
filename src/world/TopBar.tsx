"use client";
import Link from "next/link";
import { useStore } from "@/state/persisted";
import { setSound, sound } from "@/state/sound";
import { href } from "@/i18n";
import { LanguageSelect } from "@/ui/LanguageSelect";
import { Icon, type IconName } from "@/ui/icons";
import { IconButton } from "@/ui/kit";
import { Tomato } from "@/ui/Tomato";
import { useHere } from "./context";
import { ProfileButton } from "./ProfileButton";
import { useBlocked, useFullscreen } from "./hooks";
import s from "./topbar.module.css";
import kit from "@/ui/kit.module.css";

export type PanelName = "worlds" | "scenes" | "sound" | "stats" | "settings" | "profile" | "level" | "account";

export function TopBar({ open, quiet, onOpen }: { open: PanelName | null; /** No news for now. */ quiet: boolean; onOpen: (p: PanelName) => void }) {
  const { world, locale, text } = useHere();
  const muted = useStore(sound, (v) => v.muted);
  const blocked = useBlocked();
  const full = useFullscreen();
  const tab = (name: PanelName, icon: IconName, label: string) => (
    <button type="button" className={`${kit.button} ${s.tab}`} aria-expanded={open === name} aria-label={label} title={label} onClick={() => onOpen(name)} data-panel={name}>
      <Icon name={icon} />
      <span className={s.word}>{label}</span>
    </button>
  );
  return (
    <header className={s.bar}>
      <div className={s.group}>
        <Link href={href(locale)} prefetch={false} className={`${kit.button} ${kit.icon} ${s.home}`} aria-label={text.bar.home} title={text.bar.home}>
          <Tomato size={32} />
        </Link>
        <button type="button" className={`${kit.button} ${s.world}`} aria-expanded={open === "worlds"} aria-label={`${text.worlds[world]}. ${text.bar.worlds}`} title={text.bar.worlds} onClick={() => onOpen("worlds")} data-panel="worlds">
          {text.worlds[world]}
          <Icon name="down" />
        </button>
      </div>
      <nav className={s.group} aria-label={text.bar.settings}>
        {tab("scenes", "picture", text.bar.scenes)}
        <span className={s.soundTab}>
          <IconButton icon={muted ? "mute" : "sound"} label={muted ? text.bar.unmute : text.bar.mute} data-mute="" aria-pressed={muted} onClick={() => setSound({ muted: !muted })} />
          {blocked && !muted && (
            <button type="button" className={s.blocked} onClick={() => setSound({ muted: false })}>
              {text.bar.soundBlocked}
            </button>
          )}
        </span>
        {tab("sound", "note", text.bar.sound)}
        {tab("stats", "chart", text.bar.stats)}
        {tab("settings", "gear", text.bar.settings)}
        {full.possible && <IconButton icon={full.on ? "shrink" : "expand"} label={full.on ? text.bar.exitFullscreen : text.bar.fullscreen} className={s.full} onClick={full.toggle} />}
        <LanguageSelect locale={locale} path={`/${world}`} label={text.bar.language} className={s.language} />
        {/* the level and the account are reached from the profile */}
        <ProfileButton open={open === "profile" || open === "level" || open === "account"} quiet={quiet} onOpen={() => onOpen("profile")} />
      </nav>
    </header>
  );
}
