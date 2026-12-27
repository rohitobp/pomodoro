import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { HOME, Visitor, linkIn, mailbox, openBackend, switchOn } from "./site";

let close: () => Promise<unknown>;
let mail: Awaited<ReturnType<typeof mailbox>>;
let db: Awaited<typeof import("../../server/db")>;
let tables: typeof import("../../server/db/schema");
let account: typeof import("../../server/account");

beforeAll(async () => {
  mail = Visitor.mail = await mailbox();
  switchOn({ SMTP_URL: mail.url, MAIL_FROM: "Pomodoro <hello@example.com>", GOOGLE_CLIENT_ID: "google-id", GOOGLE_CLIENT_SECRET: "google-secret" });
  [db, tables, account] = await Promise.all([import("../../server/db"), import("../../server/db/schema"), import("../../server/account")]);
  close = await openBackend();
});
afterAll(async () => {
  await close();
  await db.closeDb();
  mail.close();
});
let turn = 0;
beforeEach(async () => {
  // the counters in memory go by address
  Visitor.ip = `203.0.113.${++turn}`;
  await db.db().delete(tables.user);
  await db.db().delete(tables.rateLimit);
});

const box = (n: number) => ({ prefs: { hide: n % 2 === 0 }, lengths: { focus: n }, sound: { master: 0.5 } });
const T0 = Date.UTC(2026, 11, 25, 9);
const done = (i: number, more = {}) => ({ id: `focus-${T0 + i}`, phase: "focus", scene: "tokyo/konbini", startedAt: T0 + i, endedAt: T0 + i + 1_500_000, minutes: 25, complete: true, ...more });
const idOf = async (email: string) => (await db.db().select().from(tables.user).where(eq(tables.user.email, email)))[0].id;

