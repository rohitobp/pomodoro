import { type NodePgDatabase, drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { DATABASE_URL } from "../settings";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

let pool: Pool | undefined;
let made: Db | undefined;

/** The database. Only call it when accounts are switched on. */
export function db(): Db {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is missing");
  return (made ??= drizzle((pool = connect(DATABASE_URL)), { schema }));
}

function connect(connectionString: string) {
  // nothing here takes long, so a question that does is stopped before it holds up the rest
  const p = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 30_000, statement_timeout: 10_000, query_timeout: 12_000, idle_in_transaction_session_timeout: 10_000, application_name: "mi-pomodoro" });
  // a connection that breaks while idle must not take the server down
  p.on("error", (e) => console.error("database connection lost:", e.message));
  return p;
}

export async function closeDb() {
  const p = pool;
  pool = made = undefined;
  await p?.end();
}
