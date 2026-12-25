import { type RGB, hex, mix, mul } from "./color";
import { type Pt, Px } from "./px";

/** Small figures for a ramen counter, about 28 art pixels per metre. */
export type Diner = { top: RGB; legs: RGB; hair: RGB; skin?: RGB; long?: boolean; scarf?: RGB };
const SKIN = hex("#eab38c");
const lampRim = (p: Px, k = 0.4) => p.rim(0, -1, (c) => mix(c, hex("#ffcf8a"), k));

/** Sitting at a low table, facing right. Feet at the bottom row, hands at row 22. Poses: over a notebook, or eating. */
export function diner(l: Diner, pose: "read" | "eat", f: number): Px {
  const p = new Px(44, 47);
  const skin = l.skin ?? SKIN;
  const read = pose === "read";
  const hip: Pt = [12, 32];
  const neck: Pt = [read ? 17 : 14, 16];
  const shoe = hex("#241d2c");
  for (const [dx, k] of [[-2, 0.66], [0, 1]] as const) {
    p.taper([hip, [25 + dx, 32]], 7.6, 6, mul(l.legs, k)).taper([[25 + dx, 32], [24 + dx, 43]], 5.4, 4, mul(l.legs, k)).rect(23 + dx, 43, 7, 3, mul(shoe, k + 0.3));
  }
  // far arm
  p.taper([[neck[0] + 2, neck[1] + 4], [22, 25], [29, 22]], 4, 3, mul(l.top, 0.62));
  p.taper([hip, [12.6, 25], neck], 12, 10, (x, y) => mul(l.top, 0.78 + (x - 6) * 0.03 - (y > 28 ? 0.12 : 0)));
  if (l.scarf) p.taper([[neck[0] - 4, neck[1] - 1], [neck[0] + 4, neck[1] + 1]], 4, 4, l.scarf);
  const hx = neck[0] + (read ? 4 : 2);
  const hy = read ? 9.4 : 8;
  p.rect(Math.round(neck[0]) - 1, Math.round(hy) + 4, 4, 4, mul(skin, 0.74));
  if (l.long) p.taper([[hx - 2, hy - 1], [hx - 5, hy + 7], [hx - 5, hy + 14]], 8, 5, mul(l.hair, 0.9));
  p.ellipse(hx + 0.6, hy, 5, 5.6, skin).ellipse(hx - 1, hy - 2, 5.8, 5, l.hair).rect(hx - 6, hy - 2, 4, 6, l.hair);
  p.set(Math.round(hx + 3), Math.round(hy + 1), hex("#2a1c22")).set(Math.round(hx + 5), Math.round(hy + 2), mul(skin, 0.86));
  if (!read) p.rect(Math.round(hx + 2), Math.round(hy + 3), 2, 1, hex("#a8503e"));
  if (read) {
    const k = f % 2;
    p.taper([[neck[0], neck[1] + 5], [20, 27], [28 + k, 23]], 4.8, 3.2, l.top).rect(27 + k, 21, 3, 3, skin).line(30 + k, 17, 28 + k, 22, hex("#f2d15a"));
  } else {
    // chopsticks go from the bowl to the mouth and back
    const u = [0, 0.55, 1, 0.55][f % 4];
    const hand: Pt = [29 - u * 7, 21 - u * 8];
    p.taper([[neck[0], neck[1] + 5], [20 - u, 27 - u * 3], hand], 4.8, 3.2, l.top).ellipse(hand[0], hand[1], 1.8, 1.8, skin);
    p.line(hand[0], hand[1] - 1, hand[0] + 6 - u * 3, hand[1] + 2 - u * 3, hex("#d8935a"));
  }
  return lampRim(p);
}

/** On a counter stool with the back to us. The seat is at row 31. */
export function guest(l: Diner, f: number): Px {
  const p = new Px(26, 46);
  const dip = f % 2;
  p.taper([[9, 32], [8, 43]], 5, 4, mul(l.legs, 0.6)).taper([[17, 32], [18, 43]], 5, 4, mul(l.legs, 0.56));
  p.poly([[5, 32], [4, 20 + dip], [7, 14 + dip], [19, 14 + dip], [22, 20 + dip], [21, 32]], (x, y) => mul(l.top, (x < 9 ? 1.05 : x > 17 ? 0.66 : 0.86) - (y > 27 ? 0.1 : 0)));
  p.line(13, 17 + dip, 13, 30, mul(l.top, 0.62));
  p.rect(11, 11 + dip, 4, 4, mul(l.skin ?? SKIN, 0.66));
  if (l.scarf) p.rect(8, 12 + dip, 10, 3, l.scarf);
  p.ellipse(13, 7 + dip, 5.2, 5.8, (x) => mul(l.hair, x < 11 ? 1.25 : x > 15 ? 0.8 : 1));
  if (l.long) p.round(8, 7 + dip, 10, 11, 3, (x) => mul(l.hair, x < 11 ? 1.2 : 0.92));
  return lampRim(p, 0.6);
}

