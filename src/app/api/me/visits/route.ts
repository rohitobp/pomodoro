import { VisitsBody, addVisits, readVisits, validDays } from "@/server/account";
import { whoIs } from "@/server/auth";
import { bodyOf, fromHere, refuse, reply } from "@/server/here";

/** Takes the days that a browser knows and gives back the days of all of them. */
export async function POST(req: Request) {
  if (!fromHere(req)) return refuse(403, "elsewhere");
  const user = await whoIs(req.headers);
  if (!user) return refuse(401, "signed-out");
  const body = VisitsBody.safeParse(await bodyOf(req));
  if (!body.success) return refuse(400, "wrong");
  await addVisits(user.id, validDays(body.data.days));
  return reply({ days: await readVisits(user.id) });
}
