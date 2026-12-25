import "server-only";
import { NextResponse } from "next/server";

/** Whether a request was made by our own pages, not by another site that the person has open. */
export function fromHere(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = req.headers.get("origin");
  return !origin || new URL(origin).host === req.headers.get("host");
}

const own = { headers: { "cache-control": "private, no-store" } };
export const reply = (body: unknown) => NextResponse.json(body, own);
export const refuse = (status: number, error: string) => NextResponse.json({ error }, { status, ...own });

/** Reads JSON up to a size, or null. */
export async function bodyOf(req: Request, max = 256 * 1024): Promise<unknown> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
