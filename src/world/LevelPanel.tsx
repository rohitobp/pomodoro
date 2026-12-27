"use client";
import { type ReactNode, useState } from "react";
import { WORLDS, type World } from "@/content/worlds";
import { fill } from "@/i18n";
import { FEATS, FEAT_IDS, RANKS } from "@/level/level";
import { useJourney } from "@/level/store";
import { type TitleId, titleName, unlocked, wearing } from "@/level/titles";
import { useStore } from "@/state/persisted";
import { prefs, setPrefs } from "@/state/prefs";
import { Icon } from "@/ui/icons";
import { Segments } from "@/ui/kit";
import { useHere } from "./context";
import { Panel } from "./Panel";
import s from "./level.module.css";
import p from "./panel.module.css";

const DAY = 86_400_000;

export function LevelPanel({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const { world, locale, text } = useHere();
  const t = text.level;
  const j = useJourney();
  const chosen = useStore(prefs, (v) => v.title);
  const [shelf, setShelf] = useState<World>(world);
  const worn = wearing(chosen, j, world);
  const n = new Intl.NumberFormat(locale);
  const got = FEAT_IDS.filter((id) => j.feats[id].done);
  const gains = [
    [j.streak > 1 ? `${t.visit}, ${fill(t.row, { n: j.streak })}` : t.visit, j.today.visit],
    [t.first, j.today.first],
    [t.focus, j.today.focus],
  ] as const;
  const letter = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });

  return (
    <Panel name="profile" title={t.title} onBack={onBack} onClose={onClose}>
      <section className={s.top}>
        <p className={s.level}>
          <span className="sr-only">{fill(t.short, { n: j.level })}</span>
          <b aria-hidden="true">{j.level}</b>
        </p>
        <div>
          <h3>{titleName(worn, text)}</h3>
          <div className={s.bar} style={{ "--done": j.into / j.need } as React.CSSProperties} />
          <p className={p.hint}>{fill(t.points, { into: n.format(j.into), need: n.format(j.need), next: j.level + 1 })}</p>
        </div>
      </section>

      <section className={p.section}>
        <h3>{t.today}</h3>
        <dl className={s.gains}>
          {gains.map(([name, points]) => (
            <div key={name} data-none={!points || undefined}>
              <dt>{name}</dt>
              <dd>{fill(t.plus, { n: points })}</dd>
            </div>
          ))}
        </dl>
        <ol className={s.week} aria-label={t.week}>
          {j.week.map(({ day, here, sessions }) => (
            <li key={day} data-here={here || undefined}>
              <span aria-hidden="true">{letter.format(day * DAY)}</span>
              <i aria-hidden="true">{sessions || ""}</i>
              <span className="sr-only">
                {long.format(day * DAY)}: {here ? t.here : t.away}
              </span>
            </li>
          ))}
        </ol>
        <p className={p.hint}>{t.how}</p>
      </section>

      <section className={p.section}>
        <h3>{t.titles}</h3>
        <p className={p.hint}>{t.titlesHint}</p>
        <Segments label={t.titles} value={shelf} onChange={setShelf} options={WORLDS.map((w) => ({ id: w, text: text.worlds[w] }))} />
        <ul className={s.rows}>
          <li>
            <Row on={!chosen || worn !== chosen} worn={t.worn} onPick={() => setPrefs({ title: "" })}>
              {t.auto}
            </Row>
          </li>
          {RANKS.map((at, i) => {
            const id: TitleId = `${shelf}:${i}`;
            return (
              <li key={id}>
                <Row on={worn === id && chosen === id} worn={t.worn} locked={unlocked(id, j) ? undefined : fill(t.locked, { n: at })} onPick={() => setPrefs({ title: id })}>
                  {titleName(id, text)}
                </Row>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={p.section}>
        <div className={s.head}>
          <h3>{t.list}</h3>
          <span className={p.hint}>{fill(t.count, { n: got.length, total: FEAT_IDS.length })}</span>
        </div>
        <p className={p.hint}>{t.featsHint}</p>
        <ul className={s.rows}>
          {[...got, ...FEAT_IDS.filter((id) => !j.feats[id].done)].map((id) => {
            const { n: so, done } = j.feats[id];
            const { of, xp } = FEATS[id];
            return (
              <li key={id}>
                <Row on={worn === `feat:${id}`} worn={t.worn} locked={done ? undefined : of > 1 ? fill(t.of, { n: so, of }) : ""} note={`${t.feats[id].how}. ${fill(t.prize, { n: xp })}.`} onPick={() => setPrefs({ title: `feat:${id}` })}>
                  {t.feats[id].name}
                </Row>
              </li>
            );
          })}
        </ul>
      </section>
    </Panel>
  );
}

/** Something to be called. `locked` says what is missing, and then it cannot be picked. */
function Row({ on, worn, locked, note, onPick, children }: { on: boolean; worn: string; locked?: string; note?: string; onPick: () => void; children: ReactNode }) {
  const inside = (
    <>
      <span>
        <b>{children}</b>
        {note && <small>{note}</small>}
      </span>
      {locked !== undefined ? (
        <em>
          {locked}
          <Icon name="lock" size={12} />
        </em>
      ) : (
        on && (
          <em data-on>
            {worn}
            <Icon name="check" size={12} />
          </em>
        )
      )}
    </>
  );
  return locked !== undefined ? (
    <div className={s.row} data-locked>
      {inside}
    </div>
  ) : (
    <button type="button" className={s.row} aria-pressed={on} onClick={onPick}>
      {inside}
    </button>
  );
}
