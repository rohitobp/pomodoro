import { spotifyToken, stopUsingAccount } from "./accounts";
import type { Remote, Report } from "./deck";
import { parseSpotify } from "./links";
import { loadScript } from "./load-script";

type SdkTrack = { uri: string; name: string; artists: { name: string }[]; album: { images: { url: string; height: number | null }[] } };
type SdkState = { paused: boolean; track_window: { current_track: SdkTrack | null } };
type SdkPlayer = {
  addListener(e: "ready" | "not_ready", fn: (d: { device_id: string }) => void): void;
  addListener(e: "player_state_changed", fn: (s: SdkState | null) => void): void;
  addListener(e: "autoplay_failed", fn: () => void): void;
  addListener(e: "initialization_error" | "authentication_error" | "account_error" | "playback_error", fn: (d: { message: string }) => void): void;
  connect(): Promise<boolean>;
  disconnect(): void;
  pause(): Promise<void>;
  resume(): Promise<void>;
  nextTrack(): Promise<void>;
  previousTrack(): Promise<void>;
  setVolume(v: number): Promise<void>;
  activateElement(): Promise<void>;
};
type Sdk = { Player: new (o: { name: string; volume: number; getOAuthToken(fn: (token: string) => void): void }) => SdkPlayer };
declare global {
  interface Window {
    Spotify?: Sdk;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

let sdk: Promise<Sdk> | undefined;
const getSdk = () =>
  (sdk ??= new Promise<Sdk>((resolve, reject) => {
    if (window.Spotify) return resolve(window.Spotify);
    window.onSpotifyWebPlaybackSDKReady = () => resolve(window.Spotify!);
    loadScript("https://sdk.scdn.co/spotify-player.js").catch((e) => {
      sdk = undefined;
      reject(e);
    });
  }));

/**
 * Plays with the linked account, inside this page. It needs Spotify Premium; without it `onUnable`
 * is called and the page falls back to the player for everyone.
 * https://developer.spotify.com/documentation/web-playback-sdk
 */
export function openSpotifyAccount(link: string, name: string, report: Report, onUnable: () => void): Remote {
  const what = parseSpotify(link)!;
  let over = false;
  let started = false;
  let device = "";
  let p: SdkPlayer | undefined;
  const unable = () => {
    stopUsingAccount();
    if (!over) onUnable();
  };
  getSdk().then(
    (S) => {
      if (over) return;
      const player = new S.Player({ name, volume: 0.8, getOAuthToken: (give) => void spotifyToken().then((t) => (t ? give(t) : report.failed("account"))) });
      p = player;
      player.addListener("ready", ({ device_id }) => {
        device = device_id;
        report.ready();
      });
      player.addListener("player_state_changed", (s) => {
        if (!s) return;
        const t = s.track_window.current_track;
        if (t) {
          // the smallest cover that is still sharp at the size we show it
          const cover = [...t.album.images].sort((a, b) => (a.height ?? 0) - (b.height ?? 0)).find((i) => (i.height ?? 0) >= 160) ?? t.album.images[0];
          report.track({ title: t.name, artists: t.artists.map((a) => a.name).join(", "), cover: cover?.url ?? null, link: parseSpotify(t.uri)?.url ?? what.url });
        }
        report.state(s.paused ? "paused" : "playing");
      });
      player.addListener("autoplay_failed", () => report.state("paused"));
      player.addListener("account_error", unable);
      player.addListener("initialization_error", unable);
      player.addListener("authentication_error", () => report.failed("account"));
      void player.connect();
    },
    () => report.failed("offline"),
  );
  const start = async () => {
    const token = await spotifyToken();
    if (!token || over) return;
    const body = what.kind === "track" || what.kind === "episode" ? { uris: [what.uri] } : { context_uri: what.uri };
    const r = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(device)}`, {
      method: "PUT",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (r?.ok) started = true;
    else if (!over) report.failed(r ? "missing" : "offline");
  };
  return {
    play() {
      void p?.activateElement();
      if (started) void p?.resume();
      else void start();
    },
    pause: () => void p?.pause(),
    volume: (v) => void p?.setVolume(v),
    next: () => void p?.nextTrack(),
    previous: () => void p?.previousTrack(),
    destroy() {
      over = true;
      p?.disconnect();
    },
  };
}
