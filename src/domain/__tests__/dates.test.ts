import {
  addDays,
  compareDays,
  dayRange,
  daysBetween,
  isDay,
  isMonday,
  partOfDay,
  toDay,
  weekStart,
} from "../dates";

describe("toDay", () => {
  it("uses the phone's local date, not UTC", () => {
    expect(toDay(new Date(2026, 10, 29, 0, 1))).toBe("2026-11-29");
    expect(toDay(new Date(2026, 10, 29, 23, 59))).toBe("2026-11-29");
  });

  it("pads months and days", () => {
    expect(toDay(new Date(2027, 0, 4, 12))).toBe("2027-01-04");
  });
});

describe("isDay", () => {
  it.each(["2026-11-29", "2024-02-29"])("accepts %s", (day) => expect(isDay(day)).toBe(true));
  it.each(["2026-13-01", "2026-02-30", "29/11/2026", "2026-1-4", ""])("rejects %s", (day) =>
    expect(isDay(day)).toBe(false),
  );
});

describe("addDays and daysBetween", () => {
  it("cross months and years", () => {
    expect(addDays("2026-12-21", 13)).toBe("2027-01-03");
    expect(addDays("2027-01-04", -14)).toBe("2026-12-21");
    expect(daysBetween("2026-12-21", "2027-01-04")).toBe(14);
    expect(daysBetween("2027-01-04", "2026-12-21")).toBe(-14);
  });

  it("are not thrown off by daylight saving changes", () => {
    // Melbourne: clocks go back on 5 Apr 2026 and forward on 4 Oct 2026.
    expect(addDays("2026-04-04", 1)).toBe("2026-04-05");
    expect(addDays("2026-04-05", 1)).toBe("2026-04-06");
    expect(daysBetween("2026-10-03", "2026-10-05")).toBe(2);
  });

  it("handle leap days", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });
});

describe("weeks", () => {
  it("knows Monday", () => {
    expect(isMonday("2026-11-30")).toBe(true);
    expect(isMonday("2026-11-29")).toBe(false);
    expect(isMonday("2027-01-04")).toBe(true);
  });

  it("starts weeks on Monday", () => {
    expect(weekStart("2026-11-29")).toBe("2026-11-23"); // a Sunday
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
    expect(weekStart("2026-12-02")).toBe("2026-11-30");
  });
});

describe("dayRange and compareDays", () => {
  it("lists every day, both ends included", () => {
    expect(dayRange("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(dayRange("2026-12-02", "2026-12-01")).toEqual([]);
  });

  it("sorts days in date order", () => {
    expect(["2027-01-01", "2026-12-31", "2026-02-01"].sort(compareDays)).toEqual([
      "2026-02-01",
      "2026-12-31",
      "2027-01-01",
    ]);
  });
});

describe("partOfDay", () => {
  it.each([
    [5, "morning"],
    [11, "morning"],
    [12, "afternoon"],
    [16, "afternoon"],
    [17, "evening"],
    [23, "evening"],
    [2, "evening"],
  ] as const)("%s:00 is %s", (hour, part) => {
    expect(partOfDay(new Date(2026, 10, 29, hour, 30))).toBe(part);
  });
});
