/** Prepares this computer to work with accounts: npm run setup */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

const FILE = ".env.local";
if (existsSync(FILE)) console.log(`${FILE} is already there and stays as it is.`);
else {
  const password = randomBytes(18).toString("base64url");
  writeFileSync(
    FILE,
    `# Made by "npm run setup" for this computer. Never commit or share this file.
SITE_URL=http://127.0.0.1:3000
ACCOUNTS=on
APP_SECRET=${randomBytes(32).toString("base64url")}
POSTGRES_PASSWORD=${password}
DATABASE_URL=postgres://pomodoro:${password}@127.0.0.1:5433/pomodoro
`,
    { flag: "wx" },
  );
  console.log(`Wrote ${FILE} with new passwords.`);
}

const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { stdio: "inherit" });
try {
  run("docker", ["compose", "--env-file", FILE, "up", "-d", "--wait", "db"]);
} catch {
  console.error("\nThe database did not start. Is Docker running? If you use another PostgreSQL, put its address in DATABASE_URL and run: npm run db:migrate");
  process.exit(1);
}
run(process.execPath, ["--import", "tsx", "scripts/migrate.ts"]);
console.log("\nReady. Start the site with: npm run dev");
