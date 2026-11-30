import { compareDays, dayRange } from "./dates";
import type { Day } from "./dates";
import { isHoliday } from "./holidays";
import type { Holiday } from "./holidays";

export type Streak = { current: number; best: number };

/**
 * Consecutive days with a check-in ("Nothing notable" days count). Holiday days pause the streak:
 * they neither add nor break it, unless you check in anyway. Today is still open, so missing it
 * doesn't break anything until it's over. Worked out from the full history each time, so a holiday
 * added later is always respected. Streak shields join this in Phase 2 (M11).
 */
export function checkInStreak(checkInDays: Day[], holidays: Holiday[], today: Day): Streak {
  const checkedIn = new Set(checkInDays.filter((day) => day <= today));
  if (checkedIn.size === 0) return { current: 0, best: 0 };

  const first = [...checkedIn].sort(compareDays)[0];
  let current = 0;
  let best = 0;
  for (const day of dayRange(first, today)) {
    if (checkedIn.has(day)) {
      current += 1;
      best = Math.max(best, current);
    } else if (day !== today && !isHoliday(day, holidays)) {
      current = 0;
    }
  }
  return { current, best };
}
