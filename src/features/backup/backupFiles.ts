import { getDocumentAsync } from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { isAvailableAsync, shareAsync } from "expo-sharing";
import type { Day } from "@/domain/dates";
import { copy } from "@/lib/copy/en";

/**
 * Writes the backup to a dated file in the cache and opens the share sheet, so you choose where
 * it goes (Drive, Files, email). This is the only time data leaves the phone.
 */
export async function shareBackupFile(json: string, day: Day): Promise<void> {
  const file = new File(Paths.cache, `lifequest-backup-${day}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  if (!(await isAvailableAsync())) throw new Error("Sharing isn't available");
  await shareAsync(file.uri, {
    mimeType: "application/json",
    dialogTitle: copy.settings.backupTitle,
  });
}

/**
 * Lets you pick a backup file and returns its contents, or null if you cancelled. The picker
 * copies it into the cache first (`copyToCacheDirectory`), which makes it readable.
 */
export async function pickBackupFile(): Promise<string | null> {
  // Any type: cloud storage often labels JSON as a generic file.
  const result = await getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
  if (result.canceled || result.assets.length === 0) return null;
  return new File(result.assets[0].uri).text();
}
