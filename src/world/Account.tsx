"use client";
import { type FormEvent, type ReactNode, useEffect, useId, useState } from "react";
import { fill, href } from "@/i18n";
import { type Me, useMe } from "@/state/me";
import { arrive, erase, post } from "@/state/sync";
import { Button, Field, Segments } from "@/ui/kit";
import { useHere } from "./context";
import { Panel } from "./Panel";
import kit from "@/ui/kit.module.css";
import s from "./panel.module.css";

/** How someone comes back to the page: from Google, or from the link in an email. */
export type Return = { kind: string; token: string | null; error: string | null };
type View = "in" | "join" | "forgot" | "sent" | "confirm" | "new";

/** Words for the answers of the server. */
const WHY = {
  INVALID_EMAIL_OR_PASSWORD: "entry",
  INVALID_PASSWORD: "password",
  USER_ALREADY_EXISTS: "taken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "taken",
  PASSWORD_TOO_SHORT: "short",
  PASSWORD_TOO_LONG: "short",
  PASSWORD_GUESSABLE: "guess",
  EMAIL_NOT_VERIFIED: "confirm",
  TOKEN_EXPIRED: "link",
  token_expired: "link",
  invalid_token: "link",
  INVALID_EMAIL: "email",
  TOO_MANY: "wait",
  INVALID_TOKEN: "link",
  SESSION_EXPIRED: "stale",
  SESSION_NOT_FRESH: "stale",
  account_not_linked: "linked",
} as const;

export type Tab = "in" | "join";

/** Signing in and joining, and for someone who is already inside, what can be done with the account. */
export function AccountPanel({ tab, back, scene, onIn, onBack, onClose }: { tab: Tab; back: Return | null; /** The scene that brought them here. */ scene: string | null; onIn: () => void; onBack: () => void; onClose: () => void }) {
  const { text } = useHere();
  const me = useMe();
  return (
    <Panel name="profile" title={text.account.title} onBack={onBack} onClose={onClose}>
      {me?.accounts && <section className={s.section}>{me.user ? <Inside user={me.user} /> : <Outside me={me} tab={tab} back={back} scene={scene} onIn={onIn} />}</section>}
    </Panel>
  );
}

function useTask() {
  const { text } = useHere();
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const t = text.account.wrong;
  const explain = (code: string | null) => setWrong(code && t[WHY[code as keyof typeof WHY] ?? "other"]);
  const run = async (job: () => Promise<string | null>) => {
    setBusy(true);
    explain(null);
    explain(await job());
    setBusy(false);
  };
  return { busy, wrong, explain, run };
}

const Wrong = ({ children }: { children: ReactNode }) => (
  <p className={s.wrong} role="alert">
    {children}
  </p>
);

function Outside({ me, tab, back, scene, onIn }: { me: Extract<Me, { accounts: true }>; tab: Tab; back: Return | null; scene: string | null; onIn: () => void }) {
  const { world, locale, text } = useHere();
  const t = text.account;
  const id = useId();
  // where someone whose link has expired can ask for another
  const again: View = me.mail ? "forgot" : "in";
  const [view, setView] = useState<View>(back?.kind !== "reset" ? (back ? "in" : tab) : back.token ? "new" : again);
  const [changed, setChanged] = useState(false);
  const [seen, setSeen] = useState(false);
  const { busy, wrong, explain, run } = useTask();
  const home = href(locale, `/${world}`);
  const go = (v: View) => {
    setView(v);
    explain(null);
  };
  const failure = back?.error;
  useEffect(() => {
    if (failure) explain(failure);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said once, when the person comes back
  }, [failure]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    void run(async () => {
      if (view === "forgot") {
        const r = await post("request-password-reset", { email, redirectTo: `${home}?account=reset` });
        if (r.ok) go("sent");
        return r.ok ? null : r.code;
      }
      if (view === "new") {
        const r = await post("reset-password", { token: back!.token, newPassword: password });
        if (r.ok) {
          setChanged(true);
          go("in");
        } else if (r.code === "INVALID_TOKEN") setView(again);
        return r.ok ? null : r.code;
      }
      const r = await post(view === "join" ? "sign-up/email" : "sign-in/email", { email, password, ...(view === "join" && { name: "" }), callbackURL: `${home}?account=in${scene ? `&scene=${scene}` : ""}` });
      if (!r.ok) return r.code;
      // with a mail server the address has to be confirmed before going in
      if (view === "join" && !r.body.token) return go("confirm"), null;
      await arrive();
      onIn();
      return null;
    });
  };
  const by = () =>
    void run(async () => {
      const r = await post("sign-in/social", { provider: "google", callbackURL: `${home}?account=in${scene ? `&scene=${scene}` : ""}`, errorCallbackURL: `${home}?account=failed` });
      if (!r.ok || !r.body.url) return r.ok ? "OTHER" : r.code;
      location.assign(r.body.url);
      return null;
    });

  if (view === "sent" || view === "confirm")
    return (
      <>
        <p role="status">{view === "sent" ? t.sent : t.confirmSent}</p>
        <p className={s.hint}>{t.resend}</p>
        <Button onClick={() => go("in")}>{t.back}</Button>
      </>
    );
  const asksPassword = view !== "forgot";
  const door = view === "in" || view === "join";
  return (
    <>
      {scene && door && !changed && <p className={s.notice}>{t.forScene}</p>}
      {door && <Segments label={t.title} value={view} onChange={go} options={[{ id: "in", text: t.signIn }, { id: "join", text: t.join }]} />}
      <p className={changed ? s.notice : s.hint} role={changed ? "status" : undefined}>
        {changed ? t.changed : view === "new" ? t.choose : view === "forgot" ? t.forgotHint : view === "join" ? t.lead : t.welcome}
      </p>
      {door && me.google && (
        <>
          <Button disabled={busy} onClick={by}>
            {fill(t.with, { service: "Google" })}
          </Button>
          <p className={s.or}>{t.or}</p>
        </>
      )}
      <form className={s.stack} onSubmit={submit}>
        {view !== "new" && (
          <>
            <label htmlFor={`${id}-email`}>{t.email}</label>
            <Field id={`${id}-email`} name="email" type="email" autoComplete={view === "in" ? "username" : "email"} required maxLength={200} />
          </>
        )}
        {asksPassword && (
          <>
            <label htmlFor={`${id}-password`}>{view === "new" ? t.newPassword : t.password}</label>
            <div className={s.secret}>
              <Field id={`${id}-password`} name="password" type={seen ? "text" : "password"} autoComplete={view === "in" ? "current-password" : "new-password"} required minLength={view === "in" ? undefined : 10} maxLength={200} aria-describedby={view === "in" ? undefined : `${id}-long`} />
              <Button aria-pressed={seen} onClick={() => setSeen(!seen)}>
                {seen ? t.hide : t.show}
              </Button>
            </div>
            {view !== "in" && (
              <p className={s.hint} id={`${id}-long`}>
                {t.long}
              </p>
            )}
          </>
        )}
        {wrong && <Wrong>{wrong}</Wrong>}
        <Button primary type="submit" disabled={busy}>
          {view === "in" ? t.signIn : view === "join" ? t.join : view === "forgot" ? t.send : t.save}
        </Button>
      </form>
      {view === "in" && me.mail && <Button onClick={() => go("forgot")}>{t.forgot}</Button>}
      {view === "forgot" && <Button onClick={() => go("in")}>{t.back}</Button>}
    </>
  );
}