describe("joining and signing in", () => {
  it("makes an account, says who it is and keeps no IP address, browser or readable password", async () => {
    const ana = new Visitor();
    expect((await ana.get("/api/me")).json).toMatchObject({ accounts: true, google: true, mail: true, user: null, access: { account: false, plus: false, only: [] } });
    expect((await ana.join("Ana@Example.com")).status).toBe(200);
    expect((await ana.get("/api/me")).json.user).toEqual({ email: "ana@example.com", password: true });
    const [s] = await db.db().select().from(tables.session);
    expect(s).toMatchObject({ ipAddress: null, userAgent: null });
    const [a] = await db.db().select().from(tables.account);
    expect(a.providerId).toBe("credential");
    expect(a.password).not.toContain("horse");
  });

  it("refuses short passwords, easy ones and wrong ones", async () => {
    const v = new Visitor();
    expect((await v.join("bo@example.com", "short")).json.code).toBe("PASSWORD_TOO_SHORT");
    await v.join("bo@example.com");
    for (const [i, easy] of ["password12345", "1234567890", "qwertyuiop", "aaaaaaaaaaaa", "Contraseña2026!", "P4ssw0rd2026", "bo2@example.com"].entries()) {
      // each from another place, or the limit of new accounts answers first
      Visitor.ip = `198.51.100.${i}`;
      expect([easy, (await new Visitor().signUp("bo2@example.com", easy)).json.code]).toEqual([easy, "PASSWORD_GUESSABLE"]);
    }
    await db.db().delete(tables.rateLimit);
    const wrong = await new Visitor().enter("bo@example.com", "not the password");
    expect([wrong.status, wrong.json.code]).toEqual([401, "INVALID_EMAIL_OR_PASSWORD"]);
    // the same answer when the address is unknown
    expect((await new Visitor().enter("nobody@example.com")).json.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("signs out for good", async () => {
    const v = new Visitor();
    await v.join("cy@example.com");
    const kept = new Map(v.jar);
    await v.post("/api/auth/sign-out");
    v.jar = kept;
    expect((await v.get("/api/me")).json.user).toBeNull();
  });

  it("slows down someone who tries many passwords", async () => {
    await new Visitor().join("di@example.com");
    const codes = [];
    for (let i = 0; i < 10; i++) codes.push((await new Visitor().enter("di@example.com", `guess number ${i}`)).status);
    expect(codes.slice(0, 8)).toEqual(Array(8).fill(401));
    expect(codes.slice(8)).toEqual([429, 429]);
  });

  it("does not take orders from other websites", async () => {
    const v = new Visitor();
    await v.join("ed@example.com");
    const away = { origin: "https://evil.example", "sec-fetch-site": "cross-site" };
    expect((await v.post("/api/auth/sign-out", {}, away)).status).toBe(403);
    expect((await v.put("/api/me/settings", box(1), away)).status).toBe(403);
    expect((await v.post("/api/me/sessions", { sessions: [] }, away)).status).toBe(403);
    expect((await v.get("/api/me")).json.user.email).toBe("ed@example.com");
  });
});

describe("a forgotten password", () => {
  it("sends a link in the language of the page, changes the password and closes the other sessions", async () => {
    const v = new Visitor();
    await v.join("fe@example.com");
    const ask = (email: string) => new Visitor().post("/api/auth/request-password-reset", { email, redirectTo: "/es/tokyo?account=reset" });
    expect((await ask("fe@example.com")).status).toBe(200);
    const letter = await mail.to("fe@example.com", /Alguien ha pedido una contraseña nueva/);
    // whoever reads the database does not find a link that works
    const stored = JSON.stringify(await db.db().select().from(tables.verification));
    const link = new URL(linkIn(letter));
    expect(stored).not.toContain(link.pathname.split("/").at(-1));
    const back = await new Visitor().follow(link.href);
    const to = new URL(back.headers.get("location")!, HOME);
    expect([to.pathname, to.searchParams.get("account")]).toEqual(["/es/tokyo", "reset"]);
    const token = to.searchParams.get("token");
    expect((await new Visitor().post("/api/auth/reset-password", { token, newPassword: "a brand new password" })).status).toBe(200);
    expect((await v.get("/api/me")).json.user).toBeNull();
    expect((await new Visitor().enter("fe@example.com")).status).toBe(401);
    expect((await new Visitor().enter("fe@example.com", "a brand new password")).status).toBe(200);
    // the link works once
    expect((await new Visitor().post("/api/auth/reset-password", { token, newPassword: "yet another password" })).status).toBe(400);
  });

  it("answers the same for an address without an account, and sends nothing", async () => {
    const before = mail.letters.length;
    expect((await new Visitor().post("/api/auth/request-password-reset", { email: "ghost@example.com", redirectTo: "/tokyo?account=reset" })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 200));
    expect(mail.letters).toHaveLength(before);
  });
});

describe("signing in with Google", () => {
  const jwt = (claims: object) => ["{}", JSON.stringify(claims), "x"].map((p) => Buffer.from(p).toString("base64url")).join(".");
  async function google(v: Visitor, email: string) {
    const start = await v.post("/api/auth/sign-in/social", { provider: "google", callbackURL: "/tokyo?account=in", errorCallbackURL: "/tokyo?account=failed" });
    const url = new URL(start.json.url);
    expect([url.host, url.searchParams.get("redirect_uri")]).toEqual(["accounts.google.com", `${HOME}/api/auth/callback/google`]);
    const now = Math.floor(Date.now() / 1000);
    const real = globalThis.fetch;
    const fake = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const to = String(input instanceof Request ? input.url : input);
      if (!to.startsWith("https://oauth2.googleapis.com/token")) return real(input, init);
      return Response.json({ access_token: "secret-access", refresh_token: "secret-refresh", expires_in: 3600, token_type: "Bearer", id_token: jwt({ iss: "https://accounts.google.com", aud: "google-id", sub: `sub-${email}`, email, email_verified: true, name: "Someone", iat: now, exp: now + 3600 }) });
    });
    const back = await v.get(`/api/auth/callback/google?code=abc&state=${url.searchParams.get("state")}`);
    fake.mockRestore();
    return new URL(back.headers.get("location")!, HOME);
  }

  it("makes an account without keeping the permission", async () => {
    const v = new Visitor();
    expect((await google(v, "gu@example.com")).searchParams.get("account")).toBe("in");
    expect((await v.get("/api/me")).json.user).toEqual({ email: "gu@example.com", password: false });
    const [a] = await db.db().select().from(tables.account);
    expect(a).toMatchObject({ providerId: "google", accessToken: null, refreshToken: null, idToken: null });
    const [u] = await db.db().select().from(tables.user);
    expect(u).toMatchObject({ name: "", image: null });
  });

  it("does not open an account that someone made with a password for the same address", async () => {
    await new Visitor().join("hal@example.com");
    const v = new Visitor();
    const to = await google(v, "hal@example.com");
    expect([to.searchParams.get("account"), to.searchParams.get("error")]).toEqual(["failed", "account_not_linked"]);
    expect((await v.get("/api/me")).json.user).toBeNull();
  });
});

describe("settings and sessions on every device", () => {
  it("keeps the settings of each person apart", async () => {
    const [a, b] = [new Visitor(), new Visitor()];
    await a.join("ida@example.com");
    await b.join("jo@example.com");
    expect((await a.get("/api/me/settings")).json).toBeNull();
    const first = (await a.put("/api/me/settings", box(50))).json.at;
    expect((await a.get("/api/me/settings")).json).toEqual({ ...box(50), at: first });
    const second = (await a.put("/api/me/settings", box(25))).json.at;
    expect(second).toBeGreaterThanOrEqual(first);
    expect((await a.get("/api/me/settings")).json.lengths).toEqual({ focus: 25 });
    expect((await b.get("/api/me/settings")).json).toBeNull();
  });

  it("stores each session once and hands out only the new ones", async () => {
    const v = new Visitor();
    await v.join("kim@example.com");
    await v.post("/api/me/sessions", { sessions: [done(1), done(2, { task: "Write" })] });
    await v.post("/api/me/sessions", { sessions: [done(2, { task: "Write" }), done(3, { complete: false, minutes: 4.5 })] });
    const all = (await v.get("/api/me/sessions")).json;
    expect(all.sessions).toEqual([done(1), done(2, { task: "Write" }), done(3, { complete: false, minutes: 4.5 })]);
    expect(all.more).toBe(false);
    await v.post("/api/me/sessions", { sessions: [done(4)] });
    expect((await v.get(`/api/me/sessions?after=${all.after}`)).json.sessions).toEqual([done(4)]);
  });

  it("keeps the days of visit of every device, each one once", async () => {
    const [v, w] = [new Visitor(), new Visitor()];
    expect((await v.post("/api/me/visits", { days: [] })).status).toBe(401);
    await v.join("liv@example.com");
    await w.join("max@example.com");
    expect((await v.post("/api/me/visits", { days: ["2026-12-21", "2026-12-20"] })).json).toEqual({ days: ["2026-12-20", "2026-12-21"] });
    const tomorrow = new Date(Date.now() + 40 * 3_600_000).toISOString().slice(0, 10);
    expect((await v.post("/api/me/visits", { days: ["2026-12-21", "2026-12-22", "2026-02-30", "1999-01-01", tomorrow.replace(/^\d+/, "2090"), "today", null, 5] })).json).toEqual({ days: ["2026-12-20", "2026-12-21", "2026-12-22"] });
    expect((await w.post("/api/me/visits", { days: [] })).json).toEqual({ days: [] });
    for (const bad of [{ days: "2026-12-20" }, {}, null, { days: Array(4001).fill("2026-12-20") }]) expect((await v.post("/api/me/visits", bad)).status).toBe(400);
    expect((await v.post("/api/me/visits", { days: [] }, { origin: "https://evil.example", "sec-fetch-site": "cross-site" })).status).toBe(403);
  });

  it("sends long histories in pages", async () => {
    const v = new Visitor();
    await v.join("lu@example.com");
    for (let k = 0; k < 3; k++) await v.post("/api/me/sessions", { sessions: Array.from({ length: 400 }, (_, i) => done(k * 400 + i)) });
    let after = 0;
    let n = 0;
    for (let more = true, pages = 0; more; pages++) {
      const page = (await v.get(`/api/me/sessions?after=${after}`)).json;
      n += page.sessions.length;
      ({ after, more } = page);
      expect(pages).toBeLessThan(5);
    }
    expect(n).toBe(1200);
  });

  it("refuses nonsense and strangers", async () => {
    const v = new Visitor();
    expect((await v.get("/api/me/settings")).status).toBe(401);
    expect((await v.put("/api/me/settings", box(1))).status).toBe(401);
    expect((await v.post("/api/me/sessions", { sessions: [done(1)] })).status).toBe(401);
    expect((await v.get("/api/me/export")).status).toBe(401);
    await v.join("mo@example.com");
    for (const bad of [{ sessions: Array.from({ length: 501 }, (_, i) => done(i)) }, { sessions: 1 }, {}, null]) expect((await v.post("/api/me/sessions", bad)).status).toBe(400);
    for (const bad of [{ prefs: 1, lengths: {}, sound: {} }, []]) expect((await v.put("/api/me/settings", bad)).status).toBe(400);
    expect((await v.put("/api/me/settings", { prefs: { a: "x".repeat(70_000) }, lengths: {}, sound: {} })).status).toBe(413);
    expect((await v.put("/api/me/settings", "{broken")).status).toBe(400);
    expect((await v.put("/api/me/settings", JSON.stringify(box(1)), { "content-type": "text/plain" })).status).toBe(400);
    expect((await v.get("/api/me/sessions?after=abc")).status).toBe(400);
    // a broken session is left out and the rest are kept
    await v.post("/api/me/sessions", { sessions: [done(1, { endedAt: T0 - 1 }), done(2, { phase: "nap" }), done(3), done(4, { task: "x".repeat(200) }), null] });
    expect((await v.get("/api/me/sessions")).json.sessions).toEqual([done(3)]);
  });
});

describe("what is open to whom", () => {
  it("follows the subscription and the gifts", async () => {
    await new Visitor().join("nia@example.com");
    const userId = await idOf("nia@example.com");
    const now = new Date();
    const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000);
    const plus = async () => (await account.accessOf(userId, now)).plus;
    expect(await plus()).toBe(false);
    const cases = [["active", 10, true], ["active", -1, false], ["trialing", 3, true], ["canceled", 5, true], ["canceled", -1, false], ["past_due", -2, true], ["past_due", -4, false], ["expired", 5, false]] as const;
    for (const [status, days, open] of cases) {
      await db.db().delete(tables.subscription);
      await db.db().insert(tables.subscription).values({ userId, provider: "test", reference: "sub_1", status, paidUntil: inDays(days) });
      expect([status, days, await plus()]).toEqual([status, days, open]);
    }
    await db.db().delete(tables.subscription);
    await db.db().insert(tables.grant).values([{ userId, what: "tokyo/konbini" }, { userId, what: "anime/seaside", until: inDays(-1) }]);
    expect(await account.accessOf(userId, now)).toEqual({ account: true, plus: false, only: ["tokyo/konbini"] });
    await db.db().insert(tables.grant).values({ userId, what: "plus", until: inDays(1) });
    expect(await plus()).toBe(true);
  });

  it("handles each notification of the payment provider once", async () => {
    const event = { provider: "test", id: "evt_1", type: "paid", payload: { a: 1 } };
    const put = () => db.db().insert(tables.billingEvent).values(event).onConflictDoNothing().returning({ id: tables.billingEvent.id });
    expect([(await put()).length, (await put()).length]).toEqual([1, 0]);
  });
});

