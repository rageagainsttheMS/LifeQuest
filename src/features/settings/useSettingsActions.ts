import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDb } from "@/db/DbProvider";
import { exportBackup, parseBackup, restoreBackup } from "@/db/backup";
import { seedYear } from "@/db/devSeed";
import { endHoliday, saveHoliday } from "@/db/repos/holidays";
import { toDay } from "@/domain/dates";
import type { Holiday } from "@/domain/holidays";
import { pickBackupFile, shareBackupFile } from "@/features/backup/backupFiles";
import { QUERY_KEYS } from "@/lib/query";

export function useHolidayActions() {
  const db = useDb();
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.holidays });
  const save = useMutation({
    mutationFn: ({ holiday, id }: { holiday: Holiday; id?: number }) =>
      saveHoliday(db, holiday, toDay(new Date()), id),
    onSuccess: invalidate,
  });
  const end = useMutation({
    mutationFn: (id: number) => endHoliday(db, id, toDay(new Date())),
    onSuccess: invalidate,
  });
  return { save, end };
}

export function useBackup() {
  const db = useDb();
  return useMutation({
    mutationFn: async () => {
      const now = new Date();
      const backup = await exportBackup(db, now);
      await shareBackupFile(JSON.stringify(backup), toDay(now));
    },
  });
}

/** Restore in two steps: pick and check the file, then (after you confirm) replace everything. */
export function useRestore() {
  const db = useDb();
  const queryClient = useQueryClient();
  const pick = async () => {
    const text = await pickBackupFile();
    if (text === null) return null;
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      raw = null;
    }
    return parseBackup(raw);
  };
  const restore = useMutation({
    mutationFn: (raw: unknown) => restoreBackup(db, raw),
    // Everything changed: refresh every screen.
    onSuccess: () => queryClient.invalidateQueries(),
  });
  return { pick, restore };
}

/** Development builds only: a year of sample data, for checking speed on the phone. */
export function useSeedYear() {
  const db = useDb();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => seedYear(db, new Date()),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
