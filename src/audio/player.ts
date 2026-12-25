import type { Mix, MusicId } from "@/content/scenes";
import { TRACKS, trackById } from "@/content/tracks";
import type { World } from "@/content/worlds";
import { Ambient, type AmbienceId } from "./ambience";
import { Generator } from "./music";
import { type Rig, chime, createRig } from "./rig";
import type { StyleId } from "./styles";

/** Sliders feel even when the loudness follows a curve. */
const curve = (v: number) => v ** 1.7;

type Voice = { id: string; volume(v: number, fade?: number): void; stop(fade?: number): void; fill?(until: number): void };

/** A recording; when it ends, the next one of the same world begins. */
class Recording implements Voice {
  private el = new Audio();
  private gain: GainNode;
  /** Brings every recording to the same loudness. */
  private level: GainNode;
  private at: number;
  constructor(rig: Rig, readonly id: string, private onTrack: (id: string) => void) {
    this.gain = rig.ctx.createGain();
    this.gain.gain.value = 0;
    this.level = rig.ctx.createGain();
    this.at = TRACKS.findIndex((t) => t.id === id);
    this.el.preload = "auto";
    this.el.addEventListener("ended", this.next);
    (rig.ctx as AudioContext).createMediaElementSource(this.el).connect(this.level).connect(this.gain).connect(rig.music);
    this.play();
  }
  private play() {
    this.el.src = TRACKS[this.at].file;
    this.level.gain.value = 10 ** (TRACKS[this.at].gain / 20);
    void this.el.play().catch(() => {});
    this.onTrack(TRACKS[this.at].id);
  }
  private next = () => {
    const { world } = TRACKS[this.at];
    do this.at = (this.at + 1) % TRACKS.length;
    while (TRACKS[this.at].world !== world);
    this.play();
  };
  resume() {
    if (this.el.paused) void this.el.play().catch(() => {});
  }
  volume(v: number, fade = 0.15) {
    const { currentTime } = this.gain.context;
    this.gain.gain.cancelScheduledValues(currentTime);
    this.gain.gain.setTargetAtTime(v, currentTime, fade);
  }
  stop(fade = 0.5) {
    this.volume(0, fade);
    this.el.removeEventListener("ended", this.next);
    setTimeout(() => {
      this.el.pause();
      this.el.removeAttribute("src");
      this.gain.disconnect();
    }, fade * 5000);
  }
}

export type Wanted = {
  /** Whether anything should sound at all. */
  on: boolean;
  mix: Mix;
  master: number;
  muted: boolean;
  /** Music comes from Spotify or YouTube, so ours stays quiet. */
  external: boolean;
};

/** Plays what the page asks for. There is one per browser tab and it survives page changes. */
class Player {
  private rig?: Rig;
  private music?: Voice;
  private sounds = new Map<AmbienceId, Ambient>();
  private pumping?: ReturnType<typeof setInterval>;
  private resting?: ReturnType<typeof setTimeout>;
  private wanted?: Wanted;
  private subs = new Set<() => void>();
  /** True when the browser is waiting for a click before it lets us play. */
  blocked = false;
  /** The recording that is playing now, if any. */
  track: string | null = null;

  subscribe = (fn: () => void) => {
    this.subs.add(fn);
    return () => void this.subs.delete(fn);
  };
  private changed(patch: Partial<Pick<Player, "blocked" | "track">>) {
    if (Object.entries(patch).every(([k, v]) => this[k as "blocked"] === v)) return;
    Object.assign(this, patch);
    this.subs.forEach((f) => f());
  }

  /** Must run inside a click or key press the first time: browsers do not allow sound before that. */
  wake = () => {
    if (!this.rig) {
      if (!this.wanted?.on && !this.wanted) return;
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      // on iPhones, play even if the ring switch is off, like a music app
      if (nav.audioSession) nav.audioSession.type = "playback";
      const ctx = new AudioContext({ latencyHint: "playback" });
      this.rig = createRig(ctx);
      this.rig.master.gain.value = 0;
      ctx.addEventListener("statechange", this.check);
      document.addEventListener("visibilitychange", this.pump);
    }
    const ctx = this.rig.ctx as AudioContext;
    if (this.wanted?.on && ctx.state !== "running") void ctx.resume().then(this.check, () => {});
    this.sync();
  };

