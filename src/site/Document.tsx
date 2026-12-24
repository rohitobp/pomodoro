import type { ReactNode } from "react";
import "@/app/globals.css";
import { zenKaku } from "@/fonts/base";
import type { Locale } from "@/i18n";

/** The html shell. Each language has its own, so that `lang` is right in the page the server sends. */
export function Document({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale} className={zenKaku.variable}>
      <body>{children}</body>
    </html>
  );
}
