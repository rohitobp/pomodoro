"use client";
import { type ReactNode, useState } from "react";
import { fill } from "@/i18n";
import { useJourney } from "@/level/store";
import { titleName, wearing } from "@/level/titles";
import { type Me, useMe } from "@/state/me";
import { useStore } from "@/state/persisted";
import { prefs } from "@/state/prefs";
import { leave } from "@/state/sync";
import { Icon, type IconName } from "@/ui/icons";
import { Button } from "@/ui/kit";
import type { Tab } from "./Account";
import { useHere } from "./context";
import { Panel } from "./Panel";
import type { PanelName } from "./TopBar";
import s from "./profile.module.css";
import p from "./panel.module.css";

type Props = { onGo: (to: PanelName) => void; onAccount: (tab: Tab) => void; onClose: () => void };

/** The menu behind the profile button: who you are here and everything that belongs to you. */
export function ProfilePanel(props: Props) {
  const { text } = useHere();
  const me = useMe();
  return (
    <Panel name="profile" title={text.profile.title} onClose={props.onClose}>
      {me?.accounts && (me.user ? <Member user={me.user} {...props} /> : <Guest {...props} />)}
    </Panel>
  );
}

function Guest({ onGo, onAccount }: Props) {
  const { text } = useHere();
  const t = text.profile;
  return (
    <>
      <div className={s.who}>
        <span className={s.face} data-guest>
          <Icon name="user" size={36} />
        </span>
        <div>
          <h3>{t.guest}</h3>
          <p className={p.hint}>{t.guestHint}</p>
        </div>
      </div>
      <section className={p.section}>
        <h3>{t.with}</h3>
        <ul className={s.gifts}>
          {t.gifts.map((x) => (
            <li key={x}>
              <Icon name="check" size={12} />
              {x}
            </li>
          ))}
        </ul>
        <div className={p.stack}>
          <Button primary onClick={() => onAccount("join")}>
            {text.account.join}
          </Button>
          <Button onClick={() => onAccount("in")}>{text.account.signIn}</Button>
        </div>
      </section>
      <nav className={p.stack} aria-label={t.menu}>
        <Item icon="gear" onClick={() => onGo("settings")}>
          {text.settings.title}
        </Item>
      </nav>
    </>
  );
}

function Member({ user, onGo }: Props & { user: NonNullable<Extract<Me, { accounts: true }>["user"]> }) {
  const { world, locale, text } = useHere();
  const t = text.profile;
  const j = useJourney();
  const { title, level } = useStore(prefs);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const n = new Intl.NumberFormat(locale);
  const out = async () => {
    setBusy(true);
    setWrong(!!(await leave()));
    setBusy(false);
  };
  return (
    <>
      <div className={s.who}>
        <span className={s.face} aria-hidden="true">
          {user.email[0].toUpperCase()}
        </span>
        <div>
          {level && <h3>{titleName(wearing(title, j, world), text)}</h3>}
          <p className={level ? p.hint : undefined}>{user.email}</p>
        </div>
      </div>
      {level && (
        <div>
          <p className={s.level}>
            <b>{fill(text.level.short, { n: j.level })}</b>
            <span>{fill(text.level.points, { into: n.format(j.into), need: n.format(j.need), next: j.level + 1 })}</span>
          </p>
          <div className={s.bar} style={{ "--done": j.into / j.need } as React.CSSProperties} />
        </div>
      )}
      <nav className={p.stack} aria-label={t.menu}>
        <Item icon="star" onClick={() => onGo("level")}>
          {t.journey}
        </Item>
        <Item icon="user" onClick={() => onGo("account")}>
          {t.account}
        </Item>
        <Item icon="gear" onClick={() => onGo("settings")}>
          {text.settings.title}
        </Item>
        <Item icon="exit" disabled={busy} onClick={() => void out()}>
          {text.account.signOut}
        </Item>
      </nav>
      {wrong && (
        <p className={p.wrong} role="alert">
          {text.account.wrong.other}
        </p>
      )}
    </>
  );
}

const Item = ({ icon, disabled, onClick, children }: { icon: IconName; disabled?: boolean; onClick: () => void; children: ReactNode }) => (
  <Button className={s.item} icon={icon} disabled={disabled} onClick={onClick}>
    {children}
  </Button>
);
