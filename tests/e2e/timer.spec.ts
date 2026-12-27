import { WORLDS, accounts, expect, open, saved, test } from "./page";

for (const world of WORLDS) {
  test(`${world}: the scene plays and the timer runs`, async ({ page }) => {
    await open(page, `/${world}`);
    const view = page.locator("[data-run]");
    await expect(view).toHaveAttribute("data-run", "idle");

    await page.keyboard.press("Space");
    await expect(view).toHaveAttribute("data-run", "running");
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(page).toHaveTitle(/^24:5\d/);

    // the time is small, beside the button
    await expect(page.locator("[data-dock] [data-time]")).toHaveText(/^24:5\d$/);
    await page.getByRole("button", { name: "Pause", exact: true }).click();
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
  await expect(page.locator("[data-dock] [data-time]")).toHaveText("50:00");
  await open(page, "/anime");
  await expect(page.locator("[data-dock] [data-time]")).toHaveText("50:00");
});

test.describe("the level", () => {
  const day = (back: number) => {
    const d = new Date(Date.now() - back * 86_400_000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  test("grows with a finished session and tells it on the break, not before", async ({ page }) => {
    await accounts(page, true);
    await page.clock.install();
    await open(page, "/anime");
    const badge = page.locator('[data-panel="profile"]');
    await expect(badge).toHaveAccessibleName("Your profile. Level 1, New in class");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.clock.fastForward("24:58");
    await expect(page.getByText("Level 2", { exact: true })).toHaveCount(0);
    await page.clock.runFor(4000);
    await expect(badge).toHaveAccessibleName(/Level 2/);
    await page.clock.runFor(6000);
    await expect(page.getByText("Level 2", { exact: true })).toBeVisible();
    await page.clock.runFor(8000);
    await expect(page.getByText("Achievement: First light")).toBeVisible();
    await page.clock.runFor(9000);
    await expect(page.getByText("Achievement: First light")).toHaveCount(0);
  });

  test("counts the days in a row, lets you choose a title and can be hidden", async ({ page }) => {
    await accounts(page, true);
    await page.addInitScript(
      ([days, yesterday]) => {
        if (localStorage.getItem("pomodoro:visits")) return;
        localStorage.setItem("pomodoro:visits", days);
        localStorage.setItem("pomodoro:told", JSON.stringify({ level: 3, feats: ["streak3"], day: yesterday }));
      },
      [JSON.stringify([5, 4, 3, 2, 1].map(day)), day(1)] as const,
    );
    await open(page, "/dark-fantasy");
    await expect(page.getByText("+35 points, 6 days in a row")).toBeVisible();
    await page.locator('[data-panel="profile"]').click();
    await page.getByRole("button", { name: "Level, titles and achievements" }).click();
    const panel = page.getByRole("dialog", { name: "Your journey" });
    await expect(panel.getByText("Opening the site, 6 days in a row")).toBeVisible();
    await panel.getByRole("button", { name: /^Warming up/ }).click();
    await expect(page.locator('[data-panel="profile"]')).toHaveAccessibleName(/Warming up$/);
    // what has not been earned is there to be seen, not to be picked
    await expect(panel.getByRole("button", { name: /Night owl/ })).toHaveCount(0);
    await expect(panel.getByText("Night owl")).toBeVisible();

    await open(page, "/tokyo");
    await expect(page.locator('[data-panel="profile"]')).toHaveAccessibleName(/Warming up$/);
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByText("Show my level").click();
    await expect(page.locator('[data-panel="profile"]')).toHaveAccessibleName("Your profile");
  });
});

test("on a small phone every button of the bar is within reach, and so is the way home", async ({ page }) => {
  for (const [width, height, path, home] of [[320, 568, "/es/dark-fantasy", "Inicio"], [360, 740, "/tokyo", "Home"]] as const) {
    await page.setViewportSize({ width, height });
    await open(page, path);
    for (const b of await page.locator("header button:visible").all()) {
      const box = (await b.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    await page.locator('[data-panel="worlds"]').click();
    await expect(page.getByRole("dialog").getByRole("link", { name: home, exact: true })).toBeVisible();
  }
});

test.describe("the timer controls", () => {
  const box = async (page: import("@playwright/test").Page) => (await page.locator("[data-dock]").boundingBox())!;
  const place = (page: import("@playwright/test").Page) => saved<{ dock: { shape: string; x: number; y: number } }>(page, "prefs").then((p) => p?.dock);

  test("go where you drag them and are there the next time", async ({ page }) => {
    await open(page, "/tokyo");
    const settings = page.getByRole("dialog", { name: "Settings" });
    await page.getByRole("button", { name: "Move the controls" }).click();
    await expect(settings.getByRole("heading", { name: "Timer controls" })).toBeInViewport();
    // the scene stays where it was
    expect(await page.locator("[data-run]").evaluate((v) => v.scrollTop)).toBe(0);
    await settings.getByText("Card", { exact: true }).click();
    await page.keyboard.press("Escape");
    const from = await box(page);
    expect(from.width).toBeLessThan(420);
    const grip = (await page.getByRole("button", { name: "Move the controls" }).boundingBox())!;
    const [x, y] = [grip.x + grip.width / 2, grip.y + grip.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 150, y - 90, { steps: 4 });
    await page.mouse.move(x - 300, y - 180, { steps: 4 });
    await page.mouse.up();
    const to = await box(page);
    expect(Math.abs(to.x - (from.x - 300))).toBeLessThan(3);
    expect(Math.abs(to.y - (from.y - 180))).toBeLessThan(3);
    // letting go is not a click on the handle
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await open(page, "/anime");
    const later = await box(page);
    expect(Math.abs(later.x - to.x)).toBeLessThan(3);
    // off the edge of the screen it stops at the edge
    await page.mouse.move(later.x + later.width / 2, later.y + 6);
    await page.mouse.down();
    await page.mouse.move(-400, 2000, { steps: 5 });
    await page.mouse.up();
    expect(await place(page)).toEqual({ shape: "card", x: 0, y: 1 });
  });

  test("move with the keyboard, and from the settings, and go back", async ({ page }) => {
    await open(page, "/dark-fantasy");
    const grip = page.getByRole("button", { name: "Move the controls" });
    const from = await box(page);
    await grip.focus();
    await page.keyboard.press("ArrowUp");
    expect(Math.abs((await box(page)).y - (from.y - 24))).toBeLessThan(2);
    await page.keyboard.press("Enter");
    const settings = page.getByRole("dialog", { name: "Settings" });
    await settings.getByRole("button", { name: "Top", exact: true }).click();
    expect((await box(page)).y).toBeLessThan(110);
    await settings.getByRole("button", { name: "Back to their usual place" }).click();
    expect(await place(page)).toEqual({ shape: "bar", x: 0.5, y: 1 });
  });

  test("stand upright at the side", async ({ page }) => {
    await open(page, "/es/tokyo");
    await page.getByRole("button", { name: "Vertical", exact: true }).click();
    const b = await box(page);
    expect(b.height).toBeGreaterThan(b.width);
    expect(1280 - b.x - b.width).toBeLessThan(20);
    await page.getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(page.locator("[data-run]")).toHaveAttribute("data-run", "running");
    await page.getByRole("button", { name: "Ancha", exact: true }).click();
    expect(await place(page)).toEqual({ shape: "bar", x: 0.5, y: 1 });
  });

  test("never leave the screen, wherever they are", async ({ page }) => {
    for (const [width, height] of [[1280, 720], [800, 400], [390, 844], [320, 568]] as const)
      for (const [shape, x, y] of [["card", 0, 0], ["card", 1, 1], ["column", 0, 0], ["column", 1, 1]] as const) {
        await page.setViewportSize({ width, height });
        await page.goto("/anime");
        await page.evaluate((dock) => localStorage.setItem("pomodoro:prefs", JSON.stringify({ dock })), { shape, x, y });
        await page.reload();
        const b = await box(page);
        const where = `${width}x${height} ${shape} at ${x} ${y}`;
        expect(b.x, where).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width, where).toBeLessThanOrEqual(width);
        expect(b.y, where).toBeGreaterThanOrEqual(56);
        expect(b.y + b.height, where).toBeLessThanOrEqual(height);
      }
  });
});

test.describe("the tour", () => {
  test("comes once, explains six things and can be seen again", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("newcomer", "1") ?? (sessionStorage.getItem("cleared") || (localStorage.removeItem("pomodoro:toured"), sessionStorage.setItem("cleared", "1"))));
    await accounts(page, false);
    await open(page, "/es/tokyo");
    const tour = page.getByRole("dialog", { name: "Cómo funciona" });
    await expect(tour).toBeVisible();
    // what it points at works meanwhile, and a panel only makes it wait
    await page.getByRole("button", { name: "Sonido", exact: true }).click();
    await expect(tour).toHaveCount(0);
    await page.keyboard.press("Escape");
    for (let n = 1; n <= 6; n++) {
      await expect(tour.getByText(`Paso ${n} de 6`)).toBeVisible();
      const b = (await tour.boundingBox())!;
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= 1280 && b.y + b.height <= 720, `step ${n}`).toBe(true);
      await tour.getByRole("button", { name: n < 6 ? "Siguiente" : "Entendido" }).click();
    }
    await expect(tour).toHaveCount(0);
    await open(page, "/es/anime");
    await page.waitForTimeout(1800);
    await expect(tour).toHaveCount(0);
    await page.getByRole("button", { name: "Ajustes", exact: true }).click();
    await page.getByRole("button", { name: "Ver otra vez el tutorial" }).click();
    await expect(tour.getByText("Paso 1 de 6")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tour).toHaveCount(0);
  });
});

test.describe("with and without an account", () => {
  test("a guest has no level, and joining opens the scene they wanted", async ({ page }) => {
    await accounts(page, false);
    await open(page, "/tokyo");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByText("Show my level")).toHaveCount(0);
    await page.getByRole("button", { name: "Scenes" }).click();
    const scenes = page.getByRole("dialog", { name: "Scenes" });
    await expect(scenes.getByText("With a free account")).toHaveCount(2);
    await scenes.getByRole("button", { name: /Temple of the Great Lantern/ }).click();
    await expect.poll(async () => (await saved<{ scenes: Record<string, string> }>(page, "prefs")).scenes.tokyo).toBe("tokyo/temple");
    await scenes.getByRole("button", { name: /Classroom after Dark/ }).click();
    const account = page.getByRole("dialog", { name: "Account" });
    await expect(account.getByText("This scene opens with an account")).toBeVisible();
    await account.getByLabel("Email").fill("ana@example.com");
    await account.getByLabel("Password").fill("correct horse battery");
    await account.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("dialog", { name: "Your profile" }).getByText("ana@example.com")).toBeVisible();
    await expect.poll(async () => (await saved<{ scenes: Record<string, string> }>(page, "prefs")).scenes.tokyo).toBe("tokyo/classroom");
    await expect(page.locator('[data-panel="profile"]')).toHaveAccessibleName(/Level 1/);

    // and leaving closes it again
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByText("You are a guest")).toBeVisible();
    await expect.poll(async () => (await saved<{ scenes: Record<string, string> }>(page, "prefs")).scenes.tokyo).toBe("tokyo/konbini");
  });

  test("a link to a scene that needs an account says so", async ({ page }) => {
    await accounts(page, false);
    await open(page, "/es/anime?scene=cafe");
    await expect(page.getByRole("dialog", { name: "Cuenta" }).getByText("Esta escena se abre con una cuenta")).toBeVisible();
    await expect(page.locator("[data-state] > img").first()).toHaveAttribute("src", /sunset-rooftop/);
  });

  test("a site without accounts keeps everything open", async ({ page }) => {
    await open(page, "/tokyo");
    await expect(page.locator('[data-panel="profile"]')).toHaveCount(0);
    await page.getByRole("button", { name: "Scenes" }).click();
    await expect(page.getByText("With a free account")).toHaveCount(0);
  });
});

