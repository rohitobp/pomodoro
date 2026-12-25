import { after, connection } from "next/server";
import { FREE } from "@/content/access";
import { accessOf, hasPassword, sweep } from "@/server/account";
import { SIGN_IN, whoIs } from "@/server/auth";
import { reply } from "@/server/here";
import { mailReady } from "@/server/mail";
import { ACCOUNTS } from "@/server/settings";

/** Whether this site has accounts, who is asking and what is open to them. */
export async function GET(req: Request) {
  // without this the answer of the build would stay for ever on a site that switches accounts on later
  await connection();
  if (!ACCOUNTS) return reply({ accounts: false });
  const user = await whoIs(req.headers);
  const [access, password] = user ? await Promise.all([accessOf(user.id), hasPassword(user.id)]) : [FREE, false];
  after(sweep);
  return reply({ accounts: true, ...SIGN_IN, mail: mailReady, user: user && { email: user.email, password }, access });
}
