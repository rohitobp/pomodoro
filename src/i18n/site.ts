import type { Locale } from ".";
import en from "./en/site";
import es from "./es/site";

type Widen<T> = T extends string ? string : T extends readonly (infer U)[] ? readonly Widen<U>[] : { readonly [K in keyof T]: Widen<T[K]> };
export type SiteText = Widen<typeof en>;

/** Only used by the server and passed on in pieces, so the browser does not download both languages. */
export const siteText: Record<Locale, SiteText> = { en, es };