function Inside({ user }: { user: { email: string; password: boolean } }) {
  const { text } = useHere();
  const t = text.account;
  const id = useId();
  const [open, setOpen] = useState<"password" | "remove" | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const { busy, wrong, explain, run } = useTask();
  const turn = (to: typeof open) => {
    explain(null);
    setSaid(null);
    setOpen(to);
  };
  return (
    <>
      <p style={{ overflowWrap: "anywhere" }}>{fill(t.as, { email: user.email })}</p>
      <p className={s.hint}>{t.kept}</p>
      {said && (
        <p className={s.notice} role="status">
          {said}
        </p>
      )}
      <div className={s.stack}>
        {user.password && open !== "password" && <Button onClick={() => turn("password")}>{t.change}</Button>}
        <Button
          disabled={busy}
          onClick={() =>
            void run(async () => {
              setSaid(null);
              const r = await post("revoke-other-sessions");
              if (r.ok) setSaid(t.alone);
              return r.ok ? null : r.code;
            })
          }
        >
          {t.others}
        </Button>
        <a className={kit.button} href="/api/me/export" download="pomodoro.json">
          {t.copy}
        </a>
        {open !== "remove" && <Button onClick={() => turn("remove")}>{t.remove}</Button>}
      </div>
      {wrong && !open && <Wrong>{wrong}</Wrong>}
      {open === "password" && (
        <form
          className={s.stack}
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            void run(async () => {
              const r = await post("change-password", { currentPassword: String(form.get("password") ?? ""), newPassword: String(form.get("new") ?? ""), revokeOtherSessions: true });
              if (!r.ok) return r.code;
              turn(null);
              setSaid(t.renewed);
              return null;
            });
          }}
        >
          <label htmlFor={`${id}-now`}>{t.current}</label>
          <Field id={`${id}-now`} name="password" type="password" autoComplete="current-password" required maxLength={200} />
          <label htmlFor={`${id}-new`}>{t.newPassword}</label>
          <Field id={`${id}-new`} name="new" type="password" autoComplete="new-password" required minLength={10} maxLength={200} aria-describedby={`${id}-long`} />
          <p className={s.hint} id={`${id}-long`}>
            {t.long}
          </p>
          {wrong && <Wrong>{wrong}</Wrong>}
          <Button primary type="submit" disabled={busy}>
            {t.save}
          </Button>
          <Button onClick={() => turn(null)}>{t.cancel}</Button>
        </form>
      )}
      {open === "remove" && (
        <form
          className={s.stack}
          onSubmit={(e) => {
            e.preventDefault();
            const password = String(new FormData(e.currentTarget).get("password") ?? "");
            void run(() => erase(user.password ? password : undefined));
          }}
        >
          <p>{t.sure}</p>
          {user.password && (
            <>
              <label htmlFor={`${id}-again`}>{t.password}</label>
              <Field id={`${id}-again`} name="password" type="password" autoComplete="current-password" required maxLength={200} />
            </>
          )}
          {wrong && <Wrong>{wrong}</Wrong>}
          <Button primary type="submit" disabled={busy}>
            {t.yes}
          </Button>
          <Button onClick={() => turn(null)}>{t.no}</Button>
        </form>
      )}
    </>
  );
}
