import "server-only";
import { type NodePgDatabase, drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { DATABASE_URL } from "../settings";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

// the development server reloads this file often, and each copy would open its own connections
const kept = globalThis as unknown as { pomodoroDb?: Db };

/** The database. Only call it when accounts are switched on. */
export function db(): Db {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is missing");
  return (kept.pomodoroDb ??= drizzle(connect(DATABASE_URL), { schema }));
}

function connect(connectionString: string) {
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 30_000 });
  // a connection that breaks while idle must not take the server down
  pool.on("error", (e) => console.error("database connection lost:", e.message));
  return pool;
}
