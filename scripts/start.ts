/** Opens the site on a server, next to the files that the build made. With accounts, it brings the database up to date first. */
import { run } from "./together";

if (process.env.ACCOUNTS?.trim() === "on") await import("./migrate");
if (!process.exitCode)
  run([
    { name: "backend", args: ["api.mjs"], env: { NODE_ENV: "production" } },
    { name: "site", args: ["server.js"], env: { NODE_ENV: "production" } },
  ]);
