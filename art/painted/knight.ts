import { SceneArt } from "../lib/atlas";
import { type RGB, clamp, lerp, mix, sample, smooth } from "../lib/color";
import { birds, lights, petals } from "../lib/flecks";
import { type Light, blade, grass, poppy, spike } from "../lib/meadow";
import { fbm, rng, vnoise } from "../lib/noise";
import { Board, type CopyOpts, type Guide, guide, lay } from "../lib/oil";
import { finer, sculpt } from "../lib/sdf";

/** A field of poppies in front of grey mountains, where a knight in black sits down for a while. */
export const W = 1760, H = 990, SKY = 1900, SKYH = 500;
const FIG = { x: 470, y: 180, w: 1080, h: 760 };
type Time = "day" | "dusk";

/** The light of the evening on something that is this colour by day. */
const evening: Light = (c, k = 1) => {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
  const base: RGB = [c[0] * 0.36 + 10, c[1] * 0.3 + 10, c[2] * 0.42 + 20];
  return mix(base, [c[0] * 0.95 + 22, c[1] * 0.5 + 10, c[2] * 0.36 + 10], clamp((l - 0.24) * 1.7 * k));
};
const byDay: Light = (c) => c;

const ridge = (x: number) => {
  // a long shoulder that comes down from the right, with a broken tower on it
  const u = (x - 760) / 1000;
  const slope = 408 - 300 * smooth(-0.05, 1.05, u) ** 1.15;
  return slope + (fbm(x * 0.012, 3, 4, 5) - 0.5) * 34 - (Math.abs(x - 1262) < 15 ? 20 : 0) - (Math.abs(x - 1302) < 8 ? 9 : 0) - (Math.abs(x - 1236) < 6 ? 12 : 0);
};
const hills = (x: number) => 392 + 18 * Math.sin(x * 0.004 + 1.2) + (fbm(x * 0.008, 9, 3, 8) - 0.5) * 30;
const plain = 436;
const shrubs = (x: number) => 586 - 34 * smooth(300, 900, x) - 96 * smooth(1000, 1760, x) + (fbm(x * 0.02, 4, 4, 12) - 0.5) * 46;
const slope = (x: number) => 640 - 28 * Math.sin(x * 0.0022 + 0.3) - 118 * smooth(980, 1760, x) + (vnoise(x * 0.01, 2, 14) - 0.5) * 14;

function skyGuide(time: Time): Guide {
  return guide(SKY, SKYH, (x, y) => {
    const u = x / SKY, v = y / SKYH;
    // clouds pulled along by the wind
    const wx = x + 90 * fbm(x * 0.004, y * 0.006, 3, 21), wy = y + 70 * fbm(x * 0.004 + 9, y * 0.006, 3, 22) + x * 0.16;
    const n = fbm(wx * 0.0042, wy * 0.0088, 5, 23), m = fbm(wx * 0.011 + 5, wy * 0.018, 4, 24);
    const cloud = smooth(0.36, 0.7, n * 0.75 + m * 0.25);
    if (time === "day") {
      const back = mix([128, 148, 144], [178, 184, 162], v);
      const gap = Math.exp(-(((u - 0.56) / 0.13) ** 2) - ((v - 0.42) / 0.36) ** 2);
      const lit = mix([150, 156, 138], [232, 232, 214], clamp(m * 1.5 - 0.35 + gap * 0.5));
      const c = mix(back, lit, clamp(cloud * 0.9 + gap * 0.5));
      return mix(mix(c, [104, 112, 98], clamp(smooth(0.5, 0.85, fbm(wx * 0.005 + 40, wy * 0.01, 4, 25)) * 0.8 * (1 - v * 0.7))), [206, 200, 170], smooth(0.62, 0.95, v) * 0.45);
    }
    const back = sample([[34, 40, 68], [66, 58, 86], [128, 78, 84], [206, 116, 70], [236, 160, 86]], clamp(v * 1.12 + 0.1 * (0.4 - Math.abs(u - 0.3))));
    const under = sample([[70, 56, 78], [160, 78, 72], [240, 128, 66], [255, 190, 104]], clamp(v * 1.05 + m * 0.35 - 0.12));
    const sun = Math.exp(-(((u - 0.24) / 0.2) ** 2) - ((v - 0.86) / 0.2) ** 2);
    return mix(mix(mix(back, [38, 34, 56], cloud * 0.55), under, clamp(cloud * smooth(0.4, 0.7, m) * 1.1)), [255, 214, 140], sun * 0.7);
  });
}

