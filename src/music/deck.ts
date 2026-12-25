import type { Source } from "@/state/sound";

export type Service = Exclude<Source, "app">;
/** offline: their script did not load · missing: they cannot find it, or nobody else may play it · account: the permission ran out */
export type Problem = "offline" | "missing" | "account";
export type Track = { title: string; artists: string; cover: string | null; link: string };
export type On = {
  service: Service;
  link: string;
  /** Grows each time something is put on, so that the same link can be put on again. */
  turn: number;
  state: "loading" | "playing" | "paused" | "failed";
  problem?: Problem;
  /** Only 30 seconds of each song, because nobody is signed in to Spotify in this browser. */
  preview?: boolean;
  /** Only with a linked account: then the song is shown by us and not by their player. */
  track?: Track;
};

/** What each player lets us do. */
export type Remote = {
  play(): void;
  pause(): void;
  /** Spotify's own player does not let other sites change its volume. */
  volume?(v: number): void;
  next?(): void;
  previous?(): void;
  destroy(): void;
};
/** What each player tells us. */
export type Report = {
  ready(): void;
  state(s: "playing" | "paused"): void;
  preview(): void;
  track(t: Track): void;
  failed(p: Problem): void;
};

/** Why the music is waiting. The last reason to go starts it again. */
type Hold = "timer" | "bell" | "mute";
const LATE = 2500;

/**
 * The player of Spotify or YouTube on the screen: what is on it, whether it plays, and who paused it.
 * If you paused it, it stays paused. If the timer, the bells or the mute key did, it carries on afterwards.
 */
export class Deck {
  on: On | null = null;
  private remote?: Remote;
  private subs = new Set<() => void>();
  private held = new Set<Hold>();
  /** Whether the person wants to hear music, apart from any pause of ours. */
  private wanted = false;
  /** Players answer late and repeat old news; after an order, news that contradict it are ignored for a while. */
  private ordered?: { state: "playing" | "paused"; until: number };
  private level = 1;
  private waiting: (() => void)[] = [];

  subscribe = (fn: () => void) => {
    this.subs.add(fn);
    return () => void this.subs.delete(fn);
  };
  private change(on: On | null) {
    this.on = on;
    this.subs.forEach((f) => f());
  }
  private patch(p: Partial<On>) {
    if (this.on && Object.entries(p).some(([k, v]) => this.on![k as keyof On] !== v)) this.change({ ...this.on, ...p });
  }
  private order(state: "playing" | "paused") {
    if (!this.remote || this.on?.state === "failed") return;
    this.ordered = { state, until: Date.now() + LATE };
    if (state === "playing") this.remote.play();
    else this.remote.pause();
  }
  private settle() {
    this.waiting.splice(0).forEach((f) => f());
  }

  /** Puts something on, and plays it. */
  put(service: Service, link: string) {
    this.held.clear();
    this.wanted = true;
    this.ordered = undefined;
    this.change({ service, link, turn: (this.on?.turn ?? 0) + 1, state: "loading" });
  }
  /** Takes it off and puts the player away. */
  remove() {
    this.held.clear();
    this.wanted = false;
    if (this.on) this.change(null);
    this.settle();
  }

  /** The page made the player for this turn; from here on it answers to us. */
  connect(turn: number, make: (r: Report) => Remote): () => void {
    let live = true;
    const mine = (fn: () => void) => () => live && this.on?.turn === turn && fn();
    const remote = make({
      ready: mine(() => {
        this.patch({ state: this.on!.state === "playing" ? "playing" : "paused", problem: undefined });
        remote.volume?.(this.level);
        if (this.wanted && !this.held.size) this.order("playing");
      }),
      state: (s) => mine(() => this.heard(s))(),
      preview: mine(() => this.patch({ preview: true })),
      track: (track) => mine(() => this.patch({ track }))(),
      failed: (problem) =>
        mine(() => {
          this.patch({ state: "failed", problem });
          this.settle();
        })(),
    });
    this.remote = remote;
    return () => {
      live = false;
      remote.destroy();
      if (this.remote === remote) this.remote = undefined;
    };
  }

  private heard(state: "playing" | "paused") {
    const o = this.ordered;
    if (o && state !== o.state && Date.now() < o.until) return;
    this.ordered = undefined;
    if (state === "playing") {
      // someone pressed play inside the player while we were holding it: they decide
      this.held.clear();
      this.wanted = true;
    } else if (!this.held.size) this.wanted = false;
    this.patch({ state, problem: undefined });
    if (state === "paused") this.settle();
  }

  hold(why: Hold) {
    if (!this.on || !this.wanted) return;
    const first = !this.held.size;
    this.held.add(why);
    if (first) this.order("paused");
  }
  release(why: Hold) {
    if (this.held.delete(why) && !this.held.size && this.wanted) this.order("playing");
  }

  /** The main volume of the site, for the players that allow it. For the others, silence means a pause. */
  loudness(v: number) {
    this.level = v;
    if (this.remote?.volume) this.remote.volume(v);
    else if (v === 0) this.hold("mute");
    if (v > 0) this.release("mute");
  }

  /**
   * Before the bells: Spotify forbids mixing its music with other sounds, so it stops completely;
   * YouTube only steps back. The promise is kept when there is room to ring.
   */
  async makeRoom(): Promise<void> {
    if (this.on?.service === "youtube") return this.remote?.volume?.(this.level * 0.25);
    if (this.on?.state !== "playing" && this.on?.state !== "loading") return;
    const quiet = new Promise<void>((done) => {
      this.waiting.push(done);
      setTimeout(done, 1500);
    });
    const already = this.held.size > 0 && !this.ordered;
    this.hold("bell");
    if (!already) await quiet;
  }
  giveBack() {
    if (this.on?.service === "youtube") this.remote?.volume?.(this.level);
    this.release("bell");
  }

  next = () => this.remote?.next?.();
  previous = () => this.remote?.previous?.();
  /** The play button of the player that we draw ourselves. */
  toggle = () => {
    if (this.on?.state === "playing") {
      this.wanted = false;
      this.held.clear();
      this.order("paused");
    } else {
      this.wanted = true;
      this.held.clear();
      this.order("playing");
    }
  };
}

export const deck = new Deck();
