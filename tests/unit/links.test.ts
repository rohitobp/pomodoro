import { describe, expect, it } from "vitest";
import { parseSpotify, parseYoutube } from "@/music/links";

const ID = "37i9dQZF1DWWQRwui0ExPn";

describe("Spotify links", () => {
  it.each([
    [`https://open.spotify.com/playlist/${ID}?si=abc123`, "playlist"],
    [`https://open.spotify.com/intl-es/album/${ID}`, "album"],
    [`open.spotify.com/track/${ID}`, "track"],
    [`spotify:artist:${ID}`, "artist"],
    [`<iframe src="https://open.spotify.com/embed/playlist/${ID}?utm_source=generator" width="100%"></iframe>`, "playlist"],
  ])("reads %s", (text, kind) => {
    expect(parseSpotify(text)).toEqual({ kind, id: ID, uri: `spotify:${kind}:${ID}`, url: `https://open.spotify.com/${kind}/${ID}` });
  });
  it.each(["", "lofi", "https://open.spotify.com/", `https://open.spotify.com/user/${ID}`, "https://open.spotify.com/playlist/short", `https://open.spotify.com/playlist/${ID}extra`, `https://example.com/playlist/${ID}`])("refuses %s", (text) => {
    expect(parseSpotify(text)).toBeNull();
  });
});

describe("YouTube links", () => {
  const V = "jfKfPfyJRdk";
  const L = "PLOHoVaTp8R7dfrJW5pumS0iD_dhlXKv17";
  it.each([
    [`https://www.youtube.com/watch?v=${V}`, { video: V }],
    [`https://youtu.be/${V}?t=90`, { video: V, start: 90 }],
    [`https://www.youtube.com/watch?v=${V}&t=1h2m3s`, { video: V, start: 3723 }],
    [`https://www.youtube.com/live/${V}?feature=share`, { video: V }],
    [`https://www.youtube.com/shorts/${V}`, { video: V }],
    [`https://www.youtube.com/watch?v=${V}&list=${L}&index=3`, { video: V, list: L }],
    [`https://www.youtube.com/playlist?list=${L}`, { list: L }],
    [`https://music.youtube.com/playlist?list=${L}&si=xyz`, { list: L }],
    [`https://music.youtube.com/watch?v=${V}&list=RDAMVM${V}`, { video: V }],
    [`youtube.com/watch?v=${V}`, { video: V }],
    [`<iframe width="560" src="https://www.youtube.com/embed/${V}?si=abc" title="x"></iframe>`, { video: V }],
    [`<iframe src="https://www.youtube.com/embed/videoseries?list=${L}"></iframe>`, { list: L }],
  ])("reads %s", (text, want) => {
    expect(parseYoutube(text)).toEqual(want);
  });
  it.each(["", "https://www.youtube.com/", "https://www.youtube.com/@channel", "https://www.youtube.com/playlist?list=LM", `https://example.com/watch?v=${V}`, `https://notyoutube.com.evil.com/watch?v=${V}`])("refuses %s", (text) => {
    expect(parseYoutube(text)).toBeNull();
  });
});