const L = (time: Time) => (time === "day" ? byDay : evening);
function land(time: Time): Guide {
  const g = L(time), day = time === "day";
  const mist: RGB = day ? [172, 178, 164] : [150, 92, 82];
  return guide(W, H, (x, y) => {
    const r = ridge(x), hl = hills(x);
    if (y < Math.min(r, hl)) return null;
    const n = fbm(x * 0.02, y * 0.03, 4, 31), f = fbm(x * 0.06, y * 0.09, 3, 32);
    const sh = shrubs(x), sl = slope(x);
    if (y > sl) {
      // the meadow: gold where the light falls, dark near us
      const k = (y - sl) / (H - sl);
      const gold = smooth(0.42, 0.72, n) * (1 - k * 0.7) + 0.3 * smooth(1100, 1700, x) * (1 - k);
      const c = mix(mix([104, 104, 54], [172, 150, 74], clamp(gold)), [34, 40, 24], smooth(0.18, 1, k) * 0.9);
      return g([c[0] + (f - 0.5) * 40, c[1] + (f - 0.5) * 40, c[2] + (f - 0.5) * 24]);
    }
    if (y > sh) {
      const c = mix([38, 46, 32], [88, 92, 50], smooth(0.45, 0.72, n * 0.6 + f * 0.4) * (0.5 + 0.5 * smooth(sh, sh + 30, y)));
      return g(mix(c, [120, 124, 96], 0.1));
    }
    if (y < r || (x < 960 && y < plain + 8 && y >= hl)) {
      const c = mix(mix([140, 128, 92], [120, 126, 108], n), mist, 0.45 * (1 - (y - hl) / 60));
      return g(c, 0.8);
    }
    if (x > 880 && y < plain + 26 + 40 * smooth(900, 1300, x) + 60 * smooth(1200, 1700, x)) {
      // the mountain, striped by the rain that runs down it
      const run = fbm((x + (y - r) * 0.9) * 0.022, (y - r) * 0.005, 4, 33), k = clamp((y - r) / 220);
      let c = mix([66, 80, 88], [118, 130, 130], smooth(0.36, 0.7, run));
      if (run > 0.63 && y - r > 8) c = mix(c, [186, 194, 190], smooth(0.63, 0.74, run) * 0.7);
      c = mix(c, [96, 108, 84], k * 0.5);
      return mix(g(c, 0.75), mist, smooth(0.35, 1, (y - r) / Math.max(60, plain - r)) * 0.55);
    }
    // the plain in the valley: stripes of crops and heather, softer the farther away
    const d = clamp((y - plain) / (586 - plain)), b = fbm(x * 0.004 + y * 0.01, y * 0.045, 4, 34);
    const c = sample([[92, 104, 92], [116, 118, 74], [176, 128, 62], [128, 120, 66], [86, 98, 64], [186, 140, 74]], clamp((b - 0.22) * 1.8));
    return mix(g(c, 0.95), mist, 0.5 * (1 - d) ** 1.4);
  });
}

