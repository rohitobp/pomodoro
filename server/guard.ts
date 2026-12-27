import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "./db";
import { rateLimit } from "./db/schema";

/**
 * Wrong passwords for one address, wherever they come from: somebody with many computers gets no more tries
 * than somebody with one. The address itself is not written down.
 */
const TRIES = 10;
const WINDOW = 15 * 60_000;
const keyOf = (email: string) => `wrong:${createHash("sha256").update(email.trim().toLowerCase()).digest("base64url")}`;

export async function tooMany(email: string, now = Date.now()) {
  const [row] = await db().select().from(rateLimit).where(eq(rateLimit.key, keyOf(email)));
  return !!row && row.count >= TRIES && now - row.lastRequest < WINDOW;
}

export async function wrong(email: string, now = Date.now()) {
  await db().insert(rateLimit).values({ key: keyOf(email), count: 1, lastRequest: now }).onConflictDoUpdate({
    target: rateLimit.key,
    // it starts again after a quiet while
    set: { count: sql`case when ${rateLimit.lastRequest} < ${now - WINDOW} then 1 else ${rateLimit.count} + 1 end`, lastRequest: now },
  });
}

export const forgive = async (email: string) => void (await db().delete(rateLimit).where(eq(rateLimit.key, keyOf(email))));
