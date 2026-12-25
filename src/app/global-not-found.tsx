import "./globals.css";
import "@/fonts/fonts.css";
import type { Metadata } from "next";
import { SITE_NAME } from "@/content/site";
import { askForFaces } from "@/fonts/faces";
import { appText } from "@/i18n";
import { siteText } from "@/i18n/site";
import { Lost } from "@/site/Lost";

export const metadata: Metadata = { title: `${siteText.en.meta.missing.title} | ${SITE_NAME}`, robots: { index: false } };

/** Any address that does not exist. There is one page for both languages; it reads the address to pick one. */
export default function NotFound() {
  askForFaces("text");
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Lost texts={{ en: { ...siteText.en.missing, worlds: appText.en.worlds }, es: { ...siteText.es.missing, worlds: appText.es.worlds } }} />
      </body>
    </html>
  );
}
