import { defineConfig } from "drizzle-kit";

/** Only used while developing, to write the SQL of a change. The site applies it with scripts/migrate.ts. */
export default defineConfig({ dialect: "postgresql", schema: "./src/server/db/schema.ts", out: "./drizzle", casing: "snake_case" });
