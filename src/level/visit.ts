import { useEffect } from "react";
import { dayKey } from "@/timer/log";
import { addDays } from "./store";

/** Counts today as a day of visit, also when the page was left open overnight. */
export function useVisits() {
  useEffect(() => {
    const here = () => {
      if (document.visibilityState === "visible") addDays([dayKey(Date.now())]);
    };
    here();
    document.addEventListener("visibilitychange", here);
    return () => document.removeEventListener("visibilitychange", here);
  }, []);
}
