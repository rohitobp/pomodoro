import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/content/site";
import { siteText } from "@/i18n/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Pomodoro",
    description: siteText.en.meta.home.description,
    start_url: "/",
    display: "standalone",
    background_color: "#0b0e14",
    theme_color: "#0b0e14",
    categories: ["productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Tokyo", url: "/tokyo" },
      { name: "Dark Fantasy", url: "/dark-fantasy" },
      { name: "Anime", url: "/anime" },
    ],
  };
}
