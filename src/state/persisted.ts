import { useSyncExternalStore } from "react";

/** A value kept in this browser and shared between open tabs. */
export type Store<T> = {
  readonly initial: T;
  get(): T;
  set(next: T | ((now: T) => T)): void;
  subscribe(fn: () => void): () => void;
};

const PREFIX = "pomodoro:";
const everything = new Set<() => void>();

/** Deletes all that the site keeps in this browser and puts every store back to its first value. */
export function forgetAll() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // storage is blocked, so nothing was kept
  }
  everything.forEach((reset) => reset());
}

export function persisted<T>(key: string, initial: T, revive: (raw: unknown) => T): Store<T> {
  const name = PREFIX + key;
  const subs = new Set<() => void>();
  let value = initial;
  let loaded = false;
  const parse = (text: string | null) => {
    if (!text) return initial;
    try {
      return revive(JSON.parse(text));
    } catch {
      return initial;
    }
  };
  everything.add(() => {
    if (Object.is(value, initial)) return;
    value = initial;
    subs.forEach((f) => f());
  });
  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      value = parse(localStorage.getItem(name));
    } catch {
      // storage can be blocked; the app then works for this visit only
    }
    window.addEventListener("storage", (e) => {
      if (e.key !== name && e.key !== null) return;
      value = parse(e.key === null ? null : e.newValue);
      subs.forEach((f) => f());
    });
  };
  return {
    initial,
    get() {
      load();
      return value;
    },
    set(next) {
      load();
      const v = typeof next === "function" ? (next as (now: T) => T)(value) : next;
      if (Object.is(v, value)) return;
      value = v;
      try {
        localStorage.setItem(name, JSON.stringify(v));
      } catch {
        // full or blocked
      }
      subs.forEach((f) => f());
    },
    subscribe(fn) {
      load();
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

const same = <T>(v: T) => v;
/** Read a store in a component. During hydration it gives the same value as the server did. */
export function useStore<T, S = T>(store: Store<T>, select: (v: T) => S = same as unknown as (v: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.initial),
  );
}
