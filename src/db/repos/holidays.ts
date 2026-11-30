import type { Holiday } from "@/domain/holidays";
import type { Db } from "../types";

/** Every holiday, oldest first. Adding and ending them comes in M8. */
export async function listHolidays(db: Db): Promise<Holiday[]> {
  return db.all<Holiday>(
    `SELECT start_day AS startDay, end_day AS endDay, ended_early_on AS endedEarlyOn
     FROM holidays ORDER BY start_day`,
  );
}
