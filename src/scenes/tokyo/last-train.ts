import type { Batch } from "@/engine/batch";
import { clock, hourglass } from "@/engine/brand";
import { clamp01, conveyor, phaseMark, ramp, rand, word } from "@/engine/effects";
import type { LiveScene, SceneModule } from "@/engine/types";
import meta from "@/scenes/data/tokyo/last-train.json";

/**
 * The last train home. While you focus, the city runs past the windows and thins out into suburbs.
 * When the phase ends the train brakes, a platform slides in and the doors open on a stop called "break".
 */
const LCD = { x: 314, y: 122, w: 172, h: 50 };
const DOOR = { x0: 326, x1: 474 };
/** Where the platform starts braking distance away, and how many seconds the train needs to stop. */
const FAR = 1600;
const BRAKE = 7;
const STOPS = 9;

const scene: SceneModule = {
  meta: meta as unknown as SceneModule["meta"],
  keep: { x: 320, y: 122, w: 164, h: 50 },
  look: { x: 408, y: 274 },
  lookTall: { x: 430, y: 300 },
  create(b: Batch): LiveScene {
    const glass = hourglass(b, "large", [[527, 350], [392, 397]]);
    /** 1 = full speed */
    let speed = 1;
    let dist = 0;
    /** Position of the platform; null while there is none in sight. */
    let stop: number | null = null;
    let doors = 0;
    let push = 0;
    let arc = 0;
    const mid = conveyor(500, (i) => (rand(i, 51) < ramp(0.3, 0.75, arc) ? `midB${Math.floor(rand(i, 52) * 3)}` : `midA${Math.floor(rand(i, 53) * 3)}`));
    const near = conveyor(640, (i) => (i > 1 && i % 7 === 5 ? "river" : rand(i, 61) < ramp(0.2, 0.7, arc) ? `nearB${(i * 3 + Math.floor(rand(i, 62) * 2)) % 4}` : `nearA${(i * 3 + Math.floor(rand(i, 63) * 2)) % 4}`));

    const drive = (t: number, dt: number, photo: boolean, resting: boolean) => {
      if (photo) {
        // a single photograph: either on the way or standing in the station
        speed = resting ? 0 : 1;
        stop = resting ? 0 : null;
        doors = resting ? 1 : 0;
        push = 0;
        dist = t;
        return;
      }
      if (!dt) return;
      const was = speed;
      const full = (2 * FAR) / BRAKE;
      if (stop === null) {
        speed = Math.min(1, speed + dt / 6);
        if (resting && speed > 0.98) stop = FAR;
      } else if (resting && stop >= 0) {
        speed = stop ? Math.max(0.03, Math.sqrt(stop / FAR)) : 0;
        stop = Math.max(0, stop - speed * full * dt);
        if (stop < 0.6) stop = 0;
        if (!stop) doors = Math.min(1, doors + dt / 1.5);
      } else {
        doors = Math.max(0, doors - dt / 1.3);
        if (!doors) {
          speed = Math.min(1, speed + dt / 6);
          stop -= speed * full * dt;
          if (stop < -FAR) stop = null;
        } else speed = 0;
      }
      dist += speed * dt;
      push += ((was - speed) / dt - push) * Math.min(1, dt * 4);
    };

    return {
      draw(c) {
        const { t, dt, photo, timer } = c;
        arc = c.arc;
        drive(t, dt, photo, timer.phase !== "focus");
        const fresh = photo;
        // the car jolts over a joint in the rails now and then; you see it in the world outside
        const jolt = speed > 0.4 && rand(Math.floor(t * 9), 5) > 0.93 ? 1 : 0;

        b.layer("sky");
        b.sprite("moonGlow", 742 - 52, 212 - 52, { add: true, a: 0.8 });
        b.sprite("moon", 742 - 13, 212 - 13);
        b.loop("far", 195 - jolt, dist * 5);
        mid(b, 189 - jolt, dist * 26, { fresh });
        near(b, 180 - jolt, dist * 104, { fresh });

        const lights = stop === null ? 0 : clamp01(1 - Math.abs(stop) / 760);
        if (stop !== null) {
          for (let i = -1; i <= 1; i++) {
            const x = stop + i * 800;
            b.sprite("platform", x, 176, { flipX: i !== 0 });
            b.sprite(timer.phase === "long" ? "stopLong" : "stopShort", x + 336, 203);
            b.sprite("exit", x + 640, 190);
          }
        }
        const poles = dist * 640;
        b.loop("wire", 190 - jolt, poles, { a: 0.9 * (1 - lights) });
        for (let i = Math.floor((poles + b.view.x) / 1100); i * 1100 - poles < b.view.x + b.view.w + 20; i++) b.sprite("mast", i * 1100 - poles - 13, 180, { a: (0.45 + 0.4 * (1 - speed)) * (1 - lights) });
        b.layer("glass", { add: true, a: 1 - lights * 0.45 });

        // doors slide into the wall
        const [l, r] = [b.meta.frames.doorL, b.meta.frames.doorR];
        const ease = doors * doors * (3 - 2 * doors);
        const d = Math.round(ease * 68);
        const inside = lights * (0.4 + 0.6 * ease);
        for (const g of ["", "+platform"]) {
          const o = g ? { add: true, a: inside } : {};
          const cut = DOOR.x0 - l[4];
          b.part(`doorL${g}`, DOOR.x0, l[5], d + cut, 0, l[2] - d - cut, l[3], o);
          b.part(`doorR${g}`, r[4] + d, r[5], 0, 0, DOOR.x1 - r[4] - d, r[3], o);
        }

        b.layer("main");
        b.layer("main~", { add: true });
        b.layer("main+platform", { add: true, a: inside });
        b.layer("main~platform", { add: true, a: inside });

        // the screen: phase, next stop and a line with a lamp for each stop
        b.sprite(phaseMark(c), LCD.x, LCD.y);
        word(b, c, LCD.x + 110, LCD.y + 1);
        if (clock(b, c, LCD.x + 112, LCD.y + 16)) b.sprite("left", LCD.x + 54, LCD.y + 15);
        const x0 = LCD.x + 56;
        const len = 106;
        const done = timer.phase === "focus" ? timer.progress : 1;
        const col: [number, number, number] = timer.phase === "focus" ? [1, 0.5, 0.26] : timer.phase === "short" ? [0.36, 0.84, 0.58] : [0.42, 0.66, 1];
        b.rect(x0, LCD.y + 42, len, 2, 0.24, 0.3, 0.5);
        b.rect(x0, LCD.y + 42, Math.round(len * done), 2, ...col);
        for (let i = 0; i < STOPS; i++) {
          const x = x0 + Math.round((len * i) / (STOPS - 1));
          const on = done >= i / (STOPS - 1) - 0.001;
          const next = !on && done >= (i - 1) / (STOPS - 1);
          const k = next && timer.state !== "idle" ? 0.68 + 0.32 * Math.sin(t * 4) : on ? 1 : 0.42;
          b.rect(x - 2, LCD.y + 40, 5, 6, 0.06, 0.09, 0.2);
          b.rect(x - 1, LCD.y + 41, 3, 4, on || next ? col[0] * k + (on ? 0.1 : 0.15) : 0.45, on || next ? col[1] * k + 0.1 : 0.5, on || next ? col[2] * k + 0.1 : 0.66);
        }
        // the train itself, on its way to the next stop
        b.sprite("tram", x0 - 8 + Math.round(len * done), LCD.y + 39);
        b.sprite("gloss", LCD.x, LCD.y, { add: true, a: 0.8 });
        // the lamp under the screen blinks while the doors move
        if (doors > 0 && doors < 1 && Math.sin(t * 14) > -0.2) b.sprite("doorLamp", 400 - 9.5, 176 - 9.5, { add: true });

        // passengers
        const calm = (t * 0.21) % 1 > 0.52 ? 1 : 0;
        const nod = rand(Math.floor(t / 7), 14) > 0.72 && t % 7 < 0.5;
        const tail = Math.floor(t * 4.4) % 26;
        b.sprite(`cat${tail < 8 ? tail : 0}`, 497, 247);
        b.sprite(nod || jolt ? "nod" : `sleeper${calm}`, 546, 235);
        b.sprite("guitar", 670, 245);
        glass(c, { tint: [0.96, 0.94, 0.92] });
        b.sprite(`reader${rand(Math.floor(t * 3), 8) > 0.94 ? 1 : 0}`, 154, 227);

        // lamps beside the track throw the shape of our own window across the car
        if (speed > 0.25) for (let k = 0; k < 2; k++) {
          const turn = dist / (5.5 + k * 3.7) + k * 0.4;
          const run = Math.floor(turn);
          if (rand(run, 90 + k) < 0.35) continue;
          const x = 900 - (turn - run) * 2900;
          if (x > -200) b.sprite("patch", x, 205, { add: true, a: (0.16 + 0.12 * rand(run, 95 + k)) * speed * (1 - lights) });
        }

        b.layer("glow+static", { add: true });
        // straps swing with the track, and lean forward when the train brakes
        for (let i = 0; i < 16; i++) {
          const x = i < 8 ? 20 + i * 36 : 520 + (i - 8) * 36;
          const swing = Math.sin(t * 2.1 + i * 0.5) * 0.9 * speed + Math.sin(t * 5.3 + i * 1.7) * 0.35 * speed + push * 13;
          b.sprite(`strap${Math.round(Math.max(-3, Math.min(3, swing))) + 3}`, x - 18, 157);
        }
      },
      grade() {
        return { vignette: 0.4 };
      },
    };
  },
};

export default scene;
