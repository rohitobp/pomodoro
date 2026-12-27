import type { Request, Response, NextFunction } from "express";
import { ipKeyGenerator } from "express-rate-limit";
import { ORIGINS, PROXIES } from "./settings";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/** Whether a request that changes something was made by our own pages, not by another site that the person has open. */
export function fromHere(req: Request) {
  if (SAFE.has(req.method)) return true;
  const site = req.get("sec-fetch-site");
  const origin = req.get("origin");
  // browsers send at least one of the two with every such request, so none at all is not a browser of ours
  if (!site && !origin) return false;
  return (!site || site === "same-origin") && (!origin || ORIGINS.includes(origin));
}

export const onlyFromHere = (req: Request, res: Response, next: NextFunction) => (fromHere(req) ? next() : refuse(res, 403, "elsewhere"));

export const refuse = (res: Response, status: number, error: string) => void res.status(status).json({ error });

/** Who is calling, to count tries. One home has many IPv6 addresses, which count as one. */
export const callerOf = (req: Request) => (PROXIES ? ipKeyGenerator(req.ip ?? "", 56) : "local");