for (const [panel, count] of [["sound", 3], ["settings", 4]] as const)
  test(`the switches of the ${panel} panel leave the scene where it is`, async ({ page }) => {
    await open(page, "/tokyo");
    await page.locator(`[data-panel="${panel}"]`).click();
    const rows = page.getByRole("dialog").locator("label").filter({ has: page.getByRole("switch") });
    expect(await rows.count()).toBeGreaterThanOrEqual(count);
    for (const row of await rows.all()) {
      // with the mouse alone: the click of Playwright may scroll the page by itself
      await row.evaluate((e) => e.scrollIntoView({ block: "nearest" }));
      const box = (await row.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(row.getByRole("switch")).toBeFocused();
      expect(await page.locator("[data-world]").first().evaluate((e) => e.scrollTop)).toBe(0);
      await expect(page.locator('[data-panel="sound"]')).toBeInViewport();
    }
  });

test.describe("the clock", () => {
  test("waits small in a corner while the controls are hidden", async ({ page }) => {
    await open(page, "/dark-fantasy");
    await page.keyboard.press("Space");
    const view = page.locator("[data-run]");
    await expect(view).toHaveAttribute("data-hidden", /.*/, { timeout: 12_000 });
    const mini = view.locator("> [data-time]");
    await expect(mini).toHaveText(/^24:\d\d$/);
    await expect(mini).toHaveCSS("opacity", "0.72");
    const b = (await mini.boundingBox())!;
    expect(b.height).toBeLessThan(26);
    expect(b.x < 40 && b.y > 660).toBe(true);
    await page.mouse.move(400, 300);
    await expect(view).not.toHaveAttribute("data-hidden", /.*/);
  });

  test("can be shown without seconds, or not at all", async ({ page }) => {
    await open(page, "/tokyo");
    await page.locator('[data-panel="settings"]').click();
    const settings = page.getByRole("dialog", { name: "Settings" });
    await settings.getByText("Only minutes").click();
    await expect(page.locator("[data-dock] [data-time]")).toHaveText("25 min");
    await settings.getByText("Hidden", { exact: true }).click();
    await expect(page.locator("[data-time]")).toHaveCount(0);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page).toHaveTitle("Focus");
  });
});

