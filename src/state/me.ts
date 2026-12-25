import { useEffect, useSyncExternalStore } from "react";
import { type Access, FREE } from "@/content/access";
import { persisted, useStore } from "./persisted";

export type Me = { accounts: false } | { accounts: true; google: boolean; spotify: boolean; mail: boolean; user: { email: string; password: boolean } | null; access: Access };

/** Whether someone signed in on this browser. Only then do the pages ask the server who it is. */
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

/** What is open to the person on this browser, or null while someone is signed in and the answer is on its way. */
export function useAccess(): Access | null {
  const inside = useStore(signed);
  useEffect(() => {
    if (inside) void askMe();
  }, [inside]);
  const m = useSyncExternalStore(subscribe, now, none);
  return m?.accounts && m.user ? m.access : inside && !m ? null : FREE;
}
