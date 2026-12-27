import "server-only";
import { and, asc, eq, gt, inArray, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";
import type { Access } from "@/content/access";
import { db } from "./db";
import { account, focusSession, grant, rateLimit, session, settings, subscription, verification, visit } from "./db/schema";

/** What a person may use beyond the scenes that every account has: "plus", or single scenes and recordings. */
export async function accessOf(userId: string, now = new Date()): Promise<Access> {
  const [paid, given] = await Promise.all([
    db().select({ plan: subscription.plan }).from(subscription).where(and(eq(subscription.userId, userId), or(
      // a cancelled one lasts until the time already paid for, and a failed payment gets three days
      and(inArray(subscription.status, ["trialing", "active", "canceled"]), gt(subscription.paidUntil, now)),
      and(eq(subscription.status, "past_due"), gt(subscription.paidUntil, new Date(now.getTime() - 3 * 86_400_000))),
    ))),
    db().select({ what: grant.what }).from(grant).where(and(eq(grant.userId, userId), or(isNull(grant.until), gt(grant.until, now)))),
  ]);
  const all = [...paid.map((p) => p.plan), ...given.map((g) => g.what)];
  return { account: true, plus: all.includes("plus"), only: all.filter((w) => w !== "plus") };
}

export const hasPassword = async (userId: string) => (await db().select({ id: account.id }).from(account).where(and(eq(account.userId, userId), eq(account.providerId, "credential"))).limit(1)).length > 0;

let swept = 0;
/** Throws away what is no longer needed, at most once an hour: old sign-ins, used codes and the counters against abuse, which hold IP addresses. */
export async function sweep(now = Date.now()) {
  if (now - swept < 3_600_000) return;
  swept = now;
  const old = new Date(now);
  await Promise.all([db().delete(session).where(lt(session.expiresAt, old)), db().delete(verification).where(lt(verification.expiresAt, old)), db().delete(rateLimit).where(lt(rateLimit.lastRequest, now - 3_600_000))]).catch((e: Error) => console.error("clean-up failed:", e.message));
}

const box = z.record(z.string().max(60), z.unknown());
export const SettingsBody = z.object({ prefs: box, lengths: box, sound: box });
/** Milliseconds between 2020 and 2100. */
const moment = z.number().int().min(1_577_836_800_000).max(4_102_444_800_000);
const NewSession = z.object({
  id: z.string().min(1).max(40),
  phase: z.enum(["focus", "short", "long"]),
  scene: z.string().max(60),
  task: z.string().max(120).optional(),
  startedAt: moment,
  endedAt: moment,
  minutes: z.number().min(0).max(600),
  complete: z.boolean(),
}).refine((s) => s.endedAt >= s.startedAt);
type NewSession = z.infer<typeof NewSession>;
export const SessionsBody = z.object({ sessions: z.array(z.unknown()).max(500) });
/** The sessions of a list that make sense. One that is broken must not keep the others from being saved. */
export const valid = (list: readonly unknown[]) => list.flatMap((s) => NewSession.safeParse(s).data ?? []);

export async function readSettings(userId: string) {
  const [row] = await db().select({ prefs: settings.prefs, lengths: settings.lengths, sound: settings.sound, at: settings.updatedAt }).from(settings).where(eq(settings.userId, userId));
  return row ? { ...row, at: row.at.getTime() } : null;
}

export async function writeSettings(userId: string, body: z.infer<typeof SettingsBody>) {
  const updatedAt = new Date();
  await db().insert(settings).values({ userId, ...body, updatedAt }).onConflictDoUpdate({ target: settings.userId, set: { ...body, updatedAt } });
  return updatedAt.getTime();
}

const PAGE = 500;
/** Sessions stored after the one with number `after`, oldest first. */
export async function readSessions(userId: string, after: number) {
  const rows = await db().select().from(focusSession).where(and(eq(focusSession.userId, userId), gt(focusSession.id, after))).orderBy(asc(focusSession.id)).limit(PAGE);
  return {
    sessions: rows.map((r) => ({ id: r.key, phase: r.phase, scene: r.scene, ...(r.task ? { task: r.task } : {}), startedAt: r.startedAt.getTime(), endedAt: r.endedAt.getTime(), minutes: r.minutes, complete: r.complete })),
    after: rows.at(-1)?.id ?? after,
    more: rows.length === PAGE,
  };
}

export async function addSessions(userId: string, list: readonly NewSession[]) {
  if (!list.length) return;
  await db().insert(focusSession).values(list.map(({ id, startedAt, endedAt, ...s }) => ({ ...s, userId, key: id, startedAt: new Date(startedAt), endedAt: new Date(endedAt) }))).onConflictDoNothing({ target: [focusSession.userId, focusSession.key] });
}

/** Real days from 2020 until tomorrow, because it may already be tomorrow where the person is. */
const Day = z.iso.date().refine((d) => d >= "2020-01-01" && Date.parse(d) <= Date.now() + 86_400_000);
export const VisitsBody = z.object({ days: z.array(z.unknown()).max(4000) });
export const validDays = (list: readonly unknown[]) => [...new Set(list.flatMap((d) => Day.safeParse(d).data ?? []))];

export async function readVisits(userId: string) {
  return (await db().select({ day: visit.day }).from(visit).where(eq(visit.userId, userId)).orderBy(asc(visit.day))).map((v) => v.day);
}

export async function addVisits(userId: string, days: readonly string[]) {
  if (days.length) await db().insert(visit).values(days.map((day) => ({ userId, day }))).onConflictDoNothing();
}

/** Everything kept about a person, for the download in the profile. */
export async function everythingOf(userId: string) {
  const [set, visits, sessions] = await Promise.all([readSettings(userId), readVisits(userId), db().select().from(focusSession).where(eq(focusSession.userId, userId)).orderBy(asc(focusSession.startedAt))]);
  return { settings: set, visits, sessions: sessions.map(({ userId: _, key: __, ...s }) => s) };
}
