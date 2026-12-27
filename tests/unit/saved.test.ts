import { beforeEach, describe, expect, it, vi } from "vitest";
import { SCENES } from "@/content/scenes";
import { PREFS, cleanPrefs } from "@/state/prefs";
import { SOUND, cleanSound, isMusic } from "@/state/sound";

const RUBBISH = [null, undefined, 0, 7, "", "text", true, [], [1, 2], {}, { scenes: null, mixes: null }, { scenes: 4, mixes: 4 }];

describe("choices read from the browser", () => {
  it("turns anything it does not understand into the first values", () => {
    for (const x of RUBBISH) {
      expect(cleanPrefs(x)).toEqual(PREFS);
      expect(cleanSound(x)).toEqual(SOUND);
    }
  });

  it("keeps what is right and mends the rest", () => {
    const p = cleanPrefs({ hide: false, motion: "off", notify: "yes", awake: 0, keys: false, scenes: { tokyo: "tokyo/last-train", anime: "tokyo/konbini", "dark-fantasy": "gone" }, extra: 1 });
    expect(p).toEqual({ ...PREFS, hide: false, motion: "off", keys: false, scenes: { ...PREFS.scenes, tokyo: "tokyo/last-train" } });
  });

  it("keeps the timer controls on the screen", () => {
    const at = (dock: unknown) => cleanPrefs({ dock }).dock;
    expect(at({ shape: "card", x: 0, y: 0.25 })).toEqual({ shape: "card", x: 0, y: 0.25 });
    expect(at({ shape: "column", x: 1, y: 0.5 })).toEqual({ shape: "column", x: 1, y: 0.5 });
    expect(at({ shape: "ball", x: 9, y: -4 })).toEqual({ shape: "bar", x: 1, y: 0 });
    for (const x of [null, 3, "left", [], { x: "0", y: Number.NaN }]) expect(at(x)).toEqual(PREFS.dock);
  });

  it("keeps volumes between silence and full, and forgets sounds that no longer exist", () => {
    const mix = { music: "gen:nothing", volume: 7, ambience: { rain: 0.4, wind: -3, meteor: 1 } };
    const s = cleanSound({ master: Number.NaN, muted: "no", bell: 0, mixes: { "tokyo/konbini": { focus: mix, rest: { ...mix, music: "none", volume: -1 } }, "tokyo/gone": { focus: mix, rest: mix }, all: { focus: mix } }, source: "spotify", links: { spotify: "x" } });
    expect(s).toMatchObject({ master: SOUND.master, muted: false, bell: true });
    expect(s).not.toHaveProperty("source");
    expect(s.mixes).toEqual({ "tokyo/konbini": { focus: { music: "none", volume: 1, ambience: { rain: 0.4 } }, rest: { music: "none", volume: 0, ambience: { rain: 0.4 } } } });
  });

  it("is not fooled by names that every object has", () => {
    for (const id of ["gen:toString", "gen:constructor", "gen:__proto__", "rec:toString"]) expect(isMusic(id), id).toBe(false);
  });

  it("starts every background sound low, under the music", () => {
    for (const s of SCENES)
      for (const { volume, ambience } of [s.mix.focus, s.mix.rest])
        for (const [id, v] of Object.entries(ambience)) expect(v > 0.05 && v <= 0.25 && v < volume, `${s.id} ${id} ${v}`).toBe(true);
  });

  it("only gives scenes music that exists", () => {
    for (const s of SCENES) for (const part of ["focus", "rest"] as const) expect(isMusic(s.mix[part].music), `${s.id} ${part}`).toBe(true);
  });
});

describe("a value kept in the browser", () => {
  const kept = new Map<string, string>();
  const heard: ((e: { key: string | null; newValue: string | null }) => void)[] = [];
  beforeEach(() => {
    kept.clear();
    heard.length = 0;
    vi.resetModules();
    vi.stubGlobal("window", { addEventListener: (_: string, f: (typeof heard)[number]) => heard.push(f) });
    vi.stubGlobal("localStorage", new Proxy({ getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) }, { ownKeys: () => [...kept.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }));
  });
  const number = (raw: unknown) => (typeof raw === "number" ? raw : 5);

  it("is read once, saved, and heard from other tabs", async () => {
    const { persisted } = await import("@/state/persisted");
    kept.set("pomodoro:n", "8");
    const n = persisted("n", 5, number);
    const calls = vi.fn();
    n.subscribe(calls);
    expect(n.get()).toBe(8);
    n.set((v) => v + 1);
    expect(kept.get("pomodoro:n")).toBe("9");
    heard[0]({ key: "pomodoro:n", newValue: "3" });
    expect(n.get()).toBe(3);
    heard[0]({ key: "pomodoro:other", newValue: "1" });
    expect(n.get()).toBe(3);
    heard[0]({ key: null, newValue: null });
    expect(n.get()).toBe(5);
    expect(calls).toHaveBeenCalledTimes(3);
  });

  it("survives broken text and blocked storage", async () => {
    const { persisted } = await import("@/state/persisted");
    kept.set("pomodoro:n", "{not json");
    expect(persisted("n", 5, number).get()).toBe(5);
    vi.stubGlobal("localStorage", {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    });
    const n = persisted("m", 5, number);
    n.set(6);
    expect(n.get()).toBe(6);
  });

  it("forgets everything of this site and nothing of others", async () => {
    const { forgetAll, persisted } = await import("@/state/persisted");
    kept.set("someone-else", "1");
    const n = persisted("n", 5, number);
    n.set(6);
    forgetAll();
    expect(n.get()).toBe(5);
    expect([...kept.keys()]).toEqual(["someone-else"]);
  });
});
