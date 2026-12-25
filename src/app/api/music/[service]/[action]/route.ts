import { type NextRequest, NextResponse } from "next/server";
import { fromHere } from "@/server/here";
import { access, arrive, connect, disconnect } from "@/server/music/oauth";
import { SERVICES, ServiceError, isService } from "@/server/music/services";

type Ctx = RouteContext<"/api/music/[service]/[action]">;
const no = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "cache-control": "no-store" } });

export async function GET(req: NextRequest, ctx: Ctx) {
  const { service, action } = await ctx.params;
  if (!isService(service)) return no(404, "unknown");
  if (action === "connect") return connect(req, service);
  if (action === "callback") return arrive(req, service);
  if (action !== "playlists" && action !== "token") return no(404, "unknown");
  if (!fromHere(req)) return no(403, "elsewhere");
  // only the player of Spotify needs its token in the browser
  if (action === "token" && service !== "spotify") return no(404, "unknown");
  const a = await access(req, service);
  if (!a) return no(401, "not-linked");
  try {
    const body = action === "token" ? { token: a.token, until: a.until } : { playlists: await SERVICES[service].playlists(a.token) };
    const res = NextResponse.json(body, { headers: { "cache-control": "private, no-store" } });
    a.save(res);
    return res;
  } catch (e) {
    return no(502, e instanceof ServiceError && e.status === 403 ? "not-allowed" : "service");
  }
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const { service, action } = await ctx.params;
  if (!isService(service) || action !== "disconnect") return no(404, "unknown");
  if (!fromHere(req)) return no(403, "elsewhere");
  return disconnect(req, service);
}
