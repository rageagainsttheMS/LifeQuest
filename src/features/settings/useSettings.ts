import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDb } from "@/db/DbProvider";
import { getSettings, saveSettings } from "@/db/repos/settings";
import type { Settings } from "@/domain/settings";
import { QUERY_KEYS } from "@/lib/query";

export function useSettings() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.settings, queryFn: () => getSettings(db) });
}

export function useSaveSettings() {
  const db = useDb();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<Settings>) => saveSettings(db, changes),
    onSuccess: (settings) => queryClient.setQueryData(QUERY_KEYS.settings, settings),
  });
}
