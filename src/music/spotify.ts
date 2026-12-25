import type { Remote, Report } from "./deck";
import { parseSpotify } from "./links";
import { loadScript } from "./load-script";

type Update = { isPaused: boolean; isBuffering: boolean; duration: number; position: number };
type Controller = {
  addListener(event: "ready", fn: () => void): void;
  addListener(event: "playback_update", fn: (e: { data: Update }) => void): void;
  play(): void;
  pause(): void;
  resume(): void;
  destroy(): void;
};
type Api = { createController(el: HTMLElement, options: { uri: string; width: string | number; height: string | number }, fn: (c: Controller) => void): void };
declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: Api) => void;
  }
}

let api: Promise<Api> | undefined;
const getApi = () =>
  (api ??= new Promise<Api>((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve;
    loadScript("https://open.spotify.com/embed/iframe-api/v1").catch((e) => {
      api = undefined;
      reject(e);
    });
  }));

/** Spotify's own player, shown exactly as they make it. https://developer.spotify.com/documentation/embeds */
export function openSpotify(host: HTMLElement, link: string, height: number, report: Report): Remote {
  let over = false;
  let started = false;
  let c: Controller | undefined;
  // a list that does not exist, or is private, simply never gets ready
  const patience = setTimeout(() => report.failed("missing"), 12_000);
  const el = document.createElement("div");
  host.replaceChildren(el);
  getApi().then(
    (a) => {
      if (over) return;
      a.createController(el, { uri: parseSpotify(link)!.uri, width: "100%", height }, (controller) => {
        if (over) return controller.destroy();
        c = controller;
        c.addListener("ready", () => {
          clearTimeout(patience);
          report.ready();
        });
        c.addListener("playback_update", ({ data }) => {
          if (!data) return;
          if (!data.isPaused && data.duration > 0 && data.duration <= 30_500) report.preview();
          report.state(data.isPaused ? "paused" : "playing");
        });
      });
    },
    () => {
      clearTimeout(patience);
      report.failed("offline");
    },
  );
  return {
    play() {
      // "play" begins the song again; "resume" goes on where it was
      if (started) c?.resume();
      else c?.play();
      started = true;
    },
    pause: () => c?.pause(),
    destroy() {
      over = true;
      clearTimeout(patience);
      try {
        c?.destroy();
      } catch {
        // it may already be gone together with its frame
      }
      host.replaceChildren();
    },
  };
}
