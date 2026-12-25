import { type NextRequest, NextResponse, connection } from "next/server";
import { linked } from "@/server/music/oauth";
import { type Service, canLink } from "@/server/music/services";

/** Which music accounts can be linked on this site, and which ones this browser has linked. */
export async function GET(req: NextRequest) {
  // the settings of the site are read when someone asks, not when it is built
  await connection();
  const of = (s: Service) => ({ can: canLink(s), linked: !!linked(req, s) });
  return NextResponse.json({ spotify: of("spotify"), youtube: of("youtube") }, { headers: { "cache-control": "private, no-store" } });
}
