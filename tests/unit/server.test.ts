import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { guessable } from "../../server/passwords";

const NAMES = ["NODE_ENV", "SITE_URL", "ACCOUNTS", "DATABASE_URL", "APP_SECRET", "SMTP_URL", "MAIL_FROM", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "TRUST_PROXY", "API_PORT"];
/** Reads the settings as a server that starts with these. */
async function settings(env: Record<string, string>) {
  vi.resetModules();
  for (const n of NAMES) vi.stubEnv(n, env[n] ?? "");
  return import("../../server/settings");
}
const FULL = { NODE_ENV: "production", SITE_URL: "https://example.com", ACCOUNTS: "on", DATABASE_URL: "postgres://a:b@db/x", APP_SECRET: "x".repeat(40) };
afterEach(() => vi.unstubAllEnvs());

describe("the settings of the backend", () => {
  it("need nothing at all", async () => {
    expect(await settings({})).toMatchObject({ ACCOUNTS: false, SITE_URL: "http://127.0.0.1:3000", PORT: 4310, HOST: "127.0.0.1", PROXIES: 0, GOOGLE: null });
  });

  it("do not start a site that would be half safe", async () => {
    await expect(settings({ ...FULL, APP_SECRET: "" })).rejects.toThrow(/APP_SECRET/);
    await expect(settings({ ...FULL, APP_SECRET: "short" })).rejects.toThrow(/32 characters/);
    await expect(settings({ ...FULL, DATABASE_URL: "" })).rejects.toThrow(/DATABASE_URL/);
    await expect(settings({ ...FULL, SITE_URL: "http://example.com" })).rejects.toThrow(/https/);
    await expect(settings({ ...FULL, SMTP_URL: "smtp://mail" })).rejects.toThrow(/MAIL_FROM/);
    await expect(settings({ ...FULL, GOOGLE_CLIENT_ID: "x" })).rejects.toThrow(/GOOGLE_CLIENT_SECRET/);
    // what is wrong is said without saying what was written
    await expect(settings({ ...FULL, APP_SECRET: "hunter2" })).rejects.not.toThrow(/hunter2/);
  });

  it("know that a site with https has a server in front", async () => {
    expect(await settings(FULL)).toMatchObject({ ACCOUNTS: true, HTTPS: true, PROXIES: 1, ORIGINS: ["https://example.com"] });
    expect(await settings({ ...FULL, TRUST_PROXY: "2" })).toMatchObject({ PROXIES: 2 });
  });
});

describe("passwords that anyone would try", () => {
  it.each(["1234567890", "0987654321", "password123", "P@ssw0rd2026", "qwertyuiop", "poiuytrewq", "abababababab", "aaaaaaaaaa", "iloveyou!!", "contraseña1", "Pomodoro2026", "ana.lopez1990"])("%s", (p) => expect(guessable(p, "ana.lopez@example.com")).toBe(true));
  it.each(["correct horse battery", "a brand new password", "tomate azul en la luna", "Xk9#mQ2$vL7p", "mi gato duerme siempre", "9f8a7c6b5d4e", "gdhs yeiw nvmx"])("not %s", (p) => expect(guessable(p, "ana.lopez@example.com")).toBe(false));
});

describe("letters", () => {
  const load = async (env: Record<string, string> = {}) => {
    await settings(env);
    return import("../../server/mail");
  };

  it("are written in both languages, with the link once in the text and nothing left to fill in", async () => {
    const { compose } = await load();
    for (const l of ["en", "es"] as const)
      for (const kind of ["reset", "confirm", "exists", "changed", "deleted"] as const) {
        const m = compose(kind, l, "http://127.0.0.1:3000/api/auth/x?a=1&b=<2>");
        expect(m.subject + m.text + m.html).not.toMatch(/\{\w+\}|undefined/);
        expect(m.html).not.toContain("<2>");
        expect(m.text.includes("http")).toBe(kind === "reset" || kind === "confirm");
        expect(m.html).toContain(`lang="${l}"`);
      }
  });

  it("use the language of the page", async () => {
    const { languageOf } = await load();
    const link = (back: string) => `http://127.0.0.1:3000/api/auth/verify?callbackURL=${encodeURIComponent(back)}`;
    const from = (page: string) => new Request("http://x/", { headers: { referer: page } });
    expect([languageOf(link("/es/tokyo?account=in")), languageOf(link("/tokyo")), languageOf(link("http://127.0.0.1:3000/es"))]).toEqual(["es", "en", "es"]);
    expect([languageOf(undefined, from("http://127.0.0.1:3000/es/anime")), languageOf(undefined, from("http://127.0.0.1:3000/essays")), languageOf()]).toEqual(["es", "en", "en"]);
    // the page to go back to knows better than the one that asked
    expect(languageOf(link("/tokyo"), from("http://127.0.0.1:3000/es"))).toBe("en");
  });

  it("go to a folder while there is no mail server, except in production", async () => {
    const folder = await mkdtemp(join(tmpdir(), "letters-"));
    vi.stubEnv("MAIL_FOLDER", folder);
    const quiet = vi.spyOn(console, "log").mockImplementation(() => {});
    const { mailMode, sendMail } = await load();
    expect(mailMode).toBe("folder");
    await sendMail("reset", "a@example.com", "en", "http://127.0.0.1:3000/api/auth/reset-password/abc");
    const files = await readdir(folder);
    expect(files.map((f) => f.split(".").at(-1)).sort()).toEqual(["html", "txt"]);
    expect(await readFile(join(folder, files.find((f) => f.endsWith("txt"))!), "utf8")).toContain("reset-password/abc");
    await expect(sendMail("reset", "a@example.com", "en", "https://evil.example/x")).rejects.toThrow(/another site/);
    quiet.mockRestore();
    await rm(folder, { recursive: true });
    expect((await load(FULL)).mailMode).toBeNull();
    expect((await load({ ...FULL, SMTP_URL: "smtp://127.0.0.1:1", MAIL_FROM: "a@example.com" })).mailMode).toBe("smtp");
  });
});
