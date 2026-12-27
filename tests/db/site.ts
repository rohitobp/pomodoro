import { inject, vi } from "vitest";
import { mailServer } from "./mail";

/** The address of the site as people see it. The backend itself listens on a free port, and the visitors talk to it as Next does. */
export const HOME = "http://127.0.0.1:3000";
let base = "";
export async function openBackend() {
  const { createApp } = await import("../../server/app");
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return () => new Promise((r) => (server.close(r), server.closeAllConnections()));
}
/** The real one, for the tests that put another in its place. */
const ask = globalThis.fetch;

type Post = Awaited<ReturnType<typeof mailbox>>;
/** Someone with their own cookies. */
export class Visitor {
  /** Where everyone calls from, unless a test says otherwise. */
  static ip = "203.0.113.1";
  /** Where the letters arrive. */
  static mail: Post;
  jar = new Map<string, string>();

  async ask(method: string, path: string, body?: unknown, headers: Record<string, string | undefined> = {}) {
    const all = { origin: HOME, "x-forwarded-for": Visitor.ip, "user-agent": "tests", cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body !== undefined && { "content-type": "application/json" }), ...headers };
    const res = await ask(base + path, { method, redirect: "manual", headers: Object.entries(all).filter((h): h is [string, string] => !!h[1]), body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) {
      const [, k, v] = /^([^=]+)=([^;]*)/.exec(c)!;
      if (!v || /max-age=0/i.test(c)) this.jar.delete(k);
      else this.jar.set(k, v);
    }
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text.startsWith("{") || text.startsWith("[") || text === "null" ? JSON.parse(text) : text };
  }
  get = (path: string) => this.ask("GET", path);
  post = (path: string, body: unknown = {}, headers?: Record<string, string | undefined>) => this.ask("POST", path, body, headers);
  put = (path: string, body: unknown, headers?: Record<string, string | undefined>) => this.ask("PUT", path, body, headers);
  signUp = (email: string, password = "correct horse battery", headers?: Record<string, string | undefined>) => this.post("/api/auth/sign-up/email", { email, password, name: "", callbackURL: "/tokyo?account=in" }, headers);
  enter = (email: string, password = "correct horse battery") => this.post("/api/auth/sign-in/email", { email, password });
  /** Opens the link of a letter. */
  follow = (link: string) => this.get(link.replace(HOME, ""));
  /** Creates an account and confirms the address, which also signs in. */
  async join(email: string, password?: string) {
    const r = await this.signUp(email, password);
    if (r.status === 200) await this.follow(linkIn(await Visitor.mail.to(email, /Confirm my address/)));
    return r;
  }
}
export const linkIn = (letter: string) => /http:\/\/127\S+/.exec(letter)![0];

/** The mail of everybody. */
export async function mailbox() {
  const server = await mailServer();
  /** The newest letter to somebody that says something. It waits for it to arrive. */
  const to = (email: string, what: RegExp) =>
    vi.waitFor(() => {
      const found = server.letters.findLast((l) => l.toLowerCase().includes(`to: ${email.toLowerCase()}`) && what.test(l));
      if (!found) throw new Error(`no letter to ${email} that says ${what}`);
      return found;
    }, 4000);
  return { ...server, to };
}

export function switchOn(more: Record<string, string> = {}) {
  const env = { SITE_URL: HOME, ACCOUNTS: "on", APP_SECRET: "a-secret-only-for-tests-0123456789", DATABASE_URL: inject("database"), TRUST_PROXY: "1", ...more };
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
}
