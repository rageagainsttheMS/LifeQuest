import type { Day } from "@/domain/dates";
import { activeHoliday, presetRange } from "@/domain/holidays";
import type { Holiday, HolidayPreset } from "@/domain/holidays";

const PRESETS: HolidayPreset[] = ["3d", "1w", "2w"];

/** Which quick pick a holiday matches, or "custom". */
export function presetOf(holiday: Holiday): HolidayPreset | "custom" {
  return (
    PRESETS.find((p) => presetRange(holiday.startDay, p).endDay === holiday.endDay) ?? "custom"
  );
}

/** The holiday Settings shows: the one under way, else the next one. */
export function settingsHoliday<H extends Holiday>(holidays: H[], today: Day): H | null {
  return activeHoliday(today, holidays) as H | null;
}
