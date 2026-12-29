import { expect, test } from "vitest";
import { scenesOf } from "@/content/scenes";
import { WORLDS } from "@/content/worlds";
import { isMusic } from "@/state/sound";

test.each(WORLDS)("%s: every scene comes with a theme of its own", (world) => {
  const themes = scenesOf(world).map((s) => s.mix.focus.music);
  expect(new Set(themes).size).toBe(themes.length);
  for (const s of scenesOf(world)) {
    expect(s.mix.focus.music).not.toBe("none");
    expect(isMusic(s.mix.focus.music)).toBe(true);
    // breaks sound different from work
    expect(isMusic(s.mix.rest.music)).toBe(true);
    expect(s.mix.rest.music).not.toBe(s.mix.focus.music);
  }
});
