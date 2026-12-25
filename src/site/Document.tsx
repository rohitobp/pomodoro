import type { ReactNode } from "react";
import "@/app/globals.css";
import "@/fonts/fonts.css";
import type { Locale } from "@/i18n";

/** The html shell. Each language has its own, so that `lang` is right in the page the server sends. */
export function Document({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
