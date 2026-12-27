import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Entry } from "@/timer/log";

/** The part of the server that the browser talks to, for one person. */
class Server {
  inside = true;
  down = false;
  settings: { prefs: Record<string, unknown>; lengths: Record<string, unknown>; sound: Record<string, unknown>; at: number } | null = null;
  sessions: Entry[] = [];
  days: string[] = [];
  calls: string[] = [];
  answer(path: string, init?: RequestInit): Response {
    const method = init?.method ?? "GET";
    const url = new URL(path, "http://site");
    this.calls.push(`${method} ${url.pathname.replace("/api/", "")}`);
    if (this.down) throw new TypeError("no network");
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    if (url.pathname === "/api/me") return Response.json({ accounts: true, google: false, mail: false, user: this.inside ? { email: "a@b.c", password: true } : null, access: { account: this.inside, plus: this.inside, only: [] } });
    if (!this.inside) return Response.json({ error: "signed-out" }, { status: 401 });
    if (url.pathname === "/api/auth/sign-out") {
      this.inside = false;
      return Response.json({ success: true });
    }
    if (url.pathname === "/api/me/settings") {
      if (method === "GET") return Response.json(this.settings);
      this.settings = { ...body, at: Date.now() };
      return Response.json({ at: this.settings!.at });
    }
    if (url.pathname === "/api/me/visits") {
      this.days = [...new Set([...this.days, ...body.days])].sort();
      return Response.json({ days: this.days });
    }
    if (method === "POST") {
      for (const s of body.sessions as Entry[]) if (!this.sessions.some((x) => x.id === s.id)) this.sessions.push(s);
      return Response.json({ ok: true });
    }
    const after = Number(url.searchParams.get("after"));
    const page = this.sessions.slice(after, after + 2);
    return Response.json({ sessions: page, after: after + page.length, more: page.length === 2 });
  }
  count = (what: string) => this.calls.filter((c) => c === what).length;
}

const T0 = Date.UTC(2026, 11, 25, 9);
const done = (n: number, more: Partial<Entry> = {}): Entry => ({ id: `focus-${n}`, phase: "focus", scene: "tokyo/konbini", startedAt: T0 + n * 60_000, endedAt: T0 + (n + 25) * 60_000, minutes: 25, complete: true, ...more });
const ids = (l: readonly Entry[]) => l.map((e) => e.id);

