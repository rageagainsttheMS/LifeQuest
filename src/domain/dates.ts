/**
 * A calendar day on the phone's local clock, as `YYYY-MM-DD`. Every date in the game is a `Day`;
 * do date maths with these helpers, never with raw `Date` arithmetic, so time zones and daylight
 * saving can't skip or repeat a day.
 */
export type Day = string;

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** The day a moment falls on, in the phone's time zone. */
export function toDay(date: Date): Day {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Midnight UTC of the day, used only for counting: UTC has no daylight saving. */
function utcMs(day: Day): number {
  const match = DAY_PATTERN.exec(day);
  if (!match) throw new Error(`Not a day: ${day}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function fromUtcMs(ms: number): Day {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** True for a real calendar date written as `YYYY-MM-DD`. */
export function isDay(value: string): boolean {
  return DAY_PATTERN.test(value) && fromUtcMs(utcMs(value)) === value;
}

export function addDays(day: Day, days: number): Day {
  return fromUtcMs(utcMs(day) + days * MS_PER_DAY);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: Day, to: Day): number {
  return Math.round((utcMs(to) - utcMs(from)) / MS_PER_DAY);
}

/** For sorting. `YYYY-MM-DD` sorts as text, so this is a plain comparison. */
export function compareDays(a: Day, b: Day): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Every day from `start` to `end`, both included. Empty when `end` is before `start`. */
export function dayRange(start: Day, end: Day): Day[] {
  const days: Day[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}

/** 0 = Sunday … 6 = Saturday. */
function weekday(day: Day): number {
  return new Date(utcMs(day)).getUTCDay();
}

export function isMonday(day: Day): boolean {
  return weekday(day) === 1;
}

/** The Monday on or before `day`. Weeks start on Monday (weekly quests, "XP each week"). */
export function weekStart(day: Day): Day {
  return addDays(day, -((weekday(day) + 6) % 7));
}

export type PartOfDay = "morning" | "afternoon" | "evening";

/** For the Home greeting. After midnight still counts as evening. */
export function partOfDay(date: Date): PartOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}
