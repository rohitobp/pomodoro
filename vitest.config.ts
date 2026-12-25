import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // "server-only" refuses to load outside Next, which is the point of it
  resolve: { alias: { "@": at("./src"), "server-only": at("./tests/stubs/empty.ts") } },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
