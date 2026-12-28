import { SceneArt } from "../lib/atlas";
import { clamp, mix, sample, smooth } from "../lib/color";
import { birds, lights } from "../lib/flecks";
import { fbm, vnoise } from "../lib/noise";
import { Board, type Guide, guide, lay } from "../lib/oil";
import { Px } from "../lib/px";
import { project, shot } from "../lib/sdf";
import { ROSE, ROSE_R, deck, model } from "./cathedral-model";

/** A cathedral over an abyss at night. Its rose window lights up petal by petal while people climb to the door. */
export const W = 1760, H = 990;
type Time = "dark" | "lit";

function air(time: Time): Guide {
  const lit = time === "lit";
  return guide(W, H, (x, y) => {
    const u = x / W, v = y / H, f = fbm(x * 0.0032 + 0.7 * fbm(x * 0.004, y * 0.008, 3, 8), y * 0.0068, 6, 5), g = fbm(x * 0.011, y * 0.018, 4, 6);
    const moon = Math.hypot(x - 392, (y - 196) * 1.02), halo = Math.exp(-((moon / 330) ** 2));
    let c = sample([[16, 23, 34], [34, 47, 62], [62, 82, 98], [108, 130, 140]], clamp(0.14 + v * 0.5 + (f - 0.5) * 1.1 + halo * 0.5));
    c = mix(c, [226, 232, 220], smooth(74, 70, moon) * (0.9 - 0.75 * smooth(0.46, 0.66, f + 0.12 * g)));
    c = mix(c, [150, 168, 172], halo * 0.34 * g * 1.6);
    // peaks that come out of the mist, each row paler than the one in front
    for (const [n, base, high, col] of [[0, 640, 330, [70, 88, 102]], [1, 760, 330, [46, 60, 74]], [2, 900, 300, [28, 38, 50]]] as const) {
      const p = 1 - Math.abs(fbm(x * 0.0052 * (1 + n * 0.3) + 0.3 * fbm(x * 0.02, n, 3, 50), n * 9, 6, 30 + n) * 2 - 1) * 2.1, side = Math.abs(u - 0.5) * 2, top = base - high * (0.3 + 0.75 * side) * (0.25 + 0.95 * p);
      if (y > top) {
        const face = smooth(0.42, 0.62, fbm(x * 0.02 + y * 0.012, y * 0.006, 4, 40 + n));
        c = mix(mix([...col], [col[0] + 34, col[1] + 40, col[2] + 42], face * smooth(top + 190, top, y)), [98, 118, 128], smooth(top + 30, base + 130, y) * 0.86);
      }
    }
    c = mix(c, [92, 112, 122], smooth(0.62, 0.95, v) * (0.5 + 0.4 * g));
    if (lit) c = mix(c, [214, 158, 98], 0.34 * Math.exp(-(((x - 880) / 520) ** 2) - ((y - 420) / 360) ** 2));
    return c;
  });
}

