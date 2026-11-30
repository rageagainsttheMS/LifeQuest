import { z } from "zod";
import type { Day } from "@/domain/dates";
import { schemaVersion } from "./migrate";
import { MIGRATIONS } from "./migrations";
import type { Db, SqlValue } from "./types";

/**
 * Every table a backup holds, parents before children so rows can be put back in order (and
 * cleared in reverse). Drafts are left out: they're only work in progress.
 */
export const BACKUP_TABLES = [
  "settings",
  "categories",
  "activities",
  "activity_messages",
  "follow_up_questions",
  "check_ins",
  "check_in_entries",
  "follow_up_answers",
  "quests",
  "quest_steps",
  "quest_events",
  "xp_ledger",
  "holidays",
] as const;

const value = z.union([z.string(), z.number(), z.null()]);

const backupSchema = z.object({
  app: z.literal("lifequest"),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  tables: z.record(z.string(), z.array(z.record(z.string(), value))),
});

export type Backup = z.infer<typeof backupSchema>;

export type BackupSummary = {
  checkIns: number;
  activities: number;
  quests: number;
  lastCheckIn: Day | null;
};

export type BackupProblem = "not_a_backup" | "newer_app" | "corrupt";

export class BackupError extends Error {
  constructor(
    readonly code: BackupProblem,
    detail?: string,
  ) {
    super(`Backup refused: ${code}${detail ? ` (${detail})` : ""}`);
  }
}

/** Everything on the phone, as one object to write to a file. */
export async function exportBackup(db: Db, now: Date): Promise<Backup> {
  const tables: Backup["tables"] = {};
  for (const table of BACKUP_TABLES) {
    tables[table] = await db.all<Record<string, SqlValue>>(`SELECT * FROM ${table} ORDER BY rowid`);
  }
  return {
    app: "lifequest",
    schemaVersion: await schemaVersion(db),
    exportedAt: now.toISOString(),
    tables,
  };
}

/** What's in a backup, to show before restoring it ("214 check-ins, 18 activities…"). */
export function summarizeBackup(backup: Backup): BackupSummary {
  const checkIns = backup.tables.check_ins ?? [];
  const days = checkIns.map((r) => r.day).filter((d): d is string => typeof d === "string");
  return {
    checkIns: checkIns.length,
    activities: (backup.tables.activities ?? []).length,
    quests: (backup.tables.quests ?? []).length,
    lastCheckIn: days.length > 0 ? days.sort().at(-1)! : null,
  };
}

/** Checks a file's contents is a backup this app can restore, and returns it. */
export function parseBackup(raw: unknown): Backup {
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) throw new BackupError("not_a_backup");
  if (parsed.data.schemaVersion > MIGRATIONS.length) throw new BackupError("newer_app");
  for (const table of Object.keys(parsed.data.tables)) {
    if (!(BACKUP_TABLES as readonly string[]).includes(table)) {
      throw new BackupError("corrupt", `unknown table ${table}`);
    }
  }
  return parsed.data;
}

/**
 * Replaces everything on the phone with a backup, in one transaction: if any row doesn't fit, the
 * phone is left exactly as it was. A backup from an older version restores into today's tables
 * (migrations only add tables and columns, which start empty or at their defaults).
 */
export async function restoreBackup(db: Db, raw: unknown): Promise<BackupSummary> {
  const backup = parseBackup(raw);
  try {
    await db.transaction(async (tx) => {
      for (const table of [...BACKUP_TABLES].reverse()) await tx.run(`DELETE FROM ${table}`);
      for (const table of BACKUP_TABLES) {
        const rows = backup.tables[table] ?? [];
        if (rows.length === 0) continue;
        const columns = new Set(
          (await tx.all<{ name: string }>(`PRAGMA table_info(${table})`)).map((c) => c.name),
        );
        for (const row of rows) {
          const keys = Object.keys(row);
          // Column names go into the SQL, so only ever the table's own.
          if (keys.length === 0 || keys.some((k) => !columns.has(k))) {
            throw new BackupError("corrupt", `bad columns in ${table}`);
          }
          await tx.run(
            `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`,
            keys.map((k) => row[k]),
          );
        }
      }
    });
  } catch (error) {
    if (error instanceof BackupError) throw error;
    throw new BackupError("corrupt", error instanceof Error ? error.message : undefined);
  }
  return summarizeBackup(backup);
}