export async function compose(): Promise<SceneArt> {
  const art = new SceneArt("dark-fantasy/knights-rest", W, H, 900);
  const fig = finer(await sculpt(new URL("./knight-model.ts", import.meta.url).href, "model", FIG.w, FIG.h, 2));
  const under = (x: number, y: number) => { const i = (y - FIG.y) * FIG.w + x - FIG.x; return x >= FIG.x && y >= FIG.y && x < FIG.x + FIG.w && y < FIG.y + FIG.h && fig.id[i] > 0; };

  // sky
  const skyPass = [{ size: 46, len: 5, a: 0.95 }, { size: 22, len: 5, fix: 9, a: 0.85 }, { size: 10, len: 6, fix: 11, a: 0.8, dry: 0.7 }];
  const wind = (x: number, y: number) => -0.42 + (vnoise(x * 0.004, y * 0.006, 41) - 0.5) * 1.5;
  const skies = {} as Record<Time, Board>;
  for (const time of ["day", "dusk"] as const) {
    skies[time] = new Board(SKY, SKYH, time === "day" ? [150, 156, 140] : [90, 60, 76]);
    skies[time].copy(skyGuide(time), { seed: 5, passes: skyPass, way: wind, insist: () => 0.35, jit: 10 });
    art.add(`sky-${time}`, skies[time].finish({ ridge: 10 }), { trim: false });
  }

  // land and knight, painted once and then again with the same strokes in the light of the evening
  const passes = [{ size: 30, len: 4, a: 0.95 }, { size: 14, len: 4.5, fix: 8, a: 0.9 }, { size: 7, len: 4.5, fix: 8, a: 0.88 }, { size: 3.6, len: 5, fix: 7, a: 0.92, jit: 0.6, dry: 0.3 }, { size: 2, len: 5, fix: 9, a: 0.95, jit: 0.3, dry: 0.1 }];
  const o: CopyOpts = {
    seed: 11, passes, jit: 11,
    way: (x, y) => (y > slope(x) ? -1.35 + (vnoise(x * 0.01, y * 0.01, 42) - 0.5) : y > plain ? 0.05 : x > 900 ? 2.45 : 0.1),
    care: (x, y) => (under(x, y) ? 0.55 : y > slope(x) ? 1.7 : 1),
  };
  const models = {} as Record<Time, Guide>;
  for (const time of ["day", "dusk"] as const) {
    models[time] = land(time);
    lay(models[time], fig, { x: FIG.x, y: FIG.y, base: time === "day" ? 1 : 0, mix: { dusk: time === "day" ? 0 : 1 }, exposure: time === "day" ? 1.25 : 1.3 });
  }
  const boards = { day: new Board(W, H), dusk: new Board(W, H) };
  const strokes = boards.day.copy(models.day, o);
  boards.dusk.again(strokes, models.dusk, passes);
  for (const time of ["day", "dusk"] as const) boards[time].trim(models[time]).draw(models[time], 4, 0.85, (x, y) => (under(x, y) ? 1 : 0));

  for (const time of ["day", "dusk"] as const) {
    const b = boards[time], light = L(time);
    // light behind bushes and stones, then grass from far to near; what is behind the knight goes around them
    const r = rng(77);
    const feet = 868;
    const tone = (x: number, y: number, lit: number) => { const k = clamp((y - 560) / 430); return light(mix(mix([92, 92, 44], [186, 162, 82], lit), mix([30, 36, 22], [98, 104, 52], lit), smooth(0.1, 0.8, k)), 0.7 + lit * 0.5); };
    const inFront = (x: number, y: number) => under(Math.round(x), Math.round(y)) && y < feet - 60;
    grass(b, r, { x0: 0, x1: W, y0: 548, y1: 800, dens: 26, h: (y) => lerp(7, 30, (y - 548) / 252), w: (y) => lerp(1.2, 2.4, (y - 548) / 252), c: tone, skip: (x, y) => y < slope(x) + 3 || inFront(x, y) });
    const far = (n: number, y0: number, y1: number, s: (y: number) => number, ok: (x: number, y: number) => boolean) => {
      const list = Array.from({ length: n }, () => [r() * W, y0 + r() * (y1 - y0)] as const).sort((p, q) => p[1] - q[1]);
      for (const [x, y] of list) { const drift = vnoise(x * 0.006, y * 0.012, 51); if (drift > 0.5 && ok(x, y)) poppy(b, r, x, y, s(y) * r.range(0.7, 1.25), light); else r(); }
    };
    far(900, 600, 790, (y) => lerp(2.4, 8, (y - 600) / 190), (x, y) => y > slope(x) + 6 && !under(Math.round(x), Math.round(y)));
    grass(b, r, { x0: 0, x1: W, y0: 780, y1: 990, dens: 24, h: (y) => lerp(30, 54, (y - 780) / 150), w: (y) => lerp(2.2, 3.2, (y - 780) / 150), c: tone, skip: inFront });
    for (let i = 0; i < 34; i++) { const x = r() * W, y = r.range(690, 900); if (!inFront(x, y) && !under(Math.round(x), Math.round(y - 30))) spike(b, r, x, y, r.range(34, 70), [196, 192, 158], light, 0.9); }
    far(760, 800, 965, (y) => lerp(8, 15, (y - 800) / 130), (x, y) => y > 838 || !under(Math.round(x), Math.round(y)));
    art.add(`land-${time}`, b.finish({ ridge: 14 }), { trim: true });
  }
  // the grass closest to us, in clumps that the wind moves one by one
  for (let k = 0; k < 3; k++) {
    const b = new Board(W, 250), r = rng(200 + k), y0 = 150 + k * 34;
    const c = (x: number, _y: number, lit: number) => mix([16, 22, 14], [92, 100, 48], lit * (0.95 - k * 0.16));
    grass(b, r, { x0: -20, x1: W + 20, y0, y1: y0 + 70, dens: 20 - k * 5, h: () => 82 + k * 14, w: () => 3.4 + k * 1.1, c });
    const n = [70, 44, 24][k];
    for (let i = 0; i < n; i++) { const x = r() * W, y = y0 - r.range(4, 66), s = [13, 17, 22][k] * r.range(0.75, 1.2); if (vnoise(x * 0.007, k * 3, 61) > 0.4) poppy(b, r, x, y, s, (q, m = 1) => [q[0] * (0.9 + 0.1 * m), q[1] * 0.95, q[2] * 0.95], 70); }
    for (let i = 0; i < 9; i++) spike(b, r, r() * W, y0 + 40, r.range(90, 140), [186, 182, 150], byDay, 1.35);
    for (let i = 0; i < 60; i++) blade(b, r, r() * W, 250, r.range(110, 190), r.range(-50, 50), r.range(3, 5.5), mix([12, 16, 10], [70, 76, 36], r()));
    art.add(`near${k}`, b.finish({ ridge: 10, weave: 1 }), { y: H - 250 + 62 + k * 14 });
  }
  lights(art);
  birds(art, "bird", [44, 50, 52]);
  birds(art, "gull", [228, 230, 218], 18);
  petals(art, "petal", [[204, 36, 28], [228, 62, 44], [168, 22, 22]]);
  return art;
}
