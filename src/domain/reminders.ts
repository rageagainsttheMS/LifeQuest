import { addDays, toDay } from "./dates";
import { isHoliday } from "./holidays";
import type { Holiday } from "./holidays";
import { LIMITS } from "./limits";
import { dateAtTime } from "./time";
import type { TimeOfDay } from "./time";

/**
 * When to remind you: the next `LIMITS.remindersAhead` evenings at your check-in time, one a day.
 * Holiday days are skipped (and the schedule looks further ahead to make up for them, so the first
 * evening back still gets one). Today is skipped once you've checked in or the time has passed.
 * Scheduled as separate dates rather than one repeating alarm, so these rules can apply.
 */
export function reminderTimes(
  now: Date,
  checkInTime: TimeOfDay,
  holidays: Holiday[],
  checkedInToday: boolean,
): Date[] {
  const today = toDay(now);
  const times: Date[] = [];
  for (let i = 0; i < LIMITS.reminderLookaheadDays && times.length < LIMITS.remindersAhead; i++) {
    const day = addDays(today, i);
    if (isHoliday(day, holidays)) continue;
    const [y, m, d] = day.split("-").map(Number);
    const at = dateAtTime(new Date(y, m - 1, d), checkInTime);
    if (i === 0 && (checkedInToday || at <= now)) continue;
    times.push(at);
  }
  return times;
}

/**
 * When to send the morning nudge: the next `LIMITS.remindersAhead` mornings at `morningTime`,
 * skipping holiday days, and today once the time has passed. Checking in doesn't skip it: the
 * morning comes before the day's check-in.
 */
export function morningTimes(now: Date, morningTime: TimeOfDay, holidays: Holiday[]): Date[] {
  return reminderTimes(now, morningTime, holidays, false);
}
