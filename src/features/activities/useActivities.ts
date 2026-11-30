import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDb } from "@/db/DbProvider";
import {
  activityHistory,
  archiveActivity,
  createCategory,
  deleteCategory,
  getActivity,
  listActivities,
  listCategories,
  renameCategory,
  reorderCategories,
  restoreActivity,
  saveActivity,
} from "@/db/repos/activities";
import type { ActivityInput } from "@/domain/activities";
import { QUERY_KEYS } from "@/lib/query";

export function useActivities() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.activities, queryFn: () => listActivities(db) });
}

export function useActivity(id: number) {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.activity(id), queryFn: () => getActivity(db, id) });
}

export function useCategories() {
  const db = useDb();
  return useQuery({ queryKey: QUERY_KEYS.categories, queryFn: () => listCategories(db) });
}

export function useActivityHistory(id: number) {
  const db = useDb();
  return useQuery({
    queryKey: QUERY_KEYS.activityHistory(id),
    queryFn: () => activityHistory(db, id),
  });
}

/** Anything that changes activities or categories refreshes every list that shows them. */
function useInvalidateActivities() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activities }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activityRoot }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activityHistoryRoot }),
    ]);
}

export function useSaveActivity() {
  const db = useDb();
  const invalidate = useInvalidateActivities();
  return useMutation({
    mutationFn: ({ input, id }: { input: ActivityInput; id?: number }) =>
      saveActivity(db, input, new Date().toISOString(), id),
    onSuccess: invalidate,
  });
}

export function useSetArchived() {
  const db = useDb();
  const invalidate = useInvalidateActivities();
  return useMutation({
    mutationFn: ({ id, archived }: { id: number; archived: boolean }) =>
      archived ? archiveActivity(db, id, new Date().toISOString()) : restoreActivity(db, id),
    onSuccess: invalidate,
  });
}

export function useCreateCategory() {
  const db = useDb();
  const invalidate = useInvalidateActivities();
  return useMutation({
    mutationFn: (name: string) => createCategory(db, name),
    onSuccess: invalidate,
  });
}

export function useCategoryActions() {
  const db = useDb();
  const invalidate = useInvalidateActivities();
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => renameCategory(db, id, name),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteCategory(db, id),
    onSuccess: invalidate,
  });
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderCategories(db, ids),
    onSuccess: invalidate,
  });
  return { rename, remove, reorder };
}
