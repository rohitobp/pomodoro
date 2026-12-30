import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { baked, clamp01, drift, mixN, passing, phaseMark, ramp, rand, steam } from "@/engine/effects";
import { Fx, type LiveScene, type SceneModule } from "@/engine/types";
import meta from "@/scenes/data/anime/seaside.json";

/**
 * A street that goes down to the sea. A balloon carries the time, a summer cloud grows behind it and
 * a ferry crosses the bay in one session. On breaks the level crossing closes, a train goes by and a
 * rainbow stands over the water.
 */
const TRAIN = 452;
/** Where the door of the bakery is. */
const DOOR = 262;
const SWALLOWS = [398, 424, 361, 449, 338, 382, 470, 411] as const;
/** Height of the telephone cable, the same curve that art/scenes/anime-seaside.ts draws. */
const wire = (x: number) => { const t = (x + 10) / 562; return 138 + 84 * t + 118 * t * (1 - t); };

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 264, y: 100, w: 188, h: 108 },
  look: { x: 400, y: 256 },
  lookTall: { x: 370, y: 262 },
  create(b: Batch): LiveScene {
    /** Seconds since the break began, position of the bars (0 up, 1 down). */
    let since = 0;
    // on the corner of the roof, the emblem of the bakery
    const glass = hourglass(b, "large", [[279, 177]]);
    let bars = 0;
    return {
      draw(c) {
        const { t, dt, photo, timer, rest, arc } = c;
        if (photo) { since = rest > 0.5 ? 9 : 0; bars = rest > 0.5 ? 1 : 0; }
        else since = rest > 0.3 ? since + dt : 0;
        // one train every 40 seconds, first from the right and then from the left
        const lap = Math.floor(since / 40);
        const run = since - lap * 40 - 4;
        const tx = lap % 2 ? -TRAIN - 20 + run * 92 : 810 - run * 92;
        const near = since > 0 && run > -4 && (lap % 2 ? tx < 520 : tx > 260 - TRAIN);
        if (dt) bars = clamp01(bars + (near ? dt : -dt) / 1.8);

        const late = ramp(0.45, 1, arc);
        const warm = (k = 1): [number, number, number] => [1, mixN(1, 0.94, late * k), mixN(1, 0.84, late * k)];

        b.layer("sky", { tint: [mixN(1, 1.06, late), 1, mixN(1, 0.94, late)] });
        b.loop("wisps", 66, t * 1.2, { a: 0.75 });
        b.layer("heapL", { tint: warm() }, 0, (1 - arc) * 44);
        b.layer("heap", { tint: warm() }, 0, (1 - arc) * 100);
        if (rest > 0.02) b.sprite("bow", 412 - 286, 46, { a: rest * (0.94 + 0.06 * Math.sin(t * 0.7)) });
        b.loop("lowClouds", 262, t * 1.6, { a: 0.95, tint: warm() });

        b.layer("isle", { tint: warm(0.6) });
        b.layer("cape", { tint: warm(0.6) });
        b.sprite("ship", mixN(316, 604, arc), 288 + Math.sin(t * 0.8) * 0.6, { tint: warm(0.6) });
        b.layer("sea", { tint: warm(0.8) });
        b.layer("glitter", { fx: Fx.Shimmer, p1: 2.2, p2: 0.62, a: 0.85 });
        for (const [i, [x, y]] of ([[628, 303], [492, 308]] as const).entries()) b.sprite(`sail${i}`, x + Math.sin(t * 0.05 + i * 3) * 24, y + Math.round(Math.sin(t * 1.1 + i)));

        // the balloon and its rope, which ends somewhere behind the crossing
        const swing = Math.sin(t * 0.31) * 3 + Math.sin(t * 0.83) * 1.2;
        const [bx, by] = [Math.round(400 + swing), Math.round(101 + Math.sin(t * 0.47) * 1.6)];
        for (let y = by + 107; y < 330; y += 2) { const u = (y - by - 107) / (223 - by); b.rect(bx + (384 - bx) * u + Math.sin(u * 3) * 5, y, 1, 2, 0.36, 0.42, 0.56, 0.8); }
        b.sprite("kite", 236 + Math.sin(t * 0.5) * 7, 112 + Math.cos(t * 0.37) * 5, { fx: Fx.Sway, p1: 3, p2: -1 });
        b.sprite("balloon", bx - 32, by - 1, { tint: warm(0.7) });
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.rect(bx + s * (15 + i * 3) - (s < 0 ? 3 : 0), by + 48 + i, 3, 1, 0.55, 0.36, 0.24);
        b.sprite("panel", bx - 55, by + 55, { tint: warm(0.7) });
        // one scallop of its edge turns red for every twelfth of the session
        const red = timer.progress * 12;
        for (let i = 0; i < Math.ceil(red); i++) b.sprite("scallop", bx - 48 + i * 8, by + 102, { tint: warm(0.7), a: Math.min(1, red - i) });
        if (!clock(b, c, bx, by + 62, { gap: 0 })) b.sprite("name", bx - b.meta.frames.name[2] / 2, by + 63);
        b.sprite(phaseMark(c), bx - 44, by + 89);

        baked(b, "far", {});
        if (near) b.sprite("train", tx, 303 + (Math.sin(t * 9) > 0.7 ? 1 : 0), { flipX: lap % 2 === 1 });
        b.layer("main");

        // level crossing: the bars come down before the train and the lamps take turns
        b.layer("signalL");
        b.layer("signalR");
        const f = `bar${Math.round(bars * 8)}`;
        const [l, r] = [b.meta.frames.signalL, b.meta.frames.signalR];
        b.sprite(f, l[4] + 14, l[5] - 8);
        b.sprite(f, r[4] + 20 - 66, r[5] - 8, { flipX: true });
        if (near || bars > 0.05) {
          const left = Math.floor(t * 2.4) % 2 === 0;
          for (const s of [l, r]) b.sprite("alarm", s[4] + (left ? 3 : 19), s[5] + 27);
        }

        // customers go into the bakery and come out again
        for (const [k, every, dir] of [[0, 34, 1], [1, 47, -1]] as const) {
          const w = passing(t, { every, speed: 17, from: dir > 0 ? 20 : DOOR, to: dir > 0 ? DOOR : 20, seed: 31 + k, chance: 0.85, delay: k ? 6 : -14 });
          if (w) b.sprite(`walker${k}_${Math.floor(t * 7) % 8}`, w.x - 32, 316, { flipX: dir < 0, tint: warm(0.7), a: ramp(0, 10, DOOR - w.x) });
        }
        b.sprite(`flag${Math.floor(t * (5 + rest * 2)) % 6}`, 293, 344, { tint: warm(0.7) });
        glass(c, { tint: warm(0.7), shade: 0.4 });
        steam(b, c, { x: 125, y: 146, n: 5, rise: 40, life: 7, a: 0.5, drift: 26, seed: 12 });
        const breath = Math.sin(t * 1.5) > 0 ? 1 : 0;
        const tail = Math.sin(t * 0.7) > 0.4 ? 2 : 0;
        const nap = `nap${breath + tail}`;
        b.sprite(nap, 507 + b.meta.frames[nap][4], 321 + b.meta.frames[nap][5]);

        b.layer("wires");
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const x = SWALLOWS[i];
          const look = rand(Math.floor(t / 3.1 + i * 0.37), 7 + i) > 0.5 ? 0 : 1;
          b.sprite(`swallow${look}`, x - 5, wire(x) - 10 - (rand(Math.floor(t * 2 + i), 19) > 0.95 ? 1 : 0));
        }

        // gulls ride the wind over the bay
        for (let i = 0; i < 5; i++) {
          const a = t * (0.13 + i * 0.017) + i * 1.9;
          const x = 520 + Math.cos(a) * (110 + i * 16);
          const y = 226 + Math.sin(a * 1.3) * 30 + i * 6;
          const beat = Math.sin(t * 0.6 + i * 2) > 0.2 ? Math.floor(t * 6 + i) % 4 : 1;
          b.sprite(`gull${beat}`, x, y, { flipX: Math.sin(a) > 0 });
        }

        b.layer("branch", { fx: Fx.Sway, p1: 4 + rest * 2, p2: -1, tint: warm(0.7) });
        drift(b, c, { n: 9, colors: [[0.42, 0.68, 0.32], [0.6, 0.78, 0.36], [1, 0.72, 0.84]], fall: 12, wind: 150, size: 2, seed: 71, flutter: 22 });
      },
      grade({ arc, t }) {
        const late = ramp(0.45, 1, arc);
        return { vignette: 0.12 + late * 0.1, tint: [1, mixN(1, 0.975, late), mixN(1, 0.93, late)], flash: [0.01 * Math.sin(t * 0.21), 0.01 * Math.sin(t * 0.21), 0.006 * Math.sin(t * 0.21)] };
      },
    };
  },
};

export default scene;
