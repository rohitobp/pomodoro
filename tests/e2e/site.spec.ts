import { WORLDS, expect, open, saved, test } from "./page";

const PAGES = ["/", ...WORLDS.map((w) => `/${w}`), "/credits", "/privacy"];
const inSpanish = (path: string) => (path === "/" ? "/es" : `/es${path}`);

test("every page says what it is to search engines, in both languages", async ({ page, request, baseURL }) => {
  const titles = new Set<string>();
  for (const path of PAGES) for (const [lang, address] of [["en", path], ["es", inSpanish(path)]]) {
    const res = await page.goto(address);
    expect(res?.status(), address).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("h1"), address).toHaveCount(1);
    titles.add(await page.locator('meta[property="og:title"]').getAttribute("content").then(String));
    const end = (href: string | null) => new URL(href!, baseURL).pathname;
    expect(end(await page.locator('link[rel="canonical"]').getAttribute("href"))).toBe(address);
    expect(end(await page.locator('link[rel="alternate"][hreflang="en"]').getAttribute("href"))).toBe(path);
    expect(end(await page.locator('link[rel="alternate"][hreflang="es"]').getAttribute("href"))).toBe(inSpanish(path));
    expect((await page.locator('meta[name="description"]').getAttribute("content"))!.length, address).toBeGreaterThan(60);
    for (const json of await page.locator('script[type="application/ld+json"]').allTextContents()) expect(() => JSON.parse(json)).not.toThrow();
    const picture = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
    expect((await request.get(picture.pathname + picture.search)).headers()["content-type"]).toBe("image/jpeg");
  }
  expect(titles.size).toBe(PAGES.length * 2);
});

test("the map of the site lists the pages", async ({ request }) => {
  const map = await (await request.get("/sitemap.xml")).text();
  for (const w of WORLDS) for (const path of [`/${w}`, `/es/${w}`]) expect(map).toMatch(new RegExp(`<loc>[^<]*${path}</loc>`));
  expect(await (await request.get("/robots.txt")).text()).toContain("sitemap.xml");
  const app = await (await request.get("/manifest.webmanifest")).json();
  for (const icon of app.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});

test("an address that does not exist gives a way back, in the language of the address", async ({ page, trouble }) => {
  trouble.allow.push(/404/);
  for (const [address, lang] of [["/nothing/here", "en"], ["/es/nada", "es"]]) {
    const res = await page.goto(address);
    expect(res?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    for (const w of WORLDS) await expect(page.locator(`a[href="${lang === "es" ? "/es" : ""}/${w}"]`)).toBeVisible();
  }
});

test("from the home page to a world and to the other language", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("navigation").getByRole("link", { name: "Anime" }).first().click();
  await expect(page).toHaveURL(/\/anime$/);
  const world = page.locator("[data-run]");
  await expect(world.locator('[data-state="ready"]')).toBeAttached();
  await world.getByRole("combobox", { name: "Language" }).selectOption("es");
  await expect(page).toHaveURL(/\/es\/anime$/);
  await expect(page.getByRole("button", { name: "Empezar", exact: true })).toBeVisible();
});

test("the home page scrolls after visiting a world, and the world still does not", async ({ page }) => {
  await open(page, "/");
  const locked = () => page.evaluate(() => getComputedStyle(document.documentElement).overflowY === "hidden");
  const scrolls = async () => {
    await expect(page.getByRole("heading", { level: 1, name: /pomodoro/i })).toBeVisible();
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  };
  await page.getByRole("navigation").getByRole("link", { name: "Tokyo" }).first().click();
  await expect(page.locator('[data-run] [data-state="ready"]')).toBeAttached();
  expect(await locked()).toBe(true);
  // by the link of the world, which leaves it hidden in the document
  await page.locator('[data-run] a[href="/"]').first().click();
  await expect(page).toHaveURL(/\/$/);
  await scrolls();
  // and with the buttons of the browser
  await page.goBack();
  await expect(page.locator("[data-run]")).toBeVisible();
  expect(await locked()).toBe(true);
  await page.goForward();
  await scrolls();
});

test("coming back to the home page, its scene moves again", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("navigation").getByRole("link", { name: "Tokyo" }).first().click();
  await expect(page.locator('[data-run] [data-state="ready"]')).toBeAttached();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: /pomodoro/i })).toBeVisible();
  const scene = page.locator('[data-state="ready"]:visible').first();
  await expect(scene.locator("canvas")).toHaveCount(1);
  await page.goForward();
  await expect(page.locator('[data-run] [data-state="ready"] canvas')).toHaveCount(1);
});

test("the home page shows a session that is running and leads back to it", async ({ page }) => {
  await open(page, "/dark-fantasy");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await open(page, "/");
  await page.getByRole("link", { name: /24:5\d/ }).first().click();
  await expect(page).toHaveURL(/\/dark-fantasy/);
  await expect(page.locator("[data-run]")).toHaveAttribute("data-run", "running");
});

test("deleting what the site keeps really deletes it", async ({ page }) => {
  await open(page, "/tokyo");
  await page.getByRole("textbox", { name: "What are you working on?" }).fill("A secret");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.goto("/privacy");
  expect(await saved(page, "task")).toBe("A secret");
  await page.getByRole("button", { name: /Delete/ }).click();
  await expect(page.getByText("It cannot be undone")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("This device no longer keeps anything")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pomodoro:")))).toEqual([]);
});

test("nothing is wider than a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of PAGES.flatMap((p) => [p, inSpanish(p)])) {
    await page.goto(path);
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});

test("without accounts switched on, the site keeps no cookies and asks nobody else for anything", async ({ page, context, baseURL }) => {
  const outside: string[] = [];
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(baseURL!) && outside.push(r.url()));
  await open(page, "/tokyo");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Sound", exact: true }).click();
  await open(page, "/");
  await page.goto("/privacy");
  expect(outside).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

test("a world is only its scene and the timer: nothing to scroll to, on any screen", async ({ page }) => {
  for (const [width, height] of [[1280, 720], [390, 844], [844, 390], [320, 568]] as const) {
    await page.setViewportSize({ width, height });
    for (const path of ["/tokyo", "/es/dark-fantasy"]) {
      await page.goto(path);
      await page.mouse.move(width / 2, height / 3);
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(150);
      const [scrolled, spare] = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]);
      expect([scrolled, spare], `${path} at ${width}`).toEqual([0, 0]);
      await expect(page.locator("footer")).toHaveCount(0);
    }
  }
});
