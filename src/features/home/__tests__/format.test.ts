import type { QuestSummary } from "@/db/repos/quests";
import { holidayToday, isBigOne, longDate, waitingQuests } from "../format";

const TODAY = "2026-11-29";

const quest = (id: number, createdDay: string): QuestSummary => ({
  id,
  name: `Q${id}`,
  baseReward: 60,
  createdDay,
  pinned: false,
  lastAskedDay: null,
  done: false,
  archived: false,
  stepsTotal: 0,
  stepsDone: 0,
  xpPaid: 0,
  deadline: null,
  nextStep: null,
  steps: [],
});

describe("longDate", () => {
  it("matches the design: Sunday, 29 November", () => {
    expect(longDate(new Date(2026, 10, 29, 21, 0))).toBe("Sunday, 29 November");
    expect(longDate(new Date(2027, 0, 4, 8, 0))).toBe("Monday, 4 January");
  });
});

describe("waitingQuests", () => {
  it("picks the oldest quests", () => {
    const quests = [quest(1, "2026-11-25"), quest(2, "2026-11-13"), quest(3, "2026-11-20")];
    expect(waitingQuests(quests, 2).map((q) => q.id)).toEqual([2, 3]);
  });
});

describe("isBigOne", () => {
  it("is a quest older than 14 days (the red dot)", () => {
    expect(isBigOne(quest(1, "2026-11-13"), TODAY)).toBe(true); // 16 days
    expect(isBigOne(quest(1, "2026-11-15"), TODAY)).toBe(false); // 14 days
  });
});

describe("holidayToday", () => {
  const christmas = { startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null };

  it("finds a holiday covering today, not one still to come", () => {
    expect(holidayToday([christmas], "2026-12-25")).toBe(christmas);
    expect(holidayToday([christmas], "2026-12-01")).toBeNull();
    expect(holidayToday([christmas], "2027-01-04")).toBeNull();
  });
});
