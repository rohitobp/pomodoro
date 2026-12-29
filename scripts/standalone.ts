/**
 * Builds the site as one folder that only needs Node: npm run build:standalone
 * Copy .next/standalone to a server and run "node server.js" inside it. The Dockerfile does the same.
 */
import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";

const OUT = ".next/standalone";
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env: { ...process.env, BUILD_STANDALONE: "1" } });

// the settings of this computer stay here; the server gets its own when it starts
for (const file of [".env", ".env.local", ".env.production", ".env.production.local"]) rmSync(`${OUT}/${file}`, { force: true });
cpSync("public", `${OUT}/public`, { recursive: true });
cpSync(".next/static", `${OUT}/.next/static`, { recursive: true });
console.log(`\nReady in ${OUT}. Run "node server.js" there.`);
