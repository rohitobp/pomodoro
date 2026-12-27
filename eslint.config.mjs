import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // a name that starts with _ is left out on purpose
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
    },
  },
  globalIgnores([".next/**", "next-env.d.ts", "public/**", "drizzle/**", "art/tmp/**", "dist/**", "build/**", "datos/**", "references/**", "playwright-report/**", "test-results/**"]),
]);
