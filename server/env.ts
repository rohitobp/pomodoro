import { existsSync } from "node:fs";

/** The backend reads the same files as Next. What is already set wins over them. */
if (process.env.NODE_ENV !== "test") for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);
