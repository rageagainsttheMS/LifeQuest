import { presetOf, settingsHoliday } from "../holiday";

const h = (startDay: string, endDay: string, endedEarlyOn: string | null = null) => ({
  startDay,
  endDay,
  endedEarlyOn,
});

describe("presetOf", () => {
  it("recognises the quick picks, as in the design (2 weeks)", () => {
    expect(presetOf(h("2026-12-21", "2027-01-03"))).toBe("2w");
    expect(presetOf(h("2026-12-21", "2026-12-23"))).toBe("3d");
    expect(presetOf(h("2026-12-21", "2026-12-27"))).toBe("1w");
    expect(presetOf(h("2026-12-21", "2026-12-30"))).toBe("custom");
  });
});

describe("settingsHoliday", () => {
  it("shows the holiday under way, else the next one, but not an ended one", () => {
    const christmas = h("2026-12-21", "2027-01-03");
    expect(settingsHoliday([christmas], "2026-11-29")).toBe(christmas);
    expect(settingsHoliday([christmas], "2026-12-25")).toBe(christmas);
    expect(settingsHoliday([h("2026-12-21", "2027-01-03", "2026-12-26")], "2026-12-27")).toBeNull();
  });
});
