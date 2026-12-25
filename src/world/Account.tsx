"use client";
import { type FormEvent, type ReactNode, useEffect, useId, useState } from "react";
import { fill, href } from "@/i18n";
import type { Me } from "@/state/me";
import { arrive, erase, leave, post } from "@/state/sync";
import { Button, Field } from "@/ui/kit";
import { useHere } from "./context";
import kit from "@/ui/kit.module.css";
import s from "./panel.module.css";

/** How someone comes back to the page: from Google or Spotify, or from the link in an email. */
export type Return = { kind: string; token: string | null; error: string | null };
type View = "in" | "join" | "forgot" | "sent" | "new";

/** Words for the answers of the server. */
const WHY = {
  INVALID_EMAIL_OR_PASSWORD: "entry",
  INVALID_PASSWORD: "password",
  USER_ALREADY_EXISTS: "taken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "taken",
  PASSWORD_TOO_SHORT: "short",
  PASSWORD_TOO_LONG: "short",
  INVALID_EMAIL: "email",
  TOO_MANY: "wait",
  INVALID_TOKEN: "link",
  SESSION_EXPIRED: "stale",
  SESSION_NOT_FRESH: "stale",
  account_not_linked: "linked",
} as const;

export function Account({ me, back }: { me: Extract<Me, { accounts: true }>; back: Return | null }) {
  const { text } = useHere();
  return (
    <section className={s.section} id="account">
      <h3>{text.account.title}</h3>
      {me.user ? <Inside user={me.user} /> : <Outside me={me} back={back} />}
    </section>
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

function Outside({ me, back }: { me: Extract<Me, { accounts: true }>; back: Return | null }) {
  const { world, locale, text } = useHere();
  const t = text.account;
  const id = useId();
  // where someone whose link has expired can ask for another
  const again: View = me.mail ? "forgot" : "in";
  const [view, setView] = useState<View>(back?.kind !== "reset" ? "in" : back.token ? "new" : again);
  const [changed, setChanged] = useState(false);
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
      const r = await post(view === "join" ? "sign-up/email" : "sign-in/email", { email, password, ...(view === "join" && { name: "" }) });
      if (!r.ok) return r.code;
      await arrive();
      return null;
    });
  };
  const by = (provider: "google" | "spotify") =>
    void run(async () => {
      const r = await post("sign-in/social", { provider, callbackURL: `${home}?account=in`, errorCallbackURL: `${home}?account=failed` });
      if (!r.ok || !r.body.url) return r.ok ? "OTHER" : r.code;
      location.assign(r.body.url);
      return null;
    });

  if (view === "sent")
    return (
      <>
        <p role="status">{t.sent}</p>
        <Button onClick={() => go("in")}>{t.back}</Button>
      </>
    );
  const asksPassword = view !== "forgot";
  return (
    <>
      <p className={changed ? s.notice : s.hint} role={changed ? "status" : undefined}>
        {changed ? t.changed : view === "new" ? t.choose : view === "forgot" ? t.forgotHint : t.lead}
      </p>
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
            <Field id={`${id}-password`} name="password" type="password" autoComplete={view === "in" ? "current-password" : "new-password"} required minLength={view === "in" ? undefined : 10} maxLength={200} aria-describedby={view === "in" ? undefined : `${id}-long`} />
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
      {view !== "new" && (
        <div className={s.stack}>
          <Button onClick={() => go(view === "in" ? "join" : "in")}>{view === "in" ? t.toJoin : view === "join" ? t.toSignIn : t.back}</Button>
          {view === "in" && me.mail && <Button onClick={() => go("forgot")}>{t.forgot}</Button>}
          {view !== "forgot" && me.google && <Button disabled={busy} onClick={() => by("google")}>{fill(t.with, { service: "Google" })}</Button>}
          {view !== "forgot" && me.spotify && <Button disabled={busy} onClick={() => by("spotify")}>{fill(t.with, { service: "Spotify" })}</Button>}
        </div>
      )}
    </>
  );
}

function Inside({ user }: { user: { email: string; password: boolean } }) {
  const { text } = useHere();
  const t = text.account;
  const id = useId();
  const [sure, setSure] = useState(false);
  const { busy, wrong, run } = useTask();
  return (
    <>
      <p style={{ overflowWrap: "anywhere" }}>{fill(t.as, { email: user.email })}</p>
      <p className={s.hint}>{t.kept}</p>
      <div className={s.stack}>
        <Button disabled={busy} onClick={() => void run(leave)}>
          {t.signOut}
        </Button>
        <a className={kit.button} href="/api/me/export" download="pomodoro.json">
          {t.copy}
        </a>
        {!sure && <Button onClick={() => setSure(true)}>{t.remove}</Button>}
      </div>
      {sure && (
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
          <Button onClick={() => setSure(false)}>{t.no}</Button>
        </form>
      )}
    </>
  );
}
