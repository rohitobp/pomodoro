import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { mailServer } from "../db/mail";
import { freshDatabase } from "../db/postgres";

const URL = "http://127.0.0.1:3220";
export const LETTERS = "test-results/letters.txt";

/** Builds the site and starts it whole, with accounts. */
export default async function setup() {
  const [db, mail] = await Promise.all([freshDatabase(), mailServer((l) => appendFileSync(LETTERS, `${l}\n\0`))]);
  mkdirSync("test-results", { recursive: true });
  writeFileSync(LETTERS, "");
  const env = { ...process.env, NODE_ENV: "production" as const, SITE_URL: URL, ACCOUNTS: "on", APP_SECRET: "a-secret-only-for-tests-0123456789", DATABASE_URL: db.url, API_PORT: "4320", TRUST_PROXY: "", SMTP_URL: mail.url, MAIL_FROM: "Pomodoro <hello@example.com>", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" };
  const all: ChildProcess[] = [];
  const stop = () => {
    for (const c of all) c.kill();
    mail.close();
    db.stop();
  };
  try {
    const next = "node_modules/next/dist/bin/next";
    // BUILT=1 uses what the last run built
    if (!process.env.BUILT) execFileSync(process.execPath, [next, "build"], { env, stdio: ["ignore", "ignore", "inherit"] });
    execFileSync(process.execPath, ["--import", "tsx", "scripts/bundle.ts", "api"], { env, stdio: "inherit" });
    for (const args of [["build/api.mjs"], [next, "start", "-H", "127.0.0.1", "-p", "3220"]]) all.push(spawn(process.execPath, args, { env, stdio: ["ignore", "ignore", "inherit"] }));
    for (let i = 0; ; i++) {
      if (await fetch(`${URL}/api/health`).then((r) => r.ok, () => false)) break;
      if (i > 100) throw new Error("The site did not start");
      await new Promise((r) => setTimeout(r, 200));
    }
  } catch (e) {
    stop();
    throw e;
  }
  return stop;
}
