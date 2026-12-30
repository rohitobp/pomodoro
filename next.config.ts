import type { NextConfig } from "next";

const year = "public, max-age=31536000, immutable";
const month = "public, max-age=2592000, stale-while-revalidate=86400";

const dev = process.env.NODE_ENV === "development";
const https = (process.env.SITE_URL ?? "").startsWith("https://");
/** Where the backend is, a project of its own (mi-pomodoro-backend). The address is fixed when the site is built. Without one there are no accounts. */
const api = process.env.API_URL?.trim().replace(/\/+$/, "");

/**
 * What a page may load: only what comes from here. The pages are made beforehand, so the small scripts that
 * Next writes into them cannot carry a different password each time, and they have to be allowed as they are.
 */
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(https ? ["upgrade-insecure-requests"] : []),
].join("; ");

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  typedRoutes: true,
  // a small self-contained server, for npm run build:standalone
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  experimental: {
    // the site has one root layout per language, so the 404 page is its own document
    globalNotFound: true,
  },
  // everything under /api is answered by the backend, before looking at src/app/api, which speaks when there is none
  async rewrites() {
    return { beforeFiles: api ? [{ source: "/api/:path*", destination: `${api}/api/:path*` }] : [], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [
      {
        // the backend has its own
        source: "/((?!api/).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()" },
          { key: "Content-Security-Policy", value: policy },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }] : []),
        ],
      },
      // scene files carry a content hash in their query string
      { source: "/scenes/:path*", has: [{ type: "query", key: "v" }], headers: [{ key: "Cache-Control", value: year }] },
      { source: "/audio/:path*", headers: [{ key: "Cache-Control", value: month }] },
    ];
  },
};

export default config;
