import { applyXp, levelFor, levelStart, reapplyXp, titleFor, xpToNext } from "../levels";

describe("xpToNext", () => {
  it("is 100 + 50 × level", () => {
    expect(xpToNext(1)).toBe(150);
    expect(xpToNext(7)).toBe(450);
    expect(xpToNext(10)).toBe(600);
  });
});

describe("levelStart", () => {
  it("is the XP needed to reach a level", () => {
    expect(levelStart(1)).toBe(0);
    expect(levelStart(2)).toBe(150);
    expect(levelStart(3)).toBe(350);
    expect(levelStart(11) - levelStart(10)).toBe(600);
  });
});

describe("levelFor", () => {
  it("starts at level 1 with 0 of 150", () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, needed: 150, toGo: 150, progress: 0 });
  });

  it("matches the Home design: Level 7, 340 of 450 XP, 110 to go", () => {
    expect(levelFor(1990)).toEqual({
      level: 7,
      into: 340,
      needed: 450,
      toGo: 110,
      progress: 340 / 450,
    });
  });

  it("levels up exactly on the boundary", () => {
    expect(levelFor(149).level).toBe(1);
    expect(levelFor(150)).toMatchObject({ level: 2, into: 0, needed: 200 });
  });

  it("treats negative XP as 0", () => {
    expect(levelFor(-10).level).toBe(1);
  });
});

describe("applyXp: levels are never lost", () => {
  it("adds positive XP and can level up", () => {
    expect(applyXp(140, 25)).toEqual({ total: 165, applied: 25 });
    expect(levelFor(165).level).toBe(2);
  });

  it("takes negative XP away within the level", () => {
    expect(applyXp(1990, -20)).toEqual({ total: 1970, applied: -20 });
  });

  it("stops at the start of the current level", () => {
    expect(applyXp(1660, -20)).toEqual({ total: 1650, applied: -10 });
    expect(applyXp(1990, -500)).toEqual({ total: 1650, applied: -340 });
  });

  it("does nothing to a slip at the very start of a level", () => {
    expect(applyXp(1650, -20)).toEqual({ total: 1650, applied: 0 });
    expect(applyXp(0, -20)).toEqual({ total: 0, applied: 0 });
  });

  it("does nothing for 0", () => {
    expect(applyXp(500, 0)).toEqual({ total: 500, applied: 0 });
  });
});

describe("reapplyXp: editing today's check-in", () => {
  it("replaces the earlier result instead of adding to it", () => {
    // Today first earned +25 (1990 → 2015), then is edited to −20.
    expect(reapplyXp(2015, 25, -20)).toEqual({ total: 1970, applied: -20 });
  });

  it("applies the floor from the total before today", () => {
    // Today first earned +30 from the very start of level 7 (1650 → 1680), then is edited to −50.
    expect(reapplyXp(1680, 30, -50)).toEqual({ total: 1650, applied: 0 });
  });

  it("can undo a level-up when the edit removes the XP that caused it", () => {
    // 140 + 25 = 165 (level 2). Editing today to +5 gives 145, back in level 1.
    expect(reapplyXp(165, 25, 5)).toEqual({ total: 145, applied: 5 });
  });
});

describe("titleFor", () => {
  it.each([
    [1, "novice"],
    [4, "novice"],
    [5, "apprentice"],
    [7, "apprentice"],
    [10, "adventurer"],
    [15, "hero"],
    [20, "legend"],
    [60, "legend"],
  ] as const)("level %s is %s", (level, title) => {
    expect(titleFor(level)).toBe(title);
  });
});
