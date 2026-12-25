import type { ReactNode } from "react";
import { Deck } from "@/world/Deck";

/** The three worlds share the player of Spotify or YouTube, so the music goes on when you change worlds. */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Deck locale="en" />
    </>
  );
}
