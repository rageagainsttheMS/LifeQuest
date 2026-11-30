import { activeHoliday, daysOff, isHoliday, overlaps, presetRange, resumeDay } from "../holidays";
import type { Holiday } from "../holidays";

const christmas: Holiday = { startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null };

describe("presetRange", () => {
  it.each([
    ["3d", "2026-12-23", 3],
    ["1w", "2026-12-27", 7],
    ["2w", "2027-01-03", 14],
  ] as const)("%s from Mon 21 Dec ends %s (%s days off)", (preset, end, days) => {
    const range = presetRange("2026-12-21", preset);
    expect(range).toEqual({ startDay: "2026-12-21", endDay: end, endedEarlyOn: null });
    expect(daysOff(range)).toBe(days);
  });
});

describe("the Settings design: 21 Dec 2026 to 3 Jan 2027", () => {
  it("is 14 days off, resuming Mon 4 Jan", () => {
    expect(daysOff(christmas)).toBe(14);
    expect(resumeDay(christmas)).toBe("2027-01-04");
  });
});

describe("isHoliday", () => {
  it("includes both ends", () => {
    expect(isHoliday("2026-12-20", [christmas])).toBe(false);
    expect(isHoliday("2026-12-21", [christmas])).toBe(true);
    expect(isHoliday("2027-01-03", [christmas])).toBe(true);
    expect(isHoliday("2027-01-04", [christmas])).toBe(false);
  });

  it("ends on the day before you end it early", () => {
    const ended = { ...christmas, endedEarlyOn: "2026-12-26" };
    expect(isHoliday("2026-12-25", [ended])).toBe(true);
    expect(isHoliday("2026-12-26", [ended])).toBe(false);
    expect(daysOff(ended)).toBe(5);
    expect(resumeDay(ended)).toBe("2026-12-26");
  });

  it("is cancelled entirely when ended before it starts", () => {
    const cancelled = { ...christmas, endedEarlyOn: "2026-12-10" };
    expect(isHoliday("2026-12-21", [cancelled])).toBe(false);
    expect(daysOff(cancelled)).toBe(0);
  });
});

describe("activeHoliday", () => {
  it("finds the holiday covering today, or the next one coming up", () => {
    expect(activeHoliday("2026-12-25", [christmas])).toBe(christmas);
    expect(activeHoliday("2026-12-01", [christmas])).toBe(christmas);
    expect(activeHoliday("2027-01-04", [christmas])).toBeNull();
  });

  it("skips one that was ended early", () => {
    const ended = { ...christmas, endedEarlyOn: "2026-12-26" };
    expect(activeHoliday("2026-12-27", [ended])).toBeNull();
  });
});

describe("overlaps", () => {
  it("spots a holiday that clashes with another", () => {
    const next = { startDay: "2027-01-03", endDay: "2027-01-05", endedEarlyOn: null };
    expect(overlaps(next, [christmas])).toBe(true);
    expect(overlaps({ ...next, startDay: "2027-01-04" }, [christmas])).toBe(false);
  });

  it("ignores the days a holiday no longer covers after ending early", () => {
    const ended = { ...christmas, endedEarlyOn: "2026-12-26" };
    const next = { startDay: "2026-12-28", endDay: "2026-12-30", endedEarlyOn: null };
    expect(overlaps(next, [ended])).toBe(false);
  });
});
