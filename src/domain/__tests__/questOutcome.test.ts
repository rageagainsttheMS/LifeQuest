import { questOutcome } from "../quests";
import type { QuestState } from "../quests";

const quest = (overrides: Partial<QuestState> = {}): QuestState => ({
  id: 1,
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
});

describe("questOutcome", () => {
  it("Not today: nothing changes and nothing is paid", () => {
    expect(questOutcome(quest({ stepsTotal: 3, stepsDone: 1 }), "not_today")).toEqual({
      xp: 0,
      stepsTotal: 3,
      stepsDone: 1,
      done: false,
    });
  });

  it("Done: pays what's left and finishes it", () => {
    expect(questOutcome(quest(), "done")).toEqual({
      xp: 60,
      stepsTotal: 0,
      stepsDone: 0,
      done: true,
    });
    expect(questOutcome(quest({ stepsTotal: 3, stepsDone: 1, xpPaid: 20 }), "done")).toEqual({
      xp: 40,
      stepsTotal: 3,
      stepsDone: 3,
      done: true,
    });
  });

  it("Did a piece, on a quest with steps: pays the next step's share", () => {
    expect(questOutcome(quest({ stepsTotal: 3, stepsDone: 1, xpPaid: 20 }), "step")).toEqual({
      xp: 20,
      stepsTotal: 3,
      stepsDone: 2,
      done: false,
    });
  });

  it("Did a piece, on its last step: finishes it", () => {
    expect(
      questOutcome(quest({ baseReward: 100, stepsTotal: 3, stepsDone: 2, xpPaid: 66 }), "step"),
    ).toEqual({
      xp: 34,
      stepsTotal: 3,
      stepsDone: 3,
      done: true,
    });
  });

  it("Did a piece, splitting a quest with no steps: the first step is the piece you did", () => {
    expect(questOutcome(quest(), "step", 3)).toEqual({
      xp: 20,
      stepsTotal: 3,
      stepsDone: 1,
      done: false,
    });
  });

  it("needs a split for a piece of a quest with no steps", () => {
    expect(() => questOutcome(quest(), "step")).toThrow(/split/);
    expect(() => questOutcome(quest(), "step", 1)).toThrow(/split/);
  });

  it("refuses to split a quest that already has steps", () => {
    expect(() => questOutcome(quest({ stepsTotal: 2 }), "step", 3)).toThrow(/split/);
  });

  it("refuses a quest that's finished or archived", () => {
    expect(() => questOutcome(quest({ done: true }), "done")).toThrow(/open/);
    expect(() => questOutcome(quest({ archived: true }), "not_today")).toThrow(/open/);
  });
});
