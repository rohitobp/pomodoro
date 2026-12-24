"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Slides its content sideways while the page scrolls, like a train pulling in. */
export function Drift({ children, className, from = 9, to = -3 }: { children: ReactNode; className?: string; from?: number; to?: number }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference) and (min-width: 761px)", () => {
        gsap.fromTo(root.current!.firstElementChild, { xPercent: from }, { xPercent: to, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.4 } });
      });
    },
    { scope: root },
  );
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
