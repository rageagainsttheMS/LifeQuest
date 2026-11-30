import { z } from "zod";
import { daysBetween, isDay } from "./dates";
import type { Day } from "./dates";
import { LIMITS } from "./limits";

/** A quest as you add or edit it on the board. */
export const questInputSchema = z.object({
  name: z.string().trim().min(1).max(LIMITS.questNameMax),
  baseReward: z.number().int().min(LIMITS.questRewardStep).max(LIMITS.questRewardMax),
  deadline: z.string().refine(isDay, { message: "Not a valid day" }).nullable(),
});

export type QuestInput = z.infer<typeof questInputSchema>;

/** What the quest rules need to know about a quest. */
export type QuestState = {
  id: number;
  createdDay: Day;
  baseReward: number;
  pinned: boolean;
  lastAskedDay: Day | null;
  done: boolean;
  archived: boolean;
  /** 0 when the quest hasn't been split into steps. */
  stepsTotal: number;
  stepsDone: number;
  /**
   * Base reward already paid for finished steps. What's left of the base is split over the
   * unfinished steps, so editing steps part-way can't make the steps add up to more or less.
   */
  xpPaid: number;
};

/**
 * The quests to ask about at tonight's check-in: at most `max` (the "Quests asked each night"
 * setting). Pinned quests first, then the ones asked longest ago (never asked first), then the
 * oldest. Asking updates `lastAskedDay`, so the board rotates night by night.
 */
export function questsToAsk<Q extends QuestState>(quests: Q[], max: number): Q[] {
  return quests
    .filter((q) => !q.done && !q.archived)
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (a.lastAskedDay ?? "").localeCompare(b.lastAskedDay ?? "") ||
        a.createdDay.localeCompare(b.createdDay) ||
        a.id - b.id,
    )
    .slice(0, max);
}

/** Days since the quest was added ("16 days"). */
export function ageDays(quest: Pick<QuestState, "createdDay">, today: Day): number {
  return daysBetween(quest.createdDay, today);
}

/**
 * What each step pays: the base reward split evenly, any remainder going to the last steps so
 * the steps always add up to the base.
 */
export function stepRewards(baseReward: number, stepsTotal: number): number[] {
  if (stepsTotal <= 0) return [];
  const share = Math.floor(baseReward / stepsTotal);
  const remainder = baseReward - share * stepsTotal;
  return Array.from({ length: stepsTotal }, (_, i) =>
    i >= stepsTotal - remainder ? share + 1 : share,
  );
}

export type QuestAnswer = "done" | "step" | "not_today";

export type QuestOutcome = { xp: number; stepsTotal: number; stepsDone: number; done: boolean };

/**
 * What an answer at check-in does to a quest. "Did a piece" moves to the next step, or, on a
 * quest with no steps, splits it into `splitInto` steps with the first already done. Finishing
 * the last step finishes the quest.
 */
export function questOutcome(
  quest: QuestState,
  answer: QuestAnswer,
  splitInto?: number,
): QuestOutcome {
  if (quest.done || quest.archived) throw new Error(`Quest ${quest.id} isn't open`);
  const unchanged = { stepsTotal: quest.stepsTotal, stepsDone: quest.stepsDone };

  if (answer === "not_today") return { xp: 0, ...unchanged, done: false };

  if (answer === "done") {
    return {
      xp: completeReward(quest),
      stepsTotal: quest.stepsTotal,
      stepsDone: quest.stepsTotal,
      done: true,
    };
  }

  if (quest.stepsTotal === 0) {
    if (splitInto === undefined || splitInto < 2) {
      throw new Error("A quest with no steps needs a split into at least 2");
    }
    return {
      xp: stepRewards(quest.baseReward, splitInto)[0],
      stepsTotal: splitInto,
      stepsDone: 1,
      done: false,
    };
  }
  if (splitInto !== undefined) throw new Error("Only a quest with no steps can be split");
  const stepsDone = quest.stepsDone + 1;
  const done = stepsDone >= quest.stepsTotal;
  return {
    // The last step takes whatever is left, so the steps always add up to the base.
    xp: done ? completeReward(quest) : nextStepReward(quest),
    stepsTotal: quest.stepsTotal,
    stepsDone,
    done,
  };
}

/** What's left of the base reward (never below 0, if the reward was lowered part-way). */
function remainingBase(quest: QuestState): number {
  return Math.max(0, quest.baseReward - quest.xpPaid);
}

/** What the next unfinished step pays: what's left, split evenly over the unfinished steps. */
export function nextStepReward(quest: QuestState): number {
  const left = quest.stepsTotal - quest.stepsDone;
  return left > 0 ? stepRewards(remainingBase(quest), left)[0] : 0;
}

/**
 * XP for finishing a quest now: what's left of its base after the steps already paid (the whole
 * base when none were). The bounty is added on top of this in M12, and only here, so finishing
 * stays the big moment.
 */
export function completeReward(quest: QuestState): number {
  return remainingBase(quest);
}
