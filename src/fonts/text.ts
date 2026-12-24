import local from "next/font/local";

/** Text faces of the Dark Fantasy and Anime worlds. */
export const grenze = local({ src: "./files/Grenze.woff2", weight: "400 700", variable: "--font-grenze", fallback: ["Georgia", "serif"], display: "swap" });
export const zenMaru = local({
  src: [
    { path: "./files/ZenMaruGothic-500.woff2", weight: "500" },
    { path: "./files/ZenMaruGothic-700.woff2", weight: "700" },
    { path: "./files/ZenMaruGothic-900.woff2", weight: "900" },
  ],
  variable: "--font-maru",
  fallback: ["Hiragino Maru Gothic ProN", "Yu Gothic", "system-ui", "sans-serif"],
  display: "swap",
});
