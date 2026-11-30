import { checkInStreak } from "../streaks";

const TODAY = "2026-11-29";

describe("checkInStreak", () => {
  it("is 0 with no check-ins", () => {
    expect(checkInStreak([], [], TODAY)).toEqual({ current: 0, best: 0 });
  });

  it("counts consecutive days up to today", () => {
    expect(checkInStreak(["2026-11-27", "2026-11-28", "2026-11-29"], [], TODAY)).toEqual({
      current: 3,
      best: 3,
    });
  });

  it("isn't broken by today until today is over", () => {
    expect(checkInStreak(["2026-11-27", "2026-11-28"], [], TODAY).current).toBe(2);
  });

  it("is broken by a missed past day", () => {
    expect(checkInStreak(["2026-11-25", "2026-11-26", "2026-11-28"], [], TODAY)).toEqual({
      current: 1,
      best: 2,
    });
    expect(checkInStreak(["2026-11-26", "2026-11-27"], [], TODAY).current).toBe(0);
  });

  it("starts again from today after a miss", () => {
    expect(checkInStreak(["2026-11-27", "2026-11-29"], [], TODAY)).toEqual({
      current: 1,
      best: 1,
    });
  });

  it("doesn't care about order or repeats", () => {
    expect(
      checkInStreak(["2026-11-29", "2026-11-27", "2026-11-28", "2026-11-28"], [], TODAY),
    ).toEqual({ current: 3, best: 3 });
  });

  it("ignores check-ins after today (e.g. a clock change)", () => {
    expect(checkInStreak(["2026-11-28", "2026-11-30"], [], TODAY).current).toBe(1);
  });

  describe("holidays pause it", () => {
    const holiday = { startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null };

    it("neither adds nor breaks during the holiday", () => {
      const days = ["2026-12-18", "2026-12-19", "2026-12-20", "2027-01-04", "2027-01-05"];
      expect(checkInStreak(days, [holiday], "2027-01-05")).toEqual({ current: 5, best: 5 });
    });

    it("stands while the holiday is on", () => {
      const days = ["2026-12-19", "2026-12-20"];
      expect(checkInStreak(days, [holiday], "2026-12-28").current).toBe(2);
    });

    it("counts a check-in you make during a holiday anyway", () => {
      const days = ["2026-12-20", "2026-12-25", "2027-01-04"];
      expect(checkInStreak(days, [holiday], "2027-01-04").current).toBe(3);
    });

    it("breaks if you don't check in once it's over", () => {
      const days = ["2026-12-19", "2026-12-20"];
      expect(checkInStreak(days, [holiday], "2027-01-05").current).toBe(0);
    });
  });
});
