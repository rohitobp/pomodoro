/** Position in the atlas (x, y, w, h) and in the scene (x, y). */
export type Frame = readonly [number, number, number, number, number, number];
export type SceneMeta = {
  size: readonly [number, number];
  /** Rows of the scene that a screen shows, more or less. The more, the smaller its pixels. 360 if it does not say. */
  rows?: number;
  atlas: readonly [number, number];
  frames: Record<string, Frame>;
};

export type Phase = "focus" | "short" | "long";
export type RunState = "idle" | "running" | "paused";

/** What the scenery needs to know about the timer. The engine reads it every frame. */
export type TimerSignal = {
  phase: Phase;
  state: RunState;
  /** 0 at the start of the session, 1 at the end. */
  progress: number;
  /** Focus sessions finished today. */
  done: number;
  /** The time left as the scene writes it: "24:59", "25m" for whole minutes, or nothing. */
  clock: string;
};

export type DrawOpts = {
  /** Opacity, or strength when `add` is set. */
  a?: number;
  /** Add light instead of painting over. */
  add?: boolean;
  tint?: readonly [number, number, number];
  flipX?: boolean;
  flipY?: boolean;
  /** Per-pixel effect, see the shader in batch.ts */
  fx?: Fx;
  p1?: number;
  p2?: number;
  p3?: number;
  w?: number;
  h?: number;
};

export const enum Fx {
  None = 0,
  /** Wet-ground ripples. p1 = strength, p2 = scene row where the water starts. */
  Ripple = 1,
  /** Leaves and grass in the wind. p1 = pixels of sway, p2 = 1 anchored at the bottom, -1 at the top. */
  Sway = 2,
  /** Stars. p1 = speed. */
  Twinkle = 3,
  /** Image that repeats sideways. p1 = offset in pixels. */
  Loop = 4,
  /** Light that crawls over water. p1 = speed, p2 = threshold. */
  Shimmer = 5,
  /** Fish seen from above, painted nose to the right. p1 = heading, p2 = bend of the spine per pixel, p3 = phase of the tail. The area drawn is a square 8 px wider than the image. */
  Swim = 6,
}

export type View = {
  /** Visible size in art pixels. */
  w: number;
  h: number;
  /** Top-left of the visible area in the scene. */
  x: number;
  y: number;
  /** What the controls cover, where they are at first: rows from the bottom, and as much as `side` to each side of the middle. 0 without controls. */
  foot: number;
  side: number;
};

export type SceneCtx = {
  t: number;
  /** Seconds since the last picture. It is 0 while the timer is paused: then nothing may move. */
  dt: number;
  /** One single photograph, with nothing before it: whatever has a past goes at once to where it belongs. */
  photo: boolean;
  view: View;
  timer: TimerSignal;
  /** 0 = focus, 1 = break; eases between the two. */
  rest: number;
  /** How far the focus session has gone, 0 to 1. It stays at 1 during the break and eases, so a skip never makes the scenery jump. */
  arc: number;
};

export type LiveScene = { draw(ctx: SceneCtx): void; grade?(ctx: SceneCtx): Grade };

export type Grade = {
  tint?: readonly [number, number, number];
  /** 1 = unchanged */
  saturation?: number;
  vignette?: number;
  /** Added to every pixel: lightning, sunrise. */
  flash?: readonly [number, number, number];
};

export type SceneModule = {
  meta: SceneMeta;
  /** What a narrow screen must never cut off: a sign, a face, the figure of the scene. */
  keep: { x: number; y: number; w: number; h: number };
  /** Scene point shown in the middle of a wide screen. */
  look: { x: number; y: number };
  /** Same for tall screens; defaults to what is kept. */
  lookTall?: { x: number; y: number };
  create(b: import("./batch").Batch): LiveScene;
};
