/** An activity logged today, with the points it was worth at the time. */
export type ScoredEntry = { activityId: number; points: number };

export type DayScore = {
  /** Plain sum of points, before any bonus. The day's rating comes from this (M10). */
  netPoints: number;
  /** XP the day earns before the "never lose a level" floor. */
  xpRaw: number;
  breakdown: {
    positive: number;
    negative: number;
    /** 1 until combos are built (M10). */
    comboMultiplier: number;
    /** 0 until the comeback bonus is built (M10). */
    comebackBonus: number;
  };
};

/**
 * Scores a check-in. In the MVP the XP is the sum of points: a run (+30), meditation (+15) and
 * doomscrolling (−20) earn +25. Combos and the comeback bonus join this function in Phase 2.
 */
export function scoreDay(entries: ScoredEntry[]): DayScore {
  let positive = 0;
  let negative = 0;
  for (const { points } of entries) {
    if (points > 0) positive += points;
    else negative += points;
  }
  const netPoints = positive + negative;
  return {
    netPoints,
    xpRaw: netPoints,
    breakdown: { positive, negative, comboMultiplier: 1, comebackBonus: 0 },
  };
}
