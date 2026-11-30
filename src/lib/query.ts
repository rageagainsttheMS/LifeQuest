import { QueryClient } from "@tanstack/react-query";

/**
 * Every query reads the database on the phone, so there's no network to wait for or retry. Screens
 * stay fresh through invalidation after each write, not through refetching on a timer.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: "always", retry: false, staleTime: Infinity },
    mutations: { networkMode: "always", retry: false },
  },
});

/** Query keys, one per kind of data, so writes know what to invalidate. */
export const QUERY_KEYS = {
  settings: ["settings"] as const,
  activities: ["activities"] as const,
  categories: ["categories"] as const,
  /** Prefix of every single-activity key, for invalidating them all. */
  activityRoot: ["activity"] as const,
  activity: (id: number) => ["activity", id] as const,
  activityHistoryRoot: ["activity-history"] as const,
  activityHistory: (id: number) => ["activity-history", id] as const,
  checkInRoot: ["check-in"] as const,
  checkIn: (day: string) => ["check-in", day] as const,
  checkInDraft: ["check-in-draft"] as const,
  checkInDays: ["check-in-days"] as const,
  totalXp: ["total-xp"] as const,
  lastLogged: ["last-logged"] as const,
  xpOnDayRoot: ["xp-on-day"] as const,
  xpOnDay: (day: string) => ["xp-on-day", day] as const,
  holidays: ["holidays"] as const,
  openQuests: ["open-quests"] as const,
  finishedQuests: ["finished-quests"] as const,
  questsAnsweredRoot: ["quests-answered"] as const,
  questsAnswered: (day: string) => ["quests-answered", day] as const,
};
