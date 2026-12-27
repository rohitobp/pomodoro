/** Opens the site after "npm run build": npm start */
import "./env";
import { run } from "./together";

run([
  { name: "backend", args: ["build/api.mjs"], env: { NODE_ENV: "production" } },
  { name: "site", args: ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", ...process.argv.slice(2)] },
]);
