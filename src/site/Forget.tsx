"use client";
import { useState } from "react";
import type { PagesText } from "@/i18n/pages";
import { askAccounts, unlink } from "@/music/accounts";
import { signed } from "@/state/me";
import { forgetAll } from "@/state/persisted";
import { Button } from "@/ui/kit";
import s from "./page.module.css";

/** Deletes what the site saved on this device, after asking once. */
export function Forget({ text }: { text: PagesText["privacy"]["device"] }) {
  const [step, setStep] = useState<"idle" | "sure" | "done">("idle");
  return (
    <div className={s.forget} data-world="tokyo" data-phase="focus" aria-live="polite">
      {step === "idle" && <Button onClick={() => setStep("sure")}>{text.button}</Button>}
      {step === "sure" && (
        <>
          <p>
            {text.sure} {signed.get() && text.sureInside}
          </p>
          <Button
            primary
            onClick={() => {
              if (signed.get()) void fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
              forgetAll();
              // the permissions of linked accounts live in cookies that only the server can delete
              void askAccounts().then((a) => a && (["spotify", "youtube"] as const).forEach((s) => a[s].linked && void unlink(s)));
              setStep("done");
            }}
          >
            {text.yes}
          </Button>
          <Button onClick={() => setStep("idle")}>{text.no}</Button>
        </>
      )}
      {step === "done" && <p>{text.done}</p>}
    </div>
  );
}
