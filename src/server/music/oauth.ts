import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { SITE_URL } from "@/content/site";
import { APP_SECRET } from "../settings";
import { seal, unseal } from "./seal";
import { SERVICES, type Service, canLink } from "./services";

/** What we keep about a linked account: only in a cookie of that person's browser, encrypted. */
type Permission = { refresh: string; access: string; until: number };
type Trip = { state: string; verifier: string; back: string; service: Service };

const TRIP = "mp_trip";
const cookieOf = (s: Service) => `mp_${s}`;
const HALF_YEAR = 180 * 86_400;
const base = { httpOnly: true, sameSite: "lax", secure: SITE_URL.startsWith("https:"), path: "/api/music" } as const;
const callback = (s: Service) => `${SITE_URL}/api/music/${s}/callback`;
const random = () => randomBytes(32).toString("base64url");
/** Only addresses inside this site, so that nobody can use the link to send people elsewhere. */
export const safeBack = (to: string | null) => (to && /^\/(?![\/\\])[\w\-/?=&%.]*$/.test(to) ? to : "/");
const say = (back: string, result: string) => {
  const url = new URL(back, SITE_URL);
  url.searchParams.set("music", result);
  return NextResponse.redirect(url, 303);
};

/** Step 1: send the person to Spotify or Google to give permission. */
export function connect(req: NextRequest, service: Service) {
  const back = safeBack(req.nextUrl.searchParams.get("back"));
  if (!canLink(service)) return say(back, "off");
  // the cookie must belong to the address that the service sends people back to
  if (req.headers.get("host") !== new URL(SITE_URL).host) return NextResponse.redirect(new URL(req.nextUrl.pathname + req.nextUrl.search, SITE_URL), 307);
  const def = SERVICES[service];
  const trip: Trip = { state: random(), verifier: random(), back, service };
  const url = new URL(def.authorize);
  const params = { client_id: def.id!, response_type: "code", redirect_uri: callback(service), scope: def.scopes.join(" "), state: trip.state, code_challenge_method: "S256", code_challenge: createHash("sha256").update(trip.verifier).digest("base64url"), ...def.extra };
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = NextResponse.redirect(url, 303);
  res.cookies.set(TRIP, seal(trip, APP_SECRET!, "trip"), { ...base, maxAge: 600 });
  return res;
}

type Tokens = { access_token: string; refresh_token?: string; expires_in: number };
async function exchange(service: Service, body: Record<string, string>): Promise<Tokens | null> {
  const def = SERVICES[service];
  const r = await fetch(def.token, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: def.id!, client_secret: def.secret!, ...body }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  }).catch(() => null);
  return r?.ok ? ((await r.json()) as Tokens) : null;
}
const keep = (res: NextResponse, service: Service, p: Permission) => res.cookies.set(cookieOf(service), seal(p, APP_SECRET!, service), { ...base, maxAge: HALF_YEAR });
const drop = (res: NextResponse, name: string) => res.cookies.set(name, "", { ...base, maxAge: 0 });

/** Step 2: the person comes back with a code, which we exchange for the permission. */
export async function arrive(req: NextRequest, service: Service) {
  const trip = APP_SECRET ? unseal<Trip>(req.cookies.get(TRIP)?.value, APP_SECRET, "trip") : null;
  const back = trip?.back ?? "/";
  const end = (result: string) => {
    const res = say(back, result);
    drop(res, TRIP);
    return res;
  };
  const q = req.nextUrl.searchParams;
  const state = q.get("state") ?? "";
  if (!canLink(service)) return end("off");
  if (!trip || trip.service !== service || state.length !== trip.state.length || !timingSafeEqual(Buffer.from(state), Buffer.from(trip.state))) return end("failed");
  if (q.get("error")) return end("refused");
  const t = await exchange(service, { grant_type: "authorization_code", code: q.get("code") ?? "", redirect_uri: callback(service), code_verifier: trip.verifier });
  if (!t?.refresh_token) return end("failed");
  const res = end(service);
  keep(res, service, { refresh: t.refresh_token, access: t.access_token, until: Date.now() + t.expires_in * 1000 });
  return res;
}

export const linked = (req: NextRequest, service: Service) => (canLink(service) ? unseal<Permission>(req.cookies.get(cookieOf(service))?.value, APP_SECRET!, service) : null);

/** A working access token, renewed when it is about to run out. `save` puts the new one in the answer. */
export async function access(req: NextRequest, service: Service): Promise<{ token: string; until: number; save(res: NextResponse): void } | null> {
  const p = linked(req, service);
  if (!p) return null;
  if (p.until - Date.now() > 90_000) return { token: p.access, until: p.until, save() {} };
  const t = await exchange(service, { grant_type: "refresh_token", refresh_token: p.refresh });
  if (!t) return null;
  const next: Permission = { refresh: t.refresh_token ?? p.refresh, access: t.access_token, until: Date.now() + t.expires_in * 1000 };
  return { token: next.access, until: next.until, save: (res) => void keep(res, service, next) };
}

/** Forgets the account and, where the service allows it, withdraws the permission too. */
export async function disconnect(req: NextRequest, service: Service) {
  const p = linked(req, service);
  const { revoke } = SERVICES[service];
  if (p && revoke) await fetch(revoke, { method: "POST", body: new URLSearchParams({ token: p.refresh }), signal: AbortSignal.timeout(8000) }).catch(() => {});
  const res = NextResponse.json({ ok: true });
  drop(res, cookieOf(service));
  return res;
}

/** Requests that give away a token or change something must come from our own pages. */
export function fromHere(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = req.headers.get("origin");
  return !origin || new URL(origin).host === req.headers.get("host");
}
