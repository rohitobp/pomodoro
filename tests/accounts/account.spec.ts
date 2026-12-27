import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, open, test } from "../e2e/page";
import { LETTERS } from "./setup";

/** The link in the newest letter to somebody that says something. */
async function letter(to: string, what: RegExp) {
  let found: string | undefined;
  await expect(() => {
    found = readFileSync(LETTERS, "utf8").split("\0").findLast((l) => l.toLowerCase().includes(`to: ${to}`) && what.test(l));
    expect(found, `a letter to ${to} that says ${what}`).toBeTruthy();
  }).toPass({ timeout: 8_000 });
  return /http:\/\/127\S+/.exec(found!)?.[0] ?? "";
}
const me = async (page: Page) => (await (await page.request.get("/api/me")).json()).user;
const profile = (page: Page) => page.locator('[data-panel="profile"]').click();

test("joins, confirms the address, changes the password, forgets it and leaves", async ({ page, browser, trouble }) => {
  // the browser writes down every answer that is not a yes
  trouble.allow.push(/Failed to load resource.*(400|401|403)/);
  const email = "ada@example.com";
  await open(page, "/tokyo");
  await profile(page);
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "Create account" }).first().click();
  await panel.getByLabel("Email").fill(email);
  await panel.locator('input[name="password"]').fill("password2026");
  await panel.locator('button[type="submit"]').click();
  await expect(panel.getByText("too easy to guess")).toBeVisible();
  await panel.locator('input[name="password"]').fill("correct horse battery");
  await panel.locator('button[type="submit"]').click();
  await expect(panel.getByText("We have sent you a message with a link")).toBeVisible();
  expect(await me(page)).toBeNull();

  await page.goto(await letter(email, /Confirm my address/));
  await expect(page).toHaveURL(/\/tokyo/);
  await expect(page).not.toHaveURL(/token=/);
  await expect.poll(async () => (await me(page))?.email).toBe(email);

  // another browser, signed in as well
  const other = await (await browser.newContext()).newPage();
  expect((await other.request.post("/api/auth/sign-in/email", { data: { email, password: "correct horse battery" }, headers: { origin: "http://127.0.0.1:3220" } })).ok()).toBe(true);
  await open(page, "/tokyo");
  await profile(page);
  await panel.getByRole("button", { name: "Account and data" }).click();
  await panel.getByRole("button", { name: "Change my password" }).click();
  await panel.locator('input[name="password"]').fill("not this one");
  await panel.locator('input[name="new"]').fill("a brand new password");
  await panel.locator('button[type="submit"]').click();
  await expect(panel.locator('[role="alert"]')).toBeVisible();
  await panel.locator('input[name="password"]').fill("correct horse battery");
  await panel.locator('input[name="new"]').fill("a brand new password");
  await panel.locator('button[type="submit"]').click();
  await expect(panel.getByText("Your password is changed")).toBeVisible();
  expect(await me(other)).toBeNull();
  await letter(email, /has just been changed/);

  // in Spanish, having forgotten it
  await open(other, "/es/anime");
  await profile(other);
  const there = other.getByRole("dialog");
  await there.getByRole("button", { name: /^(Entrar|Iniciar sesión)$/ }).first().click();
  await there.getByRole("button", { name: /olvidado/i }).click();
  await there.locator('input[type="email"]').fill(email);
  await there.locator('button[type="submit"]').click();
  await expect(there.getByRole("status")).toBeVisible();
  await other.goto(await letter(email, /Alguien ha pedido/));
  await expect(other).toHaveURL(/\/es\/anime/);
  await there.locator('input[type="password"]').fill("tomate azul en la luna");
  await there.locator('button[type="submit"]').click();
  await expect.poll(async () => (await me(page)) === null).toBe(true);
  expect((await other.request.post("/api/auth/sign-in/email", { data: { email, password: "tomate azul en la luna" }, headers: { origin: "http://127.0.0.1:3220" } })).ok()).toBe(true);
});

test("the pages say what a browser may do with them", async ({ page }) => {
  const r = (await page.goto("/tokyo"))!;
  const h = r.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).not.toContain("unsafe-eval");
  expect(h["cross-origin-opener-policy"]).toBe("same-origin");
  expect(h["x-powered-by"]).toBeUndefined();
  const api = (await page.request.get("/api/me")).headers();
  expect(api["cache-control"]).toContain("no-store");
  expect(api["content-security-policy"]).toContain("default-src 'none'");
});
