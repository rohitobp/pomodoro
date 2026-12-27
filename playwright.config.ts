import { defineConfig } from "@playwright/test";

const PORT = 3210;
/** Set E2E_URL to test a site that is already running instead of building one. */
const running = process.env.E2E_URL;
const url = running ?? `http://127.0.0.1:${PORT}`;

/** Uses the Chrome that is already on the computer. */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: { baseURL: url, channel: "chrome", viewport: { width: 1280, height: 720 }, locale: "en-GB", launchOptions: { args: ["--mute-audio"] }, trace: "retain-on-failure" },
  webServer: running
    ? undefined
    : {
        command: `npx next build && npx tsx scripts/bundle.ts api && npx tsx scripts/serve.ts -p ${PORT}`,
        url,
        timeout: 240_000,
        // the timer has to work with nothing else switched on
        env: { SITE_URL: url, ACCOUNTS: "off", API_PORT: "4311", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", SMTP_URL: "", MAIL_FROM: "" },
      },
});