describe("leaving", () => {
  it("hands over a copy of everything", async () => {
    const v = new Visitor();
    await v.join("oz@example.com");
    await v.put("/api/me/settings", box(40));
    await v.post("/api/me/sessions", { sessions: [done(1, { task: "Read" })] });
    await v.post("/api/me/visits", { days: ["2026-12-20"] });
    const copy = await v.get("/api/me/export");
    expect(copy.headers.get("content-disposition")).toContain("attachment");
    expect(copy.json).toMatchObject({ email: "oz@example.com", settings: box(40), visits: ["2026-12-20"], sessions: [{ task: "Read", minutes: 25 }] });
    expect(JSON.stringify(copy.json)).not.toMatch(/password|token/i);
  });

  it("deletes the account with everything in it, after checking the password", async () => {
    const v = new Visitor();
    await v.join("pat@example.com");
    await v.put("/api/me/settings", box(40));
    await v.post("/api/me/sessions", { sessions: [done(1)] });
    await v.post("/api/me/visits", { days: ["2026-12-20"] });
    const userId = await idOf("pat@example.com");
    await db.db().insert(tables.grant).values({ userId });
    expect((await v.post("/api/auth/delete-user", { password: "wrong password" })).status).toBe(400);
    expect((await v.get("/api/me")).json.user).not.toBeNull();
    expect((await v.post("/api/auth/delete-user", { password: "correct horse battery" })).status).toBe(200);
    for (const t of [tables.user, tables.session, tables.account, tables.settings, tables.focusSession, tables.visit, tables.grant]) expect(await db.db().select().from(t)).toHaveLength(0);
    expect((await v.get("/api/me")).json.user).toBeNull();
  });

  it("clears old sign-ins and the counters with IP addresses", async () => {
    await new Visitor().join("quin@example.com");
    const userId = await idOf("quin@example.com");
    await db.db().insert(tables.session).values({ userId, token: "old", expiresAt: new Date(Date.now() - 1000) });
    await db.db().insert(tables.rateLimit).values([{ key: "old", count: 1, lastRequest: Date.now() - 7_200_000 }, { key: "new", count: 1, lastRequest: Date.now() }]);
    await account.sweep(Date.now() + 1);
    const left = async () => [(await db.db().select().from(tables.session)).map((s) => s.token === "old"), (await db.db().select().from(tables.rateLimit)).map((r) => r.key).filter((k) => k === "old" || k === "new")];
    // it already ran when this test file asked who was there, and only runs once an hour
    await account.sweep(Date.now() + 3_700_000 * 2);
    expect((await left())[0]).not.toContain(true);
    expect((await left())[1]).not.toContain("old");
  });
});

