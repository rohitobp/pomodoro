import "server-only";
import type { Playlist } from "@/music/types";
import { APP_SECRET, GOOGLE, SPOTIFY } from "../settings";

export type Service = "spotify" | "youtube";

type Def = {
  id?: string;
  secret?: string;
  authorize: string;
  token: string;
  scopes: string[];
  extra?: Record<string, string>;
  /** Where to withdraw the permission, if the service offers it. */
  revoke?: string;
  playlists(token: string): Promise<Playlist[]>;
};

export class ServiceError extends Error {
  constructor(readonly status: number) {
    super(`The music service answered ${status}`);
  }
}

async function get<T>(url: string, token: string): Promise<T> {
  const r = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!r.ok) throw new ServiceError(r.status);
  return (await r.json()) as T;
}

type SpotifyPage = { items: ({ id: string; name: string; images: { url: string }[] | null } | null)[] };
type YoutubePage = { items?: { id: string; snippet: { title: string; thumbnails?: Record<string, { url: string }> } }[] };

export const SERVICES: Record<Service, Def> = {
  spotify: {
    ...SPOTIFY,
    authorize: "https://accounts.spotify.com/authorize",
    token: "https://accounts.spotify.com/api/token",
    // the first three are what the player in the page needs, the last two find and start your playlists
    scopes: ["streaming", "user-read-email", "user-read-private", "user-modify-playback-state", "playlist-read-private"],
    async playlists(token) {
      const page = await get<SpotifyPage>("https://api.spotify.com/v1/me/playlists?limit=50", token);
      return page.items.flatMap((p) => (p ? [{ id: p.id, name: p.name, image: p.images?.at(-1)?.url ?? null, link: `https://open.spotify.com/playlist/${p.id}` }] : []));
    },
  },
  youtube: {
    ...GOOGLE,
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    revoke: "https://oauth2.googleapis.com/revoke",
    scopes: ["https://www.googleapis.com/auth/youtube.readonly"],
    // needed to receive a lasting permission
    extra: { access_type: "offline", prompt: "consent" },
    async playlists(token) {
      const page = await get<YoutubePage>("https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=50", token);
      return (page.items ?? []).map((p) => ({ id: p.id, name: p.snippet.title, image: p.snippet.thumbnails?.default?.url ?? null, link: `https://www.youtube.com/playlist?list=${p.id}` }));
    },
  },
};

export const isService = (s: string): s is Service => s === "spotify" || s === "youtube";
/** Whether the owner of the site has set this service up. */
export const canLink = (s: Service) => !!(APP_SECRET && SERVICES[s].id && SERVICES[s].secret);
