import { SessionsBody, addSessions, readSessions, valid } from "@/server/account";
import { whoIs } from "@/server/auth";
import { bodyOf, fromHere, refuse, reply } from "@/server/here";

export async function GET(req: Request) {
  const user = await whoIs(req.headers);
  if (!user) return refuse(401, "signed-out");
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0);
  return Number.isSafeInteger(after) && after >= 0 ? reply(await readSessions(user.id, after)) : refuse(400, "wrong");
}

export async function POST(req: Request) {
  if (!fromHere(req)) return refuse(403, "elsewhere");
  const user = await whoIs(req.headers);
  if (!user) return refuse(401, "signed-out");
  const body = SessionsBody.safeParse(await bodyOf(req));
  if (!body.success) return refuse(400, "wrong");
  await addSessions(user.id, valid(body.data.sessions));
  return reply({ ok: true });
}
