import { SettingsBody, readSettings, writeSettings } from "@/server/account";
import { whoIs } from "@/server/auth";
import { bodyOf, fromHere, refuse, reply } from "@/server/here";

export async function GET(req: Request) {
  const user = await whoIs(req.headers);
  return user ? reply(await readSettings(user.id)) : refuse(401, "signed-out");
}

export async function PUT(req: Request) {
  if (!fromHere(req)) return refuse(403, "elsewhere");
  const user = await whoIs(req.headers);
  if (!user) return refuse(401, "signed-out");
  const body = SettingsBody.safeParse(await bodyOf(req, 64 * 1024));
  return body.success ? reply({ at: await writeSettings(user.id, body.data) }) : refuse(400, "wrong");
}
