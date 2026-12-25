import { WORLDS, expect, open, saved, test } from "./page";

for (const world of WORLDS) {
  test(`${world}: the scene plays and the timer runs`, async ({ page }) => {
    await open(page, `/${world}`);
    const view = page.locator("[data-run]");
    await expect(view).toHaveAttribute("data-run", "idle");

    await page.keyboard.press("Space");
    await expect(view).toHaveAttribute("data-run", "running");
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(page).toHaveTitle(/^24:5\d/);

    // the clock in the picture is a button too
    await page.getByRole("button", { name: "Pause the timer" }).click();
    await expect(view).toHaveAttribute("data-run", "paused");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(view).toHaveAttribute("data-run", "running");

    await page.getByRole("button", { name: "Skip to short break" }).click();
    await expect(view).toHaveAttribute("data-phase", "short");
    await expect(page.getByRole("heading", { name: "Short break" })).toBeVisible();
  });

  test(`${world}: when the time is up the world says so and the break begins`, async ({ page }) => {
    await page.clock.install();
    await open(page, `/es/${world}`);
    await page.getByRole("button", { name: "Empezar", exact: true }).click();
    await page.clock.fastForward("24:58");
    await expect(page.locator("[data-run]")).toHaveAttribute("data-phase", "focus");
    await page.clock.runFor(4000);
    await expect(page.locator("[data-run]")).toHaveAttribute("data-phase", "short");
    await expect(page.locator("[data-run]")).toHaveAttribute("data-run", "running");
    await expect(page.getByRole("status")).not.toBeEmpty();
    expect(await saved<unknown[]>(page, "log")).toHaveLength(1);
  });
}

test("a session goes on after closing the page and coming back", async ({ page }) => {
  await open(page, "/tokyo");
  await page.getByRole("textbox", { name: "What are you working on?" }).fill("Write the report");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(1200);
  await open(page, "/anime");
  await expect(page.locator("[data-run]")).toHaveAttribute("data-run", "running");
  await expect(page.getByRole("textbox", { name: "What are you working on?" })).toHaveValue("Write the report");
  await expect(page).toHaveTitle(/^24:5\d/);
});

test("the scene you choose is there the next time, and a link can open another", async ({ page }) => {
  await open(page, "/tokyo");
  await page.getByRole("button", { name: "Scenes" }).click();
  await page.getByRole("dialog", { name: "Scenes" }).getByRole("button", { name: /Last Train/ }).click();
  await expect.poll(async () => (await saved<{ scenes: Record<string, string> }>(page, "prefs"))?.scenes.tokyo).toBe("tokyo/last-train");
  await open(page, "/tokyo");
  await expect(page.locator("[data-state] > img").first()).toHaveAttribute("src", /last-train/);
  await open(page, "/tokyo?scene=lantern-house");
  await expect(page.locator("[data-state] > img").first()).toHaveAttribute("src", /lantern-house/);
});

test("after using the mouse, the space bar is for the timer", async ({ page }) => {
  await open(page, "/tokyo");
  const view = page.locator("[data-run]");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(view).toHaveAttribute("data-run", "running");
  await page.getByRole("button", { name: "Skip to short break" }).click();
  await expect(view).toHaveAttribute("data-phase", "short");
  await page.keyboard.press("Space");
  await expect(view).toHaveAttribute("data-phase", "short");
});

test("someone who only uses the keyboard gets the focus back when a panel closes", async ({ page }) => {
  await open(page, "/dark-fantasy");
  await page.getByRole("button", { name: "Sound", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Sound" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Sound", exact: true })).toBeFocused();
});

test("other lengths change the clock and stay changed", async ({ page }) => {
  await open(page, "/anime");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("dialog", { name: "Settings" }).getByText("50 / 10").click();
  await expect(page).toHaveTitle(/^(?!25:00)/);
  await expect(page.getByText("50 min", { exact: true })).toBeVisible();
  await open(page, "/anime");
  await expect(page.getByText("50 min", { exact: true })).toBeVisible();
});
