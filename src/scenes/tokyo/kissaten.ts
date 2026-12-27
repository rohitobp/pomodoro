import type { Batch } from "@/engine/batch";
import { baked, flame, halos, neonFlicker, phaseMark, rand, ramp, steam, wobble } from "@/engine/effects";
import type { LiveScene, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/tokyo/kissaten.json";

/**
 * An old coffee house while it rains outside. The coffee climbs up the siphon during a session; when it
 * is over the master pours and the jukebox plays. The time is on a flip clock, and its flaps do turn.
 */
const H = 520;
const FLIP = { x: 312, y: 128, w: 176, h: 62 };
const SIPHONS = [[516, 0], [556, 0.35]] as const;
const TONES = [[1, 0.42, 0.3], [1, 0.72, 0.3], [0.5, 1, 0.6], [0.4, 0.75, 1], [0.86, 0.5, 1]] as const;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  clock: { x: FLIP.x, y: FLIP.y, w: FLIP.w, h: FLIP.h },
  look: { x: 412, y: 262 },
  lookTall: { x: 400, y: 262 },
  create(b: Batch): LiveScene {
    let shown = "";
    let old = "";
    let since = 9;
    return {
      draw(c) {
        const { t, dt, timer, rest, arc } = c;
        b.sprite("street", 6, 102, {}, 0.8);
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

        // flip clock: after a change the upper flap is already new while the lower one still falls
        if (timer.text !== shown) { old = shown.length === timer.text.length ? shown : timer.text; shown = timer.text; since = 0; }
        since = dt ? since + dt : 9;
        const names = [...shown];
        const wd = (ch: string) => b.meta.frames[ch === ":" ? "dcolon" : `d${ch}`]?.[2] ?? 0;
        const gap = 1;
        let x = FLIP.x + 21 + Math.round((FLIP.w - 24 - names.reduce((s, ch) => s + wd(ch) + gap, -gap)) / 2);
        b.sprite(phaseMark(c), FLIP.x + 5, FLIP.y + 6);
        names.forEach((ch, i) => {
          const w = wd(ch);
          if (ch === ":") b.sprite("dcolon", x, FLIP.y + 6, { a: timer.state === "running" && t % 1 > 0.62 ? 0.4 : 1 });
          else {
            const was = old[i] ?? ch;
            const step = was === ch ? 1 : since / 0.22;
            b.part(`d${ch}`, x, FLIP.y + 6, 0, 0, w, 25);
            b.part(`d${step < 1 ? was : ch}`, x, FLIP.y + 31, 0, 25, w, 25);
            if (step < 0.45) { const fall = Math.round(25 * (1 - step / 0.45)); b.part(`d${was}`, x, FLIP.y + 31 - fall, 0, 25 - fall, w, fall); b.rect(x, FLIP.y + 31 - fall, w, 1, 0, 0, 0, 0.5); }
            else if (step < 1) { const fall = Math.round((25 * (step - 0.45)) / 0.55); b.part(`d${ch}`, x, FLIP.y + 31, 0, 25, w, fall); b.rect(x, FLIP.y + 30 + fall, w, 2, 0, 0, 0, 0.5); }
          }
          x += w + gap;
        });

        // the master
        const pouring = rest > 0.5 || (rand(Math.floor(t / 13), 5) > 0.7 && timer.state === "running");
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
          const cx = 352 + (i % 4) * 21 + (i > 3 ? 100 : 0);
          b.sprite(`cup${i % 4}`, cx, CUP_Y);
          if (i === timer.done - 1) steam(b, c, { x: cx + 10, y: CUP_Y, n: 3, rise: 22, life: 3.4, a: 0.3, seed: 80 });
        }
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
