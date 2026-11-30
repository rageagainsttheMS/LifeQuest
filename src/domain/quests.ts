import { daysBetween } from "./dates";
import type { Day } from "./dates";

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

/**
 * XP for finishing a quest now: whatever its unfinished steps were worth (the whole base when it
 * has no steps). The bounty is added on top of this in M12, and only here, so finishing stays the
 * big moment.
 */
export function completeReward(quest: QuestState): number {
  if (quest.stepsTotal === 0) return quest.baseReward;
  return stepRewards(quest.baseReward, quest.stepsTotal)
    .slice(quest.stepsDone)
    .reduce((sum, xp) => sum + xp, 0);
}
