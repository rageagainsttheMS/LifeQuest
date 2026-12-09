import { holidayProblem } from "../holidays";
import { morningTimes, reminderTimes } from "../reminders";
import { DEFAULT_SETTINGS } from "../settings";

const TODAY = "2026-11-29";
const christmas = { startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null };

describe("holidayProblem", () => {
  it("accepts a holiday from today or later", () => {
    expect(
      holidayProblem({ startDay: TODAY, endDay: "2026-12-05", endedEarlyOn: null }, [], TODAY),
    ).toBeNull();
    expect(holidayProblem(christmas, [], TODAY)).toBeNull();
  });

  it("won't start in the past (that would rewrite your streak)", () => {
    expect(
      holidayProblem(
        { startDay: "2026-11-28", endDay: "2026-12-05", endedEarlyOn: null },
        [],
        TODAY,
      ),
    ).toBe("starts_in_past");
  });

  it("allows a holiday already under way to keep its start", () => {
    expect(
      holidayProblem(
        { startDay: "2026-11-25", endDay: "2026-12-05", endedEarlyOn: null },
        [],
        TODAY,
        "2026-11-25",
      ),
    ).toBeNull();
  });

  it("needs the end on or after the start, and at most 60 days", () => {
    expect(
      holidayProblem(
        { startDay: "2026-12-05", endDay: "2026-12-04", endedEarlyOn: null },
        [],
        TODAY,
      ),
    ).toBe("ends_before_start");
    expect(
      holidayProblem({ startDay: TODAY, endDay: "2027-01-28", endedEarlyOn: null }, [], TODAY),
    ).toBe("too_long");
    expect(
      holidayProblem({ startDay: TODAY, endDay: "2027-01-27", endedEarlyOn: null }, [], TODAY),
    ).toBeNull();
  });

  it("won't overlap another holiday", () => {
    expect(
      holidayProblem(
        { startDay: "2027-01-02", endDay: "2027-01-05", endedEarlyOn: null },
        [christmas],
        TODAY,
      ),
    ).toBe("overlaps");
  });
});

describe("reminderTimes", () => {
  const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min);

  it("schedules one a day for the next 14 days at the check-in time", () => {
    const times = reminderTimes(at(2026, 11, 29, 12), "21:00", [], false);
    expect(times).toHaveLength(14);
    expect(times[0]).toEqual(at(2026, 11, 29, 21));
    expect(times[13]).toEqual(at(2026, 12, 12, 21));
  });

  it("skips today once you've checked in, or once the time has passed", () => {
    expect(reminderTimes(at(2026, 11, 29, 12), "21:00", [], true)[0]).toEqual(at(2026, 11, 30, 21));
    expect(reminderTimes(at(2026, 11, 29, 21, 30), "21:00", [], false)[0]).toEqual(
      at(2026, 11, 30, 21),
    );
  });

  it("skips holiday days and still schedules 14, starting again the day after", () => {
    const times = reminderTimes(at(2026, 12, 19, 12), "21:00", [christmas], false);
    expect(times).toHaveLength(14);
    expect(times.slice(0, 4).map((t) => t.getDate())).toEqual([19, 20, 4, 5]);
  });
});

describe("morningTimes", () => {
  const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min);

  it("defaults to on at 9 am", () => {
    expect(DEFAULT_SETTINGS.morningEnabled).toBe(true);
    expect(DEFAULT_SETTINGS.morningTime).toBe("09:00");
  });

  it("schedules the next 14 mornings, from today if 9 am hasn't passed", () => {
    const times = morningTimes(at(2026, 11, 29, 7), "09:00", []);
    expect(times).toHaveLength(14);
    expect(times[0]).toEqual(at(2026, 11, 29, 9));
    expect(morningTimes(at(2026, 11, 29, 10), "09:00", [])[0]).toEqual(at(2026, 11, 30, 9));
  });

  it("skips holiday mornings", () => {
    const times = morningTimes(at(2026, 12, 19, 7), "09:00", [christmas]);
    expect(times.slice(0, 4).map((t) => t.getDate())).toEqual([19, 20, 4, 5]);
  });
});
