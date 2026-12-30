import type { Batch } from "./batch";
import { clamp01 } from "./effects";
import type { DrawOpts, SceneCtx } from "./types";

/**
 * The two things that every scene has: the time left, written on something that belongs there, and the mark of
 * the site, an hourglass with a tomato on top. The pictures come from art/lib/brand.ts.
 */

/** The hourglass in two sizes. `rows` is the width of the inside of a bulb, from its cap to the neck. */
export const GLASS = {
  large: { w: 26, cap: 4, rows: [14, 16, 16, 16, 16, 14, 14, 12, 10, 8, 6, 4, 2], tomato: 16 },
  small: { w: 20, cap: 3, rows: [10, 12, 12, 12, 10, 10, 8, 6, 4, 2], tomato: 12 },
} as const;
export type GlassSize = keyof typeof GLASS;
/** Pictures of the glass turning over, half a turn in all. */
export const TURNS = 7;
const TURN = 0.75;
const SAND = [[0.89, 0.26, 0.18], [1, 0.5, 0.36], [0.64, 0.14, 0.13]] as const;

/** How the sand lies in a bulb that holds `grains` of it: rows from the neck or the floor, the last one not full. */
export function heap(widths: readonly number[], grains: number): number[] {
  const out: number[] = [];
  for (const w of widths) {
    if (grains < 1) break;
    out.push(Math.min(w, Math.round(grains)));
    grains -= w;
  }
  return out;
}
/** A full bulb keeps a little air at the top. */
export const grains = (size: GlassSize) => Math.round(GLASS[size].rows.reduce((s, w) => s + w, 0) * 0.86);

type Spot = readonly [x: number, base: number];
type Look = { tint?: readonly [number, number, number]; /** Strength of the red light around it. */ glow?: number; shade?: number; /** For a floor that moves. */ dx?: number; dy?: number };

/** How far it may step aside, so that a narrow screen does not cut it. */
const ASIDE = 6;

