import type { Route } from "next";
import enApp from "./en/app";
import esApp from "./es/app";

export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

type Widen<T> = T extends string ? string : { readonly [K in keyof T]: Widen<T[K]> };
/** English decides the shape; the type checker makes sure Spanish has every text too. */
export type AppText = Widen<typeof enApp>;

export const appText: Record<Locale, AppText> = { en: enApp, es: esApp };

/** English lives at the root, Spanish under /es. */
export const href = (locale: Locale, path: `/${string}` = "/") => ((locale === "en" ? path : path === "/" ? "/es" : `/es${path}`) as Route);

/** Fill {name} placeholders. */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
