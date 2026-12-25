import type { Remote, Report } from "./deck";
import { parseYoutube } from "./links";
import { loadScript } from "./load-script";

type YtPlayer = { playVideo(): void; pauseVideo(): void; nextVideo(): void; setVolume(v: number): void; unMute(): void; getPlaylist(): string[] | null; destroy(): void };
type YtOptions = {
  host: string;
  width: string;
  height: string;
  videoId?: string;
  playerVars: Record<string, string | number>;
  events: { onReady(): void; onStateChange(e: { data: number }): void; onError(e: { data: number }): void; onAutoplayBlocked(): void };
};
type Yt = { Player: new (el: HTMLElement, o: YtOptions) => YtPlayer };
declare global {
  interface Window {
    YT?: Yt;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<Yt> | undefined;
const getApi = () =>
  (api ??= new Promise<Yt>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    loadScript("https://www.youtube.com/iframe_api").catch((e) => {
      api = undefined;
      reject(e);
    });
  }));

/** YouTube's own player, always in sight as they ask. https://developers.google.com/youtube/iframe_api_reference */
export function openYoutube(host: HTMLElement, link: string, locale: string, title: string, report: Report): Remote {
  let over = false;
  let y: YtPlayer | undefined;
  let failures = 0;
  const { video, list, start } = parseYoutube(link)!;
  const el = document.createElement("div");
  host.replaceChildren(el);
  getApi().then(
    (YT) => {
      if (over) return;
      const player = new YT.Player(el, {
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        ...(video ? { videoId: video } : {}),
        // one video alone goes round and round; so does a list
        playerVars: { playsinline: 1, rel: 0, loop: 1, hl: locale, origin: location.origin, ...(start ? { start } : {}), ...(list ? { listType: "playlist", list } : { playlist: video! }) },
        events: {
          onReady() {
            if (over) return;
            y = player;
            host.querySelector("iframe")?.setAttribute("title", title);
            report.ready();
          },
          onStateChange({ data }) {
            if (data === 1) {
              failures = 0;
              report.state("playing");
            } else if (data === 2) report.state("paused");
          },
          onError() {
            // in a list, a video that cannot be shown here is skipped
            if (list && (player.getPlaylist()?.length ?? 0) > ++failures && failures < 8) player.nextVideo();
            else report.failed("missing");
          },
          onAutoplayBlocked: () => report.state("paused"),
        },
      });
    },
    () => report.failed("offline"),
  );
  return {
    play: () => y?.playVideo(),
    pause: () => y?.pauseVideo(),
    volume: (v) => y?.setVolume(Math.round(v * 100)),
    destroy() {
      over = true;
      try {
        y?.destroy();
      } catch {
        // it may already be gone together with its frame
      }
      host.replaceChildren();
    },
  };
}