/** The cook from the chest up. The counter hides everything under the last row. */
export function cook(f: number): Px {
  const p = new Px(52, 32);
  const coat = hex("#2f4a86");
  const cx = 24;
  const k = [0, 1, 2, 1][f % 4];
  p.poly([[cx - 10, 32], [cx - 11, 21], [cx - 7, 16], [cx + 7, 16], [cx + 11, 21], [cx + 10, 32]], (x) => mul(coat, x < cx - 5 ? 1.25 : x > cx + 5 ? 0.78 : 1));
  p.poly([[cx - 4, 16], [cx + 4, 16], [cx, 23]], hex("#f4efe4")).rect(cx - 6, 25, 12, 7, (x) => mul(hex("#efe6d4"), x < cx ? 1 : 0.86));
  p.rect(cx - 2, 13, 4, 4, mul(SKIN, 0.78)).ellipse(cx, 9, 5.2, 5.8, SKIN);
  p.ellipse(cx, 5.4, 5.4, 3.2, hex("#2a2028")).rect(cx - 6, 5, 12, 3, hex("#f7f3ea")).rect(cx - 6, 7, 12, 1, hex("#c9c4d0")).rect(cx + 6, 5, 3, 2, hex("#f7f3ea")).rect(cx + 7, 7, 2, 2, hex("#d8d2da"));
  p.rect(cx - 3, 9, 2, 1, hex("#2a1c22")).rect(cx + 2, 9, 2, 1, hex("#2a1c22")).rect(cx - 1, 13, 3, 1, hex("#a8503e"));
  // left hand holds a bowl; the right one shakes the noodle strainer over the pot
  p.taper([[cx - 9, 19], [cx - 14, 25], [cx - 13, 28]], 5, 3.6, mul(coat, 1.15)).ellipse(cx - 13, 28, 2, 2, SKIN).poly([[cx - 20, 26], [cx - 10, 26], [cx - 12, 31], [cx - 18, 31]], hex("#d8382f")).rect(cx - 20, 26, 11, 1, hex("#fff0dc"));
  const hy = 22 - k * 4;
  p.taper([[cx + 9, 19], [cx + 14, 23 - k], [cx + 17, hy]], 5, 3.6, mul(coat, 0.84)).ellipse(cx + 17, hy, 2, 2, SKIN);
  p.line(cx + 17, hy, cx + 23, hy + 3, hex("#8a6242")).rect(cx + 21, hy + 3, 6, 5, (x, y) => ((x + y) % 2 ? hex("#c9d2de") : hex("#8792a6"))).rect(cx + 22, hy + 8, 4, 2, hex("#f6e2a4"));
  return lampRim(p, 0.5);
}

/** The black cat, small enough for a stair landing. */
export function smallCat(f: number): Px {
  const p = new Px(20, 18);
  const c = hex("#14101e");
  p.ellipse(8, 12.6, 4.6, 5, c).ellipse(9.6, 6.4, 3.8, 3.4, c).poly([[6.4, 5], [6.2, 0.8], [9, 3.4]], c).poly([[10.6, 3.4], [13, 0.8], [13.2, 5]], c).rect(5, 16, 8, 2, c);
  const tail: Pt[][] = [[[4, 16], [1, 15], [0.6, 11]], [[4, 16], [1, 16], [-0.4, 13]], [[4, 16], [0.6, 16.4], [0, 15.4]], [[4, 16], [1, 16], [-0.4, 13]]];
  p.taper(tail[f % 4], 2, 1.6, c);
  p.set(9, 6, hex("#ffd84a")).set(12, 6, hex("#ffd84a"));
  return p.rim(0, -1, (q) => mix(q, hex("#ff9ac4"), 0.45));
}
