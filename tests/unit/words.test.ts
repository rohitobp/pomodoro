import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { appText, href } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { siteText } from "@/i18n/site";

/** Every text of a dictionary with the way to it. */
function* walk(x: unknown, path = ""): Generator<[string, string]> {
  if (typeof x === "string") yield [path, x];
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) yield* walk(v, path ? `${path}.${k}` : k);
}
const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join(" ");

describe.each([["the timer", appText], ["the site", siteText], ["the other pages", pagesText]] as const)("the words of %s", (_, all) => {
  const en = new Map(walk(all.en));
  const es = new Map(walk(all.es));

  it("say the same things in both languages", () => {
    expect([...es.keys()].sort()).toEqual([...en.keys()].sort());
  });

  it("leave the same gaps to fill in", () => {
    for (const [path, text] of en) expect(holes(es.get(path) ?? ""), path).toBe(holes(text));
  });

  it("are never empty, nor have spaces that should not be there", () => {
    for (const [path, text] of [...en, ...es]) expect(text.trim() === text && text !== "" && !text.includes("  "), `${path}: ${JSON.stringify(text)}`).toBe(true);
  });
});

it("gives Spanish its own addresses", () => {
  expect([href("en"), href("en", "/tokyo"), href("es"), href("es", "/tokyo")]).toEqual(["/", "/tokyo", "/es", "/es/tokyo"]);
});

describe("the colours of each world", () => {
  const css = readFileSync("src/ui/worlds.css", "utf8");
  const light = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const block = (selector: string) => Object.fromEntries([...(css.split(`${selector} {`)[1]?.split("}")[0] ?? "").matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));

  it.each(["tokyo", "dark-fantasy", "anime"].flatMap((w) => ["focus", "short", "long"].map((p) => [w, p])))("%s during %s can be read", (world, phase) => {
    const c = { ...block(`[data-world="${world}"]`), ...block(`[data-world="${world}"][data-phase="${phase}"]`) };
    for (const [text, back] of [["ink", "surface"], ["muted", "surface"], ["phase-text", "surface"], ["ink", "fill"], ["on-phase", "phase"], ["ink", "page"], ["muted", "page"]]) expect(contrast(c[text], c[back]), `${text} ${c[text]} on ${back} ${c[back]}`).toBeGreaterThanOrEqual(4.5);
  });
});