describe("the letters", () => {
  it("have to be answered before anyone gets in, in their own language", async () => {
    const v = new Visitor();
    const r = await v.signUp("rae@example.com", undefined, { referer: `${HOME}/es/anime` });
    expect([r.status, r.json.token, v.jar.size]).toEqual([200, null, 0]);
    const letter = await mail.to("rae@example.com", /Confirm my address/);
    const early = await v.enter("rae@example.com");
    expect([early.status, early.json.code]).toEqual([403, "EMAIL_NOT_VERIFIED"]);
    // a link that somebody has changed does nothing
    const bad = await v.follow(linkIn(letter).replace(/token=[^&]{8}/, "token=AAAAAAAA"));
    expect(bad.headers.get("location")).toMatch(/error=/);
    expect((await v.get("/api/me")).json.user).toBeNull();
    const back = await v.follow(linkIn(letter));
    expect(new URL(back.headers.get("location")!, HOME).pathname).toBe("/tokyo");
    expect((await v.get("/api/me")).json.user.email).toBe("rae@example.com");
  });

  it("do not let a stranger find out who has an account, and tell its owner", async () => {
    await new Visitor().join("sam@example.com");
    const again = await new Visitor().signUp("SAM@example.com", "another good password");
    const fresh = await new Visitor().signUp("tea@example.com", "another good password");
    expect(again.status).toBe(200);
    expect(Object.keys(again.json.user).sort()).toEqual(Object.keys(fresh.json.user).sort());
    expect(again.json.token).toBeNull();
    await mail.to("sam@example.com", /you already have one/);
    expect((await new Visitor().enter("sam@example.com", "another good password")).status).toBe(401);
  });

  it("say that the password has changed, and the other devices are out", async () => {
    const [here, there] = [new Visitor(), new Visitor()];
    await here.join("uma@example.com");
    await there.enter("uma@example.com");
    const change = (currentPassword: string, newPassword: string) => here.post("/api/auth/change-password", { currentPassword, newPassword, revokeOtherSessions: true });
    expect((await change("not my password", "a brand new password")).json.code).toBe("INVALID_PASSWORD");
    expect((await change("correct horse battery", "password12345")).json.code).toBe("PASSWORD_GUESSABLE");
    expect((await change("correct horse battery", "a brand new password")).status).toBe(200);
    await mail.to("uma@example.com", /has just been changed/);
    expect((await here.get("/api/me")).json.user.email).toBe("uma@example.com");
    expect((await there.get("/api/me")).json.user).toBeNull();
    // signing out the others without changing anything
    await there.enter("uma@example.com", "a brand new password");
    expect((await here.post("/api/auth/revoke-other-sessions")).status).toBe(200);
    expect((await there.get("/api/me")).json.user).toBeNull();
    expect((await here.get("/api/me")).json.user).not.toBeNull();
  });

  it("say goodbye", async () => {
    const v = new Visitor();
    await v.join("vic@example.com");
    await v.post("/api/auth/delete-user", { password: "correct horse battery" });
    await mail.to("vic@example.com", /are gone, as you asked/);
  });
});

