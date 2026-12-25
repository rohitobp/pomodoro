/** Understands what people paste from Spotify, YouTube and YouTube Music. */

export type SpotifyLink = { kind: "playlist" | "album" | "track" | "artist" | "show" | "episode"; id: string; uri: string; url: string };
export type YoutubeLink = { video?: string; list?: string; start?: number };

const KINDS = "playlist|album|track|artist|show|episode";

export function parseSpotify(text: string): SpotifyLink | null {
  // a link, the code of an embedded player, or a spotify:playlist:… address
  const m = text.match(new RegExp(`(?:open|play)\\.spotify\\.com/(?:intl-[a-z-]+/)?(?:embed/)?(${KINDS})/([A-Za-z0-9]{22})(?![A-Za-z0-9])`)) ?? text.match(new RegExp(`spotify:(${KINDS}):([A-Za-z0-9]{22})(?![A-Za-z0-9])`));
  if (!m) return null;
  const [, kind, id] = m as unknown as [string, SpotifyLink["kind"], string];
  return { kind, id, uri: `spotify:${kind}:${id}`, url: `https://open.spotify.com/${kind}/${id}` };
}

const VIDEO = /^[\w-]{11}$/;
const LIST = /^[\w-]{10,80}$/;
/** Lists that only their owner can see, so no player can open them: watch later, liked videos, liked music. */
const PRIVATE = new Set(["WL", "LL", "LM"]);

export function parseYoutube(text: string): YoutubeLink | null {
  const found = text.match(/(?:https?:\/\/)?(?:[\w-]+\.)*(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\/[^\s"'<>]*/i)?.[0];
  if (!found) return null;
  let url: URL;
  try {
    url = new URL(found.startsWith("http") ? found : `https://${found}`);
  } catch {
    return null;
  }
  const path = url.pathname.split("/").filter(Boolean);
  let video = url.hostname.endsWith("youtu.be") ? path[0] : ["embed", "live", "shorts", "v"].includes(path[0]) ? path[1] : (url.searchParams.get("v") ?? undefined);
  if (!video || !VIDEO.test(video) || video === "videoseries") video = undefined;
  let list = url.searchParams.get("list") ?? undefined;
  // "mixes" are made for one person and do not play in an embedded player
  if (list && (!LIST.test(list) || PRIVATE.has(list) || (list.startsWith("RD") && !list.startsWith("RDCLAK") && video))) list = undefined;
  if (!video && !list) return null;
  const start = parseTime(url.searchParams.get("t") ?? url.searchParams.get("start"));
  return { ...(video ? { video } : {}), ...(list ? { list } : {}), ...(start ? { start } : {}) };
}

/** "90", "90s" or "1h2m3s" in seconds. */
function parseTime(t: string | null) {
  if (!t) return 0;
  if (/^\d+s?$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

/** The clean form of a link, without the codes that say who shared it. Null if it is not one we can play. */
export function tidy(service: "spotify" | "youtube", text: string): string | null {
  if (service === "spotify") return parseSpotify(text)?.url ?? null;
  const y = parseYoutube(text);
  if (!y) return null;
  if (!y.video) return `https://www.youtube.com/playlist?list=${y.list}`;
  return `https://www.youtube.com/watch?v=${y.video}${y.list ? `&list=${y.list}` : ""}${y.start ? `&t=${y.start}s` : ""}`;
}
