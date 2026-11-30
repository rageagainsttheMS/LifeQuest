import type { QuestSummary } from "@/db/repos/quests";
import { boardOrder, questDetail, ringProgress, shortDate } from "../format";

const TODAY = "2026-11-29";

const quest = (id: number, overrides: Partial<QuestSummary> = {}): QuestSummary => ({
  id,
  name: `Q${id}`,
  baseReward: 60,
  createdDay: "2026-11-20",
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
  ...overrides,
});

describe("questDetail", () => {
  it("gives the age, as in the design", () => {
    expect(questDetail(quest(1, { createdDay: "2026-11-20" }), TODAY)).toBe("9 days");
    expect(questDetail(quest(1, { createdDay: TODAY }), TODAY)).toBe("Added today");
  });

  it("adds step progress, the pin and the deadline", () => {
    expect(
      questDetail(
        quest(1, {
          createdDay: "2026-11-13",
          stepsTotal: 3,
          stepsDone: 1,
          pinned: true,
          deadline: "2026-12-04",
        }),
        TODAY,
      ),
    ).toBe("16 days · one step done · Pinned · due 4 Dec");
    expect(questDetail(quest(1, { stepsTotal: 3, stepsDone: 2 }), TODAY)).toBe(
      "9 days · 2 of 3 steps done",
    );
    expect(questDetail(quest(1, { stepsTotal: 3 }), TODAY)).toBe("9 days · 3 steps");
  });

  it("says when a deadline has passed", () => {
    expect(questDetail(quest(1, { deadline: "2026-11-28" }), TODAY)).toBe(
      "9 days · was due 28 Nov",
    );
  });
});

describe("boardOrder", () => {
  it("puts pinned quests first, then the oldest", () => {
    const quests = [
      quest(1, { createdDay: "2026-11-25" }),
      quest(2, { createdDay: "2026-11-13" }),
      quest(3, { createdDay: "2026-11-26", pinned: true }),
    ];
    expect(boardOrder(quests).map((q) => q.id)).toEqual([3, 2, 1]);
  });
});

describe("ringProgress", () => {
  it("fills with steps done", () => {
    expect(ringProgress(quest(1, { stepsTotal: 4, stepsDone: 1 }))).toBe(0.25);
    expect(ringProgress(quest(1))).toBe(0);
  });
});

describe("shortDate", () => {
  it("is day and month", () => {
    expect(shortDate("2027-01-04")).toBe("4 Jan");
  });
});
