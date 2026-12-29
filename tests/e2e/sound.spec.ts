import type { Page } from "@playwright/test";
import { expect, open, saved, test } from "./page";

/** Listens to everything the page sends to the speakers. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (this: AudioNode, ...a: unknown[]) => unknown;
    const w = window as unknown as { ear?: AnalyserNode; loud(): number };
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode && this.context instanceof AudioContext) connect.call(this, (w.ear ??= new AnalyserNode(this.context, { fftSize: 16384 })));
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
    w.loud = () => {
      if (!w.ear) return 0;
      const wave = new Float32Array(w.ear.fftSize);
      w.ear.getFloatTimeDomainData(wave);
      return Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length);
    };
  });
}
const loud = (page: Page) => page.evaluate(() => (window as unknown as { loud(): number }).loud());
const HEARD = 0.002;

/** Only music, nothing else, all the time. */
const only = (music: string) => ({ master: 1, always: true, shared: true, mixes: { all: { focus: { music, volume: 1, ambience: {} }, rest: { music, volume: 1, ambience: {} } } } });

test("music plays while the timer runs, and stops with it", async ({ page }) => {
  await listen(page);
  await open(page, "/tokyo");
  expect(await loud(page)).toBe(0);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect.poll(() => loud(page)).toBeGreaterThan(HEARD);
  await page.keyboard.press("m");
  await expect.poll(() => loud(page)).toBeLessThan(0.0001);
  await page.keyboard.press("m");
  await expect.poll(() => loud(page)).toBeGreaterThan(HEARD);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect.poll(() => loud(page)).toBeLessThan(0.0001);
});

for (const world of ["tokyo", "dark-fantasy", "anime"]) {
  test(`${world}: its recordings play`, async ({ page }) => {
    await listen(page);
    await page.addInitScript((s) => localStorage.setItem("pomodoro:sound", s), JSON.stringify(only("none")));
    await open(page, `/${world}`);
    await page.getByRole("button", { name: "Sound", exact: true }).click();
    const recordings = page.getByRole("heading", { name: "Recorded tracks" }).locator("xpath=following-sibling::div[1]").getByRole("button");
    // the ones of this world come first
    for (const i of [0, 1]) {
      const name = await recordings.nth(i).innerText();
      await recordings.nth(i).click();
      await expect(page.getByText(`Now playing: ${name}`)).toBeVisible();
      await expect.poll(() => loud(page)).toBeGreaterThan(HEARD);
      await page.getByRole("button", { name: "No music" }).click();
      await expect.poll(() => loud(page)).toBeLessThan(0.0005);
    }
  });
}

test("each scene remembers its own mix", async ({ page }) => {
  await open(page, "/anime");
  await page.getByRole("button", { name: "Sound", exact: true }).click();
  await page.getByRole("dialog", { name: "Sound" }).getByRole("slider", { name: /Rain/ }).first().fill("70");
  const mixes = await saved<{ mixes: Record<string, { focus: { ambience: Record<string, number> } }> }>(page, "sound");
  expect(Object.keys(mixes.mixes)).toEqual(["anime/sunset-rooftop"]);
  expect(Object.values(mixes.mixes["anime/sunset-rooftop"].focus.ambience)).toContain(0.7);
  await page.getByRole("button", { name: "Back to this scene’s own mix" }).click();
  expect((await saved<{ mixes: object }>(page, "sound")).mixes).toEqual({});
});

test("each scene comes with its own theme, and changing scene changes the music", async ({ page }) => {
  await listen(page);
  await open(page, "/tokyo");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const theme = async (title: string) => {
    await page.getByRole("button", { name: "Sound", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Sound" });
    await expect(panel.getByRole("button", { name: title })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByText(`Now playing: ${title}`)).toBeVisible();
    await expect.poll(() => loud(page)).toBeGreaterThan(HEARD);
    await page.keyboard.press("Escape");
  };
  await theme("Soft as a dry pillow");
  await page.getByRole("button", { name: "Scenes", exact: true }).click();
  await page.getByRole("dialog", { name: "Scenes" }).getByRole("button", { name: /Last Train/i }).click();
  await page.keyboard.press("Escape");
  await theme("Crying those tears I've kept so long");
});
