import type { Day } from "@/domain/dates";
import { holidayProblem } from "@/domain/holidays";
import type { Holiday, HolidayProblem } from "@/domain/holidays";
import type { Db } from "../types";

export type SavedHoliday = Holiday & { id: number };

export class HolidayError extends Error {
  constructor(readonly code: HolidayProblem) {
    super(`Holiday not saved: ${code}`);
  }
}

/** Every holiday, oldest first. */
export async function listHolidays(db: Db): Promise<SavedHoliday[]> {
  return db.all<SavedHoliday>(
    `SELECT id, start_day AS startDay, end_day AS endDay, ended_early_on AS endedEarlyOn
     FROM holidays ORDER BY start_day`,
  );
}

/**
 * Adds a holiday, or changes one (`id`), after checking the rules (`holidayProblem`): from today
 * on, at most 60 days, no overlaps. One already under way can keep its start.
 */
export async function saveHoliday(
  db: Db,
  holiday: Holiday,
  today: Day,
  id?: number,
): Promise<number> {
  return db.transaction(async (tx) => {
    const all = await listHolidays(tx);
    const existing = all.find((h) => h.id === id);
    if (id !== undefined && !existing) throw new Error(`No holiday ${id}`);
    const problem = holidayProblem(
      holiday,
      all.filter((h) => h.id !== id),
      today,
      existing && existing.startDay <= today ? existing.startDay : undefined,
    );
    if (problem) throw new HolidayError(problem);
    if (id === undefined) {
      const { lastInsertRowId } = await tx.run(
        "INSERT INTO holidays (start_day, end_day, ended_early_on) VALUES (?, ?, NULL)",
        [holiday.startDay, holiday.endDay],
      );
      return lastInsertRowId;
    }
    await tx.run(
      "UPDATE holidays SET start_day = ?, end_day = ?, ended_early_on = NULL WHERE id = ?",
      [holiday.startDay, holiday.endDay, id],
    );
    return id;
  });
}

/**
 * "End holiday now": a holiday under way ends today (today is a normal day again); one that hasn't
 * started is cancelled.
 */
export async function endHoliday(db: Db, id: number, today: Day): Promise<void> {
  const holiday = (await listHolidays(db)).find((h) => h.id === id);
  if (!holiday) return;
  if (holiday.startDay > today) {
    await db.run("DELETE FROM holidays WHERE id = ?", [id]);
  } else {
    await db.run("UPDATE holidays SET ended_early_on = ? WHERE id = ?", [today, id]);
  }
}
