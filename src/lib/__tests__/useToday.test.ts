import { msUntilMidnight } from "../useToday";

describe("msUntilMidnight", () => {
  it("counts to just after the next local midnight", () => {
    expect(msUntilMidnight(new Date(2026, 10, 29, 23, 59, 0))).toBe(61_000);
    expect(msUntilMidnight(new Date(2026, 10, 29, 0, 0, 0))).toBe(24 * 3600_000 + 1000);
  });
});
