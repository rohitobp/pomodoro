"use client";
import Link from "next/link";
import { type World, isWorld } from "@/content/worlds";
import { type Locale, href } from "@/i18n";
import { useWho } from "@/state/me";
import { useStore } from "@/state/persisted";
import { where } from "@/timer/service";
import s from "./chrome.module.css";

/** The way to the profile from the pages that are not a world. It opens in the last world. */
export function Who({ locale, text }: { locale: Locale; text: { signIn: string; profile: string } }) {
  const who = useWho();
  const last = useStore(where).split("/")[0];
  const world: World = isWorld(last) ? last : "tokyo";
  if (who !== "in" && who !== "out") return null;
  return (
    <Link href={{ pathname: href(locale, `/${world}`), query: { account: "profile" } }} prefetch={false} className={s.who}>
      {who === "in" ? text.profile : text.signIn}
    </Link>
  );
}