/** `spots`: the middle of its foot. The first one that this screen shows entirely is used, away from the controls if there is one. */
export function hourglass(b: Batch, size: GlassSize, spots: readonly Spot[]) {
  const g = GLASS[size];
  const h = g.cap * 2 + g.rows.length * 2;
  const all = grains(size);
  const up = [...g.rows].reverse();
  let shown = -1;
  let phase = "";
  /** Seconds left of the turn. */
  let turn = 0;
  return (c: SceneCtx, o: Look = {}) => {
    const { timer, view, t, dt } = c;
    const tall = h + g.tomato;
    const fit = (x: number) => Math.max(view.x + g.w / 2 + 3, Math.min(view.x + view.w - g.w / 2 - 3, x));
    const seen = spots.filter(([x, y]) => Math.abs(fit(x) - x) <= ASIDE && y - tall > view.y && y < view.y + view.h).map(([x, y]) => [Math.round(fit(x)), y] as const);
    const [sx, sy] = seen.find(([x, y]) => y < view.y + view.h - view.foot || Math.abs(x - view.x - view.w / 2) - g.w / 2 > view.side) ?? seen[0] ?? spots[0];
    const [cx, base] = [sx + Math.round(o.dx ?? 0), sy + Math.round(o.dy ?? 0)];
    if (c.photo || shown < 0) shown = timer.progress;
    else if (phase !== timer.phase) turn = TURN;
    phase = timer.phase;
    if (turn) {
      turn = Math.max(0, turn - dt);
      shown = 0;
    } else {
      // it only ever runs back quickly, when somebody starts over
      const far = timer.progress - shown;
      shown = Math.abs(far) < 0.01 ? timer.progress : shown + far * Math.min(1, dt * 6);
    }

    const x = Math.round(cx - g.w / 2);
    const y = Math.round(base - h);
    const tint = o.tint ?? [1, 1, 1];
    const draw: DrawOpts = { tint };
    const k = o.shade ?? 0.34;
    if (k) {
      b.rect(x - 1, base - 1, g.w + 4, 1, 0, 0, 0.03, k);
      b.rect(x + 1, base, g.w + 3, 1, 0, 0, 0.03, k * 0.6);
    }
    if (o.glow) b.sprite("hgGlow", cx - 40, base - h / 2 - 40, { add: true, a: o.glow });

    // the tomato jumps while the glass turns under it
    const air = turn ? 1 - turn / TURN : 0;
    const hop = Math.round(Math.sin(air * Math.PI) * (h * 0.42 + 6));
    if (turn) b.sprite(`hgTurn${Math.min(TURNS - 1, Math.floor(air * TURNS))}`, cx - b.meta.frames.hgTurn0[2] / 2, base - h / 2 - b.meta.frames.hgTurn0[3] / 2, draw);
    else {
      b.sprite("hg", x - 1, y - 1, draw);
      const row = (w: number, at: number, light: number) => {
        const [m, l, d] = SAND;
        const left = Math.round(cx - w / 2);
        b.rect(left, at, w, 1, m[0] * tint[0] * light, m[1] * tint[1] * light, m[2] * tint[2] * light);
        if (w > 4) {
          b.rect(left + 1, at, Math.round(w * 0.24), 1, l[0] * tint[0] * light, l[1] * tint[1] * light, l[2] * tint[2] * light);
          b.rect(left + w - 2, at, 2, 1, d[0] * tint[0] * light, d[1] * tint[1] * light, d[2] * tint[2] * light);
        }
      };
      const n = g.rows.length;
      const neck = y + g.cap + n;
      const floor = neck + n - 1;
      const above = heap(up, all * (1 - shown));
      above.forEach((w, i) => {
        const wide = up[i];
        const last = i === above.length - 1;
        // the last row sinks in the middle, where the sand leaves
        if (last && w < wide && w > 1) {
          const side = Math.floor(w / 2);
          for (const s of [0, wide - side]) b.rect(cx - wide / 2 + s, neck - 1 - i, side, 1, SAND[1][0] * tint[0], SAND[1][1] * tint[1], SAND[1][2] * tint[2]);
        } else row(w, neck - 1 - i, last ? 1.12 : 1);
      });
      const below = heap(g.rows, all * shown);
      below.forEach((w, i) => row(w, floor - i, i === below.length - 1 ? 1.12 : 1));
      if (timer.state !== "idle" && shown < 0.998) {
        // grains on their way down
        for (let j = neck; j <= floor - below.length; j++) {
          const lit = (j - Math.floor(t * 22)) % 3 === 0 ? 1 : 0;
          b.rect(cx - 1, j, 1, 1, SAND[lit][0] * tint[0], SAND[lit][1] * tint[1], SAND[lit][2] * tint[2]);
        }
        if (below.length < n) b.rect(cx - 2, floor - below.length, 3, 1, SAND[1][0] * tint[0], SAND[1][1] * tint[1], SAND[1][2] * tint[2], clamp01(shown * 60));
      }
      b.sprite("hgShine", x - 1, y - 1, { ...draw, a: 0.62 });
    }
    b.sprite("hgTomato", cx - g.tomato / 2 - 1, y - g.tomato + 1 - hop, draw);
  };
}

/**
 * The time left, centred on x, with the figures of the scene. It writes nothing for people who hide the
 * clock, and says so by giving back false.
 */
export function clock(b: Batch, c: SceneCtx, x: number, y: number, o: DrawOpts & { prefix?: string; gap?: number } = {}): boolean {
  const { prefix = "d", gap = 1, ...draw } = o;
  const names = [...c.timer.clock].map((ch) => prefix + (ch === ":" ? "colon" : ch === "m" ? "min" : ch));
  if (!names.length) return false;
  const width = (n: string) => b.meta.frames[n]?.[2] ?? 0;
  let at = Math.round(x - (names.reduce((s, n) => s + width(n) + gap, -gap)) / 2);
  for (const n of names) {
    b.sprite(n, at, y, draw);
    at += width(n) + gap;
  }
  return true;
}
