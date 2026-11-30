/** A time of day as "HH:MM" on the 24-hour clock, as settings store it (e.g. "21:00"). */
export type TimeOfDay = string;

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTime(time: TimeOfDay): { hour: number; minute: number } {
  const match = TIME_PATTERN.exec(time);
  if (!match) throw new Error(`Not a time of day: ${time}`);
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function timeOfDay(hour: number, minute: number): TimeOfDay {
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  parseTime(time);
  return time;
}

/** `time` on the same local day as `on`, for the time picker and for scheduling. */
export function dateAtTime(on: Date, time: TimeOfDay): Date {
  const { hour, minute } = parseTime(time);
  return new Date(on.getFullYear(), on.getMonth(), on.getDate(), hour, minute);
}

export function timeFromDate(date: Date): TimeOfDay {
  return timeOfDay(date.getHours(), date.getMinutes());
}
