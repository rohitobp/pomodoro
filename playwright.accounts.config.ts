import { defineConfig } from "@playwright/test";

/** What a person does with an account, in a browser, against the real backend, a database made for it and a mail server that keeps the letters. It needs Docker and the backend, in ../mi-pomodoro-backend or where BACKEND says. */
export default defineConfig({
  testDir: "tests/accounts",
  globalSetup: "./tests/accounts/setup.ts",
  timeout: 45_000,
  globalTimeout: 420_000,
  expect: { timeout: 8_000 },
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3220", channel: "chrome", viewport: { width: 1280, height: 720 }, locale: "en-GB", actionTimeout: 8_000, launchOptions: { args: ["--mute-audio"] }, trace: "retain-on-failure" },
});
