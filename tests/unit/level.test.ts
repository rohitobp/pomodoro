import { describe, expect, it } from "vitest";
import { SCENES } from "@/content/scenes";
import { WORLDS } from "@/content/worlds";
import { LOCALES, appText } from "@/i18n";
import { FEATS, FEAT_IDS, RANKS, dayNumber, journey, levelOf, needed, visitXp } from "@/level/level";
import { newsSince } from "@/level/news";
import { cleanDays } from "@/level/store";
import { cleanTitle, titleName, unlocked, wearing } from "@/level/titles";
import { type Entry, dayKey } from "@/timer/log";

const MIN = 60_000;
const DAY = 86_400_000;
/** A Friday at noon, on the clock of this computer. */
const NOON = new Date(2026, 11, 25, 12).getTime();
const on = (days: number, hour = 12) => new Date(2026, 11, 25 + days, hour).getTime();
let n = 0;
const s = (at: number, more: Partial<Entry> = {}): Entry => ({ id: `focus-${n++}`, phase: "focus", scene: "tokyo/konbini", startedAt: at - 25 * MIN, endedAt: at, minutes: 25, complete: true, ...more });
const keys = (...days: number[]) => days.map((d) => dayKey(on(d)));

describe("points and levels", () => {
  it("begins at level one with nothing", () => {
    expect(journey([], [], NOON)).toMatchObject({ xp: 0, level: 1, into: 0, need: 60, streak: 0, today: { visit: 0, first: 0, focus: 0 } });
  });

  it("climbs a little slower each time and never skips a point", () => {
    let total = 0;
    for (let level = 1; level < 60; level++) {
      expect(levelOf(total)).toEqual({ level, into: 0, need: needed(level) });
      expect(levelOf(total + needed(level) - 1).level).toBe(level);
      expect(needed(level + 1)).toBeGreaterThan(needed(level));
      total += needed(level);
    }
  });

  it("adds minutes, the visit, the first session of the day and the achievements", () => {
    const j = journey([s(NOON), s(NOON + 30 * MIN), s(NOON + 60 * MIN, { minutes: 9, complete: false }), s(NOON + 70 * MIN, { phase: "short", minutes: 5 })], keys(0), NOON + 2 * 60 * MIN);
    expect(j.today).toEqual({ visit: 10, first: 15, focus: 50 });
    expect(j.xp).toBe(75 + FEATS.first.xp);
    expect(j.level).toBe(2);
  });

  it("gives more for each day in a row, up to a week, and starts again after a gap without taking anything", () => {
    expect([1, 2, 3, 7, 8, 40].map(visitXp)).toEqual([10, 15, 20, 40, 40, 40]);
    const j = journey([], keys(-4, -3, -1, 0), NOON);
    expect(j).toMatchObject({ xp: 10 + 15 + 10 + 15, streak: 2 });
    expect(j.week.map((d) => d.here)).toEqual([false, false, true, true, false, true, true]);
  });

  it("keeps the row alive until today is over", () => {
    expect(journey([], keys(-2, -1), NOON)).toMatchObject({ streak: 2, today: { visit: 0 } });
    expect(journey([], keys(-3, -2), NOON).streak).toBe(0);
  });

  it("counts a day with a session as a visit, once", () => {
    expect(journey([s(NOON)], [], NOON).xp).toBe(journey([s(NOON)], keys(0), NOON).xp);
  });

  it("never takes points away when more history arrives", () => {
    const log: Entry[] = [];
    const days: string[] = [];
    let before = 0;
    for (let d = -60; d <= 0; d++) {
      if (d % 9) days.push(dayKey(on(d)));
      if (d % 4) log.push(s(on(d, 6 + (Math.abs(d) % 15)), { scene: SCENES[Math.abs(d) % SCENES.length].id }));
      const { xp } = journey(log, days, NOON);
      expect(xp).toBeGreaterThanOrEqual(before);
      before = xp;
    }
  });

  it("gives the same level whatever the order in which two devices met", () => {
    const a = [s(on(-3)), s(on(-1))];
    const all = journey(a, keys(-3, -2, -1), NOON);
    expect(journey(a, keys(-1, -3, -2), NOON)).toEqual(all);
  });

  it("numbers the days one after another through months, leap years and changes of the hour", () => {
    expect(dayNumber("2028-03-01") - dayNumber("2028-02-28")).toBe(2);
    expect(dayNumber("2027-03-29") - dayNumber("2027-03-28")).toBe(1);
    expect(dayNumber("2027-01-01") - dayNumber("2026-12-31")).toBe(1);
  });

  it("is quick with years of history", () => {
    const log = Array.from({ length: 12_000 }, (_, i) => s(on(-1500) + i * 3 * 60 * MIN));
    const t = performance.now();
    journey(log, [], NOON);
    expect(performance.now() - t).toBeLessThan(400);
  });
});

