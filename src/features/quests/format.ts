import type { QuestSummary } from "@/db/repos/quests";
import type { Day } from "@/domain/dates";
import { ageDays } from "@/domain/quests";
import { copy } from "@/lib/copy/en";

/** "4 Dec". */
export function shortDate(day: Day): string {
  const [, month, date] = day.split("-").map(Number);
  return `${date} ${copy.dates.monthsShort[month - 1]}`;
}

/**
 * The line under a quest's name: "16 days · one step done · Pinned · due 4 Dec". The bounty's
 * "worth 45% more" joins it in M12.
 */
export function questDetail(quest: QuestSummary, today: Day): string {
  const text = copy.quests;
  const parts = [text.age(ageDays(quest, today))];
  if (quest.stepsTotal > 0) parts.push(text.steps(quest.stepsDone, quest.stepsTotal));
  if (quest.pinned) parts.push(text.pinned);
  if (quest.deadline) {
    const date = shortDate(quest.deadline);
    parts.push(quest.deadline < today ? text.overdue(date) : text.due(date));
  }
  return parts.join(" · ");
}

/** The board's order: pinned first, then oldest first. */
export function boardOrder(quests: QuestSummary[]): QuestSummary[] {
  return [...quests].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      a.createdDay.localeCompare(b.createdDay) ||
      a.id - b.id,
  );
}

/** The ring on each card: steps done. It shows the bounty's growth once M12 adds it. */
export function ringProgress(quest: QuestSummary): number {
  return quest.stepsTotal > 0 ? quest.stepsDone / quest.stepsTotal : 0;
}