describe("an account that follows you", () => {
  let server: Server;
  let page: EventTarget & { visibilityState: string };
  let sync: typeof import("@/state/sync");
  let me: typeof import("@/state/me");
  let time: typeof import("@/timer/service");
  let prefs: typeof import("@/state/prefs");
  let sound: typeof import("@/state/sound");
  let level: typeof import("@/level/store");

  beforeEach(async () => {
    vi.useFakeTimers({ now: T0 + 86_400_000 });
    vi.resetModules();
    server = new Server();
    page = Object.assign(new EventTarget(), { visibilityState: "visible" });
    vi.stubGlobal("document", page);
    vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => server.answer(path, init));
    [sync, me, time, prefs, sound, level] = await Promise.all([import("@/state/sync"), import("@/state/me"), import("@/timer/service"), import("@/state/prefs"), import("@/state/sound"), import("@/level/store")]);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  const turn = async (to: "visible" | "hidden") => {
    page.visibilityState = to;
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
  };

  it("takes what is already here to a new account", async () => {
    time.log.set([done(1), done(2)]);
    time.actions.lengths({ focus: 50 });
    await sync.arrive();
    expect(server.settings!.lengths.focus).toBe(50);
    expect(ids(server.sessions)).toEqual(["focus-1", "focus-2"]);
    expect(me.signed.get()).toBe(true);
  });

  it("brings the settings of the account to a new device, except the permission to notify", async () => {
    await sync.arrive();
    prefs.setPrefs({ hide: false, notify: false });
    time.actions.lengths({ focus: 90 });
    await vi.advanceTimersByTimeAsync(2000);
    const theirs = server.settings!;
    expect(theirs.prefs).not.toHaveProperty("notify");

    // another device
    vi.resetModules();
    const other = await Promise.all([import("@/state/sync"), import("@/timer/service"), import("@/state/prefs")]);
    other[2].setPrefs({ hide: true, notify: true });
    other[1].actions.lengths({ focus: 10 });
    const sent = server.count("PUT me/settings");
    await other[0].arrive();
    await vi.advanceTimersByTimeAsync(5000);
    expect(other[1].lengths.get().focus).toBe(90);
    expect(other[2].prefs.get()).toMatchObject({ hide: false, notify: true });
    // what it has just received does not go back
    expect(server.count("PUT me/settings")).toBe(sent);
  });

  it("sends several quick changes once", async () => {
    await sync.arrive();
    const before = server.count("PUT me/settings");
    for (let v = 1; v <= 9; v++) sound.setSound({ master: v / 10 });
    await vi.advanceTimersByTimeAsync(2000);
    expect(server.count("PUT me/settings")).toBe(before + 1);
    expect(server.settings!.sound.master).toBe(0.9);
  });

  it("puts the sessions of two devices together, each one once", async () => {
    server.sessions = [done(1), done(5), done(9), done(12), done(20)];
    time.log.set([done(5), done(30)]);
    await sync.arrive();
    expect(ids(time.log.get())).toEqual(["focus-1", "focus-5", "focus-9", "focus-12", "focus-20", "focus-30"]);
    const before = server.count("POST me/sessions");
    time.log.set((l) => [...l, done(60)]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(server.count("POST me/sessions")).toBe(before + 1);
    expect(ids(server.sessions).filter((id) => id === "focus-5")).toHaveLength(1);
    expect(ids(server.sessions).at(-1)).toBe("focus-60");
  });

  it("puts the days of visit of two devices together and takes them away with the account", async () => {
    server.days = ["2026-12-20", "2026-12-21"];
    level.addDays(["2026-12-21", "2026-12-22"]);
    await sync.arrive();
    expect(level.visits.get()).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
    expect(server.days).toEqual(level.visits.get());
    const before = server.count("POST me/visits");
    level.addDays(["2026-12-23"]);
    level.addDays(["2026-12-23"]);
    await vi.advanceTimersByTimeAsync(100);
    expect(server.count("POST me/visits")).toBe(before + 1);
    expect(server.days.at(-1)).toBe("2026-12-23");
    // a day that never got there stays
    server.down = true;
    level.addDays(["2026-12-24"]);
    await vi.advanceTimersByTimeAsync(100);
    server.down = false;
    server.inside = false;
    time.actions.lengths({ focus: 11 });
    await vi.advanceTimersByTimeAsync(3000);
    expect(level.visits.get()).toEqual(["2026-12-24"]);
  });

  it("does not lose a session when the clock of the other device is ahead", async () => {
    server.sessions = [done(300)];
    await sync.arrive();
    time.log.set((l) => [...l, done(100)]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ids(server.sessions)).toContain("focus-100");
  });

  it("keeps changes made without a connection and sends them on return", async () => {
    await sync.arrive();
    server.down = true;
    time.actions.lengths({ focus: 33 });
    time.log.set([done(1)]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(server.settings!.lengths.focus).toBe(25);
    server.down = false;
    // someone else changed them meanwhile, but this change is the latest one to arrive
    server.settings = { ...server.settings!, lengths: { focus: 60 }, at: Date.now() };
    await turn("hidden");
    await vi.advanceTimersByTimeAsync(60_000);
    await turn("visible");
    expect(server.settings!.lengths.focus).toBe(33);
    expect(time.lengths.get().focus).toBe(33);
    expect(ids(server.sessions)).toEqual(["focus-1"]);
  });

  it("notices changes of another device when the page comes back into view", async () => {
    await sync.arrive();
    server.settings = { ...server.settings!, lengths: { ...server.settings!.lengths, focus: 45 }, at: Date.now() + 5 };
    server.sessions.push(done(7));
    await turn("hidden");
    await vi.advanceTimersByTimeAsync(60_000);
    await turn("visible");
    expect(time.lengths.get().focus).toBe(45);
    expect(ids(time.log.get())).toEqual(["focus-7"]);
  });

  it("clears the history when the account was closed elsewhere, but not what never reached it", async () => {
    time.log.set([done(1)]);
    await sync.arrive();
    server.inside = false;
    time.log.set((l) => [...l, done(2)]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ids(time.log.get())).toEqual(["focus-2"]);
    expect(me.signed.get()).toBe(false);
    // and it stops asking
    const n = server.calls.length;
    time.actions.lengths({ focus: 15 });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(server.calls).toHaveLength(n);
  });

  it("signs out only when the server has done it", async () => {
    time.log.set([done(1)]);
    await sync.arrive();
    time.actions.lengths({ focus: 20 });
    server.down = true;
    expect(await sync.leave()).toBe("OTHER");
    expect(me.signed.get()).toBe(true);
    expect(time.log.get()).toHaveLength(1);
    server.down = false;
    expect(await sync.leave()).toBeNull();
    expect(server.settings!.lengths.focus).toBe(20);
    expect(time.log.get()).toHaveLength(0);
    // the settings stay on this device
    expect(time.lengths.get().focus).toBe(20);
  });
});