describe("achievements", () => {
  const got = (log: Entry[], days: string[] = [], now = NOON) => {
    const j = journey(log, days, now);
    return FEAT_IDS.filter((id) => j.feats[id].done);
  };
  const many = (count: number, make: (i: number) => Entry) => Array.from({ length: count }, (_, i) => make(i));

  it("recognises each one, and not a step before", () => {
    expect(got([])).toEqual([]);
    expect(got([s(NOON)])).toEqual(["first"]);
    expect(got(many(3, (i) => s(NOON - i * 30 * MIN)))).not.toContain("round");
    expect(got(many(4, (i) => s(NOON - (3 - i) * 30 * MIN)))).toContain("round");
    expect(got(many(8, (i) => s(NOON - (7 - i) * 30 * MIN)))).toContain("iron");
    expect(got([s(NOON, { minutes: 49.9 })])).not.toContain("deep");
    expect(got([s(NOON, { minutes: 50 })])).toContain("deep");
    expect(got([s(on(0, 7))])).toContain("early");
    expect(got([s(on(0, 9))])).not.toContain("early");
    expect(got([s(on(0, 1))])).toContain("owl");
    expect(got(many(10, (i) => s(NOON - i * DAY, { phase: "short", minutes: 5 })))).toEqual(["rested"]);
    // the 26th of December of 2026 is a Saturday
    expect(got([s(on(1)), s(on(2))], [], on(2))).toContain("weekend");
    expect(got([s(on(0)), s(on(1))], [], on(1))).not.toContain("weekend");
    expect(got([s(on(-9)), s(on(-1))])).toContain("back");
    expect(got([s(on(-6)), s(on(-1))])).not.toContain("back");
  });

  it("counts days in a row, places and hours", () => {
    expect(got([], keys(-12, -11, -10))).toEqual(["streak3"]);
    expect(got([], keys(-6, -5, -4, -3, -2, -1, 0))).toEqual(["streak3", "streak7"]);
    const places = SCENES.map((x, i) => s(NOON - i * DAY, { scene: x.id }));
    expect(got(places)).toEqual(expect.arrayContaining(["worlds", "local", "scenes"]));
    expect(got(places.slice(1))).not.toContain("scenes");
    expect(got([s(NOON, { scene: "gone/place" }), s(NOON, { scene: "" })])).toEqual(["first"]);
    expect(got(many(100, (i) => s(NOON - i * DAY)))).toEqual(expect.arrayContaining(["hundred", "hours10", "streak30"]));
  });

  it("can all be reached with the scenes that exist", () => {
    expect(SCENES.length).toBeGreaterThanOrEqual(FEATS.scenes.of);
    for (const w of WORLDS) expect(SCENES.filter((x) => x.world === w).length).toBeGreaterThanOrEqual(FEATS.local.of);
  });
});

describe("titles", () => {
  const at = (level: number) => ({ level, feats: journey([], [], NOON).feats });

  it("has a different name for each title in both languages", () => {
    for (const l of LOCALES) {
      const { ranks, feats } = appText[l].level;
      const all = [...WORLDS.flatMap((w) => ranks[w]), ...FEAT_IDS.map((id) => feats[id].name)];
      for (const w of WORLDS) expect(ranks[w]).toHaveLength(RANKS.length);
      expect(new Set(all).size).toBe(all.length);
    }
  });

  it("wears the highest of the world, or the chosen one if it has been earned", () => {
    expect(wearing("", at(1), "anime")).toBe("anime:0");
    expect(wearing("", at(12), "tokyo")).toBe("tokyo:3");
    expect(wearing("dark-fantasy:1", at(12), "tokyo")).toBe("dark-fantasy:1");
    expect(wearing("dark-fantasy:9", at(12), "tokyo")).toBe("tokyo:3");
    expect(wearing("feat:owl", at(12), "tokyo")).toBe("tokyo:3");
    expect(unlocked("feat:first", journey([s(NOON)], [], NOON))).toBe(true);
    expect(titleName("anime:5", appText.en)).toBe("Main character");
  });

  it("does not trust what the browser kept", () => {
    for (const bad of [null, 4, "", "tokyo", "tokyo:10", "tokyo:-1", "tokyo:1.5", "mars:1", "feat:toString", "feat:nothing", {}]) expect(cleanTitle(bad)).toBe("");
    expect(["tokyo:9", "feat:owl", "dark-fantasy:0"].map(cleanTitle)).toEqual(["tokyo:9", "feat:owl", "dark-fantasy:0"]);
    expect(cleanDays(["2026-12-25", "2026-12-24", "2026-12-25", "2026-99-99", 5, null])).toEqual(["2026-12-24", "2026-12-25"]);
    expect(cleanDays("x")).toEqual([]);
  });
});

describe("news", () => {
  const nothing = { level: 1, feats: [], day: "" };
  const today = dayKey(NOON);

  it("does not greet someone new, and thanks those who come back", () => {
    const first = newsSince(nothing, journey([], keys(0), NOON), today);
    expect(first.news).toEqual([]);
    const next = newsSince({ ...first.told, day: dayKey(on(-1)) }, journey([], keys(-1, 0), NOON), today);
    expect(next.news).toEqual([{ kind: "daily", points: 15, days: 2 }]);
    expect(newsSince(next.told, journey([], keys(-1, 0), NOON), today)).toEqual({ news: [], told: next.told });
  });

  it("tells a new level, with its title when there is one, and each achievement once", () => {
    const j = journey([s(NOON)], keys(0), NOON);
    const r = newsSince({ level: 1, feats: [], day: today }, j, today);
    expect(r.news).toEqual([{ kind: "level", level: 2, rank: null }, { kind: "feat", id: "first" }]);
    expect(newsSince(r.told, j, today).news).toEqual([]);
    expect(newsSince({ level: 2, feats: ["first"], day: today }, { ...j, level: 3 }, today).news).toEqual([{ kind: "level", level: 3, rank: 1 }]);
  });

  it("sums up a history that arrives at once, and never goes back", () => {
    const j = journey(SCENES.map((x, i) => s(on(-i), { scene: x.id })), [], NOON);
    const r = newsSince(nothing, j, today);
    expect(r.news).toHaveLength(1);
    expect(r.told.feats.length).toBeGreaterThan(3);
    expect(newsSince(r.told, journey([], [], NOON), today).told).toEqual(r.told);
  });
});
