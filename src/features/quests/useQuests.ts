import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDb } from "@/db/DbProvider";
import {
  archiveQuest,
  completeQuest,
  completeStep,
  createQuest,
  listFinishedQuests,
  saveSteps,
  setPinned,
  updateQuest,
} from "@/db/repos/quests";
import type { QuestInput } from "@/domain/quests";
import { QUERY_KEYS } from "@/lib/query";

export { useOpenQuests } from "@/features/check-in/useCheckInData";

export function useFinishedQuests() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.finishedQuests, queryFn: () => listFinishedQuests(db) });
}

/** Everything a quest change can move: the board, tonight's quests and the XP total. */
function useInvalidateQuests() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [
        QUERY_KEYS.openQuests,
        QUERY_KEYS.finishedQuests,
        QUERY_KEYS.questsAnsweredRoot,
        QUERY_KEYS.totalXp,
        QUERY_KEYS.xpOnDayRoot,
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

export function useCreateQuest() {
  const db = useDb();
  const invalidate = useInvalidateQuests();
  return useMutation({
    mutationFn: (input: QuestInput) => createQuest(db, input, new Date()),
    onSuccess: invalidate,
  });
}

/** Saves the quest sheet: details, steps and pin together. */
export function useSaveQuest() {
  const db = useDb();
  const invalidate = useInvalidateQuests();
  return useMutation({
    mutationFn: async ({
      id,
      input,
      steps,
      pinned,
    }: {
      id: number;
      input: QuestInput;
      steps: { id?: number; text: string }[];
      pinned: boolean;
    }) => {
      await updateQuest(db, id, input);
      await saveSteps(db, id, steps);
      await setPinned(db, id, pinned);
    },
    onSuccess: invalidate,
  });
}

export function useArchiveQuest() {
  const db = useDb();
  const invalidate = useInvalidateQuests();
  return useMutation({
    mutationFn: (id: number) => archiveQuest(db, id, new Date()),
    onSuccess: invalidate,
  });
}

export function useQuestProgress() {
  const db = useDb();
  const invalidate = useInvalidateQuests();
  const step = useMutation({
    mutationFn: (id: number) => completeStep(db, id, new Date()),
    onSuccess: invalidate,
  });
  const done = useMutation({
    mutationFn: (id: number) => completeQuest(db, id, new Date()),
    onSuccess: invalidate,
  });
  return { step, done };
}
