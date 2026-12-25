import type { Locale } from ".";
import en from "./en/pages";
import es from "./es/pages";

type Widen<T> = T extends string ? string : T extends readonly (infer U)[] ? readonly Widen<U>[] : { readonly [K in keyof T]: Widen<T[K]> };
export type PagesText = Widen<typeof en>;
export const pagesText: Record<Locale, PagesText> = { en, es };
