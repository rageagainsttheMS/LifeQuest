import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDb } from "@/db/DbProvider";
import { saveStarters } from "@/db/repos/onboarding";
import { getSettings } from "@/db/repos/settings";
import type { Polarity } from "@/domain/activities";
import { QUERY_KEYS } from "@/lib/query";
import { nextStep, toStarterInputs, type StarterDraft } from "./steps";

/** Saves first launch's starter activities and moves on, in one go. */
export function useSaveStarters() {
  const db = useDb();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ drafts, polarity }: { drafts: StarterDraft[]; polarity: Polarity }) => {
      const step = polarity === "positive" ? "nourishing" : "draining";
      await saveStarters(
        db,
        toStarterInputs(drafts, polarity),
        nextStep(step),
        new Date().toISOString(),
      );
      return getSettings(db);
    },
    onSuccess: async (settings) => {
      queryClient.setQueryData(QUERY_KEYS.settings, settings);
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activities });
    },
  });
}
