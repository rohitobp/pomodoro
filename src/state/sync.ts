import { addDays, cleanDays, visits } from "@/level/store";
import { clean } from "@/timer/core";
import { type Entry, merge, reviveLog } from "@/timer/log";
import { actions, lengths, log, task } from "@/timer/service";
import { askMe, signed } from "./me";
import { persisted } from "./persisted";
import { cleanPrefs, prefs } from "./prefs";
import { cleanSound, sound } from "./sound";

/**
 * Keeps this browser and the account in step. Everything works on the browser's own copy first, so the
 * timer never waits for the network. For the settings the latest change wins; sessions are added together.
 */
type Mark = {
  /** When the server stored the settings that we have. */
  at: number;
  /** Changed here and not sent yet. */
  dirty: boolean;
  /** Number of the last session read from the server. */
  after: number;
  /** End of the last session that the server is known to have. */
  sent: number;
};
const START: Mark = { at: 0, dirty: false, after: 0, sent: 0 };
const mark = persisted<Mark>("sync", START, (raw) => {
  const m = (raw && typeof raw === "object" ? raw : {}) as Partial<Mark>;
  const n = (v: unknown) => (typeof v === "number" && v > 0 ? v : 0);
  return { at: n(m.at), dirty: m.dirty === true, after: n(m.after), sent: n(m.sent) };
});
const note = (p: Partial<Mark>) => mark.set((m) => ({ ...m, ...p }));

let offs: (() => void)[] | null = null;
let applying = false;
let edits = 0;
let looked = 0;
let later: ReturnType<typeof setTimeout> | undefined;
let soon: ReturnType<typeof setTimeout> | undefined;

async function ask<T>(path: string, init?: { method: string; body: unknown }): Promise<T | undefined> {
  const r = await fetch(path, init && { method: init.method, headers: { "content-type": "application/json" }, body: JSON.stringify(init.body), keepalive: document.visibilityState === "hidden" }).catch(() => null);
  // signed out from another place, or after a long absence
  if (r?.status === 401 && offs) end();
  return r?.ok ? ((await r.json()) as T) : undefined;
}

type Theirs = { prefs: unknown; lengths: unknown; sound: unknown; at: number };
function apply(t: Theirs) {
  applying = true;
  // permission to notify belongs to each browser
  prefs.set((p) => ({ ...cleanPrefs(t.prefs), notify: p.notify }));
  actions.lengths(clean(t.lengths as Parameters<typeof clean>[0]));
  sound.set(cleanSound(t.sound));
  applying = false;
  note({ at: t.at, dirty: false });
}

async function sendSettings() {
  clearTimeout(later);
  const before = edits;
  const { notify: _, ...rest } = prefs.get();
  const r = await ask<{ at: number }>("/api/me/settings", { method: "PUT", body: { prefs: rest, lengths: lengths.get(), sound: sound.get() } });
  // something may have changed again on the way
  if (r) note({ at: r.at, dirty: edits !== before });
}

const LOT = 200;
const DAY = 86_400_000;
/** Sessions that the server has for certain, as far as this visit knows. */
const known = new Set<string>();
/** Goes back one more day, because the clocks of two devices may differ. The server ignores repeated ones. */
const unsent = () => log.get().filter((e) => e.endedAt > mark.get().sent - DAY && !known.has(e.id));

async function sendSessions() {
  clearTimeout(soon);
  const list = unsent();
  for (let i = 0; i < list.length; i += LOT) {
    const lot = list.slice(i, i + LOT);
    if (!(await ask("/api/me/sessions", { method: "POST", body: { sessions: lot } }))) return false;
    lot.forEach((e) => known.add(e.id));
    note({ sent: Math.max(mark.get().sent, ...lot.map((e) => e.endedAt)) });
  }
  return true;
}

