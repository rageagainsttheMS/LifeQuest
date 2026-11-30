import { ageDays, completeReward, nextStepReward, questsToAsk, stepRewards } from "../quests";
import type { QuestState } from "../quests";

const TODAY = "2026-11-29";

function quest(id: number, overrides: Partial<QuestState> = {}): QuestState {
  return {
    id,
    createdDay: "2026-11-01",
    baseReward: 60,
    pinned: false,
    lastAskedDay: null,
    done: false,
    archived: false,
    stepsTotal: 0,
    stepsDone: 0,
    xpPaid: 0,
    ...overrides,
  };
}

describe("questsToAsk", () => {
  it("asks at most the nightly limit", () => {
    const quests = [1, 2, 3, 4, 5].map((id) => quest(id));
    expect(questsToAsk(quests, 3)).toHaveLength(3);
    expect(questsToAsk(quests, 1)).toHaveLength(1);
  });

  it("asks pinned quests first", () => {
    const quests = [quest(1), quest(2, { pinned: true }), quest(3)];
    expect(questsToAsk(quests, 2).map((q) => q.id)).toEqual([2, 1]);
  });

  it("rotates: never-asked first, then the ones asked longest ago", () => {
    const quests = [
      quest(1, { lastAskedDay: "2026-11-28" }),
      quest(2, { lastAskedDay: "2026-11-20" }),
      quest(3),
      quest(4, { lastAskedDay: "2026-11-25" }),
    ];
    expect(questsToAsk(quests, 3).map((q) => q.id)).toEqual([3, 2, 4]);
  });

  it("breaks ties by the oldest quest first", () => {
    const quests = [
      quest(1, { createdDay: "2026-11-10" }),
      quest(2, { createdDay: "2026-11-02" }),
      quest(3, { createdDay: "2026-11-10" }),
    ];
    expect(questsToAsk(quests, 3).map((q) => q.id)).toEqual([2, 1, 3]);
  });

  it("leaves out finished and archived quests", () => {
    const quests = [quest(1, { done: true }), quest(2, { archived: true }), quest(3)];
    expect(questsToAsk(quests, 3).map((q) => q.id)).toEqual([3]);
  });

  it("keeps several pinned quests in rotation order", () => {
    const quests = [
      quest(1, { pinned: true, lastAskedDay: "2026-11-28" }),
      quest(2, { pinned: true, lastAskedDay: "2026-11-20" }),
    ];
    expect(questsToAsk(quests, 3).map((q) => q.id)).toEqual([2, 1]);
  });
});

describe("ageDays", () => {
  it("counts days since the quest was added", () => {
    expect(ageDays(quest(1, { createdDay: "2026-11-13" }), TODAY)).toBe(16);
    expect(ageDays(quest(1, { createdDay: TODAY }), TODAY)).toBe(0);
  });
});

describe("stepRewards: each step pays base ÷ steps", () => {
  it("splits evenly", () => {
    expect(stepRewards(60, 3)).toEqual([20, 20, 20]);
  });

  it("gives any remainder to the last steps, so the total is always the base", () => {
    expect(stepRewards(100, 3)).toEqual([33, 33, 34]);
    expect(stepRewards(10, 4)).toEqual([2, 2, 3, 3]);
    expect(stepRewards(100, 3).reduce((a, b) => a + b)).toBe(100);
  });

  it("is empty with no steps", () => {
    expect(stepRewards(60, 0)).toEqual([]);
  });
});

describe("completeReward", () => {
  it("is the whole base for a quest with no steps", () => {
    expect(completeReward(quest(1))).toBe(60);
  });

  it("is what's left of the base after the steps already paid", () => {
    expect(completeReward(quest(1, { stepsTotal: 3, stepsDone: 1, xpPaid: 20 }))).toBe(40);
    expect(
      completeReward(quest(1, { baseReward: 100, stepsTotal: 3, stepsDone: 2, xpPaid: 66 })),
    ).toBe(34);
  });

  it("is 0 once the whole base is paid", () => {
    expect(completeReward(quest(1, { stepsTotal: 3, stepsDone: 3, xpPaid: 60 }))).toBe(0);
  });

  it("never goes below 0 when the reward is lowered after steps were paid", () => {
    expect(
      completeReward(quest(1, { baseReward: 30, stepsTotal: 3, stepsDone: 2, xpPaid: 40 })),
    ).toBe(0);
  });
});

describe("nextStepReward", () => {
  it("splits what's left evenly over the unfinished steps", () => {
    expect(nextStepReward(quest(1, { stepsTotal: 3, stepsDone: 1, xpPaid: 20 }))).toBe(20);
  });

  it("re-splits what's left when steps are added after some were paid", () => {
    // 60 base, 20 paid for one step, then split again into 4 more steps: 40 over 4.
    expect(nextStepReward(quest(1, { stepsTotal: 5, stepsDone: 1, xpPaid: 20 }))).toBe(10);
  });

  it("is 0 with no unfinished steps", () => {
    expect(nextStepReward(quest(1))).toBe(0);
    expect(nextStepReward(quest(1, { stepsTotal: 2, stepsDone: 2, xpPaid: 60 }))).toBe(0);
  });
});
