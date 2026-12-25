import { createServer } from "node:net";
import { inject, vi } from "vitest";

/** The routes of the site called directly, by someone with their own cookies. */
export const HOME = "http://127.0.0.1:3000";
const all = import.meta.glob<Record<string, (req: Request) => Promise<Response>>>("../../src/app/api/**/route.ts");

export class Visitor {
  jar = new Map<string, string>();

  async ask(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const url = new URL(path, HOME);
    const file = url.pathname.startsWith("/api/auth/") ? "/api/auth/[...all]" : url.pathname;
    const route = await all[`../../src/app${file}/route.ts`]();
    const res = await route[method](
      new Request(url, {
        method,
        headers: { origin: HOME, "sec-fetch-site": "same-origin", "x-forwarded-for": "203.0.113.7", "user-agent": "tests", cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body !== undefined && { "content-type": "application/json" }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );
    for (const c of res.headers.getSetCookie()) {
      const [, k, v] = /^([^=]+)=([^;]*)/.exec(c)!;
      if (!v || /max-age=0/i.test(c)) this.jar.delete(k);
      else this.jar.set(k, v);
    }
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text.startsWith("{") || text.startsWith("[") || text === "null" ? JSON.parse(text) : text };
  }
  get = (path: string) => this.ask("GET", path);
  post = (path: string, body: unknown = {}, headers?: Record<string, string>) => this.ask("POST", path, body, headers);
  put = (path: string, body: unknown, headers?: Record<string, string>) => this.ask("PUT", path, body, headers);
  join = (email: string, password = "correct horse battery") => this.post("/api/auth/sign-up/email", { email, password, name: "" });
  enter = (email: string, password = "correct horse battery") => this.post("/api/auth/sign-in/email", { email, password });
}

/** A mail server that keeps what it is given. */
export async function mailbox() {
  const letters: string[] = [];
  const server = createServer((s) => {
    let data = "";
    let writing = false;
    s.write("220 test\r\n");
    s.on("data", (chunk) => {
      data += chunk;
      for (;;) {
        if (writing) {
          const end = data.indexOf("\r\n.\r\n");
          if (end < 0) return;
          letters.push(data.slice(0, end));
          data = data.slice(end + 5);
          writing = false;
          s.write("250 kept\r\n");
          continue;
        }
        const end = data.indexOf("\r\n");
        if (end < 0) return;
        const line = data.slice(0, end).toUpperCase();
        data = data.slice(end + 2);
        if (line === "DATA") {
          writing = true;
          s.write("354 go on\r\n");
        } else if (line === "QUIT") s.end("221 bye\r\n");
        else s.write("250 ok\r\n");
      }
    });
    s.on("error", () => {});
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  /** The text of the newest letter, decoded. */
  const newest = () => {
    const raw = letters.at(-1) ?? "";
    return raw.replace(/=\r\n/g, "").replace(/(?:=[0-9A-F]{2})+/g, (m) => Buffer.from(m.replaceAll("=", ""), "hex").toString("utf8"));
  };
  return { url: `smtp://127.0.0.1:${port}`, letters, newest, close: () => server.close() };
}

export function switchOn(more: Record<string, string> = {}) {
  const env = { SITE_URL: HOME, ACCOUNTS: "on", APP_SECRET: "a-secret-only-for-tests-0123456789", DATABASE_URL: inject("database"), ...more };
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
}
