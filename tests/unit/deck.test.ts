import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Deck, type Remote, type Report } from "@/music/deck";

/** A player that answers a little late, like the real ones. */
function fake(deck: Deck, { volume = false, delay = 30 } = {}) {
  const calls: string[] = [];
  let report!: Report;
  const undo = deck.connect(deck.on!.turn, (r) => {
    report = r;
    const remote: Remote = {
      play: () => (calls.push("play"), void setTimeout(() => r.state("playing"), delay)),
      pause: () => (calls.push("pause"), void setTimeout(() => r.state("paused"), delay)),
      destroy: () => void calls.push("destroy"),
      ...(volume ? { volume: (v: number) => void calls.push(`volume ${v}`) } : {}),
    };
    return remote;
  });
  return { calls, report, undo, last: () => calls.at(-1) };
}

describe("the player of Spotify and YouTube", () => {
  let deck: Deck;
  beforeEach(() => {
    vi.useFakeTimers();
    deck = new Deck();
  });
  afterEach(() => void vi.useRealTimers());
  const start = (service: "spotify" | "youtube", o?: Parameters<typeof fake>[1]) => {
    deck.put(service, "link");
    const f = fake(deck, o);
    f.report.ready();
    vi.advanceTimersByTime(100);
    return f;
  };

  it("plays as soon as it is ready", () => {
    const f = start("spotify");
    expect(f.calls).toEqual(["play"]);
    expect(deck.on?.state).toBe("playing");
  });

  it("waits with the timer and goes on with it", () => {
    const f = start("spotify");
    deck.hold("timer");
    vi.advanceTimersByTime(100);
    expect(deck.on?.state).toBe("paused");
    deck.release("timer");
    vi.advanceTimersByTime(100);
    expect(f.calls).toEqual(["play", "pause", "play"]);
    expect(deck.on?.state).toBe("playing");
  });

  it("does not start again what the person paused", () => {
    const f = start("spotify");
    vi.advanceTimersByTime(3000);
    f.report.state("paused");
    deck.hold("timer");
    deck.release("timer");
    expect(f.calls).toEqual(["play"]);
    expect(deck.on?.state).toBe("paused");
  });

  it("ignores old news after an order", () => {
    const f = start("spotify");
    deck.hold("timer");
    f.report.state("playing");
    expect(f.last()).toBe("pause");
    vi.advanceTimersByTime(100);
    expect(deck.on?.state).toBe("paused");
    deck.release("timer");
    expect(f.last()).toBe("play");
  });

  it("obeys the person who presses play inside the player while the timer is stopped", () => {
    const f = start("spotify");
    deck.hold("timer");
    vi.advanceTimersByTime(3000);
    f.report.state("playing");
    expect(deck.on?.state).toBe("playing");
    deck.release("timer");
    expect(f.calls).toEqual(["play", "pause"]);
  });

  it("starts again only when every reason to wait is gone", () => {
    const f = start("spotify");
    deck.hold("timer");
    deck.hold("bell");
    vi.advanceTimersByTime(100);
    deck.release("bell");
    expect(f.last()).toBe("pause");
    deck.release("timer");
    expect(f.last()).toBe("play");
  });

  it("silences Spotify completely before the bells", async () => {
    const f = start("spotify");
    let room = false;
    void deck.makeRoom().then(() => (room = true));
    await vi.advanceTimersByTimeAsync(10);
    expect(room).toBe(false);
    await vi.advanceTimersByTimeAsync(40);
    expect(room).toBe(true);
    expect(deck.on?.state).toBe("paused");
    deck.giveBack();
    expect(f.last()).toBe("play");
  });

  it("rings anyway if Spotify does not answer", async () => {
    start("spotify", { delay: 60_000 });
    let room = false;
    void deck.makeRoom().then(() => (room = true));
    await vi.advanceTimersByTimeAsync(1600);
    expect(room).toBe(true);
  });

  it("does not start the music after the bells if the timer has stopped", async () => {
    const f = start("spotify");
    deck.hold("timer");
    const room = deck.makeRoom();
    await vi.advanceTimersByTimeAsync(100);
    await room;
    deck.giveBack();
    expect(f.last()).toBe("pause");
  });

  it("only turns YouTube down for the bells", async () => {
    deck.loudness(0.8);
    const f = start("youtube", { volume: true });
    await deck.makeRoom();
    expect(f.last()).toBe("volume 0.2");
    deck.giveBack();
    expect(f.last()).toBe("volume 0.8");
    expect(f.calls).not.toContain("pause");
  });

  it("pauses when muted if the player has no volume", () => {
    const f = start("spotify");
    deck.loudness(0);
    expect(f.last()).toBe("pause");
    vi.advanceTimersByTime(100);
    deck.loudness(0.5);
    expect(f.last()).toBe("play");
  });

  it("does not listen to a player that was taken off", () => {
    const f = start("spotify");
    f.undo();
    deck.remove();
    f.report.state("playing");
    expect(deck.on).toBeNull();
    expect(f.last()).toBe("destroy");
  });

  it("shows what went wrong and can try again", () => {
    const f = start("spotify");
    f.report.failed("missing");
    expect(deck.on).toMatchObject({ state: "failed", problem: "missing" });
    f.undo();
    deck.put("spotify", "link");
    expect(deck.on).toMatchObject({ state: "loading" });
    expect(deck.on?.problem).toBeUndefined();
  });
});
