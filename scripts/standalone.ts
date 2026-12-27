/**
 * Builds the site as one folder that only needs Node: npm run build:standalone
 * Copy .next/standalone to a server and run "node start.mjs" inside it. The Dockerfile does the same.
 */
import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import { bundle } from "./bundle";

const OUT = ".next/standalone";
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env: { ...process.env, BUILD_STANDALONE: "1" } });

// the settings and passwords of this computer stay here; the server gets its own when it starts
for (const file of [".env", ".env.local", ".env.production", ".env.production.local"]) rmSync(`${OUT}/${file}`, { force: true });
cpSync("public", `${OUT}/public`, { recursive: true });
cpSync(".next/static", `${OUT}/.next/static`, { recursive: true });
cpSync("drizzle", `${OUT}/drizzle`, { recursive: true });
await Promise.all([bundle("scripts/start.ts", `${OUT}/start.mjs`), bundle("server/index.ts", `${OUT}/api.mjs`)]);
console.log(`\nReady in ${OUT}. Run "node start.mjs" there.`);
