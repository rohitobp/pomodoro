/**
 * Gives someone access without a payment, or takes it away.
 *   npm run plus -- someone@example.com                    everything, for ever
 *   npm run plus -- someone@example.com --days 30          everything, for 30 days
 *   npm run plus -- someone@example.com --what tokyo/konbini
 *   npm run plus -- someone@example.com --remove
 */
import { parseArgs } from "node:util";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { grant, user } from "../src/server/db/schema";
import { need } from "./env";

const usage = (): never => {
  console.error("Usage: npm run plus -- someone@example.com [--days 30] [--what tokyo/konbini] [--remove]");
  process.exit(1);
};
const read = () => {
  try {
    return parseArgs({ allowPositionals: true, options: { days: { type: "string" }, what: { type: "string", default: "plus" }, remove: { type: "boolean", default: false } } });
  } catch {
    return usage();
  }
};
const { values, positionals } = read();
const email = positionals[0]?.toLowerCase();
const days = values.days === undefined ? null : Number(values.days);
// a word too many is a mistake in the order, and guessing could give what someone meant to take away
if (!email?.includes("@") || positionals.length > 1 || (days !== null && !(days > 0))) usage();

const client = new Client({ connectionString: need("DATABASE_URL"), connectionTimeoutMillis: 5_000 });
await client.connect();
try {
  const db = drizzle(client);
  const [who] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (!who) {
    console.error("Nobody has an account with that address.");
    process.exitCode = 1;
  } else if (values.remove) {
    await db.delete(grant).where(and(eq(grant.userId, who.id), eq(grant.what, values.what)));
    console.log(`Removed: ${values.what}`);
  } else {
    const until = days ? new Date(Date.now() + days * 86_400_000) : null;
    await db.insert(grant).values({ userId: who.id, what: values.what, until, reason: "given by hand" }).onConflictDoUpdate({ target: [grant.userId, grant.what], set: { until } });
    console.log(`Given: ${values.what}, ${until ? `until ${until.toISOString().slice(0, 10)}` : "for ever"}`);
  }
} finally {
  await client.end();
}
