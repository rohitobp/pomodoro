/** Starts the backend and the site to work on them: npm run dev. Both begin again by themselves when something changes. */
import { type Node, run } from "./together";

const api: Node = { name: "backend", args: ["--watch", "--import", "tsx", "server/index.ts"] };
const web: Node = { name: "site", args: ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", ...process.argv.slice(2)] };
run([api, web]);
