import { type NextRequest, NextResponse } from "next/server";
import { linked } from "@/server/music/oauth";
import { type Service, canLink } from "@/server/music/services";

/** Which music accounts can be linked on this site, and which ones this browser has linked. */
export function GET(req: NextRequest) {
  const of = (s: Service) => ({ can: canLink(s), linked: !!linked(req, s) });
  return NextResponse.json({ spotify: of("spotify"), youtube: of("youtube") }, { headers: { "cache-control": "private, no-store" } });
}
