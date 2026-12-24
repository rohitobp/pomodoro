"use client";
import { createContext, useContext } from "react";
import type { World } from "@/content/worlds";
import type { AppText, Locale } from "@/i18n";

type Here = { world: World; locale: Locale; text: AppText };
const Ctx = createContext<Here | null>(null);
export const Provide = Ctx.Provider;
export function useHere() {
  const v = useContext(Ctx);
  if (!v) throw new Error("outside a world page");
  return v;
}
