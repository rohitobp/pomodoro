/** Brings the database up to date: npm run db:migrate */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { need } from "./env";

const client = new Client({ connectionString: need("DATABASE_URL"), connectionTimeoutMillis: 5_000 });
try {
  await client.connect();
  // two servers that start at once must not change the tables at the same time
  await client.query("select pg_advisory_lock(20261225)");
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  console.log("The database is up to date.");
} catch (e) {
  const err = e as Error & { code?: string };
  console.error(`The database could not be brought up to date: ${err.message || err.code}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
