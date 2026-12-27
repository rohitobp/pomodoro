import { sql } from "drizzle-orm";
import express, { type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { db } from "./db";
import { callerOf, refuse } from "./here";
import { authRoutes } from "./routes/auth";
import { meRoutes } from "./routes/me";
import { ACCOUNTS, HTTPS, PROXIES } from "./settings";

const limit = (perMinute: number) => rateLimit({ windowMs: 60_000, limit: perMinute, standardHeaders: "draft-8", legacyHeaders: false, keyGenerator: callerOf, handler: (_, res) => refuse(res, 429, "wait") });

/** The whole backend: who people are and what the timer keeps for them. Next draws the pages and passes /api on to this. */
export function createApp() {
  const app = express();
  // Next always stands in between, so the last address written down is the one that called Next or the server before it
  app.set("trust proxy", PROXIES);
  app.set("query parser", "simple");
  app.set("etag", false);
  app.disable("x-powered-by");

  // answers here are only data: nothing in them may run, be framed or be kept
  app.use(helmet({ contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] } }, strictTransportSecurity: HTTPS && { maxAge: 63_072_000, includeSubDomains: false }, crossOriginResourcePolicy: { policy: "same-origin" }, referrerPolicy: { policy: "no-referrer" }, xFrameOptions: { action: "deny" } }));
  app.use((_, res, next) => {
    res.setHeader("cache-control", "private, no-store");
    next();
  });

  /** For whoever watches that the site is alive. */
  app.get("/api/health", limit(120), async (_, res) => {
    if (ACCOUNTS) await db().execute(sql`select 1`);
    res.json({ ok: true });
  });
  app.use("/api/auth", limit(100), authRoutes);
  app.use("/api/me", limit(240), meRoutes);
  app.use((_, res) => refuse(res, 404, "nothing-here"));

  app.use((e: Error & { status?: number; type?: string }, req: Request, res: Response, _next: NextFunction) => {
    const known = typeof e.status === "number" && e.status >= 400 && e.status < 500;
    // what went wrong stays here; the other side only learns that it did
    if (!known) console.error(`${req.method} ${req.path}:`, e);
    if (res.headersSent) return void res.destroy();
    refuse(res, known ? e.status! : 500, known ? (e.status === 413 ? "too-big" : "wrong") : "broken");
  });
  return app;
}
