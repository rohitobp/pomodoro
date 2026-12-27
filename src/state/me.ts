import { useEffect, useSyncExternalStore } from "react";
import { type Access, FREE, NO_ACCOUNTS } from "@/content/access";
import { persisted, useStore } from "./persisted";

export type Me = { accounts: false } | { accounts: true; google: boolean; mail: boolean; user: { email: string; password: boolean } | null; access: Access };

/** Whether someone signed in on this browser. It is known at once, before the server answers. */
export const signed = persisted<boolean>("signed", false, (raw) => raw === true);

let me: Me | null = null;
let asking: Promise<Me | null> | undefined;
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => void subs.delete(fn);
};

export function askMe(again = false): Promise<Me | null> {
  if (again) asking = undefined;
  return (asking ??= fetch("/api/me")
    .then((r) => (r.ok ? (r.json() as Promise<Me>) : null))
    .catch(() => null)
    .then((found) => {
      if (found) me = found;
      else asking = undefined;
      subs.forEach((f) => f());
      return found;
    }));
}

const now = () => me;
const none = () => null;
/** Null until the server has answered. */
export function useMe(): Me | null {
  useEffect(() => void askMe(), []);
  return useSyncExternalStore(subscribe, now, none);
}

/** What is open to the person on this browser, or null while that is not known. */
export function useAccess(): Access | null {
  const inside = useStore(signed);
  const m = useMe();
  if (!m) return null;
  if (!m.accounts) return NO_ACCOUNTS;
  return m.user ? m.access : inside ? null : FREE;
}

/** Whether the person on this browser has signed in. "off": this site has no accounts. Null while it is not known. */
export function useWho(): "in" | "out" | "off" | null {
  const inside = useStore(signed);
  const m = useMe();
  if (m && !m.accounts) return "off";
  return m?.user || inside ? "in" : m ? "out" : null;
}
