import express, { type Request, type Response, Router } from "express";
import { CALLER, auth } from "../auth";
import { callerOf, onlyFromHere, refuse } from "../here";
import { SITE_URL } from "../settings";

/** What signing in needs to know about a request. Nothing else is passed on. */
const PASS = ["cookie", "content-type", "origin", "referer", "user-agent", "sec-fetch-site", "sec-fetch-mode", "sec-fetch-dest", "accept"];

/** Better Auth speaks the requests and answers of the web platform, and Express those of Node. */
async function handle(req: Request, res: Response) {
  const a = auth();
  if (!a) return refuse(res, 404, "off");
  const headers = new Headers({ [CALLER]: callerOf(req) === "local" ? "127.0.0.1" : (req.ip ?? "127.0.0.1") });
  for (const name of PASS) {
    const v = req.get(name);
    if (v) headers.set(name, v);
  }
  const body = Buffer.isBuffer(req.body) && req.body.length ? new Uint8Array(req.body) : undefined;
  const answer = await a.handler(new Request(new URL(req.originalUrl, SITE_URL), { method: req.method, headers, body }));
  res.status(answer.status);
  answer.headers.forEach((v, k) => {
    if (k !== "set-cookie" && k !== "content-length") res.setHeader(k, v);
  });
  const cookies = answer.headers.getSetCookie();
  if (cookies.length) res.setHeader("set-cookie", cookies);
  res.setHeader("cache-control", "private, no-store");
  res.end(Buffer.from(await answer.arrayBuffer()));
}

export const authRoutes = Router()
  .use(onlyFromHere)
  .use((req, res, next) => (req.method === "GET" || req.method === "POST" ? next() : refuse(res, 405, "method")))
  .use(express.raw({ type: () => true, limit: "16kb" }), handle);