describe("the doors", () => {
  it("shut for an address after ten wrong passwords, wherever they come from, and open with a new password", async () => {
    await new Visitor().join("wes@example.com");
    const seen = [];
    for (let i = 0; i < 12; i++) {
      Visitor.ip = `198.51.100.${i}`;
      seen.push((await new Visitor().enter("wes@example.com", `guess number ${i}`)).status);
    }
    expect(seen).toEqual([...Array(10).fill(401), 429, 429]);
    Visitor.ip = "198.51.100.200";
    expect((await new Visitor().enter("wes@example.com")).status).toBe(429);
    // the address is not written down
    expect(JSON.stringify(await db.db().select().from(tables.rateLimit))).not.toContain("wes@");
    await new Visitor().post("/api/auth/request-password-reset", { email: "wes@example.com", redirectTo: "/tokyo?account=reset" });
    const back = await new Visitor().follow(linkIn(await mail.to("wes@example.com", /asked for a new password/)));
    const token = new URL(back.headers.get("location")!, HOME).searchParams.get("token");
    await new Visitor().post("/api/auth/reset-password", { token, newPassword: "a brand new password" });
    expect((await new Visitor().enter("wes@example.com", "a brand new password")).status).toBe(200);
  });

  it("count by the address that the server in front wrote down, not by the one that is claimed", async () => {
    const codes = [];
    for (let i = 0; i < 10; i++) codes.push((await new Visitor().post("/api/auth/sign-in/email", { email: `x${i}@example.com`, password: "guess" }, { "x-forwarded-for": `10.0.0.${i}, 192.0.2.9`, "x-pomodoro-caller": `10.0.0.${i}` })).status);
    expect(codes).toEqual([...Array(8).fill(401), 429, 429]);
  });

  it("only take orders from a browser that says where it is", async () => {
    const v = new Visitor();
    await v.join("xen@example.com");
    for (const from of [{ origin: undefined }, { origin: "null" }, { origin: "https://127.0.0.1.evil.example" }, { origin: HOME, "sec-fetch-site": "same-site" }]) expect([from, (await v.put("/api/me/settings", box(1), from)).status, (await v.post("/api/auth/sign-out", {}, from)).status]).toEqual([from, 403, 403]);
    expect((await v.put("/api/me/settings", box(1), { origin: "http://localhost:3000" })).status).toBe(200);
  });

  it("do not send anybody to another site", async () => {
    const r = await new Visitor().post("/api/auth/request-password-reset", { email: "xen@example.com", redirectTo: "https://evil.example/steal" });
    expect(r.status).toBe(403);
    const s = await new Visitor().post("/api/auth/sign-in/social", { provider: "google", callbackURL: "https://evil.example" });
    expect(s.status).toBe(403);
  });

  it("say little, and let nothing be kept, framed or run", async () => {
    const v = new Visitor();
    for (const path of ["/api/me", "/api/health", "/api/nothing", "/api/auth/get-session"]) {
      const { headers } = await v.get(path);
      expect(headers.get("x-powered-by"), path).toBeNull();
      expect(headers.get("cache-control"), path).toContain("no-store");
      expect(headers.get("content-security-policy"), path).toContain("default-src 'none'");
      expect(headers.get("x-content-type-options"), path).toBe("nosniff");
    }
    expect((await v.get("/api/health")).json).toEqual({ ok: true });
    expect((await v.get("/api/nothing")).status).toBe(404);
    expect((await v.post("/api/auth/sign-in/email", { email: "a@example.com", password: "x".repeat(20_000) })).status).toBe(413);
    for (const path of ["/api/auth/update-user", "/api/auth/change-email", "/api/auth/list-sessions"]) expect([404, 405]).toContain((await v.post(path)).status);
  });

  it("do not tell what went wrong inside", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const v = new Visitor();
    await v.join("yan@example.com");
    const broken = vi.spyOn(db.db(), "insert").mockImplementation(() => { throw new Error("relation secret_table is on fire"); });
    const r = await v.put("/api/me/settings", box(1));
    broken.mockRestore();
    expect([r.status, r.json]).toEqual([500, { error: "broken" }]);
    expect(quiet).toHaveBeenCalled();
    quiet.mockRestore();
  });

  it("give cookies that scripts and other sites cannot use", async () => {
    await new Visitor().join("zoe@example.com");
    const { headers } = await new Visitor().enter("zoe@example.com");
    const [cookie] = headers.getSetCookie().filter((c) => c.includes("session_token"));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=2592000/i);
  });
});
