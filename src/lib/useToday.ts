import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { toDay } from "@/domain/dates";
import type { Day } from "@/domain/dates";

/** Milliseconds until just after the next local midnight. */
export function msUntilMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return next.getTime() - now.getTime();
}

/**
 * The current moment and day, kept fresh: it updates when the app comes back to the front and at
 * midnight, so a screen left open overnight doesn't keep showing yesterday.
 */
export function useToday(): { now: Date; today: Day } {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), msUntilMidnight(now));
    return () => clearTimeout(timer);
  }, [now]);

  return { now, today: toDay(now) };
}
