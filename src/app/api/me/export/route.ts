import { everythingOf } from "@/server/account";
import { whoIs } from "@/server/auth";
import { refuse, reply } from "@/server/here";

/** A copy of everything kept about the person who asks. */
export async function GET(req: Request) {
  const user = await whoIs(req.headers);
  if (!user) return refuse(401, "signed-out");
  const res = reply({ email: user.email, since: user.createdAt, ...(await everythingOf(user.id)) });
  res.headers.set("content-disposition", 'attachment; filename="pomodoro.json"');
  return res;
}
