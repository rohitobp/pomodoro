import { useEffect, useSyncExternalStore } from "react";
import type { Service } from "./deck";
import type { Linking, Playlist } from "./types";

export type Accounts = Record<Service, Linking>;
type State = { accounts: Accounts | null; lists: Partial<Record<Service, Playlist[] | "failed">> };

let state: State = { accounts: null, lists: {} };
let asking: Promise<Accounts | null> | undefined;
/** Spotify only plays inside other pages for Premium accounts; the rest use the normal player. */
let onlyEmbed = false;
const subs = new Set<() => void>();
const put = (p: Partial<State>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};
const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => void subs.delete(fn);
};

export function askAccounts(): Promise<Accounts | null> {
  return (asking ??= fetch("/api/music")
    .then((r) => (r.ok ? (r.json() as Promise<Accounts>) : null))
    .catch(() => null)
    .then((accounts) => {
      if (accounts) put({ accounts });
      else asking = undefined;
      return accounts;
    }));
}

/** Whether to play with the person's own account instead of the player for everyone. */
export const playsWithAccount = async () => !onlyEmbed && !!(await askAccounts())?.spotify.linked;
export const stopUsingAccount = () => void (onlyEmbed = true);

export async function spotifyToken(): Promise<string | null> {
  const r = await fetch("/api/music/spotify/token").catch(() => null);
  if (r?.status === 401) forget("spotify");
  return r?.ok ? ((await r.json()) as { token: string }).token : null;
}

function forget(service: Service) {
  if (state.accounts) put({ accounts: { ...state.accounts, [service]: { ...state.accounts[service], linked: false } }, lists: { ...state.lists, [service]: undefined } });
}

export async function unlink(service: Service) {
  const r = await fetch(`/api/music/${service}/disconnect`, { method: "POST" }).catch(() => null);
  if (r?.ok) forget(service);
  return !!r?.ok;
}

async function askLists(service: Service) {
  const r = await fetch(`/api/music/${service}/playlists`).catch(() => null);
  if (r?.status === 401) return forget(service);
  const body = r?.ok ? ((await r.json()) as { playlists: Playlist[] }) : null;
  put({ lists: { ...state.lists, [service]: body?.playlists ?? "failed" } });
}

const EMPTY: State = { accounts: null, lists: {} };
/** The account of one service, and its playlists once it is linked. */
export function useAccount(service: Service) {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  const account = s.accounts?.[service] ?? { can: false, linked: false };
  useEffect(() => void askAccounts(), []);
  useEffect(() => {
    if (account.linked && !state.lists[service]) void askLists(service);
  }, [account.linked, service]);
  return { ...account, lists: s.lists[service] };
}
