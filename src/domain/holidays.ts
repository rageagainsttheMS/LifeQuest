import { addDays, daysBetween } from "./dates";
import { LIMITS } from "./limits";
import type { Day } from "./dates";

export type Holiday = {
  startDay: Day;
  /** The last day off, included. */
  endDay: Day;
  /** Set by "End holiday now": that day is a normal day again. */
  endedEarlyOn: Day | null;
};

export type HolidayPreset = "3d" | "1w" | "2w";

const PRESET_DAYS: Record<HolidayPreset, number> = { "3d": 3, "1w": 7, "2w": 14 };

/** The quick picks in Settings: 3 days, 1 week or 2 weeks off, starting on `start`. */
export function presetRange(start: Day, preset: HolidayPreset): Holiday {
  return { startDay: start, endDay: addDays(start, PRESET_DAYS[preset] - 1), endedEarlyOn: null };
}

/** The last day actually off, or null when the holiday was ended before it began. */
function lastDayOff(holiday: Holiday): Day | null {
  if (!holiday.endedEarlyOn || holiday.endedEarlyOn > holiday.endDay) return holiday.endDay;
  const last = addDays(holiday.endedEarlyOn, -1);
  return last >= holiday.startDay ? last : null;
}

export function daysOff(holiday: Holiday): number {
  const last = lastDayOff(holiday);
  return last ? daysBetween(holiday.startDay, last) + 1 : 0;
}

/** The first day check-ins are expected again. */
export function resumeDay(holiday: Holiday): Day {
  const last = lastDayOff(holiday);
  return last ? addDays(last, 1) : holiday.startDay;
}

export function isHoliday(day: Day, holidays: Holiday[]): boolean {
  return holidays.some((h) => {
    const last = lastDayOff(h);
    return last !== null && day >= h.startDay && day <= last;
  });
}

/** The holiday covering `today`, else the next one still to come, else null. */
export function activeHoliday(today: Day, holidays: Holiday[]): Holiday | null {
  const live = holidays
    .filter((h) => {
      const last = lastDayOff(h);
      return last !== null && last >= today;
    })
    .sort((a, b) => (a.startDay < b.startDay ? -1 : 1));
  return live[0] ?? null;
}

/** True when `holiday` shares a day off with any of `others`. */
export function overlaps(holiday: Holiday, others: Holiday[]): boolean {
  const last = lastDayOff(holiday);
  if (!last) return false;
  return others.some((other) => {
    const otherLast = lastDayOff(other);
    return otherLast !== null && holiday.startDay <= otherLast && other.startDay <= last;
  });
}

export type HolidayProblem = "starts_in_past" | "ends_before_start" | "too_long" | "overlaps";

/**
 * What's wrong with a holiday, or null. It can't start before today (that would rewrite your
 * streak), except one already under way keeping its start (`existingStart`). It runs at most
 * `LIMITS.holidayMaxDays` and can't overlap another.
 */
export function holidayProblem(
  holiday: Holiday,
  others: Holiday[],
  today: Day,
  existingStart?: Day,
): HolidayProblem | null {
  if (holiday.startDay < today && holiday.startDay !== existingStart) return "starts_in_past";
  if (holiday.endDay < holiday.startDay) return "ends_before_start";
  if (daysBetween(holiday.startDay, holiday.endDay) + 1 > LIMITS.holidayMaxDays) return "too_long";
  if (overlaps(holiday, others)) return "overlaps";
  return null;
}
