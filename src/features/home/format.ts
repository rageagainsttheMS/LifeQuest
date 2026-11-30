import type { QuestSummary } from "@/db/repos/quests";
import type { Day } from "@/domain/dates";
import { isHoliday } from "@/domain/holidays";
import type { Holiday } from "@/domain/holidays";
import { LIMITS } from "@/domain/limits";
import { ageDays } from "@/domain/quests";
import { copy } from "@/lib/copy/en";

/** "Sunday, 29 November", as at the top of Home. */
export function longDate(date: Date): string {
  return `${copy.dates.weekdaysLong[date.getDay()]}, ${date.getDate()} ${copy.dates.monthsLong[date.getMonth()]}`;
}

/** "Waiting for you": the quests you've been putting off longest. */
export function waitingQuests(quests: QuestSummary[], max: number): QuestSummary[] {
  return [...quests]
    .sort((a, b) => a.createdDay.localeCompare(b.createdDay) || a.id - b.id)
    .slice(0, max);
}

/** Older than 14 days: a "Big one", with a red dot (and, from M12, a boss fight). */
export function isBigOne(quest: QuestSummary, today: Day): boolean {
  return ageDays(quest, today) > LIMITS.bossAgeDays;
}

/** The holiday covering today, if any (not one still to come). */
export function holidayToday(holidays: Holiday[], today: Day): Holiday | null {
  return holidays.find((h) => isHoliday(today, [h])) ?? null;
}