async function readSessions() {
  const found: Entry[] = [];
  for (let more = true; more; ) {
    const page = await ask<{ sessions: unknown[]; after: number; more: boolean }>(`/api/me/sessions?after=${mark.get().after}`);
    if (!page) break;
    found.push(...reviveLog(page.sessions));
    note({ after: page.after });
    more = page.more;
  }
  if (!found.length) return;
  found.forEach((e) => known.add(e.id));
  const all = merge(log.get(), found);
  if (all.length !== log.get().length) log.set(all);
}

/** Days that the server has for certain, as far as this visit knows. */
const knownDays = new Set<string>();
/** Both sides end up with the days of the two. */
async function swapDays() {
  const days = visits.get().filter((d) => !knownDays.has(d));
  const r = await ask<{ days: unknown }>("/api/me/visits", { method: "POST", body: { days } });
  if (!r || !offs) return;
  const all = cleanDays(r.days);
  all.forEach((d) => knownDays.add(d));
  addDays(all);
}

/** `arriving` is true right after signing in: the settings of the account then replace the ones here. */
async function look(arriving = false) {
  looked = Date.now();
  const theirs = await ask<Theirs | null>("/api/me/settings");
  if (theirs && (arriving || !mark.get().dirty)) {
    if (theirs.at !== mark.get().at) apply(theirs);
  } else if (theirs !== undefined) await sendSettings();
  if (offs) await swapDays();
  if (offs && (await sendSessions())) await readSessions();
}

export function begin(arriving = false) {
  if (!offs) {
    const changed = () => {
      if (applying) return;
      edits++;
      note({ dirty: true });
      clearTimeout(later);
      later = setTimeout(sendSettings, 1500);
    };
    const finished = () => {
      clearTimeout(soon);
      soon = setTimeout(sendSessions, 400);
    };
    const came = () => {
      if (visits.get().some((d) => !knownDays.has(d))) void swapDays();
    };
    const turn = () => {
      if (document.visibilityState === "hidden") {
        if (mark.get().dirty) void sendSettings();
      } else if (Date.now() - looked > 30_000) void look();
    };
    document.addEventListener("visibilitychange", turn);
    offs = [prefs.subscribe(changed), lengths.subscribe(changed), sound.subscribe(changed), log.subscribe(finished), visits.subscribe(came), () => document.removeEventListener("visibilitychange", turn)];
  }
  return look(arriving);
}

/** Stops, and takes what belongs to the account off this browser. The settings stay, and so do sessions that never reached the account. */
function end() {
  const left = log.get().filter((e) => e.endedAt > mark.get().sent && !known.has(e.id));
  const days = visits.get().filter((d) => !knownDays.has(d));
  offs?.forEach((f) => f());
  offs = null;
  clearTimeout(later);
  clearTimeout(soon);
  known.clear();
  knownDays.clear();
  signed.set(false);
  log.set(left);
  visits.set(days);
  task.set("");
  mark.set(START);
  void askMe(true);
}

/** After signing in, by whatever way. */
export async function arrive() {
  signed.set(true);
  known.clear();
  knownDays.clear();
  mark.set(START);
  await Promise.all([askMe(true), begin(true)]);
}

/** Orders for the part of the server that handles sign-in. */
export async function post(what: string, body: object = {}): Promise<{ ok: true; body: { url?: string; token?: string | null } } | { ok: false; code: string }> {
  const r = await fetch(`/api/auth/${what}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const json = (await r?.json().catch(() => null)) as { url?: string; token?: string | null; code?: string } | null;
  return r?.ok ? { ok: true, body: json ?? {} } : { ok: false, code: r?.status === 429 ? "TOO_MANY" : (json?.code ?? "OTHER") };
}

/** Signs out. Like the next one, it gives the reason when it could not be done. */
export async function leave(): Promise<string | null> {
  // the last changes first
  if (mark.get().dirty) await sendSettings();
  await sendSessions();
  const r = await post("sign-out");
  if (r.ok) end();
  return r.ok ? null : r.code;
}

/** Deletes the account. */
export async function erase(password?: string): Promise<string | null> {
  const r = await post("delete-user", password ? { password } : {});
  if (r.ok) end();
  return r.ok ? null : r.code;
}