test("one click mutes everything, and one more brings it back", async ({ page }) => {
  await open(page, "/tokyo");
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  expect((await saved<{ muted: boolean }>(page, "sound")).muted).toBe(true);
  await page.getByRole("button", { name: "Turn the sound back on" }).click();
  expect((await saved<{ muted: boolean }>(page, "sound")).muted).toBe(false);
  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Turn the sound back on" })).toBeVisible();
});

test("the statistics add up what was worked today, this week, this month and this year", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 5, 17, 15, 30) });
  await page.addInitScript(() => {
    const s = (id: string, day: number, hour: number, month = 5) => ({ id, phase: "focus", scene: "tokyo/konbini", startedAt: new Date(2026, month, day, hour, 5).getTime(), endedAt: new Date(2026, month, day, hour, 30).getTime(), minutes: 25, complete: true });
    localStorage.setItem("pomodoro:log", JSON.stringify([s("d", 10, 9, 1), s("c", 3, 9), s("b", 16, 11), s("a", 17, 9), s("e", 17, 10)]));
  });
  await open(page, "/tokyo");
  await page.getByRole("button", { name: "Statistics" }).click();
  const panel = page.getByRole("dialog", { name: "Your focus" });
  for (const [range, total, rows] of [["Today", "50 min", 2], ["Week", "1 h 15 min", 2], ["Month", "1 h 40 min", 3], ["Year", "2 h 5 min", 2]] as const) {
    await panel.getByText(range, { exact: true }).click();
    await expect(panel.locator("strong").first()).toHaveText(total);
    await expect(panel.locator("tbody tr")).toHaveCount(rows);
  }
  const chart = panel.getByRole("group", { name: /Focus time, Year/ });
  await chart.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(panel.getByRole("status")).toHaveText(/25 min, 1 finished session.*February 2026/);
});
