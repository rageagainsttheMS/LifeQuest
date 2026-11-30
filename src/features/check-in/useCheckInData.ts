import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useDb } from "@/db/DbProvider";
import { checkInDays, getCheckIn, saveCheckIn, totalXp } from "@/db/repos/checkIns";
import { clearDraft, getDraft, saveDraft } from "@/db/repos/drafts";
import { listHolidays } from "@/db/repos/holidays";
import { listOpenQuests, questsAnsweredOn } from "@/db/repos/quests";
import type { CheckInPayload } from "@/domain/checkIn.schema";
import type { Day } from "@/domain/dates";
import { QUERY_KEYS } from "@/lib/query";
import type { CheckInForm } from "./form";

export function useSavedCheckIn(day: Day) {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.checkIn(day), queryFn: () => getCheckIn(db, day) });
}

export function useCheckInDraft() {
  const db = useDb();
  return useQuery({
    queryKey: QUERY_KEYS.checkInDraft,
    queryFn: () => getDraft(db, "check-in"),
    // Read once when the check-in opens; later writes don't need to come back.
    staleTime: 0,
    gcTime: 0,
  });
}

export function useOpenQuests() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.openQuests, queryFn: () => listOpenQuests(db) });
}

export function useQuestsAnswered(day: Day) {
  const db = useDb();
  return useQuery({
    queryKey: QUERY_KEYS.questsAnswered(day),
    queryFn: () => questsAnsweredOn(db, day),
  });
}

export function useTotalXp() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.totalXp, queryFn: () => totalXp(db) });
}

export function useCheckInDays() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.checkInDays, queryFn: () => checkInDays(db) });
}

export function useHolidays() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.holidays, queryFn: () => listHolidays(db) });
}

/** Writes the draft. Not a query mutation: nothing on screen reads it back. */
export function useDraftWriter() {
  const db = useDb();
  return useCallback(
    (day: Day, form: CheckInForm) =>
      saveDraft(db, "check-in", day, form, new Date().toISOString()).catch(() => {
        // A draft is a convenience; failing to write one mustn't interrupt the check-in.
      }),
    [db],
  );
}

export function useSaveCheckIn() {
  const db = useDb();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CheckInPayload) => {
      const result = await saveCheckIn(db, payload, new Date());
      await clearDraft(db, "check-in");
      return result;
    },
    onSuccess: () =>
      Promise.all(
        [
          QUERY_KEYS.checkInRoot,
          QUERY_KEYS.checkInDays,
          QUERY_KEYS.totalXp,
          QUERY_KEYS.openQuests,
          QUERY_KEYS.questsAnsweredRoot,
          QUERY_KEYS.activityHistoryRoot,
          QUERY_KEYS.lastLogged,
          QUERY_KEYS.xpOnDayRoot,
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
}
