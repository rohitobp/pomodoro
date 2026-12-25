import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
// "server-only" refuses to load outside Next, which is the point of it
const resolve = { alias: { "@": at("./src"), "server-only": at("./tests/stubs/empty.ts") } };

export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: "unit", include: ["tests/unit/**/*.test.ts"], environment: "node" } },
      // against a real PostgreSQL that is made in Docker for the occasion and thrown away
      { resolve, test: { name: "db", include: ["tests/db/**/*.test.ts"], environment: "node", globalSetup: ["tests/db/postgres.ts"], testTimeout: 20_000, hookTimeout: 60_000 } },
    ],
  },
});
