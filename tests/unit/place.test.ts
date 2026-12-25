import { existsSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { SCENES, art, stills } from "@/content/scenes";
import { WORLDS } from "@/content/worlds";
import { frame } from "@/engine/frame";
import { placeStill } from "@/engine/place";
import { posterScript } from "@/world/poster-script";

/** Phones, tablets and screens, in CSS pixels with the density each of them has. */
const SIZES = [[320, 568, 2], [360, 640, 3], [390, 844, 3], [412, 823, 1.75], [430, 932, 3], [844, 390, 3], [768, 1024, 2], [1024, 768, 1], [1280, 720, 1], [1366, 768, 1.25], [1440, 900, 2], [1920, 1080, 1], [2560, 1080, 1], [3840, 2160, 1.5]] as const;

describe("where a scene sits on the screen", () => {
  it.each(SCENES.map((s) => s.id))("%s fills any screen, at a whole zoom, with its clock in view", (id) => {
    const s = stills[id];
    const [cx, cy, cw, ch] = s.clock;
    for (const [w, h, dpr] of SIZES) {
      const at = `${w}×${h}@${dpr}`;
      const f = frame(s, w * dpr, h * dpr);
      expect(Number.isInteger(f.scale), at).toBe(true);
      expect(f.w * f.scale, at).toBeGreaterThanOrEqual(w * dpr);
      expect(f.h * f.scale, at).toBeGreaterThanOrEqual(h * dpr);
      expect(f.x >= 0 && f.y >= 0 && f.x + f.w <= s.size[0] && f.y + f.h <= s.size[1], at).toBe(true);
      expect(cx >= f.x && cx + cw <= f.x + f.w, `${at}: the clock is cut at a side`).toBe(true);
      expect(cy >= f.y && cy + ch <= f.y + f.h, `${at}: the clock is cut above or below`).toBe(true);
    }
  });

  it("has every picture it talks about", () => {
    for (const { id } of SCENES) for (const file of ["atlas.webp", "poster.webp", "focus.webp", "break.webp", "thumb.webp", "social.jpg"] as const) expect(existsSync(`public${art(id, file).split("?")[0]}`), `${id}/${file}`).toBe(true);
  });
});

describe("the script that places the poster before React runs", () => {
  /** Runs the script as a page would and says what it did to the picture. */
  function run(script: string, { search = "", saved, box = { width: 390, height: 844 }, dpr = 3 }: { search?: string; saved?: string | Error; box?: { width: number; height: number }; dpr?: number }) {
    const img = { src: "first", style: { cssText: "" }, parentElement: { getBoundingClientRect: () => box } };
    const links: Record<string, string>[] = [];
    const page = {
      document: {
        currentScript: { parentElement: { querySelector: (q: string) => (q === "img" ? img : null) } },
        createElement: () => ({ setAttribute() {} }),
        head: { append: (l: Record<string, string>) => links.push(l) },
      },
      window: { devicePixelRatio: dpr },
      location: { search },
      localStorage: {
        getItem() {
          if (saved instanceof Error) throw saved;
          return saved ?? null;
        },
      },
      URLSearchParams,
    };
    runInContext(script, createContext(page));
    return { src: img.src, css: img.style.cssText, atlas: links[0]?.href };
  }
  const expected = (id: (typeof SCENES)[number]["id"], box = { width: 390, height: 844 }, dpr = 3) => {
    const img = { style: { cssText: "" } };
    placeStill(img as never, stills[id], box, dpr);
    return img.style.cssText;
  };

  it.each(WORLDS)("puts it where the live scene of %s will be", (world) => {
    const { id } = SCENES.find((s) => s.world === world)!;
    for (const [w, h, dpr] of SIZES) {
      const box = { width: w, height: h };
      expect(run(posterScript(world), { box, dpr })).toEqual({ src: "first", css: expected(id, box, dpr), atlas: art(id, "atlas.webp") });
    }
  });

  it("shows the scene of the link, then the last one used, then the first", () => {
    const saved = JSON.stringify({ scenes: { tokyo: "tokyo/last-train" } });
    const script = posterScript("tokyo");
    expect(run(script, { saved })).toEqual({ src: art("tokyo/last-train", "poster.webp"), css: expected("tokyo/last-train"), atlas: art("tokyo/last-train", "atlas.webp") });
    expect(run(script, { saved, search: "?scene=lantern-house" }).src).toBe(art("tokyo/lantern-house", "poster.webp"));
    expect(run(script, { saved, search: "?scene=nothing" }).src).toBe(art("tokyo/last-train", "poster.webp"));
    expect(run(script, { saved: JSON.stringify({ scenes: { tokyo: "anime/koi-pond" } }) }).src).toBe("first");
  });

  it("goes on with the first scene if the browser keeps nothing or keeps rubbish", () => {
    for (const saved of [new Error("blocked"), "{", "null", "[]", '"x"']) expect(run(posterScript("anime"), { saved }).css).toBe(expected(SCENES.find((s) => s.world === "anime")!.id));
  });

  it("does not look at the choices of the person on the home page", () => {
    const saved = JSON.stringify({ scenes: { tokyo: "tokyo/last-train" } });
    expect(run(posterScript("tokyo", true), { saved, search: "?scene=last-train" }).src).toBe("first");
  });

  it("cannot close the script tag it is written in", () => {
    for (const w of WORLDS) expect(posterScript(w)).not.toContain("</");
  });
});
