import { useQuery } from "@tanstack/react-query";
import { useDb } from "@/db/DbProvider";
import { lastLoggedDays, xpOnDay } from "@/db/repos/checkIns";
import type { Day } from "@/domain/dates";
import { QUERY_KEYS } from "@/lib/query";

export function useLastLogged() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.lastLogged, queryFn: () => lastLoggedDays(db) });
}

export function useXpOnDay(day: Day) {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.xpOnDay(day), queryFn: () => xpOnDay(db, day) });
}
