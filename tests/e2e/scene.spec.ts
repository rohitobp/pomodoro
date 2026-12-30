import { frame } from "../../src/engine/frame";
import { WORLDS, expect, open, test } from "./page";

/** What the canvas looks like: how many different colours there are in a small copy of it. */
const colours = (page: import("@playwright/test").Page) =>
  page.locator("[data-state] canvas").first().evaluate(async (el: HTMLCanvasElement) => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const small = new OffscreenCanvas(64, 36).getContext("2d")!;
    small.drawImage(el, 0, 0, 64, 36);
    return new Set(new Uint32Array(small.getImageData(0, 0, 64, 36).data.buffer)).size;
  });

test("the scene is drawn away from the page", async ({ page }) => {
  await open(page, "/tokyo");
  expect(page.workers().length).toBeGreaterThan(0);
  // a canvas that has been handed over to a worker cannot be drawn on from the page
  expect(await page.locator("[data-state] canvas").first().evaluate((c: HTMLCanvasElement) => { try { return !!c.getContext("webgl2"); } catch { return false; } })).toBe(false);
  expect(await colours(page)).toBeGreaterThan(200);
});

test("browsers that cannot do that draw it in the page", async ({ page }) => {
  await page.addInitScript("delete HTMLCanvasElement.prototype.transferControlToOffscreen");
  await open(page, "/dark-fantasy");
  expect(await page.locator("[data-state] canvas").first().evaluate((c: HTMLCanvasElement) => !!c.getContext("webgl2"))).toBe(true);
});

test("if the worker does not load, the page draws the scene", async ({ page, trouble }) => {
  trouble.allow.push(/worker|ERR_FAILED/i);
  await page.route("**/*worker*.js*", (r) => r.abort());
  await open(page, "/anime");
  expect(await page.locator("[data-state] canvas").first().evaluate((c: HTMLCanvasElement) => !!c.getContext("webgl2"))).toBe(true);
});

test("without a graphics card there is a still picture, and the timer works", async ({ page }) => {
  await page.addInitScript(() => {
    delete (HTMLCanvasElement.prototype as Partial<HTMLCanvasElement>).transferControlToOffscreen;
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await open(page, "/tokyo", "failed");
  await expect(page.locator("[data-dock] [data-time]")).toHaveText("25:00");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator("[data-dock] [data-time]")).toHaveText(/24:5\d/);
});

test("the scene comes back when the browser takes the graphics card away for a moment", async ({ page, trouble }) => {
  trouble.allow.push(/context/i);
  await page.addInitScript("delete HTMLCanvasElement.prototype.transferControlToOffscreen");
  await open(page, "/anime");
  const card = await page.locator("[data-state] canvas").first().evaluateHandle((c: HTMLCanvasElement) => c.getContext("webgl2")!.getExtension("WEBGL_lose_context")!);
  await card.evaluate((x) => x.loseContext());
  await expect(page.locator('[data-state="failed"]')).toBeAttached();
  await card.evaluate((x) => x.restoreContext());
  await expect(page.locator('[data-state="ready"]')).toBeAttached();
});

test("the poster is exactly under the live scene, so nothing jumps", async ({ page, trouble }) => {
  trouble.allow.push(/ERR_FAILED/);
  for (const [w, h] of [[1280, 720], [390, 844], [820, 1180]]) {
    await page.setViewportSize({ width: w, height: h });
    // the picture as the page puts it before React runs
    await page.route("**/*.js*", (r) => r.abort());
    await page.goto("/tokyo?scene=last-train");
    const before = await page.locator("[data-state] > img").first().evaluate((i: HTMLElement) => i.style.cssText);
    await page.unroute("**/*.js*");
    await open(page, "/tokyo?scene=last-train");
    expect(before).toContain("px");
    expect(await page.locator("[data-state] > img").first().evaluate((i: HTMLElement) => i.style.cssText)).toBe(before);
  }
});

test("the controls cover no more of a scene than its framing counts on", async ({ page }) => {
  for (const world of WORLDS) {
    await open(page, `/${world}`);
    for (const [width, height] of [[390, 664], [320, 568], [768, 1024], [1024, 768], [844, 390], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      // any scene with pixels of that size will do
      const { foot, scale } = frame({ size: [800, 520], rows: world === "dark-fantasy" ? 270 : 360, keep: [350, 200, 100, 100], look: [400, 260], tall: [400, 260] }, width, height, 1);
      const panel = await page.locator("[data-dock]").evaluate((e) => innerHeight - e.getBoundingClientRect().top);
      expect(panel, `${world} ${width}×${height}`).toBeGreaterThan(80);
      expect(panel, `${world} ${width}×${height}`).toBeLessThanOrEqual(foot! * scale + 1);
    }
  }
});

test("a paused session stops the scene, and it goes on with the timer", async ({ page }) => {
  await open(page, "/anime");
  const picture = async () => page.locator("[data-state] canvas").first().evaluate((el: HTMLCanvasElement) => { const c = new OffscreenCanvas(320, 180).getContext("2d")!; c.drawImage(el, 0, 0, 320, 180); return Array.from(c.getImageData(0, 0, 320, 180).data).join(); });
  await page.keyboard.press("Space");
  await expect(page.locator("[data-run]")).toHaveAttribute("data-run", "running");
  await page.waitForTimeout(600);
  await page.keyboard.press("Space");
  await expect(page.locator("[data-run]")).toHaveAttribute("data-run", "paused");
  // it slows down, loses its colour and stands still
  await page.waitForTimeout(4000);
  const a = await picture();
  await page.waitForTimeout(1500);
  expect(await picture()).toBe(a);
  await page.keyboard.press("Space");
  await page.waitForTimeout(1000);
  expect(await picture()).not.toBe(a);
});

test.describe("for people who prefer less movement", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the scene stands still and the clock goes on", async ({ page }) => {
    await open(page, "/dark-fantasy");
    await page.waitForTimeout(1200);
    const still = async () => page.locator("[data-state] canvas").first().evaluate((el: HTMLCanvasElement) => { const c = new OffscreenCanvas(128, 72).getContext("2d")!; c.drawImage(el, 0, el.height * 0.55, el.width, el.height * 0.2, 0, 0, 128, 72); return Array.from(c.getImageData(0, 0, 128, 72).data).join(); });
    const a = await still();
    await page.waitForTimeout(900);
    expect(await still()).toBe(a);
    await page.keyboard.press("Space");
    await expect(page).toHaveTitle(/^24:5\d/);
  });
});