export async function compose(): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/cathedral", W, H, 900);
  const file = new URL("./cathedral-model.ts", import.meta.url).href, cam = model().camera, names = model().parts.map((p) => p.name);
  const s = await shot(file, W, H);
  const id = (re: RegExp) => new Set(names.flatMap((n, i) => (re.test(n) ? [i + 1] : [])));
  const glass = id(/^rose$/), panes = id(/^(rose$|lights|aisle-glass)/), window = id(/^(rose|lace)$/), bridge = id(/^(deck|wall|guard|lamp|k-)/);
  const [rx, ry, rk] = project(cam, ROSE, W, H), R = ROSE_R * rk;

  const wide = [{ size: 46, len: 4, a: 0.95 }, { size: 22, len: 4, fix: 5, a: 0.86 }, { size: 10, len: 4.5, fix: 7, a: 0.8, dry: 0.7 }];
  const fine = [{ size: 14, len: 4, a: 0.96 }, { size: 7, len: 4.5, fix: 6, a: 0.92 }, { size: 3.6, len: 5, fix: 5, a: 0.92, jit: 0.6, dry: 0.3 }, { size: 2, len: 5, fix: 7, a: 0.95, jit: 0.3, dry: 0.1 }];
  const back = { dark: new Board(W, H, [34, 44, 56]), lit: new Board(W, H, [44, 48, 54]) };
  back.lit.again(back.dark.copy(air("dark"), { seed: 5, passes: wide, way: (x, y) => 0.1 + (vnoise(x * 0.005, y * 0.008, 41) - 0.5) * 1.7, jit: 7 }), air("lit"), wide);

  const g = { dark: guide(W, H, () => null), lit: guide(W, H, () => null) };
  const mist = { c: [98, 120, 134] as const, from: 1250, to: 2300, max: 0.5 };
  const fog = { c: [...mist.c] as [number, number, number], from: mist.from, to: mist.to, max: mist.max };
  lay(g.dark, s, { exposure: 2, mix: { rose: 0, windows: 0.05 }, air: fog });
  lay(g.lit, s, { exposure: 1.9, base: 0.9, mix: { rose: 0.85, windows: 0.42 }, air: { ...fog, c: [150, 134, 112], max: 0.42 } });
  // before anybody lights a candle the windows are only darker holes
  lay(g.dark, s, { exposure: 2, base: 0.07, mix: { rose: 0.012, windows: 0.008 }, only: (n) => panes.has(n) });
  // the glass of the rose stays dark in both: each petal is lit on its own
  lay(g.lit, s, { exposure: 2, base: 0.07, mix: { rose: 0.012 }, only: (n) => glass.has(n) });
  // rock that goes down into the mist
  const down = (x: number, y: number) => smooth(590, 790, y + (fbm(x * 0.008, y * 0.012, 4, 77) - 0.5) * 190);
  for (const t of ["dark", "lit"] as const) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!s.id[i] || bridge.has(s.id[i])) continue;
    const k = down(x, y), to = t === "lit" ? [116, 122, 122] : [86, 106, 118];
    for (let c = 0; c < 3; c++) g[t].c[i * 3 + c] += (to[c] - g[t].c[i * 3 + c]) * k * 0.7;
  }
  const body = { dark: new Board(W, H), lit: new Board(W, H) };
  body.lit.again(body.dark.copy(g.dark, { seed: 11, passes: fine, jit: 7, way: (x, y) => (y > 640 ? 0.02 : 1.5) }), g.lit, fine);
  for (const t of ["dark", "lit"] as const) {
    body[t].trim(g[t], 1).draw(g[t], 4, 0.85);
    for (let y = 560; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (s.id[i] && !bridge.has(s.id[i])) body[t].a[i] *= 1 - down(x, y); }
    art.add(`place-${t}`, back[t].put(body[t]).finish({ ridge: 11, grain: 8 }), { trim: false });
    // the bridge once more on its own, for the mist to pass behind it
    const near = body[t];
    for (let i = 0; i < near.a.length; i++) if (!bridge.has(s.id[i])) near.a[i] = 0;
    art.add(`bridge-${t}`, near.finish({ ridge: 11, grain: 8 }));
  }

  // twelve petals of light
  const n = Math.ceil(R) + 8, X0 = Math.round(rx) - n, Y0 = Math.round(ry) - n;
  const shine = guide(W, H, () => null);
  lay(shine, s, { exposure: 1.5, base: 0.4, mix: { rose: 0.62 }, only: (q) => window.has(q) });
  const cut: Guide = { w: n * 2, h: n * 2, c: new Float32Array(n * n * 12), a: new Float32Array(n * n * 4) };
  for (let y = 0; y < n * 2; y++) for (let x = 0; x < n * 2; x++) { const i = (y + Y0) * W + x + X0, j = y * n * 2 + x; cut.a![j] = shine.a![i]; for (let c = 0; c < 3; c++) cut.c[j * 3 + c] = shine.c[i * 3 + c]; }
  const rose = new Board(n * 2, n * 2);
  rose.copy(cut, { seed: 4, passes: [{ size: 5, len: 3, a: 0.96 }, { size: 2.6, len: 4, fix: 4, a: 0.95 }], jit: 6 });
  const whole = rose.trim(cut, 1).draw(cut, 3, 0.95).finish({ ridge: 6, grain: 4 });
  for (let k = 0; k < 12; k++) {
    const p = new Px(n * 2, n * 2);
    for (let y = 0; y < n * 2; y++) for (let x = 0; x < n * 2; x++) {
      const dx = x + 0.5 - n, dy = y + 0.5 - n, a = Math.atan2(dx, -dy), q = (k / 12) * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) * Math.hypot(dx, dy) - (Math.PI / 12) * Math.hypot(dx, dy), i = (y * n * 2 + x) * 4;
      for (let c = 0; c < 3; c++) p.d[i + c] = whole.d[i + c];
      p.d[i + 3] = whole.d[i + 3] * smooth(0.9, -0.3, off);
    }
    art.add(`petal${k}`, p, { x: X0, y: Y0 });
  }

  // those who climb
  const mw = 150, mh = 200, monk = new URL("./monk-model.ts", import.meta.url).href;
  for (let k = 0; k < 4; k++) {
    const m = await shot(monk, mw, mh, `step${k}`), q = guide(mw, mh, () => null), b = new Board(mw, mh);
    lay(q, m, { exposure: 1.9 });
    b.copy(q, { seed: 9, passes: [{ size: 9, len: 4, a: 0.96 }, { size: 4, len: 5, fix: 5, a: 0.92 }, { size: 2, len: 5, fix: 6, a: 0.95 }], way: () => 1.5, jit: 7 });
    art.add(`monk${k}`, b.trim(q, 1).draw(q, 3, 0.8).finish({ ridge: 7, grain: 5 }), { trim: false });
  }
  const at = (x: number, y: number, z: number) => project(cam, [x, y, z], W, H).map((v) => +v.toFixed(2));
  console.log("rose", rx.toFixed(1), ry.toFixed(1), R.toFixed(1));
  console.log("path", JSON.stringify([1340, 1240, 1140, 1040, 940, 840, 740, 640, 540, 440, 340, 240, 140, 40].map((z) => at(0, deck(z), z))));
  console.log("lamps", JSON.stringify([1180, 900, 640, 400, 190].map((z) => at(41, deck(z) + 21, z + 6))));
  lights(art);
  birds(art, "crow", [18, 22, 30], 13);
  return art;
}
