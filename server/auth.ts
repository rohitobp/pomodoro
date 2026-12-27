import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { SITE_NAME } from "@/content/site";
import { db } from "./db";
import * as schema from "./db/schema";
import { forgive, tooMany, wrong } from "./guard";
import { type Letter, languageOf, mailMode, sendMail } from "./mail";
import { guessable } from "./passwords";
import { ACCOUNTS, APP_SECRET, GOOGLE, HTTPS, ORIGINS, SITE_URL } from "./settings";

/** The address of the caller, written by our own server. Whatever arrives with this name is thrown away first. */
export const CALLER = "x-pomodoro-caller";
/** New addresses have to be confirmed as soon as there is a real mail server. */
const CONFIRM = mailMode === "smtp";

/** Not awaited: a longer wait would tell a stranger that the address has an account. */
const write = (kind: Letter, user: { email: string }, request?: Request, url?: string) => void sendMail(kind, user.email, languageOf(url, request), url).catch((e: Error) => console.error(`mail "${kind}" not sent:`, e.message));

const said = (body: unknown, key: string) => {
  const v = (body as Record<string, unknown> | undefined)?.[key];
  return typeof v === "string" ? v : "";
};

const make = () =>
  betterAuth({
    appName: SITE_NAME,
    baseURL: SITE_URL,
    secret: APP_SECRET,
    trustedOrigins: ORIGINS,
    database: drizzleAdapter(db(), { provider: "pg", schema, transaction: true }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 200,
      requireEmailVerification: CONFIRM,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      sendResetPassword: mailMode ? async ({ user, url }, request) => write("reset", user, request, url) : undefined,
      onPasswordReset: async ({ user }, request) => {
        await forgive(user.email);
        write("changed", user, request);
      },
      // the person who joins is told the same as always, and the owner of the address gets to know
      onExistingUserSignUp: async ({ user }, request) => write("exists", user, request),
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }, request) => write("confirm", user, request, url),
      sendOnSignUp: CONFIRM,
      sendOnSignIn: CONFIRM,
      autoSignInAfterVerification: true,
      expiresIn: 24 * 3600,
    },
    socialProviders: GOOGLE ? { google: GOOGLE } : {},
    // the same address at another service does not open an existing account
    account: { accountLinking: { disableImplicitLinking: true }, updateAccountOnSignIn: false },
    user: { deleteUser: { enabled: true, afterDelete: async (user, request) => write("deleted", user, request) } },
    session: { expiresIn: 30 * 86_400, updateAge: 86_400 },
    // whoever reads the database does not get links that work
    verification: { storeIdentifier: "hashed" },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/*": { window: 60, max: 8 },
        "/sign-up/*": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/send-verification-email": { window: 300, max: 3 },
        "/reset-password": { window: 60, max: 5 },
        "/change-password": { window: 60, max: 5 },
        "/delete-user": { window: 60, max: 5 },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-in/email" && (await tooMany(said(ctx.body, "email")))) throw new APIError("TOO_MANY_REQUESTS", { code: "TOO_MANY", message: "Too many tries" });
        const fresh = ctx.path === "/sign-up/email" ? said(ctx.body, "password") : ctx.path === "/reset-password" || ctx.path === "/change-password" ? said(ctx.body, "newPassword") : "";
        if (fresh.length >= 10 && guessable(fresh, said(ctx.body, "email"))) throw new APIError("BAD_REQUEST", { code: "PASSWORD_GUESSABLE", message: "One of the first passwords that somebody would try" });
      }),
      after: createAuthMiddleware(async (ctx) => {
        const failed = ctx.context.returned instanceof APIError ? ctx.context.returned : null;
        if (ctx.path === "/sign-in/email") {
          if (failed?.body?.code === "INVALID_EMAIL_OR_PASSWORD") await wrong(said(ctx.body, "email"));
          else if (!failed) await forgive(said(ctx.body, "email"));
        }
        if (ctx.path === "/change-password" && !failed && ctx.context.session) write("changed", ctx.context.session.user, ctx.request);
      }),
    },
    databaseHooks: {
      // the site never shows a name or a picture, so they are not kept
      user: { create: { before: async (u) => ({ data: { ...u, name: "", image: null } }) } },
      session: { create: { before: async (s) => ({ data: { ...s, ipAddress: null, userAgent: null } }) } },
      // signing in only needs to know who it is, so the permissions that come along are not kept
      account: { create: { before: async (a) => ({ data: { ...a, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null } }) } },
    },
    advanced: {
      cookiePrefix: "mp_auth",
      useSecureCookies: HTTPS,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      database: { generateId: "uuid" },
      ipAddress: { ipAddressHeaders: [CALLER] },
      // said out loud because the library turns the check off by itself in tests
      disableOriginCheck: false,
      disableCSRFCheck: false,
    },
    // orders that the site does not use are not there to be tried
    disabledPaths: ["/update-user", "/change-email", "/link-social", "/unlink-account", "/list-accounts", "/get-access-token", "/refresh-token", "/account-info", "/list-sessions", "/sign-in/social/token"],
    logger: { level: "error" },
    telemetry: { enabled: false },
  });

let made: ReturnType<typeof make> | undefined;
/** Null while accounts are switched off. */
export const auth = () => (ACCOUNTS ? (made ??= make()) : null);

/** Who a request belongs to. With `renew`, the cookie of someone who keeps coming back lasts longer; it is then handed over. */
export async function whoIs(cookie: string | undefined, renew?: (cookies: string[]) => void) {
  const a = auth();
  if (!a || !cookie) return null;
  const { headers, response } = await a.api.getSession({ headers: new Headers({ cookie }), query: { disableRefresh: !renew }, returnHeaders: true });
  renew?.(headers.getSetCookie());
  return response?.user ?? null;
}
