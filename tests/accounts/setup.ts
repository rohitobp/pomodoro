import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const URL = "http://127.0.0.1:3220";
const API = "4320";
/** The other project, with its packages installed. */
const BACKEND = resolve(process.env.BACKEND || "../mi-pomodoro-backend");
export const LETTERS = resolve("test-results/letters.txt");

/** Builds the site and starts it with a backend that has a database and a mail server of its own. */
export default async function setup() {
  if (!existsSync(`${BACKEND}/node_modules`)) throw new Error(`These tests need the backend, installed, in ${BACKEND}. If it is somewhere else, say where in BACKEND.`);
  mkdirSync("test-results", { recursive: true });
  const env = { ...process.env, NODE_ENV: "production" as const, SITE_URL: URL, API_URL: `http://127.0.0.1:${API}` };
  const next = "node_modules/next/dist/bin/next";
  // BUILT=1 uses what the last run built
  if (!process.env.BUILT) execFileSync(process.execPath, [next, "build"], { env, stdio: ["ignore", "ignore", "inherit"] });
  const all: ChildProcess[] = [
    // it cleans up after itself when we let go of it
    spawn(process.execPath, ["--import", "tsx", "tests/whole.ts"], { cwd: BACKEND, env: { ...process.env, SITE_URL: URL, API_PORT: API, LETTERS }, stdio: ["ignore", "ignore", "inherit", "ipc"] }),
    spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", "3220"], { env, stdio: ["ignore", "ignore", "inherit"] }),
  ];
  const stop = async () => {
    const [backend, site] = all;
    site.kill();
    if (!backend.connected) return;
    const gone = new Promise((r) => backend.once("exit", r));
    backend.disconnect();
    await gone;
  };
  const up = (at: string) => fetch(`${at}/api/health`).then((r) => r.ok, () => false);
  for (let i = 0; ; i++) {
    // first the backend by itself, then through the site
    if ((await up(env.API_URL)) && (await up(URL))) return stop;
    if (i > 150) {
      await stop();
      throw new Error("The site did not start");
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}
