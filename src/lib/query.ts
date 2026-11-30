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
};
