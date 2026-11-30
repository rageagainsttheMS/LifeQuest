import type { Day } from "@/domain/dates";
import { copy } from "@/lib/copy/en";

/** "Sun 29 Nov", as in the history design. Built by hand so it reads the same on every phone. */
export function formatDay(day: Day): string {
  const [year, month, date] = day.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, date)).getUTCDay();
  return `${copy.dates.weekdaysShort[weekday]} ${date} ${copy.dates.monthsShort[month - 1]}`;
}
