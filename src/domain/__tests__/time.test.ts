import { dateAtTime, parseTime, timeFromDate, timeOfDay } from "../time";

describe("times of day", () => {
  it("parse and write HH:MM", () => {
    expect(parseTime("21:00")).toEqual({ hour: 21, minute: 0 });
    expect(parseTime("07:05")).toEqual({ hour: 7, minute: 5 });
    expect(timeOfDay(7, 5)).toBe("07:05");
    expect(timeOfDay(21, 0)).toBe("21:00");
  });

  it("refuse a time that doesn't exist", () => {
    expect(() => parseTime("24:00")).toThrow();
    expect(() => parseTime("9pm")).toThrow();
    expect(() => timeOfDay(12, 60)).toThrow();
  });

  it("round-trip through a local Date for the picker", () => {
    const date = dateAtTime(new Date(2026, 10, 29, 8, 30), "21:15");
    expect(date.getFullYear()).toBe(2026);
    expect(date.getDate()).toBe(29);
    expect(date.getHours()).toBe(21);
    expect(date.getMinutes()).toBe(15);
    expect(timeFromDate(date)).toBe("21:15");
  });
});
