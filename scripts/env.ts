import { existsSync } from "node:fs";

/** Scripts read the same settings as the site. What is already set wins over the files. */
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

export function need(name: string) {
  const v = process.env[name]?.trim();
  if (v) return v;
  console.error(`${name} is missing. Run "npm run setup" first, or see .env.example.`);
  process.exit(1);
}