  private check = () => {
    const ctx = this.rig?.ctx as AudioContext | undefined;
    this.changed({ blocked: !!this.wanted?.on && !this.wanted.muted && ctx?.state !== "running" });
  };

  want(w: Wanted) {
    this.wanted = w;
    if (this.rig) {
      if (w.on) this.wake();
      else this.sync();
    }
    this.check();
  }

  private pump = () => {
    if (!this.rig) return;
    // hidden tabs are only allowed to work about once a second, so plan further ahead there
    const until = this.rig.ctx.currentTime + (document.hidden ? 2.4 : 0.35);
    this.music?.fill?.(until);
    for (const a of this.sounds.values()) a.fill(until);
  };

  private sync() {
    const { rig, wanted: w } = this;
    if (!rig || !w) return;
    const { ctx } = rig;
    clearTimeout(this.resting);
    if (w.on) {
      this.pumping ??= setInterval(this.pump, 80);
      (this.music as Recording | undefined)?.resume?.();
    }
    const music: MusicId = w.on && !w.external && w.mix.volume > 0 ? w.mix.music : "none";
    if (w.on && (this.music?.id ?? "none") !== music) {
      this.music?.stop(0.9);
      this.music = undefined;
      this.changed({ track: null });
      const [kind, id] = music.split(":");
      if (kind === "gen") {
        const g = new Generator(rig, id as StyleId);
        g.start();
        this.music = { id: music, volume: (v, f) => g.volume(v, f), stop: (f) => g.stop(f), fill: (u) => g.fill(u) };
      } else if (kind === "rec" && trackById(id)) {
        const r = new Recording(rig, id, (track) => this.changed({ track }));
        this.music = Object.assign(r, { id: music });
      }
    }
    if (w.on) {
      this.music?.volume(curve(w.mix.volume), 0.25);
      for (const [id, a] of this.sounds)
        if (!w.mix.ambience[id]) {
          a.stop(0.5);
          this.sounds.delete(id);
        }
      for (const [id, v] of Object.entries(w.mix.ambience) as [AmbienceId, number][]) {
        let a = this.sounds.get(id);
        if (!a) {
          a = new Ambient(rig, id);
          this.sounds.set(id, a);
        }
        a.volume(curve(v), 0.25);
      }
      this.pump();
    }
    const level = w.on && !w.muted ? curve(w.master) * 1.25 : 0;
    rig.master.gain.cancelScheduledValues(ctx.currentTime);
    rig.master.gain.setTargetAtTime(level, ctx.currentTime, w.on ? 0.25 : 0.4);
    if (!w.on)
      this.resting = setTimeout(() => {
        // fully faded out: stop working until someone presses start again
        clearInterval(this.pumping);
        this.pumping = undefined;
        void (ctx as AudioContext).suspend();
      }, 6000);
  }

  /**
   * Bells at the end of a phase. They sound even when the mix has just been switched off.
   * `brief` cuts their tail, for when Spotify waits to go on: nothing may overlap with it.
   */
  ring(world: World, kind: "focus" | "break", brief = false) {
    const { rig, wanted: w } = this;
    if (!rig) return;
    const { ctx } = rig;
    if (ctx.state === "suspended") void (ctx as AudioContext).resume();
    const t = ctx.currentTime;
    if (!w?.on) {
      rig.master.gain.cancelScheduledValues(t);
      rig.master.gain.setTargetAtTime(curve(w?.master ?? 0.8) * 1.25, t, 0.05);
      rig.master.gain.setTargetAtTime(0, t + (brief ? 4.1 : 7), brief ? 0.18 : 0.6);
      clearTimeout(this.resting);
      this.resting = setTimeout(() => this.sync(), brief ? 5000 : 9000);
    }
    // step back so that the bells are heard over the music
    for (const g of [rig.music.gain, rig.ambience.gain]) {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.35, t, 0.15);
      g.setTargetAtTime(1, t + 3.4, 1);
    }
    chime(rig, world, kind);
  }
}

export const player = new Player();
