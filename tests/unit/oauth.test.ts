import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// nothing is built beforehand in a test
vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));

const HOST = "http://127.0.0.1:3000";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** The cookies a browser would send next, after following `Set-Cookie`. */
function cookiesAfter(res: NextResponse, before: Record<string, string> = {}) {
  const jar = { ...before };
  for (const c of res.cookies.getAll()) {
    if (c.maxAge === 0) delete jar[c.name];
    else jar[c.name] = c.value;
  }
  return jar;
}
const req = (path: string, jar: Record<string, string> = {}, headers: Record<string, string> = {}, method = "GET") =>
  new NextRequest(HOST + path, { method, headers: { host: "127.0.0.1:3000", cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; "), ...headers } });

describe("linking a music account", () => {
  let route: typeof import("@/app/api/music/[service]/[action]/route");
  let index: typeof import("@/app/api/music/route");
  const ask = (path: string, jar?: Record<string, string>, headers?: Record<string, string>, method: "GET" | "POST" = "GET") => {
    const [, , , service, action] = path.split("?")[0].split("/");
    return route[method](req(path, jar, headers, method), { params: Promise.resolve({ service, action }) }) as Promise<NextResponse>;
  };
  const calls: { url: string; body: URLSearchParams; auth: string | null }[] = [];
  let answer: (url: string, body: URLSearchParams) => Response;

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv("SITE_URL", HOST);
    vi.stubEnv("APP_SECRET", "x".repeat(40));
    vi.stubEnv("SPOTIFY_CLIENT_ID", "client-id");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "client-secret");
    calls.length = 0;
    answer = () => json({ access_token: "access-1", refresh_token: "refresh-1", expires_in: 3600 });
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      const body = new URLSearchParams(init.body as URLSearchParams);
      calls.push({ url, body, auth: new Headers(init.headers).get("authorization") });
      return answer(url, body);
    });
    route = await import("@/app/api/music/[service]/[action]/route");
    index = await import("@/app/api/music/route");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  /** Goes to Spotify and comes back with permission. */
  async function link() {
    const go = await ask("/api/music/spotify/connect?back=/es/tokyo");
    const to = new URL(go.headers.get("location")!);
    const jar = cookiesAfter(go);
    const back = await ask(`/api/music/spotify/callback?code=the-code&state=${to.searchParams.get("state")}`, jar);
    return { to, back, jar: cookiesAfter(back, jar) };
  }

  it("asks for permission, exchanges the code and keeps the permission out of reach", async () => {
    const { to, back, jar } = await link();
    expect(to.origin + to.pathname).toBe("https://accounts.spotify.com/authorize");
    expect(Object.fromEntries(to.searchParams)).toMatchObject({ client_id: "client-id", response_type: "code", redirect_uri: `${HOST}/api/music/spotify/callback`, code_challenge_method: "S256" });
    expect(calls[0].url).toBe("https://accounts.spotify.com/api/token");
    expect(Object.fromEntries(calls[0].body)).toMatchObject({ grant_type: "authorization_code", code: "the-code" });
    // the code only works together with the secret we kept in the cookie
    const { createHash } = await import("node:crypto");
    expect(createHash("sha256").update(calls[0].body.get("code_verifier")!).digest("base64url")).toBe(to.searchParams.get("code_challenge"));
    expect(back.headers.get("location")).toBe(`${HOST}/es/tokyo?music=spotify`);
    expect(Object.keys(jar)).toEqual(["mp_spotify"]);
    expect(jar.mp_spotify).not.toContain("refresh-1");
    const cookie = back.cookies.get("mp_spotify")!;
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/api/music" });
    expect(await (await index.GET(req("/api/music", jar))).json()).toEqual({ spotify: { can: true, linked: true }, youtube: { can: false, linked: false } });
  });

  it("refuses an answer that does not belong to the question", async () => {
    const go = await ask("/api/music/spotify/connect?back=/tokyo");
    const bad = await ask("/api/music/spotify/callback?code=x&state=somebody-else", cookiesAfter(go));
    expect(bad.headers.get("location")).toBe(`${HOST}/tokyo?music=failed`);
    const none = await ask("/api/music/spotify/callback?code=x&state=y");
    expect(none.headers.get("location")).toBe(`${HOST}/?music=failed`);
    expect(calls).toHaveLength(0);
  });

  it("says so when permission is not given", async () => {
    const go = await ask("/api/music/spotify/connect?back=/tokyo");
    const state = new URL(go.headers.get("location")!).searchParams.get("state");
    const res = await ask(`/api/music/spotify/callback?error=access_denied&state=${state}`, cookiesAfter(go));
    expect(res.headers.get("location")).toBe(`${HOST}/tokyo?music=refused`);
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "/tokyo\nx"])("never sends people to %j", async (to) => {
    const go = await ask(`/api/music/youtube/connect?back=${encodeURIComponent(to)}`);
    expect(go.headers.get("location")).toBe(`${HOST}/?music=off`);
  });

  it("gives the player a token, renewing it when it is old", async () => {
    const { jar } = await link();
    const fresh = await ask("/api/music/spotify/token", jar, { "sec-fetch-site": "same-origin" });
    expect(await fresh.json()).toMatchObject({ token: "access-1" });
    vi.useFakeTimers({ now: Date.now() + 3600_000, toFake: ["Date"] });
    answer = (_, body) => json(body.get("grant_type") === "refresh_token" && body.get("refresh_token") === "refresh-1" ? { access_token: "access-2", expires_in: 3600 } : {}, 200);
    const renewed = await ask("/api/music/spotify/token", jar, { "sec-fetch-site": "same-origin" });
    expect(await renewed.json()).toMatchObject({ token: "access-2" });
    // the new one is remembered, and so is the old refresh token when Spotify sends no other
    const later = await ask("/api/music/spotify/token", cookiesAfter(renewed, jar), { "sec-fetch-site": "same-origin" });
    expect(await later.json()).toMatchObject({ token: "access-2" });
    expect(calls).toHaveLength(2);
  });

  it("gives nothing to other sites, or to someone who has not linked an account", async () => {
    const { jar } = await link();
    for (const site of ["cross-site", "same-site", "none"]) expect((await ask("/api/music/spotify/token", jar, { "sec-fetch-site": site })).status).toBe(403);
    expect((await ask("/api/music/spotify/token", jar, { origin: "https://evil.example" })).status).toBe(403);
    expect((await ask("/api/music/spotify/disconnect", jar, { "sec-fetch-site": "cross-site" }, "POST")).status).toBe(403);
    expect((await ask("/api/music/spotify/token", {}, { "sec-fetch-site": "same-origin" })).status).toBe(401);
    expect((await ask("/api/music/spotify/token", { mp_spotify: jar.mp_spotify.slice(0, -4) + "AAAA" }, { "sec-fetch-site": "same-origin" })).status).toBe(401);
    expect((await ask("/api/music/youtube/token", jar, { "sec-fetch-site": "same-origin" })).status).toBe(404);
  });

  it("lists the playlists of the account", async () => {
    const { jar } = await link();
    answer = () => json({ items: [{ id: "abc", name: "Study", images: [{ url: "https://i.scdn.co/big" }, { url: "https://i.scdn.co/small" }] }, null, { id: "def", name: "No cover", images: null }] });
    const res = await ask("/api/music/spotify/playlists", jar, { "sec-fetch-site": "same-origin" });
    expect(await res.json()).toEqual({ playlists: [{ id: "abc", name: "Study", image: "https://i.scdn.co/small", link: "https://open.spotify.com/playlist/abc" }, { id: "def", name: "No cover", image: null, link: "https://open.spotify.com/playlist/def" }] });
    expect(calls.at(-1)).toMatchObject({ url: "https://api.spotify.com/v1/me/playlists?limit=50", auth: "Bearer access-1" });
  });

  it("forgets the account", async () => {
    const { jar } = await link();
    const res = await ask("/api/music/spotify/disconnect", jar, { "sec-fetch-site": "same-origin" }, "POST");
    expect(cookiesAfter(res, jar)).toEqual({});
  });

  it("is off when it has not been set up", async () => {
    expect((await ask("/api/music/youtube/connect?back=/anime")).headers.get("location")).toBe(`${HOST}/anime?music=off`);
    expect((await ask("/api/music/other/connect")).status).toBe(404);
    expect((await ask("/api/music/spotify/other")).status).toBe(404);
  });
});
