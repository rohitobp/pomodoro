import { execFileSync } from "node:child_process";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    database: string;
  }
}

const docker = (...args: string[]) => execFileSync("docker", args, { encoding: "utf8" }).trim();

export default async function setup(project: TestProject) {
  const { url, stop } = await freshDatabase();
  project.provide("database", url);
  return stop;
}

/** An empty database in memory, with the tables made by the same files that the site uses. */
export async function freshDatabase() {
  const name = `pomodoro-test-${process.pid}`;
  docker("run", "--rm", "-d", "--name", name, "-p", "127.0.0.1::5432", "--tmpfs", "/var/lib/postgresql/data", "-e", "POSTGRES_PASSWORD=test", "postgres:17", "-c", "fsync=off");
  const stop = () => void docker("rm", "-f", name);
  try {
    const port = docker("port", name, "5432/tcp").split(":").at(-1);
    const url = `postgres://postgres:test@127.0.0.1:${port}/postgres`;
    const client = await connect(url);
    await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    // a second time changes nothing
    await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    await client.end();
    return { url, stop };
  } catch (e) {
    stop();
    throw e;
  }
}

async function connect(connectionString: string) {
  for (let i = 0; ; i++) {
    const client = new Client({ connectionString });
    client.on("error", () => {});
    try {
      await client.connect();
      await client.query("select 1");
      return client;
    } catch (e) {
      await client.end().catch(() => {});
      if (i > 60) throw e;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}
