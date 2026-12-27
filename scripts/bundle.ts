/** Packs a program of ours and all it uses into one file that only needs Node. */
import { build } from "esbuild";

export const bundle = (entry: string, outfile: string) =>
  build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: "node",
    target: "node22",
    format: "esm",
    external: ["pg-native"],
    // the database driver and Express still use require
    banner: { js: 'import { createRequire } from "node:module";\nconst require = createRequire(import.meta.url);' },
    logLevel: "warning",
  });
if (process.argv[2] === "api") await bundle("server/index.ts", "build/api.mjs");
