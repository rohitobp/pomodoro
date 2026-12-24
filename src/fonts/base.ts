import local from "next/font/local";

/** Text face of the site and of the Tokyo world. */
export const zenKaku = local({
  src: [
    { path: "./files/ZenKakuGothicNew-500.woff2", weight: "500" },
    { path: "./files/ZenKakuGothicNew-700.woff2", weight: "700" },
    { path: "./files/ZenKakuGothicNew-900.woff2", weight: "900" },
  ],
  variable: "--font-kaku",
  fallback: ["Yu Gothic", "Hiragino Sans", "Noto Sans JP", "system-ui", "sans-serif"],
  display: "swap",
});
