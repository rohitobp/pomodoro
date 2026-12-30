import type { Batch } from "@/engine/batch";
import { hourglass } from "@/engine/brand";
import { baked, clamp01, flame, halos, neonFlicker, phaseMark, ramp, rand, steam, wobble } from "@/engine/effects";
import type { LiveScene, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/tokyo/kissaten.json";

/**
 * An old coffee house while it rains outside. The coffee climbs up the siphon during a session; when it
 * is over the master pours and the jukebox plays. The name of the house hangs over the counter.
 */
const H = 520;
const FLIP = { x: 312, y: 128, w: 176, h: 62 };
const SIPHONS = [[516, 0], [556, 0.35]] as const;
const TONES = [[1, 0.42, 0.3], [1, 0.72, 0.3], [0.5, 1, 0.6], [0.4, 0.75, 1], [0.86, 0.5, 1]] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: FLIP.x, y: FLIP.y, w: FLIP.w, h: FLIP.h },
  look: { x: 412, y: 262 },
  lookTall: { x: 410, y: 262 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "large", [[490, 286]]);
    // the cards of the clock: what they say, what they said before and when they began to fall
    let now = "", old = "", since = -1;
    const cards = (mid: number, y: number, clock: string, t: number, still: boolean) => {
      if (clock !== now) {
        // a card only falls when a figure takes the place of another one
        [old, since] = !still && now.length === clock.length ? [now, t] : [clock, -1];
        now = clock;
      }
      const k = still || since < 0 ? 1 : clamp01((t - since) / 0.26);
      const wide = (ch: string) => (ch === ":" ? 5 : ch === "m" ? 24 : 20);
      let x = Math.round(mid - [...clock].reduce((s, ch) => s + wide(ch) + 2, -2) / 2);
      [...clock].forEach((ch, i) => {
        if (ch === ":") b.sprite("dots", x, y);
        else if (ch === "m") b.sprite("minutes", x, y);
        else {
          const was = k < 1 ? old[i] : ch;
          b.sprite("well", x - 2, y - 2);
          b.sprite(`u${ch}`, x, y);
          b.sprite(`l${was}`, x, y + 16);
          if (was !== ch) {
            const h = Math.max(1, Math.round(16 * Math.abs(1 - k * 2)));
            if (k < 0.5) b.sprite(`u${was}`, x, y + 16 - h, { h, tint: [0.78, 0.78, 0.78] });
            else b.sprite(`l${ch}`, x, y + 16, { h, tint: [1.12, 1.12, 1.12] });
          }
          b.sprite("pins", x - 2, y + 13);
        }
        x += wide(ch) + 2;
      });
    };
    return {
      draw(c) {
        const { t, timer, rest, arc } = c;
        b.sprite("street", 6, 102);
        // drops run down the glass
        for (let i = 0; i < 26; i++) {
          const k = t * (0.05 + rand(i, 2) * 0.12) + rand(i, 3);
          const run = Math.floor(k);
          const y = 112 + (k - run) * 156;
          const x = 16 + rand(i * 13 + run, 4) * 168 + Math.sin(y * 0.3 + i) * 1.2;
          b.rect(x, y, 1, 3, 0.72, 0.8, 1, 0.75);
          b.rect(x, y - 9, 1, 9, 0.6, 0.7, 1, 0.22);
        }

        const u = t * (0.22 + 0.5 * rest);
        const a = TONES[Math.floor(u) % 5];
        const z = TONES[(Math.floor(u) + 1) % 5];
        const f = u % 1;
        const tone: [number, number, number] = [a[0] + (z[0] - a[0]) * f, a[1] + (z[1] - a[1]) * f, a[2] + (z[2] - a[2]) * f];
        const beat = rest * 0.3 * Math.max(0, Math.sin(t * 8)) ** 3;
        const lights = { lamp: 0.96 + 0.04 * wobble(t * 1.2, 3), shelf: 1, street: 0.6 + 0.4 * neonFlicker(t, 4, 8), juke: 0.7 + beat + 0.15 * rest };
        const tint = { juke: tone };
        baked(b, "main", lights, { tint, wet: { p1: 0, p2: H } });

        b.sprite(phaseMark(c), FLIP.x + 5, FLIP.y + 6);
        b.sprite(timer.clock ? "plateClock" : "plate", FLIP.x + 23, FLIP.y + 6);
        if (timer.clock) cards(FLIP.x + 23 + 94, FLIP.y + 13, timer.clock, t, c.photo || timer.state !== "running");
        // small lamps under the glass, one more for every part of the session that has gone by
        for (let i = 0; i < 25; i++) {
          const on = timer.progress * 25 > i + 0.5;
          b.rect(FLIP.x + 25 + i * 6, FLIP.y + 58, 2, 2, on ? 1 : 0.3, on ? 0.72 : 0.2, on ? 0.32 : 0.18);
        }

        // the master
        const pouring = rest > 0.5 || (rand(Math.floor(t / 13), 5) > 0.7 && timer.state !== "idle");
        const blink = t % 4.3 < 0.16;
        b.sprite(`${pouring ? "pour" : "polish"}${blink ? 3 : Math.floor(t * (pouring ? 1.1 : 2.6)) % 2}`, MASTER.x, MASTER.y);
        b.part("main", 0, COUNTER.y, 0, COUNTER.y - (b.meta.frames.main?.[5] ?? 0), 800, COUNTER.h);
        for (const g of Object.keys(lights) as (keyof typeof lights)[]) {
          const fr = b.meta.frames[`main+${g}`];
          if (!fr) continue;
          const top = Math.max(0, COUNTER.y - fr[5]);
          b.part(`main+${g}`, fr[4], fr[5] + top, 0, top, fr[2], Math.min(COUNTER.h, fr[3] - top), { add: true, a: lights[g], tint: g === "juke" ? tone : undefined });
        }

        if (pouring) {
          b.sprite("cup0", MASTER.x + 47, CUP_Y + 2);
          b.rect(MASTER.x + 55, MASTER.y + 57, 1, CUP_Y + 3 - MASTER.y - 57, 0.46, 0.24, 0.1);
        }

        // siphons on their burners
        SIPHONS.forEach(([sx, lag], i) => {
          const level = Math.max(0, Math.min(1, arc * 1.35 - lag)) * (1 - ramp(0.4, 1, rest));
          b.sprite(`siphon${Math.round(level * 5)}`, sx, SIPHON_Y);
          if (rest < 0.6) {
            b.sprite(`flame${Math.floor(t * 9 + i) % 2}`, sx + 11, SIPHON_Y + 45);
            for (let k = 0; k < 4; k++) { const q = (t * 1.3 + k / 4 + i * 0.1) % 1; b.rect(sx + 10 + ((k * 5 + i) % 10), SIPHON_Y + 44 - q * 10, 1, 1, 0.95, 0.8, 0.62, 1 - q); }
          }
          steam(b, c, { x: sx + 15, y: SIPHON_Y, n: 3, rise: 34, life: 4.2, a: 0.16 + 0.12 * level, seed: 60 + i });
        });

        // a cup on the counter for every session of the day
        for (let i = 0; i < Math.min(8, timer.done); i++) {
          const cx = 352 + (i % 4) * 21;
          b.sprite(`cup${i % 4}`, cx, CUP_Y - (i > 3 ? 8 : 0));
          if (i === timer.done - 1) steam(b, c, { x: cx + 10, y: CUP_Y - (i > 3 ? 8 : 0), n: 3, rise: 22, life: 3.4, a: 0.3, seed: 80 });
        }
        glass(c, { tint: [1, 0.9, 0.78] });
        // she sits on the stool: legs behind it, the rest of her in front
        const her = `guest-${rand(Math.floor(t / 10), 9) > 0.6 || rest > 0.5 ? "dream" : "write"}${Math.floor(t * 0.9) % 2}`;
        b.sprite(her, GUEST.x, GUEST.y);
        baked(b, "stool", lights, { tint });
        b.part(her, GUEST.x, GUEST.y, 0, 0, b.meta.frames[her][2], 196);
        const tail = Math.floor(t * 4) % 26;
        b.sprite(`cat${tail < 8 ? tail : 0}`, CAT.x, CAT.y);

        halos(b, lights, { tint, a: 0.9 });
        if (rest > 0.05) for (let i = 0; i < 5; i++) {
          const k = (t * 0.28 + i / 5) % 1;
          b.sprite("note", 690 + Math.sin(k * 6 + i * 2) * 16 + i * 5, 226 - k * 90, { a: rest * Math.sin(k * Math.PI), tint: TONES[i] });
        }
        const lit = flame(t, 5, 0.06);
        for (const lx of [22, 207, 593, 778] as const) b.sprite("lampGlow", lx - 80, 128 - 60, { add: true, a: 0.5 * lit });
      },
      grade() {
        return { vignette: 0.46 };
      },
    };
  },
};
const MASTER = { x: 396, y: 190 };
/** The counter, drawn again over the master so that he stands behind it. */
const COUNTER = { y: 282, h: 24 };
const SIPHON_Y = 220;
const CUP_Y = 274;
const GUEST = { x: 225, y: 178 };
const CAT = { x: 594, y: 316 };

export default scene;
