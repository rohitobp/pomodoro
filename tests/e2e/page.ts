import { type Page, test as base, expect } from "@playwright/test";

export { expect };
export const WORLDS = ["tokyo", "dark-fantasy", "anime"] as const;

/** Every test fails if the page complains about something, unless the test says that it expects it. */
export const test = base.extend<{ trouble: { list: string[]; allow: RegExp[] } }>({
  trouble: [
    async ({ page }, use) => {
      // the tour comes by itself the first time; its own tests ask for it
      await page.addInitScript(() => sessionStorage.getItem("newcomer") ?? localStorage.setItem("pomodoro:toured", "true"));
      const trouble = { list: [] as string[], allow: [] as RegExp[] };
      page.on("pageerror", (e) => trouble.list.push(`error: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() === "error" || (m.type() === "warning" && /hydrat|React/i.test(m.text()))) trouble.list.push(`${m.type()}: ${m.text()} ${m.location().url}`);
      });
      await use(trouble);
      expect(trouble.list.filter((x) => !trouble.allow.some((r) => r.test(x)))).toEqual([]);
    },
    { auto: true },
  ],
});

/** Opens a page and waits until its scene is moving. */
export async function open(page: Page, path: string, state: "ready" | "failed" = "ready") {
  await page.goto(path);
  await expect(page.locator(`[data-state="${state}"]:has(> img)`).first()).toBeAttached({ timeout: 15_000 });
}

/** The timer as the page has saved it. */
export const saved = <T,>(page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`pomodoro:${k}`) ?? "null") as T, key);

/** Answers like a site with accounts, for one person who is inside or not yet. The real server has its own tests. */
export async function accounts(page: Page, inside: boolean) {
  const days: string[] = [];
  if (inside) await page.addInitScript(() => localStorage.setItem("pomodoro:signed", "true"));
  await page.route(/\/api\/(me|auth)\b/, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const put = route.request().method() !== "GET";
    const json = (body: unknown, status = 200) => route.fulfill({ status, json: body });
    if (path === "/api/me") return json({ accounts: true, google: false, mail: false, user: inside ? { email: "ana@example.com", password: true } : null, access: { account: inside, plus: false, only: [] } });
    if (/sign-(in|up)\/email$/.test(path)) return (inside = true), json({ token: "signed-in" });
    if (path.endsWith("/sign-out")) return (inside = false), json({ success: true });
    if (!inside) return json({ error: "signed-out" }, 401);
    if (path.endsWith("/settings")) return json(put ? { at: Date.now() } : null);
    if (path.endsWith("/visits")) return days.push(...route.request().postDataJSON().days), json({ days: [...new Set(days)].sort() });
    return json(put ? { ok: true } : { sessions: [], after: 0, more: false });
  });
}
