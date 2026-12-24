import type { NextConfig } from "next";

const year = "public, max-age=31536000, immutable";
const month = "public, max-age=2592000, stale-while-revalidate=86400";

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  typedRoutes: true,
  // a small self-contained server for Docker
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  experimental: {
    // the site has one root layout per language, so the 404 page is its own document
    globalNotFound: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // scene files carry a content hash in their query string
      { source: "/scenes/:path*", has: [{ type: "query", key: "v" }], headers: [{ key: "Cache-Control", value: year }] },
      { source: "/audio/:path*", headers: [{ key: "Cache-Control", value: month }] },
    ];
  },
};

export default config;
