import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/**
 * The whole database. After a change run `npm run db:generate`, read the SQL it writes to drizzle/
 * and apply it with `npm run db:migrate`.
 */
const when = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = when("created_at").notNull().defaultNow();
const updatedAt = when("updated_at").notNull().defaultNow().$onUpdate(() => new Date());

// ───────── people and how they sign in (the shape Better Auth asks for) ─────────

export const user = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().default(""),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt,
  updatedAt,
});

/** The person a row belongs to. Everything of theirs goes away with the account. */
const owner = () => uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  token: text("token").notNull().unique(),
  expiresAt: when("expires_at").notNull(),
  // asked for by Better Auth but never filled in: src/server/auth.ts drops them before saving
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt,
  updatedAt,
}, (t) => [index("sessions_user").on(t.userId)]);

export const account = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  /** "credential" for a password, or "google" / "spotify". */
  providerId: text("provider_id").notNull(),
  accountId: text("account_id").notNull(),
  password: text("password"),
  // dropped before saving as well
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: when("access_token_expires_at"),
  refreshTokenExpiresAt: when("refresh_token_expires_at"),
  scope: text("scope"),
  createdAt,
  updatedAt,
}, (t) => [uniqueIndex("accounts_provider").on(t.providerId, t.accountId), index("accounts_user").on(t.userId)]);

/** Short-lived codes: state of a sign-in on its way, links to reset a password. */
export const verification = pgTable("verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: when("expires_at").notNull(),
  createdAt,
  updatedAt,
}, (t) => [index("verifications_identifier").on(t.identifier)]);

export const rateLimit = pgTable("rate_limits", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// ───────── what the timer keeps for them ─────────

/** Choices that follow a person from one device to another. The browser checks them when it reads them. */
export const settings = pgTable("settings", {
  userId: owner().primaryKey(),
  prefs: jsonb("prefs").$type<Record<string, unknown>>().notNull(),
  lengths: jsonb("lengths").$type<Record<string, unknown>>().notNull(),
  sound: jsonb("sound").$type<Record<string, unknown>>().notNull(),
  updatedAt,
});

export const phase = pgEnum("phase", ["focus", "short", "long"]);

export const focusSession = pgTable("focus_sessions", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: owner(),
  /** Made by the browser from the phase and its start, so sending it twice changes nothing. */
  key: text("key").notNull(),
  phase: phase("phase").notNull(),
  scene: text("scene").notNull().default(""),
  task: text("task"),
  startedAt: when("started_at").notNull(),
  endedAt: when("ended_at").notNull(),
  minutes: real("minutes").notNull(),
  complete: boolean("complete").notNull(),
}, (t) => [
  uniqueIndex("focus_sessions_key").on(t.userId, t.key),
  index("focus_sessions_ended").on(t.userId, t.endedAt),
  check("focus_sessions_times", sql`${t.endedAt} >= ${t.startedAt} and ${t.minutes} >= 0`),
]);

/** Days on which someone opened a world, as their own calendar had them. The level counts them. */
export const visit = pgTable("visits", {
  userId: owner(),
  day: date("day", { mode: "string" }).notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

// ───────── the future subscription ─────────

export const subscriptionStatus = pgEnum("subscription_status", ["trialing", "active", "past_due", "canceled", "expired"]);

/** One row per subscription at the payment provider, kept up to date by its notifications. */
export const subscription = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  provider: text("provider").notNull(),
  /** The id that the provider gave it. */
  reference: text("reference").notNull(),
  customer: text("customer"),
  plan: text("plan").notNull().default("plus"),
  status: subscriptionStatus("status").notNull(),
  /** Paid until this moment. A cancelled subscription still works until then. */
  paidUntil: when("paid_until"),
  createdAt,
  updatedAt,
}, (t) => [uniqueIndex("subscriptions_reference").on(t.provider, t.reference), index("subscriptions_user").on(t.userId)]);

/** Access given without a payment: friends, competitions, one scene bought on its own. */
export const grant = pgTable("grants", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: owner(),
  /** "plus" for everything, or the id of one scene or recording. */
  what: text("what").notNull().default("plus"),
  reason: text("reason"),
  /** Empty means for ever. */
  until: when("until"),
  createdAt,
}, (t) => [uniqueIndex("grants_user_what").on(t.userId, t.what)]);

/** Notifications of the payment provider. Each one is handled once, however often it arrives. */
export const billingEvent = pgTable("billing_events", {
  provider: text("provider").notNull(),
  id: text("id").notNull(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  receivedAt: when("received_at").notNull().defaultNow(),
  handledAt: when("handled_at"),
}, (t) => [primaryKey({ columns: [t.provider, t.id] })]);
