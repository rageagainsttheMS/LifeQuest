import type { Day } from "@/domain/dates";
import type { Db } from "../types";

export type DraftKey = "check-in";

/** The saved draft and the day it belongs to, or null. The caller validates `value`. */
export async function getDraft(
  db: Db,
  key: DraftKey,
): Promise<{ day: Day; value: unknown } | null> {
  const row = await db.get<{ day: string; value: string }>(
    "SELECT day, value FROM drafts WHERE key = ?",
    [key],
  );
  if (!row) return null;
  try {
    return { day: row.day, value: JSON.parse(row.value) };
  } catch {
    return null;
  }
}

export async function saveDraft(
  db: Db,
  key: DraftKey,
  day: Day,
  value: unknown,
  now: string,
): Promise<void> {
  await db.run(
    `INSERT INTO drafts (key, day, value, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET day = excluded.day, value = excluded.value,
       updated_at = excluded.updated_at`,
    [key, day, JSON.stringify(value), now],
  );
}

export async function clearDraft(db: Db, key: DraftKey): Promise<void> {
  await db.run("DELETE FROM drafts WHERE key = ?", [key]);
}
