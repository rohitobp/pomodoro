import { randomBytes } from "node:crypto";
import { z } from "zod";

/**
 * Everything that can be switched on from outside, in one place and checked before anything starts. Without
 * any of these the site is a complete timer; each one adds something. They are explained in .env.example.
 */
const words = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v?.trim() || undefined]));
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const Env = z
  .object({
    NODE_ENV: z.string().default("development"),
    SITE_URL: z.url({ protocol: /^https?$/ }).default("http://127.0.0.1:3000").transform((s) => s.replace(/\/+$/, "")),
    ACCOUNTS: z.enum(["on", "off"]).default("off"),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "has to begin with postgres://").optional(),
    APP_SECRET: z.string().min(32, "needs at least 32 characters").optional(),
    API_PORT: z.coerce.number().int().min(1).max(65_535).default(4310),
    API_HOST: z.string().default("127.0.0.1"),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).optional(),
    SMTP_URL: z.string().regex(/^smtps?:\/\//, "has to begin with smtp:// or smtps://").optional(),
    MAIL_FROM: z.string().includes("@").optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
  })
  .superRefine((e, c) => {
    const say = (path: string, message: string) => c.addIssue({ code: "custom", path: [path], message });
    if (e.ACCOUNTS === "on") {
      if (!e.DATABASE_URL) say("DATABASE_URL", "is needed for accounts");
      if (!e.APP_SECRET) say("APP_SECRET", "is needed for accounts");
      if (e.NODE_ENV === "production" && !e.SITE_URL.startsWith("https://") && !LOCAL.test(e.SITE_URL)) say("SITE_URL", "has to begin with https:// to have accounts, or passwords would travel in the clear");
    }
    if (!e.SMTP_URL !== !e.MAIL_FROM) say(e.SMTP_URL ? "MAIL_FROM" : "SMTP_URL", "goes together with the other one");
    if (!e.GOOGLE_CLIENT_ID !== !e.GOOGLE_CLIENT_SECRET) say(e.GOOGLE_CLIENT_ID ? "GOOGLE_CLIENT_SECRET" : "GOOGLE_CLIENT_ID", "goes together with the other one");
  });

const read = Env.safeParse(words);
if (!read.success)
  // the names and what is wrong with them, never what is in them
  throw new Error(`The settings are not right:\n${read.error.issues.map((i) => `  ${i.path.join(".")} ${i.message}`).join("\n")}\nSee .env.example.`);
const e = read.data;

export const PRODUCTION = e.NODE_ENV === "production";
export const SITE_URL = e.SITE_URL;
export const HTTPS = e.SITE_URL.startsWith("https://");
/** On this computer the site answers to two names. */
export const ORIGINS = [...new Set([SITE_URL, ...(LOCAL.test(SITE_URL) ? [SITE_URL.replace("//127.0.0.1", "//localhost"), SITE_URL.replace("//localhost", "//127.0.0.1")] : [])])];
export const ACCOUNTS = e.ACCOUNTS === "on";
export const DATABASE_URL = e.DATABASE_URL;
/** Signs the sessions. */
export const APP_SECRET = e.APP_SECRET ?? randomBytes(32).toString("base64url");
export const PORT = e.API_PORT;
export const HOST = e.API_HOST;
/**
 * Servers in front of the site that write down who is calling. A site with https always has one. Without
 * any, the address that a request claims to come from could be made up, so it is not believed.
 */
export const PROXIES = e.TRUST_PROXY ?? (HTTPS ? 1 : 0);
export const SMTP_URL = e.SMTP_URL;
export const MAIL_FROM = e.MAIL_FROM;
export const GOOGLE = e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET ? { clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET } : null;
