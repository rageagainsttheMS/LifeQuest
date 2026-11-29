import { parseSettings, settingsSchema } from "@/domain/settings";
import type { Settings } from "@/domain/settings";
import type { Db } from "../types";

/** All settings, with defaults for any never saved. */
export async function getSettings(db: Db): Promise<Settings> {
  const rows = await db.all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const stored: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      stored[row.key] = JSON.parse(row.value);
    } catch {
      // A corrupt value falls back to its default.
    }
  }
  return parseSettings(stored);
}

/** Saves the given settings, validated against the schema. Others are left alone. */
export async function saveSettings(db: Db, changes: Partial<Settings>): Promise<Settings> {
  const valid = settingsSchema.partial().parse(changes);
  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(valid)) {
      if (value === undefined) continue;
      await tx.run(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
        [key, JSON.stringify(value)],
      );
    }
  });
  return getSettings(db);
}
