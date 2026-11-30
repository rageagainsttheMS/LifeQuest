/** XP to go from `level` to the next one: 100 + 50 × level (1→2 is 150, 10→11 is 600). */
export function xpToNext(level: number): number {
  return 100 + 50 * level;
}

/** Total XP at which `level` starts: the sum of `xpToNext` for every level below it. */
export function levelStart(level: number): number {
  const below = level - 1;
  return 100 * below + 25 * below * level;
}

export type LevelProgress = {
  level: number;
  /** XP earned since this level started. */
  into: number;
  /** XP this level takes in all. */
  needed: number;
  toGo: number;
  /** 0 to 1, for the ring on Home. */
  progress: number;
};

export function levelFor(totalXp: number): LevelProgress {
  const total = Math.max(0, totalXp);
  let level = 1;
  while (levelStart(level + 1) <= total) level += 1;
  const into = total - levelStart(level);
  const needed = xpToNext(level);
  return { level, into, needed, toGo: needed - into, progress: into / needed };
}

export type XpResult = {
  /** Total XP afterwards. */
  total: number;
  /** What actually changed, after the floor. This is what the XP ledger stores. */
  applied: number;
};

/**
 * Adds a day's XP. Negative XP never takes you below the start of your current level, so a slip
 * slows you down but can't undo a level you've earned.
 */
export function applyXp(total: number, delta: number): XpResult {
  if (delta >= 0) return { total: total + delta, applied: delta };
  const floor = levelStart(levelFor(total).level);
  const next = Math.max(floor, total + delta);
  return { total: next, applied: next - total };
}

/**
 * Replaces an earlier result, for editing today's check-in: takes back what it applied, then
 * applies the new XP from the total before it. The floor is from that earlier total.
 */
export function reapplyXp(total: number, previouslyApplied: number, delta: number): XpResult {
  const before = total - previouslyApplied;
  const result = applyXp(before, delta);
  return { total: result.total, applied: result.applied };
}

export type Title = "novice" | "apprentice" | "adventurer" | "hero" | "legend";

const TITLES: Title[] = ["novice", "apprentice", "adventurer", "hero", "legend"];

/** A new title every 5 levels. The words themselves are in the copy file. */
export function titleFor(level: number): Title {
  return TITLES[Math.min(TITLES.length - 1, Math.floor(level / 5))];
}
