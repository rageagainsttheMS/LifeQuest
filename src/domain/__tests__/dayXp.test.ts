import { scoreDay } from "../dayXp";

describe("scoreDay", () => {
  it("adds up the product doc's example: run, meditation, doomscrolling → +25", () => {
    const result = scoreDay([
      { activityId: 1, points: 30 },
      { activityId: 2, points: 15 },
      { activityId: 3, points: -20 },
    ]);
    expect(result).toEqual({
      netPoints: 25,
      xpRaw: 25,
      breakdown: { positive: 45, negative: -20, comboMultiplier: 1, comebackBonus: 0 },
    });
  });

  it("scores a day with nothing logged as 0", () => {
    expect(scoreDay([])).toMatchObject({ netPoints: 0, xpRaw: 0 });
  });

  it("can be negative", () => {
    expect(scoreDay([{ activityId: 3, points: -20 }])).toMatchObject({
      netPoints: -20,
      xpRaw: -20,
    });
  });
});
