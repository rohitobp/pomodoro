"use client";
import { type ReactNode, useEffect, useRef } from "react";
import { IconButton } from "@/ui/kit";
import { useHere } from "./context";
import s from "./panel.module.css";

/** Side panel on wide screens, bottom sheet on phones. The scene and the timer stay usable behind it. */
export function Panel({ name, title, onBack, onClose, children }: { /** The button of the bar that opens it. */ name: string; title: string; onBack?: () => void; onClose: () => void; children: ReactNode }) {
  const { text } = useHere();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.querySelector<HTMLElement>(`button[data-panel="${name}"]`);
    const byKeyboard = opener?.matches(":focus-visible");
    ref.current?.focus({ preventScroll: true });
    return () => {
      // give the focus back to people who use the keyboard, unless it already moved on to something else
      const at = document.activeElement;
      if (byKeyboard && (!at || at === document.body || !at.isConnected)) opener?.focus({ preventScroll: true });
    };
  }, [name]);
  return (
    <div ref={ref} className={s.panel} role="dialog" aria-label={title} tabIndex={-1}>
      <header className={s.head}>
        {onBack && <IconButton icon="left" label={text.account.back} onClick={onBack} />}
        <h2>{title}</h2>
        <IconButton icon="close" label={text.bar.close} onClick={onClose} />
      </header>
      <div className={s.body}>{children}</div>
    </div>
  );
}
