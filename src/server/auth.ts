import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { SITE_URL } from "@/content/site";
import { db } from "./db";
import * as schema from "./db/schema";
import { mailReady, sendMail } from "./mail";
import { ACCOUNTS, APP_SECRET, GOOGLE, SPOTIFY } from "./settings";

/** Services people can sign in with, besides an email address and a password. */
export const SIGN_IN = { google: !!(GOOGLE.id && GOOGLE.secret), spotify: !!(SPOTIFY.id && SPOTIFY.secret) };

/** On this computer the site answers to two names. */
const twin = SITE_URL.includes("//127.0.0.1") ? SITE_URL.replace("//127.0.0.1", "//localhost") : SITE_URL.replace("//localhost", "//127.0.0.1");

const make = () =>
  betterAuth({
    appName: "Pomodoro",
    baseURL: SITE_URL,
    secret: APP_SECRET,
    trustedOrigins: [SITE_URL, twin],
    database: drizzleAdapter(db(), { provider: "pg", schema, transaction: true }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 200,
      revokeSessionsOnPasswordReset: true,
      // not awaited: a longer wait would tell a stranger that the address has an account
      sendResetPassword: mailReady ? async ({ user, url }) => void sendMail("reset", user.email, url).catch((e: Error) => console.error("mail not sent:", e.message)) : undefined,
    },
    socialProviders: {
      ...(SIGN_IN.google && { google: { clientId: GOOGLE.id!, clientSecret: GOOGLE.secret! } }),
      ...(SIGN_IN.spotify && { spotify: { clientId: SPOTIFY.id!, clientSecret: SPOTIFY.secret! } }),
    },
    // the same address at another service does not open an existing account
    account: { accountLinking: { disableImplicitLinking: true }, updateAccountOnSignIn: false },
    user: { deleteUser: { enabled: true } },
    session: { expiresIn: 60 * 86_400, updateAge: 86_400 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: { "/sign-in/*": { window: 60, max: 8 }, "/sign-up/*": { window: 60, max: 5 }, "/request-password-reset": { window: 300, max: 3 }, "/delete-user": { window: 60, max: 5 } },
    },
    databaseHooks: {
      // the site never shows a name or a picture, so they are not kept
      user: { create: { before: async (u) => ({ data: { ...u, name: "", image: null } }) } },
      session: { create: { before: async (s) => ({ data: { ...s, ipAddress: null, userAgent: null } }) } },
      // signing in only needs to know who it is, so the permissions that come along are not kept
      account: { create: { before: async (a) => ({ data: { ...a, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null } }) } },
    },
    // said out loud because the library turns the check off by itself in tests
    advanced: { cookiePrefix: "mp_auth", database: { generateId: "uuid" }, disableOriginCheck: false },
    telemetry: { enabled: false },
    // renews the cookie of someone who keeps coming back, whichever route they ask
    plugins: [nextCookies()],
  });

let made: ReturnType<typeof make> | undefined;
/** Null while accounts are switched off. */
export const auth = () => (ACCOUNTS ? (made ??= make()) : null);

export async function whoIs(headers: Headers) {
  const found = await auth()?.api.getSession({ headers });
  return found?.user ?? null;
}
