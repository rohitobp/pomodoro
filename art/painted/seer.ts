import { SceneArt } from "../lib/atlas";
import { type RGB, clamp, mix, smooth } from "../lib/color";
import { lights } from "../lib/flecks";
import { fbm, vnoise } from "../lib/noise";
import { Board, guide, lay } from "../lib/oil";
import { project, shot } from "../lib/sdf";
import { tresses } from "../lib/tresses";
import { ORB, ORB_R, model } from "./seer-model";

/** An old wizard, a round table of stone and a crystal ball that lights the room little by little. */
export const W = 1760, H = 990;

export async function compose(): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/seer", W, H, 900);
  const s = await shot(new URL("./seer-model.ts", import.meta.url).href, W, H);
  const [ox, oy, k] = project(model().camera, ORB, W, H), R = ORB_R * k;
  const empty = () => guide(W, H, () => [12, 9, 14]);
  const dim = lay(empty(), s, { exposure: 2.2, base: 1, mix: { orb: 0.32, room: 0.12 } });
  const lit = lay(empty(), s, { exposure: 1.9, base: 0.62, mix: { orb: 1, room: 0.8 } });
  const passes = [{ size: 30, len: 4, a: 0.96 }, { size: 14, len: 4.5, fix: 7, a: 0.9 }, { size: 7, len: 4.5, fix: 6, a: 0.9 }, { size: 3.4, len: 5, fix: 6, a: 0.92, jit: 0.6, dry: 0.3 }, { size: 2, len: 5, fix: 9, a: 0.95, jit: 0.3, dry: 0.1 }];
  // the figure and the table get the fine brush; the room stays loose
  const face = (x: number, y: number) => Math.exp(-(((x - 868) / 210) ** 2) - ((y - 330) / 230) ** 2);
  const front = (x: number, y: number) => Math.max(face(x, y), smooth(560, 700, y), Math.exp(-(((x - 870) / 430) ** 2) - ((y - 560) / 230) ** 2) * 0.8);
  const a = new Board(W, H, [20, 14, 22]);
  const strokes = a.copy(dim, { seed: 9, passes, jit: 10, way: (x, y) => 1.2 + (vnoise(x * 0.004, y * 0.004, 42) - 0.5) * 2.4, care: (x, y) => 1.9 - 1.35 * front(x, y) });
  const b = new Board(W, H, [16, 18, 26]).again(strokes, lit, passes);
  const names = model().parts.map((p) => p.name), beard = names.flatMap((n, i) => (/^(beard|moustache)$/.test(n) ? [i + 1] : []));
  for (const [name, p, g] of [["dim", a, dim], ["lit", b, lit]] as const) {
    p.draw(g, 4, 0.9, (x, y) => 0.3 + 0.7 * front(x, y));
    // the beard, hair by hair: from the chin down and to the middle
    tresses(p, s, g, { ids: beard, n: 1500, len: [30, 120], w: [1.6, 4.4], way: (x, y) => 1.57 + ((868 - x) / 120) * smooth(330, 520, y) * 0.5 + 0.34 * Math.sin(y * 0.045 + x * 0.03), light: name === "dim" ? [226, 214, 204] : [222, 250, 246], dark: name === "dim" ? [92, 74, 78] : [58, 92, 104], loose: 0.04, seed: 27 });
    art.add(`room-${name}`, p.finish({ ridge: 12, grain: 8 }), { trim: false });
  }

  // the ball, with the mist that is always in it
  const n = Math.ceil(R) + 6;
  for (const name of ["dim", "lit"] as const) {
    const on = name === "lit";
    const g = guide(n * 2, n * 2, (x, y) => {
      const u = (x + 0.5 - n) / R, v = (y + 0.5 - n) / R, d = Math.hypot(u, v);
      if (d > 1) return null;
      const z = Math.sqrt(1 - d * d), swirl = fbm(u * 2.2 + 1.6 * fbm(u * 2 + 4, v * 2, 3, 7), v * 2.4 + 1.8 * fbm(u * 2, v * 2 + 9, 3, 8), 5, 9);
      const low = smooth(0.1, 1, v), rim = smooth(0.72, 1, d);
      const body = on ? mix([30, 140, 160], [210, 255, 250], clamp(swirl * 1.5 - 0.35 + 0.35 * low + 0.35 * (1 - d))) : mix([14, 46, 58], [98, 172, 178], clamp(swirl * 1.35 - 0.45 + 0.4 * low));
      let c: RGB = mix(body, on ? [120, 232, 236] : [92, 150, 158], rim * 0.75);
      c = mix(c, [12, 32, 44], smooth(0.7, 0.86, d) * smooth(1, 0.9, d) * (on ? 0.35 : 0.6));
      // a window that is not in the room, bent by the glass
      const hi = smooth(0.17, 0.05, Math.abs(Math.hypot(u + 0.1, v + 0.12) - 0.78)) * smooth(0.55, 0.1, Math.abs(Math.atan2(v + 0.12, u + 0.1) + 2.05));
      c = mix(c, [246, 255, 252], hi * 0.92);
      return mix(c, [244, 255, 252], smooth(0.1, 0.03, Math.hypot(u - 0.34, v + 0.62)) * 0.85 * z);
    });
    const p = new Board(n * 2, n * 2);
    p.copy(g, { seed: 21, passes: [{ size: 18, len: 4, a: 0.96 }, { size: 8, len: 5, fix: 5, a: 0.85 }, { size: 3.6, len: 5, fix: 5, a: 0.9, dry: 0.3 }], way: (x, y) => Math.atan2(y - n, x - n) + 1.57, insist: () => 0.35, jit: 8 });
    art.add(`orb-${name}`, p.trim(g, 1).draw(g, 4, 0.6).finish({ ridge: 8, grain: 4 }), { x: Math.round(ox) - n, y: Math.round(oy) - n, trim: false });
  }
  console.log(`the ball: ${ox.toFixed(0)}, ${oy.toFixed(0)}, radius ${R.toFixed(0)}`);
  lights(art);
  return art;
}
